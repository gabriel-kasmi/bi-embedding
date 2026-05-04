from contextlib import asynccontextmanager
from fastapi import FastAPI, Depends
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse
from sqlalchemy.ext.asyncio import AsyncSession, create_async_engine
from sqlalchemy.orm import sessionmaker
from fastapi_users import schemas, FastAPIUsers
from fastapi_users.db import SQLAlchemyUserDatabase, SQLAlchemyBaseUserTableUUID
from fastapi_users.manager import BaseUserManager
from sqlalchemy.orm import DeclarativeBase
from fastapi_users.authentication import AuthenticationBackend, CookieTransport, JWTStrategy
from metabase import router as metabase_router
import os
import uuid

DATABASE_URL = os.getenv("DATABASE_URL")
SECRET = os.getenv("SECRET_KEY")
CORS_ORIGINS = [origin.strip() for origin in os.getenv("CORS_ORIGIN", "").split(",") if origin.strip()]

engine = create_async_engine(DATABASE_URL)
async_session = sessionmaker(engine, class_=AsyncSession, expire_on_commit=False)


class UserRead(schemas.BaseUser[uuid.UUID]):
    pass


class UserCreate(schemas.BaseUserCreate):
    pass


class UserUpdate(schemas.BaseUserUpdate):
    pass


class Base(DeclarativeBase):
    pass


class User(SQLAlchemyBaseUserTableUUID, Base):
    __tablename__ = "users"


async def get_user_session() -> AsyncSession:
    async with async_session() as session:
        yield session


async def get_user_db(session: AsyncSession = Depends(get_user_session)):
    yield SQLAlchemyUserDatabase(session, User)


class UserManager(BaseUserManager[User, uuid.UUID]):
    user_db_model = User
    reset_password_token_secret = SECRET
    verification_token_secret = SECRET

    async def create(self, user_create, *args, **kwargs):
        kwargs.pop("safe", None)
        return await super().create(user_create, *args, **kwargs)

    async def authenticate(self, credentials, *args, **kwargs):
        return await super().authenticate(credentials, *args, **kwargs)

    async def get(self, user_id):
        return await super().get(user_id)

    async def get_by_email(self, user_email):
        return await super().get_by_email(user_email)

    async def get_by_oauth_account(self, oauth, account_id):
        return await super().get_by_oauth_account(oauth, account_id)

    async def get_by_token(self, token):
        return await super().get_by_token(token)

    async def on_after_register(self, user, request=None):
        pass

    async def on_after_forgot_password(self, user, token, request=None):
        pass

    async def on_after_request_verify(self, user, token, request=None):
        pass

    def parse_id(self, value: str) -> uuid.UUID:
        return uuid.UUID(value)


async def get_user_manager(user_db: SQLAlchemyUserDatabase = Depends(get_user_db)):
    yield UserManager(user_db)


cookie_transport = CookieTransport(
    cookie_name="bi_embedding_auth",
    cookie_max_age=3600,
    cookie_httponly=True,
    cookie_secure=False,
    cookie_samesite="lax",
)


def get_jwt_strategy() -> JWTStrategy:
    return JWTStrategy(secret=SECRET, lifetime_seconds=3600)


auth_backend = AuthenticationBackend(
    name="cookie",
    transport=cookie_transport,
    get_strategy=get_jwt_strategy,
)

fastapi_users = FastAPIUsers[User, uuid.UUID](get_user_manager, [auth_backend])

current_user = fastapi_users.current_user(active=True)


@asynccontextmanager
async def lifespan(app: FastAPI):
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)
    yield


app = FastAPI(title="BI Embedding", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(fastapi_users.get_auth_router(auth_backend), prefix="/auth/jwt", tags=["auth"])
app.include_router(fastapi_users.get_register_router(UserRead, UserCreate), prefix="/auth", tags=["auth"])
app.include_router(fastapi_users.get_users_router(UserRead, UserUpdate), prefix="/users", tags=["users"])
app.include_router(metabase_router, prefix="/metabase", tags=["metabase"])


@app.get("/auth/me")
async def me(user: User = Depends(current_user)):
    return {
        "id": str(user.id),
        "email": user.email,
        "is_active": user.is_active,
        "is_superuser": user.is_superuser,
    }


BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FRONTEND_DIST = os.getenv("FRONTEND_DIST", os.path.join(BASE_DIR, "frontend", "dist"))

app.mount("/assets", StaticFiles(directory=f"{FRONTEND_DIST}/assets"), name="assets")


@app.get("/{path:path}")
async def serve_frontend(path: str):
    file_path = os.path.join(FRONTEND_DIST, path)
    if path and os.path.isfile(file_path):
        return FileResponse(file_path)
    return FileResponse(os.path.join(FRONTEND_DIST, "index.html"))
