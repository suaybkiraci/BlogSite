"""
E-mail notifications. Two transports, picked by which environment variables are set:

1. Resend (HTTPS, preferred). Works on hosts that block outbound SMTP, such as
   Render's free web services.
       RESEND_API_KEY  API key from resend.com
       RESEND_FROM     sender, defaults to "suayb.com <onboarding@resend.dev>"
                       (without a verified domain Resend only delivers to the
                       address the Resend account was created with)

2. SMTP (fallback, e.g. for local development).
       SMTP_HOST       e.g. smtp.gmail.com
       SMTP_PORT       587 (STARTTLS, default) or 465 (SSL)
       SMTP_USER       login (for Gmail: the address itself)
       SMTP_PASSWORD   password (for Gmail: an App Password)
       SMTP_FROM       sender address, defaults to SMTP_USER

Both use NOTIFY_EMAIL as the recipient. If neither transport is configured,
notifications are skipped and a warning is logged. Failures are logged and never
raised, so a broken e-mail setup cannot break the request that triggered it.
"""

import logging
import os
import smtplib
from email.message import EmailMessage

import httpx

logger = logging.getLogger(__name__)

RESEND_URL = "https://api.resend.com/emails"
DEFAULT_RESEND_FROM = "suayb.com <onboarding@resend.dev>"


def _send_resend(api_key: str, to: str, subject: str, body: str) -> bool:
    try:
        res = httpx.post(
            RESEND_URL,
            headers={"Authorization": f"Bearer {api_key}"},
            json={
                "from": os.getenv("RESEND_FROM") or DEFAULT_RESEND_FROM,
                "to": [to],
                "subject": subject,
                "text": body,
            },
            timeout=15,
        )
    except httpx.HTTPError as e:
        logger.error("E-posta gönderilemedi (Resend bağlantı hatası): %s", e)
        return False
    if res.status_code >= 300:
        logger.error("E-posta gönderilemedi (Resend %s): %s", res.status_code, res.text[:300])
        return False
    return True


def _send_smtp(to: str, subject: str, body: str) -> bool:
    host = os.getenv("SMTP_HOST")
    user = os.getenv("SMTP_USER")
    password = os.getenv("SMTP_PASSWORD")
    port = int(os.getenv("SMTP_PORT", "587"))

    msg = EmailMessage()
    msg["Subject"] = subject
    msg["From"] = os.getenv("SMTP_FROM") or user
    msg["To"] = to
    msg.set_content(body)

    try:
        if port == 465:
            with smtplib.SMTP_SSL(host, port, timeout=15) as smtp:
                smtp.login(user, password)
                smtp.send_message(msg)
        else:
            with smtplib.SMTP(host, port, timeout=15) as smtp:
                smtp.starttls()
                smtp.login(user, password)
                smtp.send_message(msg)
        return True
    except Exception as e:
        logger.error("E-posta gönderilemedi (SMTP): %s", e)
        return False


def send_notification(subject: str, body: str) -> bool:
    to = os.getenv("NOTIFY_EMAIL")
    if not to:
        logger.warning("NOTIFY_EMAIL ayarlı değil, e-posta gönderilmedi: %s", subject)
        return False

    api_key = os.getenv("RESEND_API_KEY")
    if api_key:
        return _send_resend(api_key, to, subject, body)

    if os.getenv("SMTP_HOST") and os.getenv("SMTP_USER") and os.getenv("SMTP_PASSWORD"):
        return _send_smtp(to, subject, body)

    logger.warning("E-posta ayarlı değil (RESEND_API_KEY veya SMTP_*), gönderilmedi: %s", subject)
    return False
