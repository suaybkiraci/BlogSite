"""
GARAN.IS next-day forecast.
Features come from app/ml_features.py, a copy of features.py in the training repo
(stock-price-prediction-lstm), so training and inference build exactly the same inputs.
The model predicts a standardised next-day log return; model_meta.json holds the
feature list, window length and the mean/std used to undo the standardisation.
"""

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from sqlalchemy import func
from app.database import get_db
from app.models.prediction import StockPrediction
from app.schemas.prediction import PredictionOut, ComparisonItem, StatsOut
from app import ml_features as mf
import json
import numpy as np
import os
import logging
import time
from datetime import datetime, timedelta
from typing import List

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/predict", tags=["predict"])

TICKER = mf.TICKER
_artifacts_dir = os.path.join(os.path.dirname(__file__), "..")

FRED_API_KEY = os.getenv("FRED_API_KEY", "be1b307d1c5e2cdf3cf263dc2935ee50")

# EMA150 warm-up + window + slack; macro features need ~1 month of history
_STOCK_LOOKBACK_DAYS = 800
_MACRO_LOOKBACK_DAYS = 800
_CACHE_DIR = os.path.join(_artifacts_dir, "_cache")
_CACHE_VERSION = "v2"

_model = None
_scaler = None
_meta = None


# ── Cache + retry helpers ────────────────────────────────────

def _cache_path(name: str) -> str:
    os.makedirs(_CACHE_DIR, exist_ok=True)
    return os.path.join(_CACHE_DIR, f"{name}_{_CACHE_VERSION}.pkl")


def _cache_is_fresh(path: str) -> bool:
    if not os.path.exists(path):
        return False
    mtime = datetime.fromtimestamp(os.path.getmtime(path))
    return mtime.date() == datetime.now().date()


def _read_cache(path: str):
    import pandas as pd

    if not os.path.exists(path):
        return None
    try:
        return pd.read_pickle(path)
    except Exception as e:
        logger.warning("Cache okunamadı: %s (%s)", path, e)
        return None


def _yf_download(ticker: str, **kwargs):
    """yfinance ile indirme — 5 deneme, exponential backoff (rate limit'e dayanıklı)."""
    import yfinance as yf

    delays = [10, 20, 40, 60, 90]
    for attempt, delay in enumerate(delays):
        try:
            data = yf.download(ticker, progress=False, **kwargs)
            if data is not None and not data.empty:
                return data
            logger.warning("yfinance %s deneme %d/%d: boş veri, %ds bekleniyor",
                           ticker, attempt + 1, len(delays), delay)
        except Exception as e:
            logger.warning("yfinance %s deneme %d/%d hata: %s — %ds bekleniyor",
                           ticker, attempt + 1, len(delays), e, delay)
        time.sleep(delay)

    raise ValueError(f"{ticker} verisi {len(delays)} denemede de çekilemedi")


def _fred_get_series(fred, series_id: str, start: str, end: str):
    """FRED API çağrısı — 4 deneme, artan bekleme."""
    delays = [5, 15, 30, 60]
    for attempt, delay in enumerate(delays):
        try:
            return fred.get_series(series_id, start, end)
        except Exception as e:
            logger.warning("FRED %s deneme %d/%d hata: %s — %ds bekleniyor",
                           series_id, attempt + 1, len(delays), e, delay)
            time.sleep(delay)

    raise ValueError(f"FRED {series_id} verisi {len(delays)} denemede de çekilemedi")


# ── Artifacts ────────────────────────────────────────────────

def _load_artifacts():
    global _model, _scaler, _meta
    if _model is not None:
        return _model, _scaler, _meta

    import joblib
    from keras.models import load_model

    with open(os.path.join(_artifacts_dir, "model_meta.json")) as f:
        meta = json.load(f)
    if meta["features"] != mf.FEATURES or meta["backcandles"] != mf.BACKCANDLES:
        raise ValueError("model_meta.json ile app/ml_features.py uyuşmuyor; modeli yeniden eğitip kopyalayın")

    _model = load_model(os.path.join(_artifacts_dir, "model.h5"), compile=False)
    _scaler = joblib.load(os.path.join(_artifacts_dir, "scaler.pkl"))
    _meta = meta
    logger.info("Model yüklendi — %d feature, pencere %d gün", len(mf.FEATURES), mf.BACKCANDLES)
    return _model, _scaler, _meta


