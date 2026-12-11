"""Remove email verification and password recovery fields.

Revision ID: 0004_remove_email_auth
Revises: 0003_create_user_accounts
Create Date: 2026-12-11
"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = "0004_remove_email_auth"
down_revision: Union[str, None] = "0003_create_user_accounts"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.drop_column("users", "email_verified")
    op.drop_column("users", "email_verification_token_hash")
    op.drop_column("users", "email_verification_expires_at")
    op.drop_column("users", "password_reset_token_hash")
    op.drop_column("users", "password_reset_expires_at")


def downgrade() -> None:
    op.add_column(
        "users",
        sa.Column(
            "email_verified",
            sa.Boolean(),
            server_default=sa.true(),
            nullable=False,
        ),
    )
    op.add_column(
        "users",
        sa.Column("email_verification_token_hash", sa.String(length=64)),
    )
    op.add_column(
        "users",
        sa.Column("email_verification_expires_at", sa.DateTime(timezone=True)),
    )
    op.add_column(
        "users",
        sa.Column("password_reset_token_hash", sa.String(length=64)),
    )
    op.add_column(
        "users",
        sa.Column("password_reset_expires_at", sa.DateTime(timezone=True)),
    )
