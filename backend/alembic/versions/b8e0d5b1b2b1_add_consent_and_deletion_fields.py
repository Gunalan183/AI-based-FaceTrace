"""add_consent_and_deletion_fields

Revision ID: b8e0d5b1b2b1
Revises: 25c9a86c8a8a
Create Date: 2026-12-17 19:45:37.377941

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = 'b8e0d5b1b2b1'
down_revision: Union[str, Sequence[str], None] = '25c9a86c8a8a'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    """Upgrade schema."""
    op.add_column("users", sa.Column("consent_at", sa.DateTime(timezone=True), nullable=True))
    op.add_column("users", sa.Column("consent_version", sa.String(length=20), nullable=True))
    op.add_column("users", sa.Column("deletion_requested", sa.Boolean(), nullable=False, server_default=sa.false()))


def downgrade() -> None:
    """Downgrade schema."""
    op.drop_column("users", "deletion_requested")
    op.drop_column("users", "consent_version")
    op.drop_column("users", "consent_at")
