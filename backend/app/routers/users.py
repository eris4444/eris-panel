from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.xray_manager import rebuild_and_restart
from app.routers.deps import get_current_admin
from app import models, schemas

router = APIRouter(prefix="/api/users", tags=["users"])


def _to_out(user: models.User) -> schemas.UserOut:
    data = schemas.UserOut.model_validate(user)
    data.inbound_ids = [link.inbound_id for link in user.inbounds]
    return data


@router.get("", response_model=list[schemas.UserOut])
def list_users(db: Session = Depends(get_db), _=Depends(get_current_admin)):
    return [_to_out(u) for u in db.query(models.User).all()]


@router.get("/{user_id}", response_model=schemas.UserOut)
def get_user(user_id: int, db: Session = Depends(get_db), _=Depends(get_current_admin)):
    user = db.query(models.User).get(user_id)
    if not user:
        raise HTTPException(404, "کاربر یافت نشد")
    return _to_out(user)


@router.post("", response_model=schemas.UserOut)
def create_user(payload: schemas.UserCreate, db: Session = Depends(get_db), _=Depends(get_current_admin)):
    if db.query(models.User).filter(models.User.username == payload.username).first():
        raise HTTPException(400, "این نام کاربری قبلا ثبت شده است")
    user = models.User(
        username=payload.username,
        data_limit_bytes=payload.data_limit_bytes,
        expire_at=payload.expire_at,
        note=payload.note,
    )
    db.add(user)
    db.flush()
    for ib_id in payload.inbound_ids:
        db.add(models.UserInbound(user_id=user.id, inbound_id=ib_id))
    db.commit()
    db.refresh(user)
    rebuild_and_restart(db)
    return _to_out(user)


@router.put("/{user_id}", response_model=schemas.UserOut)
def update_user(user_id: int, payload: schemas.UserUpdate, db: Session = Depends(get_db), _=Depends(get_current_admin)):
    user = db.query(models.User).get(user_id)
    if not user:
        raise HTTPException(404, "کاربر یافت نشد")

    if payload.status is not None:
        user.status = payload.status
    if payload.data_limit_bytes is not None:
        user.data_limit_bytes = payload.data_limit_bytes
    if payload.expire_at is not None:
        user.expire_at = payload.expire_at
    if payload.note is not None:
        user.note = payload.note
    if payload.inbound_ids is not None:
        db.query(models.UserInbound).filter(models.UserInbound.user_id == user.id).delete()
        for ib_id in payload.inbound_ids:
            db.add(models.UserInbound(user_id=user.id, inbound_id=ib_id))

    db.commit()
    db.refresh(user)
    rebuild_and_restart(db)
    return _to_out(user)


@router.delete("/{user_id}")
def delete_user(user_id: int, db: Session = Depends(get_db), _=Depends(get_current_admin)):
    user = db.query(models.User).get(user_id)
    if not user:
        raise HTTPException(404, "کاربر یافت نشد")
    db.delete(user)
    db.commit()
    rebuild_and_restart(db)
    return {"ok": True}


@router.post("/{user_id}/reset-traffic")
def reset_traffic(user_id: int, db: Session = Depends(get_db), _=Depends(get_current_admin)):
    user = db.query(models.User).get(user_id)
    if not user:
        raise HTTPException(404, "کاربر یافت نشد")
    user.used_traffic_bytes = 0
    user.status = models.UserStatus.active
    db.commit()
    rebuild_and_restart(db)
    return {"ok": True}


@router.post("/{user_id}/revoke-sub")
def revoke_sub(user_id: int, db: Session = Depends(get_db), _=Depends(get_current_admin)):
    import uuid
    user = db.query(models.User).get(user_id)
    if not user:
        raise HTTPException(404, "کاربر یافت نشد")
    user.sub_token = uuid.uuid4().hex
    db.commit()
    return {"sub_token": user.sub_token}
