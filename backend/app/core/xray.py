import json
import subprocess
import threading
import time
from typing import Optional

from app.core.config import settings


class XrayCore:
    """Controls a local Xray-core process: config generation, lifecycle, and stats queries."""

    def __init__(self):
        self.process: Optional[subprocess.Popen] = None
        self.started_at: Optional[float] = None
        self._lock = threading.Lock()
        self.logs: list[str] = []

    # ---------- config ----------
    def _build_outbounds(self, custom_outbounds) -> list[dict]:
        """custom_outbounds: list[Outbound ORM] (already filtered to enabled).
        The outbound marked is_default is placed first, since Xray routes any
        traffic that matches no routing rule to the first outbound in the
        list. If none is marked default, a plain freedom outbound is used.
        """
        default_entry = None
        other_entries = []
        for ob in custom_outbounds:
            try:
                ob_settings = json.loads(ob.raw_settings or "{}")
            except json.JSONDecodeError:
                ob_settings = {}
            try:
                ob_stream = json.loads(ob.raw_stream_settings or "{}")
            except json.JSONDecodeError:
                ob_stream = {}
            entry = {"protocol": ob.protocol, "tag": ob.tag, "settings": ob_settings}
            if ob_stream:
                entry["streamSettings"] = ob_stream
            if ob.is_default:
                default_entry = entry
            else:
                other_entries.append(entry)

        result = [default_entry] if default_entry else [{"protocol": "freedom", "tag": "direct"}]
        result.extend(other_entries)
        result.append({"protocol": "blackhole", "tag": "blocked"})
        return result

    def build_config(self, inbounds, users_by_inbound, custom_outbounds=None) -> dict:
        """inbounds: list[Inbound ORM], users_by_inbound: {inbound_id: [User ORM]},
        custom_outbounds: list[Outbound ORM]"""
        config = {
            "log": {"loglevel": "warning"},
            "api": {
                "tag": "api",
                "services": ["StatsService", "HandlerService"],
            },
            "stats": {},
            "policy": {
                "levels": {"0": {"statsUserUplink": True, "statsUserDownlink": True}},
                "system": {"statsInboundUplink": True, "statsInboundDownlink": True},
            },
            "inbounds": [],
            "outbounds": self._build_outbounds(custom_outbounds or []),
            "routing": {
                "rules": [
                    {"type": "field", "inboundTag": ["api"], "outboundTag": "api"},
                ]
            },
        }

        valid_outbound_tags = {ob["tag"] for ob in config["outbounds"]}

        # API inbound (loopback only) for stats querying via `xray api`
        config["inbounds"].append({
            "tag": "api",
            "listen": settings.XRAY_API_HOST,
            "port": settings.XRAY_API_PORT,
            "protocol": "dokodemo-door",
            "settings": {"address": settings.XRAY_API_HOST},
        })

        for ib in inbounds:
            if not ib.enabled:
                continue
            clients = []
            for u in users_by_inbound.get(ib.id, []):
                if ib.protocol == "vless":
                    clients.append({"id": u.uuid, "email": u.username, "flow": ""})
                elif ib.protocol == "vmess":
                    clients.append({"id": u.uuid, "email": u.username})
                elif ib.protocol == "trojan":
                    clients.append({"password": u.password, "email": u.username})
                elif ib.protocol == "shadowsocks":
                    clients.append({"password": u.password, "email": u.username, "method": "chacha20-ietf-poly1305"})

            settings_block = {}
            if ib.protocol in ("vless", "vmess"):
                settings_block = {"clients": clients, "decryption": "none"}
            elif ib.protocol == "trojan":
                settings_block = {"clients": clients}
            elif ib.protocol == "shadowsocks":
                settings_block = {"clients": clients, "network": "tcp,udp"}

            try:
                stream_settings = json.loads(ib.raw_stream_settings or "{}")
            except json.JSONDecodeError:
                stream_settings = {}
            if not stream_settings:
                stream_settings = {"network": ib.network}

            config["inbounds"].append({
                "tag": ib.tag,
                "listen": "0.0.0.0",
                "port": ib.listen_port,
                "protocol": ib.protocol.value if hasattr(ib.protocol, "value") else ib.protocol,
                "settings": settings_block,
                "streamSettings": stream_settings,
                "sniffing": {"enabled": True, "destOverride": ["http", "tls"]},
            })

            if getattr(ib, "outbound_tag", None) and ib.outbound_tag in valid_outbound_tags:
                config["routing"]["rules"].append({
                    "type": "field",
                    "inboundTag": [ib.tag],
                    "outboundTag": ib.outbound_tag,
                })

        return config

    def write_config(self, config: dict):
        with open(settings.XRAY_CONFIG_PATH, "w", encoding="utf-8") as f:
            json.dump(config, f, indent=2)

    # ---------- lifecycle ----------
    def start(self):
        with self._lock:
            if self.process and self.process.poll() is None:
                return
            try:
                self.process = subprocess.Popen(
                    [settings.XRAY_EXECUTABLE_PATH, "run", "-c", settings.XRAY_CONFIG_PATH],
                    cwd=settings.XRAY_ASSETS_PATH,
                    stdout=subprocess.PIPE,
                    stderr=subprocess.STDOUT,
                    text=True,
                    bufsize=1,
                )
            except OSError as e:
                self.process = None
                self.logs.append(f"[Eris Panel] Xray binary not found or failed to start: {e}")
                return
            self.started_at = time.time()
            threading.Thread(target=self._pump_logs, daemon=True).start()

    def _pump_logs(self):
        if not self.process or not self.process.stdout:
            return
        for line in self.process.stdout:
            self.logs.append(line.rstrip())
            if len(self.logs) > 500:
                self.logs.pop(0)

    def stop(self):
        with self._lock:
            if self.process and self.process.poll() is None:
                self.process.terminate()
                try:
                    self.process.wait(timeout=5)
                except subprocess.TimeoutExpired:
                    self.process.kill()
            self.process = None
            self.started_at = None

    def restart(self, config: dict):
        self.write_config(config)
        self.stop()
        self.start()

    @property
    def is_running(self) -> bool:
        return bool(self.process and self.process.poll() is None)

    @property
    def uptime(self) -> int:
        if not self.started_at:
            return 0
        return int(time.time() - self.started_at)

    # ---------- stats ----------
    def query_user_traffic(self) -> dict:
        """Returns {email: {"uplink": x, "downlink": y}} using `xray api statsquery`."""
        if not self.is_running:
            return {}
        try:
            result = subprocess.run(
                [
                    settings.XRAY_EXECUTABLE_PATH, "api", "statsquery",
                    "--server", f"{settings.XRAY_API_HOST}:{settings.XRAY_API_PORT}",
                    "-pattern", "user>>>",
                ],
                capture_output=True, text=True, timeout=5,
            )
            data = json.loads(result.stdout or "{}")
        except Exception:
            return {}

        out: dict[str, dict] = {}
        for stat in data.get("stat", []):
            # name format: user>>>email>>>traffic>>>uplink
            parts = stat["name"].split(">>>")
            if len(parts) != 4:
                continue
            _, email, _, direction = parts
            out.setdefault(email, {"uplink": 0, "downlink": 0})
            out[email][direction] = int(stat["value"])
        return out


xray_core = XrayCore()
