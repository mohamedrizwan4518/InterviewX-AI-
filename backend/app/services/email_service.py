from __future__ import annotations

import logging
import smtplib
from email.message import EmailMessage

from app.core.config import get_settings

logger = logging.getLogger(__name__)


def smtp_is_configured() -> bool:
    s = get_settings()
    return bool(s.SMTP_HOST.strip() and (s.SMTP_FROM.strip() or s.SMTP_USER.strip()))


def send_transactional_email(to_email: str, subject: str, body_text: str) -> bool:
    """
    Send transactional verification or password-reset emails via SMTP when configured.
    Returns True if delivered, False if SMTP is unconfigured or delivery fails.
    """
    s = get_settings()
    if not smtp_is_configured():
        return False

    msg = EmailMessage()
    msg["Subject"] = subject
    msg["From"] = s.SMTP_FROM.strip() or s.SMTP_USER.strip()
    msg["To"] = to_email
    msg.set_content(body_text)

    try:
        with smtplib.SMTP(s.SMTP_HOST.strip(), s.SMTP_PORT, timeout=10) as server:
            if s.SMTP_USE_TLS:
                server.starttls()
            if s.SMTP_USER.strip() and s.SMTP_PASSWORD.strip():
                server.login(s.SMTP_USER.strip(), s.SMTP_PASSWORD)
            server.send_message(msg)
        return True
    except Exception as exc:
        logger.warning("SMTP delivery failed for %s: %s", to_email, exc)
        return False


def send_verification_email(to_email: str, full_name: str, token: str) -> bool:
    s = get_settings()
    verify_url = f"{s.FRONTEND_URL.rstrip('/')}/login?verify_token={token}"
    body = (
        f"Hello {full_name},\n\n"
        f"Welcome to InterviewX AI. Verify your email address using this code:\n"
        f"Verification Code: {token}\n\n"
        f"Or open: {verify_url}\n"
    )
    return send_transactional_email(to_email, "Verify your InterviewX AI account", body)


def send_password_reset_email(to_email: str, token: str) -> bool:
    s = get_settings()
    reset_url = f"{s.FRONTEND_URL.rstrip('/')}/forgot-password?token={token}"
    body = (
        "Hello,\n\n"
        "Use the reset code below to set a new InterviewX AI password (valid for 1 hour):\n"
        f"Reset Code: {token}\n\n"
        f"Or open: {reset_url}\n"
    )
    return send_transactional_email(to_email, "InterviewX AI Password Reset", body)
