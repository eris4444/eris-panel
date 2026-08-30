from collections import defaultdict

from sqlalchemy.orm import Session

from app import models
from app.core.xray import xray_core


def rebuild_and_restart(db: Session):
    inbounds = db.query(models.Inbound).filter(models.Inbound.enabled == True).all()  # noqa: E712
    users_by_inbound = defaultdict(list)

    active_users = db.query(models.User).filter(models.User.status == models.UserStatus.active).all()
    active_ids = {u.id for u in active_users}

    links = db.query(models.UserInbound).all()
    for link in links:
        if link.user_id in active_ids:
            user = next(u for u in active_users if u.id == link.user_id)
            users_by_inbound[link.inbound_id].append(user)

    custom_outbounds = db.query(models.Outbound).filter(models.Outbound.enabled == True).all()  # noqa: E712

    config = xray_core.build_config(inbounds, users_by_inbound, custom_outbounds)
    xray_core.restart(config)
