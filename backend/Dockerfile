FROM python:3.12-slim

ARG XRAY_VERSION=v25.6.8
ARG TARGETARCH=amd64

RUN apt-get update && apt-get install -y --no-install-recommends curl unzip ca-certificates \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /app/backend
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

COPY . .

RUN set -eux; \
    case "$TARGETARCH" in \
        amd64) XRAY_ASSET=Xray-linux-64.zip ;; \
        arm64) XRAY_ASSET=Xray-linux-arm64-v8a.zip ;; \
        *) echo "unsupported arch $TARGETARCH" && exit 1 ;; \
    esac; \
    mkdir -p /app/xray; \
    curl -fsSL -o /tmp/xray.zip "https://github.com/XTLS/Xray-core/releases/download/${XRAY_VERSION}/${XRAY_ASSET}"; \
    unzip -o /tmp/xray.zip -d /app/xray; \
    chmod +x /app/xray/xray; \
    rm -f /tmp/xray.zip

ENV XRAY_EXECUTABLE_PATH=/app/xray/xray
ENV XRAY_ASSETS_PATH=/app/xray

EXPOSE 8000
CMD ["python", "-m", "uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000"]
