from datetime import datetime, timezone

from apscheduler.schedulers.background import BackgroundScheduler

from app.core.database import SessionLocal
from app.core.xray import xray_core
from app import models

scheduler = BackgroundScheduler()


def sync_traffic_job():
    db = SessionLocal()
    try:
        stats = xray_core.query_user_traffic()
        if not stats:
            return
        needs_restart = False
        for user in db.query(models.User).all():
            entry = stats.get(user.username)
            if not entry:
                continue
            delta = entry.get("uplink", 0) + entry.get("downlink", 0)
            if delta <= 0:
                continue
            user.used_traffic_bytes += delta
            user.online_at = datetime.now(timezone.utc)

            if user.data_limit_bytes and user.used_traffic_bytes >= user.data_limit_bytes:
                if user.status == models.UserStatus.active:
                    user.status = models.UserStatus.limited
                    needs_restart = True
        db.commit()

        if needs_restart:
            from app.core.xray_manager import rebuild_and_restart
            rebuild_and_restart(db)
    finally:
        db.close()


def check_expirations_job():
    db = SessionLocal()
    try:
        now = datetime.now(timezone.utc)
        needs_restart = False
        for user in db.query(models.User).filter(models.User.status == models.UserStatus.active).all():
            if user.expire_at and user.expire_at.replace(tzinfo=timezone.utc) <= now:
                user.status = models.UserStatus.expired
                needs_restart = True
        db.commit()
        if needs_restart:
            from app.core.xray_manager import rebuild_and_restart
            rebuild_and_restart(db)
    finally:
        db.close()


def start_scheduler():
    scheduler.add_job(sync_traffic_job, "interval", seconds=10, id="sync_traffic")
    scheduler.add_job(check_expirations_job, "interval", seconds=60, id="check_expirations")
    scheduler.start()
