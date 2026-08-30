import base64
import json
from urllib.parse import quote

from app.core.config import settings


def _b64(s: str) -> str:
    return base64.urlsafe_b64encode(s.encode()).decode().rstrip("=")


def build_links(user, inbounds) -> list[str]:
    """Build vless://, vmess://, trojan://, ss:// links for every inbound assigned to a user."""
    host = settings.PANEL_DOMAIN
    links = []

    for ib in inbounds:
        try:
            stream = json.loads(ib.raw_stream_settings or "{}")
        except json.JSONDecodeError:
            stream = {}
        net = stream.get("network", ib.network)
        tls = ib.security if ib.security in ("tls", "reality") else "none"
        remark = quote(f"Eris-{ib.remark or ib.tag}-{user.username}")

        params = {"type": net, "security": tls}
        if net == "ws":
            ws = stream.get("wsSettings", {})
            params["path"] = ws.get("path", "/")
            headers = ws.get("headers", {})
            if headers.get("Host"):
                params["host"] = headers["Host"]
        elif net == "grpc":
            grpc = stream.get("grpcSettings", {})
            params["serviceName"] = grpc.get("serviceName", "")
        if tls == "reality":
            reality = stream.get("realitySettings", {})
            params["pbk"] = reality.get("publicKey", "")
            params["sid"] = reality.get("shortId", "")
            params["sni"] = reality.get("serverNames", [host])[0] if reality.get("serverNames") else host
            params["fp"] = "chrome"
        elif tls == "tls":
            tls_settings = stream.get("tlsSettings", {})
            params["sni"] = tls_settings.get("serverName", host)

        qs = "&".join(f"{k}={quote(str(v))}" for k, v in params.items() if v)

        proto = ib.protocol.value if hasattr(ib.protocol, "value") else ib.protocol

        if proto == "vless":
            link = f"vless://{user.uuid}@{host}:{ib.listen_port}?{qs}#{remark}"
        elif proto == "trojan":
            link = f"trojan://{user.password}@{host}:{ib.listen_port}?{qs}#{remark}"
        elif proto == "vmess":
            vmess_obj = {
                "v": "2", "ps": f"Eris-{ib.remark or ib.tag}-{user.username}",
                "add": host, "port": str(ib.listen_port), "id": user.uuid,
                "aid": "0", "net": net, "type": "none",
                "host": params.get("host", ""), "path": params.get("path", ""),
                "tls": tls if tls != "none" else "",
                "sni": params.get("sni", ""),
            }
            link = f"vmess://{_b64(json.dumps(vmess_obj))}"
        elif proto == "shadowsocks":
            userinfo = _b64(f"chacha20-ietf-poly1305:{user.password}")
            link = f"ss://{userinfo}@{host}:{ib.listen_port}#{remark}"
        else:
            continue
        links.append(link)

    return links


def build_subscription_body(user, inbounds) -> str:
    links = build_links(user, inbounds)
    raw = "\n".join(links)
    return base64.b64encode(raw.encode()).decode()
