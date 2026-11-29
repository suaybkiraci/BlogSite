"""
E-mail notifications over SMTP. Configure with environment variables:

    SMTP_HOST       e.g. smtp.gmail.com
    SMTP_PORT       587 (STARTTLS, default) or 465 (SSL)
    SMTP_USER       login (for Gmail: the address itself)
    SMTP_PASSWORD   password (for Gmail: an App Password)
    SMTP_FROM       sender address, defaults to SMTP_USER
    NOTIFY_EMAIL    where notifications are delivered

If any of these is missing, notifications are skipped and only logged.
"""

import logging
import os
import smtplib
from email.message import EmailMessage

logger = logging.getLogger(__name__)


def send_notification(subject: str, body: str) -> bool:
    host = os.getenv("SMTP_HOST")
    user = os.getenv("SMTP_USER")
    password = os.getenv("SMTP_PASSWORD")
    to = os.getenv("NOTIFY_EMAIL")
    if not (host and user and password and to):
        logger.warning("SMTP ayarlı değil, e-posta gönderilmedi: %s", subject)
        return False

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
    except Exception as e:  # a failed e-mail must never break the request
        logger.error("E-posta gönderilemedi: %s", e)
        return False
