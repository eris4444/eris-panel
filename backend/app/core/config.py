import os
import secrets
import sys
from pathlib import Path
from pydantic_settings import BaseSettings

BASE_DIR = Path(__file__).resolve().parent.parent.parent

_default_xray_bin = "xray.exe" if sys.platform.startswith("win") else "xray"


class Settings(BaseSettings):
    APP_NAME: str = "Eris Panel"
    SECRET_KEY: str = os.getenv("ERIS_SECRET_KEY", secrets.token_hex(32))
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60 * 24
    ALGORITHM: str = "HS256"

    DATABASE_URL: str = f"sqlite:///{BASE_DIR / 'eris.db'}"

    # Xray-core
    XRAY_EXECUTABLE_PATH: str = os.getenv("XRAY_EXECUTABLE_PATH", str(BASE_DIR.parent / "xray" / _default_xray_bin))
    XRAY_ASSETS_PATH: str = os.getenv("XRAY_ASSETS_PATH", str(BASE_DIR.parent / "xray"))
    XRAY_CONFIG_PATH: str = str(BASE_DIR / "xray_config.json")
    XRAY_API_HOST: str = "127.0.0.1"
    XRAY_API_PORT: int = 10085

    # Panel-facing
    PANEL_DOMAIN: str = os.getenv("ERIS_DOMAIN", "example.com")

    class Config:
        env_prefix = "ERIS_"


settings = Settings()
