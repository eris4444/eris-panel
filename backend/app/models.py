import enum
import uuid

from sqlalchemy import (
    Column, Integer, String, Boolean, DateTime, Enum, ForeignKey, BigInteger, Text, func
)
from sqlalchemy.orm import relationship

from app.core.database import Base


class ProtocolType(str, enum.Enum):
    vless = "vless"
    vmess = "vmess"
    trojan = "trojan"
    shadowsocks = "shadowsocks"


class UserStatus(str, enum.Enum):
    active = "active"
    disabled = "disabled"
    limited = "limited"
    expired = "expired"


class Admin(Base):
    __tablename__ = "admins"

    id = Column(Integer, primary_key=True, index=True)
    username = Column(String(64), unique=True, index=True, nullable=False)
    hashed_password = Column(String(255), nullable=False)
    is_sudo = Column(Boolean, default=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())


class Inbound(Base):
    __tablename__ = "inbounds"

    id = Column(Integer, primary_key=True, index=True)
    tag = Column(String(64), unique=True, nullable=False)
    protocol = Column(Enum(ProtocolType), nullable=False)
    listen_port = Column(Integer, nullable=False)
    network = Column(String(32), default="tcp")   # tcp, ws, grpc, http
    security = Column(String(32), default="none")  # none, tls, reality
    remark = Column(String(128), default="")
    raw_stream_settings = Column(Text, default="{}")
    outbound_tag = Column(String(64), nullable=True)  # routes this inbound's traffic to a specific outbound tag
    enabled = Column(Boolean, default=True)

    users = relationship("UserInbound", back_populates="inbound", cascade="all, delete-orphan")


class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    username = Column(String(64), unique=True, index=True, nullable=False)
    uuid = Column(String(64), unique=True, default=lambda: str(uuid.uuid4()))
    password = Column(String(64), default=lambda: uuid.uuid4().hex[:16])  # for trojan/ss
    status = Column(Enum(UserStatus), default=UserStatus.active)

    data_limit_bytes = Column(BigInteger, default=0)  # 0 = unlimited
    used_traffic_bytes = Column(BigInteger, default=0)
    expire_at = Column(DateTime(timezone=True), nullable=True)

    note = Column(String(255), default="")
    sub_token = Column(String(64), unique=True, default=lambda: uuid.uuid4().hex)

    created_at = Column(DateTime(timezone=True), server_default=func.now())
    online_at = Column(DateTime(timezone=True), nullable=True)

    inbounds = relationship("UserInbound", back_populates="user", cascade="all, delete-orphan")


class UserInbound(Base):
    __tablename__ = "user_inbounds"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"))
    inbound_id = Column(Integer, ForeignKey("inbounds.id"))

    user = relationship("User", back_populates="inbounds")
    inbound = relationship("Inbound", back_populates="users")


class TrafficLog(Base):
    __tablename__ = "traffic_logs"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"))
    uplink = Column(BigInteger, default=0)
    downlink = Column(BigInteger, default=0)
    recorded_at = Column(DateTime(timezone=True), server_default=func.now())


class Outbound(Base):
    __tablename__ = "outbounds"

    id = Column(Integer, primary_key=True, index=True)
    tag = Column(String(64), unique=True, nullable=False)
    protocol = Column(String(32), nullable=False)  # freedom, blackhole, socks, http, vmess, vless, trojan, wireguard...
    raw_settings = Column(Text, default="{}")
    raw_stream_settings = Column(Text, default="{}")
    is_default = Column(Boolean, default=False)  # placed first in outbounds[] -> receives unmatched routing
    enabled = Column(Boolean, default=True)
