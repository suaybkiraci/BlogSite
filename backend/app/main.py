from fastapi import FastAPI
from fastapi.staticfiles import StaticFiles
from app.routers import auth, gemini, contact, admin, blog, upload, unsplash, predict, stardew, stardew_tasks
from app.database import engine, Base, SessionLocal
from fastapi.middleware.cors import CORSMiddleware
from apscheduler.schedulers.background import BackgroundScheduler
from apscheduler.triggers.cron import CronTrigger
import os
import logging

logger = logging.getLogger(__name__)

app = FastAPI()

scheduler = BackgroundScheduler()


def _scheduled_prediction():
    """Her akşam otomatik çalışan tahmin görevi."""
    from app.routers.predict import run_prediction, update_actuals

    db = SessionLocal()
    try:
        update_actuals(db)
        run_prediction(db)
        logger.info("Zamanlanmış tahmin başarıyla tamamlandı")
    except Exception as e:
        logger.error(f"Zamanlanmış tahmin hatası: {e}", exc_info=True)
    finally:
        db.close()


def _add_missing_columns():
    """create_all() does not add columns to existing tables; patch the few we added later."""
    from sqlalchemy import inspect, text

    inspector = inspect(engine)
    if "stardew_invites" in inspector.get_table_names():
        columns = {c["name"] for c in inspector.get_columns("stardew_invites")}
        if "message" not in columns:
            with engine.begin() as conn:
                conn.execute(text("ALTER TABLE stardew_invites ADD COLUMN message TEXT"))


@app.on_event("startup")
def on_startup():
    Base.metadata.create_all(bind=engine)
    _add_missing_columns()
    os.makedirs("static/uploads/images", exist_ok=True)
    os.makedirs("static/uploads/files", exist_ok=True)
    os.makedirs("static/uploads/profile", exist_ok=True)

    # Borsa kapanışından sonra her gün 18:30'da çalışır (İstanbul saati)
    scheduler.add_job(
        _scheduled_prediction,
        CronTrigger(hour=18, minute=30, timezone="Europe/Istanbul"),
        id="daily_stock_prediction",
        replace_existing=True,
    )
    # Sabah 10:00'da önceki günün gerçek kapanışıyla tahminleri güncelle
    scheduler.add_job(
        lambda: _update_actuals_job(),
        CronTrigger(hour=10, minute=0, timezone="Europe/Istanbul"),
        id="daily_actual_update",
        replace_existing=True,
    )
    scheduler.start()
    logger.info("APScheduler başlatıldı — günlük tahmin 18:30, güncelleme 10:00 (İstanbul)")


def _update_actuals_job():
    from app.routers.predict import update_actuals

    db = SessionLocal()
    try:
        update_actuals(db)
    except Exception as e:
        logger.error(f"Gerçek veri güncelleme hatası: {e}", exc_info=True)
    finally:
        db.close()


@app.on_event("shutdown")
def on_shutdown():
    scheduler.shutdown(wait=False)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:3000",
        "http://127.0.0.1:3000",
        "https://suayb.com",
        "https://www.suayb.com",
        "https://api.suayb.com",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Static files
app.mount("/static", StaticFiles(directory="static"), name="static")

app.include_router(auth.router)
app.include_router(gemini.router)
app.include_router(contact.router)
app.include_router(admin.router)
app.include_router(upload.router)
app.include_router(blog.router)
app.include_router(unsplash.router)
app.include_router(predict.router)
app.include_router(stardew.router)
app.include_router(stardew_tasks.router)
app.include_router(stardew_tasks.admin_router)