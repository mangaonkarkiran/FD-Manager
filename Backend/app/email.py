import smtplib
import ssl
from email.message import EmailMessage

from fastapi import HTTPException, status

from app.config import get_settings


def _send_link_email(recipient: str, subject: str, body: str) -> None:
    settings = get_settings()
    if not all(
        (
            settings.smtp_host,
            settings.smtp_username,
            settings.smtp_password,
            settings.smtp_from_email,
        )
    ):
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Email delivery is not configured. Configure SMTP in Backend/.env.",
        )

    message = EmailMessage()
    message["Subject"] = subject
    message["From"] = settings.smtp_from_email
    message["To"] = recipient
    message.set_content(body)

    try:
        with smtplib.SMTP(settings.smtp_host, settings.smtp_port, timeout=15) as server:
            server.ehlo()
            if settings.smtp_starttls:
                server.starttls(context=ssl.create_default_context())
                server.ehlo()
            server.login(settings.smtp_username, settings.smtp_password)
            server.send_message(message)
    except (OSError, smtplib.SMTPException) as error:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Could not send email. Check SMTP settings and try again.",
        ) from error


def send_verification_email(recipient: str, link: str) -> None:
    _send_link_email(
        recipient,
        "Verify your FD Manager email",
        f"Verify your FD Manager account by opening this link:\n\n{link}\n\n"
        "This link expires in 24 hours. If you did not create this account, "
        "you can ignore this email.",
    )


def send_password_reset_email(recipient: str, link: str) -> None:
    _send_link_email(
        recipient,
        "Reset your FD Manager password",
        f"Reset your FD Manager password by opening this link:\n\n{link}\n\n"
        "This link expires in 1 hour. If you did not request a reset, "
        "you can ignore this email.",
    )