# ── Raw data (daily cache) ───────────────────────────────────

def _fetch_raw():
    """Returns (stock, gold, usdtry, fred_series) raw downloads, cached once per day."""
    from fredapi import Fred

    cp = _cache_path("raw")
    if _cache_is_fresh(cp):
        cached = _read_cache(cp)
        if cached is not None:
            logger.info("Ham veriler taze cache'den yükleniyor")
            return cached

    today = datetime.now().date()
    end = (today + timedelta(days=1)).strftime("%Y-%m-%d")
    stock_start = (today - timedelta(days=_STOCK_LOOKBACK_DAYS)).strftime("%Y-%m-%d")
    macro_start = (today - timedelta(days=_MACRO_LOOKBACK_DAYS)).strftime("%Y-%m-%d")

    try:
        stock = _yf_download(TICKER, start=stock_start, end=end, auto_adjust=True)
        gold = _yf_download(mf.YF_MACRO["gold"], start=macro_start, end=end, auto_adjust=True)
        usdtry = _yf_download(mf.YF_MACRO["usdtry"], start=macro_start, end=end, auto_adjust=True)
        fred = Fred(api_key=FRED_API_KEY)
        # Yearly inflation needs a longer history to have at least one observation
        fred_series = {
            name: _fred_get_series(fred, sid, "2015-01-01" if name == "tr_inflation" else macro_start, end)
            for name, sid in mf.FRED_SERIES.items()
        }
    except ValueError as e:
        cached = _read_cache(cp)
        if cached is not None:
            logger.warning("Canlı veri alınamadı (%s), eski cache kullanılacak", e)
            return cached
        raise

    raw = (stock, gold, usdtry, fred_series)
    import pandas as pd
    pd.to_pickle(raw, cp)
    return raw


def _build_prediction_frame():
    stock, gold, usdtry, fred_series = _fetch_raw()
    frame = mf.build_frame(mf.stock_features(stock), mf.macro_features(gold, usdtry, fred_series))
    if len(frame) < mf.BACKCANDLES:
        raise ValueError(f"Birleşik veri çok kısa ({len(frame)} satır)")
    return frame


# ── Prediction ───────────────────────────────────────────────

def _next_weekday(day):
    day = day + timedelta(days=1)
    while day.weekday() >= 5:
        day += timedelta(days=1)
    return datetime(day.year, day.month, day.day)


def run_prediction(db: Session):
    model, scaler, meta = _load_artifacts()
    frame = _build_prediction_frame()

    feats = np.clip(scaler.transform(frame[mf.FEATURES]), -meta["clip"], meta["clip"])
    window = feats[-mf.BACKCANDLES:][None].astype(np.float32)   # ends at the latest close

    pred_std = float(model.predict(window, verbose=0)[0, 0])
    log_ret_pred = pred_std * meta["y_std"] + meta["y_mean"]

    last_close = float(frame["Close"].iloc[-1])
    last_date = frame.index[-1]
    predicted_close = last_close * float(np.exp(log_ret_pred))
    target_date = _next_weekday(last_date)

    # One prediction per target day: re-running the model updates it instead of adding a duplicate
    prediction = (
        db.query(StockPrediction)
        .filter(StockPrediction.ticker == TICKER, StockPrediction.target_date == target_date)
        .first()
    )
    if prediction is None:
        prediction = StockPrediction(ticker=TICKER, target_date=target_date)
        db.add(prediction)
    prediction.prediction_date = datetime.utcnow()
    prediction.predicted_log_return = float(log_ret_pred)
    prediction.predicted_close = round(predicted_close, 4)
    prediction.last_close = round(last_close, 4)
    db.commit()
    db.refresh(prediction)

    logger.info(
        "Tahmin → hedef: %s, tahmini: %.2f TL, son kapanış: %.2f TL",
        target_date.date(), predicted_close, last_close,
    )
    return prediction


