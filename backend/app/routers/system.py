import time

import psutil
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.core.config import settings
from app.core.database import get_db
from app.core.xray import xray_core
from app.core.xray_manager import rebuild_and_restart
from app.routers.deps import get_current_admin
from app import models, schemas

router = APIRouter(prefix="/api/system", tags=["system"])

_boot_time = time.time()


@router.get("/stats", response_model=schemas.SystemStats)
def stats(db: Session = Depends(get_db), _=Depends(get_current_admin)):
    mem = psutil.virtual_memory()
    total_users = db.query(models.User).count()
    active_users = db.query(models.User).filter(models.User.status == models.UserStatus.active).count()
    total_traffic = sum(u.used_traffic_bytes for u in db.query(models.User).all())

    return schemas.SystemStats(
        cpu_percent=psutil.cpu_percent(interval=0.2),
        mem_percent=mem.percent,
        mem_used=mem.used,
        mem_total=mem.total,
        xray_running=xray_core.is_running,
        total_users=total_users,
        active_users=active_users,
        total_traffic=total_traffic,
        uptime_seconds=xray_core.uptime,
    )


@router.get("/logs")
def logs(_=Depends(get_current_admin)):
    return {"logs": xray_core.logs[-200:]}


@router.post("/xray/restart")
def restart_xray(db: Session = Depends(get_db), _=Depends(get_current_admin)):
    rebuild_and_restart(db)
    return {"ok": True, "running": xray_core.is_running}


@router.post("/xray/stop")
def stop_xray(_=Depends(get_current_admin)):
    xray_core.stop()
    return {"ok": True}


@router.get("/panel-cert")
def panel_cert(_=Depends(get_current_admin)):
    return {
        "fullchain": settings.PANEL_CERT_FULLCHAIN,
        "privkey": settings.PANEL_CERT_PRIVKEY,
    }
