"""VE LORA API — production-minded backend foundation.

The client must never be the authority for membership, rewards, or balances.
This service owns those records and exposes authenticated API endpoints for the UI.
"""
from __future__ import annotations

from datetime import datetime, timedelta, timezone
from enum import Enum
from typing import Optional

from fastapi import Depends, FastAPI, HTTPException, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from jose import JWTError, jwt
from passlib.context import CryptContext
from pydantic import BaseModel, EmailStr, Field
from pydantic_settings import BaseSettings, SettingsConfigDict
from sqlalchemy import DateTime, ForeignKey, Integer, String, Text, UniqueConstraint, create_engine, select
from sqlalchemy.orm import DeclarativeBase, Mapped, Session, mapped_column, relationship, sessionmaker


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")
    secret_key: str = "development-only-change-me"
    database_url: str = "sqlite:///./velora.db"
    access_token_minutes: int = 1440
    cors_origins: str = "http://localhost:5500,http://127.0.0.1:5500"


settings = Settings()
engine = create_engine(settings.database_url, connect_args={"check_same_thread": False} if settings.database_url.startswith("sqlite") else {})
SessionLocal = sessionmaker(bind=engine, autoflush=False, autocommit=False)
passwords = CryptContext(schemes=["bcrypt"], deprecated="auto")
bearer = HTTPBearer()


class Base(DeclarativeBase):
    pass


class Plan(str, Enum):
    explorer = "explorer"
    premium = "premium"
    pro = "pro"


class User(Base):
    __tablename__ = "users"
    id: Mapped[int] = mapped_column(primary_key=True)
    email: Mapped[str] = mapped_column(String(320), unique=True, index=True)
    password_hash: Mapped[str] = mapped_column(String(255))
    display_name: Mapped[str] = mapped_column(String(80))
    bio: Mapped[str] = mapped_column(Text, default="")
    avatar_url: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    plan: Mapped[str] = mapped_column(String(20), default=Plan.explorer.value)
    xp: Mapped[int] = mapped_column(Integer, default=0)
    coins: Mapped[int] = mapped_column(Integer, default=0)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc))
    progress: Mapped[list["LessonProgress"]] = relationship(back_populates="user", cascade="all, delete-orphan")


class LessonProgress(Base):
    __tablename__ = "lesson_progress"
    __table_args__ = (UniqueConstraint("user_id", "lesson_id", name="uq_user_lesson"),)
    id: Mapped[int] = mapped_column(primary_key=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id"), index=True)
    lesson_id: Mapped[str] = mapped_column(String(120))
    completed_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc))
    user: Mapped[User] = relationship(back_populates="progress")


class RewardEvent(Base):
    __tablename__ = "reward_events"
    __table_args__ = (UniqueConstraint("user_id", "lesson_id", name="uq_user_reward"),)
    id: Mapped[int] = mapped_column(primary_key=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id"), index=True)
    lesson_id: Mapped[str] = mapped_column(String(120))
    xp: Mapped[int] = mapped_column(Integer)
    coins: Mapped[int] = mapped_column(Integer)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc))


class ChatMessage(Base):
    __tablename__ = "chat_messages"
    id: Mapped[int] = mapped_column(primary_key=True)
    conversation_id: Mapped[str] = mapped_column(String(120), index=True)
    sender_id: Mapped[int] = mapped_column(ForeignKey("users.id"), index=True)
    body: Mapped[str] = mapped_column(Text)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc))


class PaperAccount(Base):
    __tablename__ = "paper_accounts"
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id"), primary_key=True)
    cash_cents: Mapped[int] = mapped_column(Integer, default=5_000_000)  # $50,000.00


class PaperOrder(Base):
    __tablename__ = "paper_orders"
    id: Mapped[int] = mapped_column(primary_key=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id"), index=True)
    symbol: Mapped[str] = mapped_column(String(12))
    side: Mapped[str] = mapped_column(String(4))
    quantity_micros: Mapped[int] = mapped_column(Integer)
    price_cents: Mapped[int] = mapped_column(Integer)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc))