def update_actuals(db: Session) -> int:
    import pandas as pd

    pending = (
        db.query(StockPrediction)
        .filter(
            StockPrediction.actual_close.is_(None),
            StockPrediction.target_date <= datetime.utcnow(),
        )
        .all()
    )
    if not pending:
        return 0

    try:
        stock = _yf_download(TICKER, period="60d", auto_adjust=True)
    except ValueError:
        return 0
    if isinstance(stock.columns, pd.MultiIndex):
        stock.columns = stock.columns.get_level_values(0)

    updated = 0
    for pred in pending:
        target = pd.Timestamp(pred.target_date).normalize()
        if target in stock.index:
            actual = float(stock.loc[target, "Close"])
            pred.actual_close = round(actual, 4)
            pred.error_pct = round(abs(actual - pred.predicted_close) / actual * 100, 4)
            pred_up = pred.predicted_close > pred.last_close
            actual_up = actual > pred.last_close
            pred.is_direction_correct = bool(pred_up == actual_up)
            updated += 1

    db.commit()
    logger.info("%d tahmin gerçek verilerle güncellendi", updated)
    return updated


# ── API Endpoint'leri ───────────────────────────────────────

@router.post("/run", response_model=PredictionOut)
def trigger_prediction(db: Session = Depends(get_db)):
    try:
        return run_prediction(db)
    except Exception as e:
        logger.error("Tahmin hatası: %s", e, exc_info=True)
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/update-actuals")
def trigger_update_actuals(db: Session = Depends(get_db)):
    try:
        count = update_actuals(db)
        return {"updated": count, "message": f"{count} tahmin güncellendi"}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/history", response_model=List[PredictionOut])
def get_prediction_history(limit: int = 30, db: Session = Depends(get_db)):
    return (
        db.query(StockPrediction)
        .order_by(StockPrediction.prediction_date.desc())
        .limit(limit)
        .all()
    )


@router.get("/compare", response_model=List[ComparisonItem])
def compare_predictions(limit: int = 30, db: Session = Depends(get_db)):
    predictions = (
        db.query(StockPrediction)
        .filter(StockPrediction.actual_close.isnot(None))
        .order_by(StockPrediction.target_date.desc())
        .limit(limit)
        .all()
    )
    return [
        ComparisonItem(
            id=p.id,
            target_date=p.target_date,
            predicted_close=p.predicted_close,
            actual_close=p.actual_close,
            last_close=p.last_close,
            error_pct=p.error_pct,
            is_direction_correct=p.is_direction_correct,
            direction_predicted="UP" if p.predicted_close > p.last_close else "DOWN",
            direction_actual="UP" if p.actual_close > p.last_close else "DOWN",
        )
        for p in predictions
    ]


@router.get("/stats", response_model=StatsOut)
def get_stats(db: Session = Depends(get_db)):
    total = db.query(func.count(StockPrediction.id)).scalar()
    with_actual = (
        db.query(func.count(StockPrediction.id))
        .filter(StockPrediction.actual_close.isnot(None))
        .scalar()
    )

    avg_error = None
    direction_accuracy = None
    if with_actual > 0:
        avg_error = (
            db.query(func.avg(StockPrediction.error_pct))
            .filter(StockPrediction.actual_close.isnot(None))
            .scalar()
        )
        direction_correct = (
            db.query(func.count(StockPrediction.id))
            .filter(StockPrediction.is_direction_correct.is_(True))
            .scalar()
        )
        direction_accuracy = round((direction_correct / with_actual) * 100, 2)

    latest = (
        db.query(StockPrediction)
        .order_by(StockPrediction.prediction_date.desc())
        .first()
    )

    return StatsOut(
        total_predictions=total,
        predictions_with_actual=with_actual,
        avg_error_pct=round(avg_error, 2) if avg_error else None,
        direction_accuracy_pct=direction_accuracy,
        latest_prediction={
            "target_date": str(latest.target_date.date()) if latest else None,
            "predicted_close": latest.predicted_close if latest else None,
            "actual_close": latest.actual_close if latest else None,
        }
        if latest
        else None,
    )


@router.get("/info")
def get_model_info():
    _, _, meta = _load_artifacts()
    return {
        "ticker": TICKER,
        "backcandles": mf.BACKCANDLES,
        "n_features": len(mf.FEATURES),
        "n_stock_features": len(mf.STOCK_FEATURES),
        "n_macro_features": len(mf.MACRO_FEATURES),
        "scaler_columns": mf.FEATURES,
        "stock_features": mf.STOCK_FEATURES,
        "train_period": meta.get("train_period"),
        "test_period": meta.get("test_period"),
        "fred_api_configured": bool(FRED_API_KEY),
    }
