"""Add star_stories and candidate_dossiers tables.

Revision ID: 0002_add_star_and_dossiers
Revises: 0001_initial_schema
Create Date: 2026-12-13
"""
from __future__ import annotations

import sqlalchemy as sa
from alembic import op

revision = "0002_add_star_and_dossiers"
down_revision = "0001_initial_schema"
branch_labels = None
depends_on = None


def upgrade() -> None:
    bind = op.get_bind()
    existing = set(sa.inspect(bind).get_table_names())

    if "candidate_dossiers" not in existing:
        op.create_table(
            "candidate_dossiers",
            sa.Column("id", sa.String(length=36), primary_key=True),
            sa.Column("user_id", sa.String(length=36), sa.ForeignKey("users.id", ondelete="CASCADE"), nullable=False, unique=True),
            sa.Column("photo_filename", sa.String(length=255), nullable=True),
            sa.Column("phone", sa.String(length=40), nullable=True),
            sa.Column("location", sa.String(length=120), nullable=True),
            sa.Column("linkedin_url", sa.String(length=300), nullable=True),
            sa.Column("github_url", sa.String(length=300), nullable=True),
            sa.Column("portfolio_url", sa.String(length=300), nullable=True),
            sa.Column("career_goal", sa.Text(), nullable=True),
            sa.Column("skills", sa.JSON(), nullable=False),
            sa.Column("education", sa.JSON(), nullable=False),
            sa.Column("experience", sa.JSON(), nullable=False),
            sa.Column("projects", sa.JSON(), nullable=False),
            sa.Column("certifications", sa.JSON(), nullable=False),
            sa.Column("achievements", sa.JSON(), nullable=False),
            sa.Column("languages_spoken", sa.JSON(), nullable=False),
            sa.Column("extras", sa.JSON(), nullable=False),
            sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False),
        )

    if "star_stories" not in existing:
        op.create_table(
            "star_stories",
            sa.Column("id", sa.String(length=36), primary_key=True),
            sa.Column("user_id", sa.String(length=36), sa.ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True),
            sa.Column("title", sa.String(length=160), nullable=False),
            sa.Column("competency", sa.String(length=64), nullable=False),
            sa.Column("situation", sa.Text(), nullable=False),
            sa.Column("task", sa.Text(), nullable=False),
            sa.Column("action", sa.Text(), nullable=False),
            sa.Column("result", sa.Text(), nullable=False),
            sa.Column("hook_line", sa.String(length=300), nullable=False, server_default=""),
            sa.Column("polished_pitch", sa.Text(), nullable=False, server_default=""),
            sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        )


def downgrade() -> None:
    bind = op.get_bind()
    existing = set(sa.inspect(bind).get_table_names())
    if "star_stories" in existing:
        op.drop_table("star_stories")
    if "candidate_dossiers" in existing:
        op.drop_table("candidate_dossiers")