class RegisterIn(BaseModel):
    email: EmailStr
    password: str = Field(min_length=10, max_length=128)
    display_name: str = Field(min_length=2, max_length=80)


class LoginIn(BaseModel):
    email: EmailStr
    password: str


class ProfileIn(BaseModel):
    display_name: Optional[str] = Field(default=None, min_length=2, max_length=80)
    bio: Optional[str] = Field(default=None, max_length=500)
    avatar_url: Optional[str] = Field(default=None, max_length=2048)


class CompleteLessonIn(BaseModel):
    lesson_id: str = Field(pattern=r"^[a-z0-9-]+:[0-9]+$")


class MessageIn(BaseModel):
    body: str = Field(min_length=1, max_length=2000)


class PaperOrderIn(BaseModel):
    symbol: str = Field(pattern=r"^(BTC|ETH|SOL|BNB)$")
    side: str = Field(pattern=r"^(buy|sell)$")
    quantity: float = Field(gt=0, le=100000)
    price: float = Field(gt=0)


# These IDs mirror the frontend's `level-id:index` convention. Expand this catalog
# as content is authored; only this server catalog can award rewards.
LESSON_CATALOG: dict[str, tuple[int, int, Plan]] = {
    "crypto-basics:0": (100, 30, Plan.explorer),
    "crypto-basics:1": (100, 30, Plan.explorer),
    "crypto-basics:2": (100, 30, Plan.explorer),
    "crypto-basics:3": (100, 30, Plan.explorer),
    "bitcoin-academy:0": (50, 12, Plan.explorer),
    "bitcoin-academy:1": (50, 12, Plan.explorer),
    "bitcoin-academy:2": (75, 20, Plan.premium),
    "bitcoin-academy:7": (100, 30, Plan.pro),
}
PLAN_RANK = {Plan.explorer: 0, Plan.premium: 1, Plan.pro: 2}


def db_session():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


def token_for(user: User) -> str:
    expires = datetime.now(timezone.utc) + timedelta(minutes=settings.access_token_minutes)
    return jwt.encode({"sub": str(user.id), "exp": expires}, settings.secret_key, algorithm="HS256")


def current_user(credentials: HTTPAuthorizationCredentials = Depends(bearer), db: Session = Depends(db_session)) -> User:
    try:
        payload = jwt.decode(credentials.credentials, settings.secret_key, algorithms=["HS256"])
        user_id = int(payload.get("sub", ""))
    except (JWTError, ValueError):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid or expired session")
    user = db.get(User, user_id)
    if not user:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Account not found")
    return user


def public_user(user: User) -> dict:
    return {"id": user.id, "email": user.email, "display_name": user.display_name, "bio": user.bio, "avatar_url": user.avatar_url, "plan": user.plan, "xp": user.xp, "coins": user.coins}


app = FastAPI(title="VE LORA API", version="1.0.0")
app.add_middleware(CORSMiddleware, allow_origins=[x.strip() for x in settings.cors_origins.split(",")], allow_credentials=True, allow_methods=["*"], allow_headers=["*"])


@app.on_event("startup")
def create_tables():
    Base.metadata.create_all(engine)


@app.get("/health")
def health():
    return {"status": "ok", "service": "velora-api"}


@app.post("/auth/register", status_code=201)
def register(body: RegisterIn, db: Session = Depends(db_session)):
    if db.scalar(select(User).where(User.email == body.email.lower())):
        raise HTTPException(409, "An account already exists for this email")
    user = User(email=body.email.lower(), password_hash=passwords.hash(body.password), display_name=body.display_name)
    db.add(user); db.flush(); db.add(PaperAccount(user_id=user.id)); db.commit(); db.refresh(user)
    return {"access_token": token_for(user), "token_type": "bearer", "user": public_user(user)}


@app.post("/auth/login")
def login(body: LoginIn, db: Session = Depends(db_session)):
    user = db.scalar(select(User).where(User.email == body.email.lower()))
    if not user or not passwords.verify(body.password, user.password_hash):
        raise HTTPException(status_code=401, detail="Incorrect email or password")
    return {"access_token": token_for(user), "token_type": "bearer", "user": public_user(user)}


