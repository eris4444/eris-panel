from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.core.database import Base, engine, SessionLocal
from app.core.migrations import run_migrations
from app.core.security import hash_password
from app.core.scheduler import start_scheduler
from app.core.xray_manager import rebuild_and_restart
from app import models
from app.routers import auth, users, inbounds, outbounds, system, subscription


def bootstrap_admin():
    db = SessionLocal()
    try:
        if not db.query(models.Admin).first():
            admin = models.Admin(
                username="admin",
                hashed_password=hash_password("admin"),
                is_sudo=True,
            )
            db.add(admin)
            db.commit()
            print("[Eris Panel] Default admin created -> username: admin / password: admin (CHANGE THIS)")
    finally:
        db.close()


@asynccontextmanager
async def lifespan(app: FastAPI):
    Base.metadata.create_all(bind=engine)
    run_migrations(engine)
    bootstrap_admin()
    db = SessionLocal()
    try:
        rebuild_and_restart(db)
    except Exception as e:
        print(f"[Eris Panel] Xray did not start automatically: {e}")
    finally:
        db.close()
    start_scheduler()
    yield


app = FastAPI(title="Eris Panel", version="1.0.0", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth.router)
app.include_router(users.router)
app.include_router(inbounds.router)
app.include_router(outbounds.router)
app.include_router(system.router)
app.include_router(subscription.router)


@app.get("/api/health")
def health():
    return {"status": "ok", "app": "Eris Panel"}
