from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.xray_manager import rebuild_and_restart
from app.routers.deps import get_current_admin
from app import models, schemas

router = APIRouter(prefix="/api/inbounds", tags=["inbounds"])


@router.get("", response_model=list[schemas.InboundOut])
def list_inbounds(db: Session = Depends(get_db), _=Depends(get_current_admin)):
    return db.query(models.Inbound).all()


@router.post("", response_model=schemas.InboundOut)
def create_inbound(payload: schemas.InboundCreate, db: Session = Depends(get_db), _=Depends(get_current_admin)):
    if db.query(models.Inbound).filter(models.Inbound.tag == payload.tag).first():
        raise HTTPException(400, "تگ این اینباند تکراری است")
    ib = models.Inbound(**payload.model_dump())
    db.add(ib)
    db.commit()
    db.refresh(ib)
    rebuild_and_restart(db)
    return ib


@router.put("/{inbound_id}", response_model=schemas.InboundOut)
def update_inbound(inbound_id: int, payload: schemas.InboundCreate, db: Session = Depends(get_db), _=Depends(get_current_admin)):
    ib = db.query(models.Inbound).get(inbound_id)
    if not ib:
        raise HTTPException(404, "اینباند یافت نشد")
    for k, v in payload.model_dump().items():
        setattr(ib, k, v)
    db.commit()
    db.refresh(ib)
    rebuild_and_restart(db)
    return ib


@router.delete("/{inbound_id}")
def delete_inbound(inbound_id: int, db: Session = Depends(get_db), _=Depends(get_current_admin)):
    ib = db.query(models.Inbound).get(inbound_id)
    if not ib:
        raise HTTPException(404, "اینباند یافت نشد")
    db.delete(ib)
    db.commit()
    rebuild_and_restart(db)
    return {"ok": True}
