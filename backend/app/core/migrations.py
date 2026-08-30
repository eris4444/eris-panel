"""Tiny schema-patcher for SQLite.

Base.metadata.create_all() only creates missing *tables*, not missing
*columns* on tables that already exist. Since this project has no real
migration tool, new columns added to existing models are patched in here
with a plain ALTER TABLE, so upgrading an existing install (git pull +
restart) doesn't crash with "no such column".
"""
from sqlalchemy import inspect, text

# {table: {column: sqlite column type}}
EXPECTED_COLUMNS = {
    "inbounds": {
        "outbound_tag": "VARCHAR(64)",
    },
}


def run_migrations(engine):
    inspector = inspect(engine)
    existing_tables = set(inspector.get_table_names())

    with engine.begin() as conn:
        for table, columns in EXPECTED_COLUMNS.items():
            if table not in existing_tables:
                continue
            existing_columns = {c["name"] for c in inspector.get_columns(table)}
            for column, col_type in columns.items():
                if column not in existing_columns:
                    conn.execute(text(f"ALTER TABLE {table} ADD COLUMN {column} {col_type}"))
