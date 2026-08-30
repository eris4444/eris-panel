"""Create or update an admin account non-interactively.

Used by install.sh so the operator's chosen username/password become the
first admin instead of the "admin/admin" default. Safe to re-run.

Usage:
    python scripts/seed_admin.py <username> <password>
or via env vars:
    ERIS_ADMIN_USERNAME=... ERIS_ADMIN_PASSWORD=... python scripts/seed_admin.py
"""
import os
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from app.core.database import Base, engine, SessionLocal  # noqa: E402
from app.core.security import hash_password  # noqa: E402
from app import models  # noqa: E402


def main():
    username = os.environ.get("ERIS_ADMIN_USERNAME") or (sys.argv[1] if len(sys.argv) > 1 else "admin")
    password = os.environ.get("ERIS_ADMIN_PASSWORD") or (sys.argv[2] if len(sys.argv) > 2 else "admin")

    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        admin = db.query(models.Admin).filter(models.Admin.username == username).first()
        if admin:
            admin.hashed_password = hash_password(password)
        else:
            admin = models.Admin(username=username, hashed_password=hash_password(password), is_sudo=True)
            db.add(admin)
        db.commit()
        print(f"[seed_admin] admin '{username}' is ready")
    finally:
        db.close()


if __name__ == "__main__":
    main()
