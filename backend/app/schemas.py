from datetime import datetime
from typing import Optional, List

from pydantic import BaseModel, ConfigDict


# ---------- Auth ----------
class LoginRequest(BaseModel):
    username: str
    password: str


class Token(BaseModel):
    access_token: str
    token_type: str = "bearer"


# ---------- Inbound ----------
class InboundBase(BaseModel):
    tag: str
    protocol: str
    listen_port: int
    network: str = "tcp"
    security: str = "none"
    remark: str = ""
    raw_stream_settings: str = "{}"
    outbound_tag: Optional[str] = None
    enabled: bool = True


class InboundCreate(InboundBase):
    pass


class InboundOut(InboundBase):
    model_config = ConfigDict(from_attributes=True)
    id: int


# ---------- Outbound ----------
class OutboundBase(BaseModel):
    tag: str
    protocol: str
    raw_settings: str = "{}"
    raw_stream_settings: str = "{}"
    is_default: bool = False
    enabled: bool = True


class OutboundCreate(OutboundBase):
    pass


class OutboundOut(OutboundBase):
    model_config = ConfigDict(from_attributes=True)
    id: int


# ---------- User ----------
class UserBase(BaseModel):
    username: str
    data_limit_bytes: int = 0
    expire_at: Optional[datetime] = None
    note: str = ""


class UserCreate(UserBase):
    inbound_ids: List[int] = []


class UserUpdate(BaseModel):
    status: Optional[str] = None
    data_limit_bytes: Optional[int] = None
    expire_at: Optional[datetime] = None
    note: Optional[str] = None
    inbound_ids: Optional[List[int]] = None


class UserOut(UserBase):
    model_config = ConfigDict(from_attributes=True)
    id: int
    uuid: str
    password: str
    status: str
    used_traffic_bytes: int
    sub_token: str
    created_at: datetime
    online_at: Optional[datetime] = None
    inbound_ids: List[int] = []


# ---------- Dashboard ----------
class SystemStats(BaseModel):
    cpu_percent: float
    mem_percent: float
    mem_used: int
    mem_total: int
    xray_running: bool
    total_users: int
    active_users: int
    total_traffic: int
    uptime_seconds: int