@app.get("/me")
def me(user: User = Depends(current_user)):
    return public_user(user)


@app.patch("/me")
def update_profile(body: ProfileIn, user: User = Depends(current_user), db: Session = Depends(db_session)):
    for key, value in body.model_dump(exclude_none=True).items(): setattr(user, key, value)
    db.commit(); db.refresh(user)
    return public_user(user)


@app.get("/academy/progress")
def academy_progress(user: User = Depends(current_user), db: Session = Depends(db_session)):
    return {"completed": [x.lesson_id for x in db.scalars(select(LessonProgress).where(LessonProgress.user_id == user.id)).all()], "xp": user.xp, "coins": user.coins}


@app.post("/academy/complete")
def complete_lesson(body: CompleteLessonIn, user: User = Depends(current_user), db: Session = Depends(db_session)):
    reward = LESSON_CATALOG.get(body.lesson_id)
    if not reward: raise HTTPException(404, "Lesson is not published in the reward catalog")
    xp, coins, needed_plan = reward
    if PLAN_RANK[Plan(user.plan)] < PLAN_RANK[needed_plan]: raise HTTPException(403, "This lesson requires a higher membership")
    if db.scalar(select(RewardEvent).where(RewardEvent.user_id == user.id, RewardEvent.lesson_id == body.lesson_id)):
        raise HTTPException(409, "This lesson has already been rewarded")
    user.xp += xp; user.coins += coins
    db.add(LessonProgress(user_id=user.id, lesson_id=body.lesson_id)); db.add(RewardEvent(user_id=user.id, lesson_id=body.lesson_id, xp=xp, coins=coins)); db.commit()
    return {"lesson_id": body.lesson_id, "earned_xp": xp, "earned_coins": coins, "total_xp": user.xp, "total_coins": user.coins}


@app.get("/community/{conversation_id}/messages")
def list_messages(conversation_id: str, user: User = Depends(current_user), db: Session = Depends(db_session)):
    rows = db.scalars(select(ChatMessage).where(ChatMessage.conversation_id == conversation_id).order_by(ChatMessage.created_at.desc()).limit(100)).all()
    return [{"id": x.id, "sender_id": x.sender_id, "body": x.body, "created_at": x.created_at} for x in reversed(rows)]


@app.post("/community/{conversation_id}/messages", status_code=201)
def send_message(conversation_id: str, body: MessageIn, user: User = Depends(current_user), db: Session = Depends(db_session)):
    message = ChatMessage(conversation_id=conversation_id, sender_id=user.id, body=body.body.strip()); db.add(message); db.commit(); db.refresh(message)
    return {"id": message.id, "sender_id": user.id, "body": message.body, "created_at": message.created_at}


@app.get("/paper/account")
def paper_account(user: User = Depends(current_user), db: Session = Depends(db_session)):
    account = db.get(PaperAccount, user.id) or PaperAccount(user_id=user.id)
    if not db.get(PaperAccount, user.id): db.add(account); db.commit()
    return {"cash": account.cash_cents / 100, "starting_balance": 50000}


@app.post("/paper/orders", status_code=201)
def place_paper_order(body: PaperOrderIn, user: User = Depends(current_user), db: Session = Depends(db_session)):
    if PLAN_RANK[Plan(user.plan)] < PLAN_RANK[Plan.premium]: raise HTTPException(403, "Paper trading is a VIP feature")
    account = db.get(PaperAccount, user.id); total_cents = round(body.quantity * body.price * 100)
    if body.side == "buy" and account.cash_cents < total_cents: raise HTTPException(400, "Insufficient simulated cash")
    account.cash_cents += -total_cents if body.side == "buy" else total_cents
    order = PaperOrder(user_id=user.id, symbol=body.symbol, side=body.side, quantity_micros=round(body.quantity * 1_000_000), price_cents=round(body.price * 100))
    db.add(order); db.commit(); db.refresh(order)
    return {"id": order.id, "symbol": order.symbol, "side": order.side, "cash": account.cash_cents / 100}
