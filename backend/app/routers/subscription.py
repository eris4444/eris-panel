from fastapi import APIRouter, Depends, HTTPException, Response
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.utils.subscription import build_subscription_body, build_links
from app import models

router = APIRouter(prefix="/sub", tags=["subscription"])


def _get_user_and_inbounds(token: str, db: Session):
    user = db.query(models.User).filter(models.User.sub_token == token).first()
    if not user:
        raise HTTPException(404, "not found")
    inbound_ids = [link.inbound_id for link in user.inbounds]
    inbounds = db.query(models.Inbound).filter(models.Inbound.id.in_(inbound_ids)).all()
    return user, inbounds


@router.get("/{token}")
def get_subscription(token: str, db: Session = Depends(get_db)):
    user, inbounds = _get_user_and_inbounds(token, db)
    body = build_subscription_body(user, inbounds)
    headers = {
        "content-disposition": f'attachment; filename="{user.username}"',
        "profile-title": f"base64:{user.username}",
        "subscription-userinfo": (
            f"upload=0; download={user.used_traffic_bytes}; "
            f"total={user.data_limit_bytes}; expire={int(user.expire_at.timestamp()) if user.expire_at else 0}"
        ),
    }
    return Response(content=body, media_type="text/plain", headers=headers)


@router.get("/{token}/info")
def sub_info(token: str, db: Session = Depends(get_db)):
    user, inbounds = _get_user_and_inbounds(token, db)
    return {
        "username": user.username,
        "status": user.status,
        "used_traffic_bytes": user.used_traffic_bytes,
        "data_limit_bytes": user.data_limit_bytes,
        "expire_at": user.expire_at,
        "links": build_links(user, inbounds),
    }
