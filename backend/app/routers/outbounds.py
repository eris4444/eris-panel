from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.xray_manager import rebuild_and_restart
from app.routers.deps import get_current_admin
from app import models, schemas

router = APIRouter(prefix="/api/outbounds", tags=["outbounds"])


@router.get("", response_model=list[schemas.OutboundOut])
def list_outbounds(db: Session = Depends(get_db), _=Depends(get_current_admin)):
    return db.query(models.Outbound).all()


@router.post("", response_model=schemas.OutboundOut)
def create_outbound(payload: schemas.OutboundCreate, db: Session = Depends(get_db), _=Depends(get_current_admin)):
    if db.query(models.Outbound).filter(models.Outbound.tag == payload.tag).first():
        raise HTTPException(400, "تگ این اوت‌باند تکراری است")
    if payload.is_default:
        db.query(models.Outbound).update({models.Outbound.is_default: False})
    ob = models.Outbound(**payload.model_dump())
    db.add(ob)
    db.commit()
    db.refresh(ob)
    rebuild_and_restart(db)
    return ob


@router.put("/{outbound_id}", response_model=schemas.OutboundOut)
def update_outbound(outbound_id: int, payload: schemas.OutboundCreate, db: Session = Depends(get_db), _=Depends(get_current_admin)):
    ob = db.query(models.Outbound).get(outbound_id)
    if not ob:
        raise HTTPException(404, "اوت‌باند یافت نشد")
    if payload.is_default:
        db.query(models.Outbound).filter(models.Outbound.id != outbound_id).update({models.Outbound.is_default: False})
    for k, v in payload.model_dump().items():
        setattr(ob, k, v)
    db.commit()
    db.refresh(ob)
    rebuild_and_restart(db)
    return ob


@router.delete("/{outbound_id}")
def delete_outbound(outbound_id: int, db: Session = Depends(get_db), _=Depends(get_current_admin)):
    ob = db.query(models.Outbound).get(outbound_id)
    if not ob:
        raise HTTPException(404, "اوت‌باند یافت نشد")
    db.query(models.Inbound).filter(models.Inbound.outbound_tag == ob.tag).update({models.Inbound.outbound_tag: None})
    db.delete(ob)
    db.commit()
    rebuild_and_restart(db)
    return {"ok": True}
