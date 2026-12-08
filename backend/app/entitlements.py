"""Free vs Pro: usage limits for free users and Pro status from store purchases.

Limits are configurable with env vars, e.g. FREE_CHAT_LIMIT=5.
Purchases are verified by RevenueCat (Google Play + App Store), which calls our webhook.
"""

import os
from dataclasses import dataclass
from datetime import date, datetime, time, timedelta, timezone
from zoneinfo import ZoneInfo

from fastapi import HTTPException
from sqlalchemy import select
from sqlalchemy.orm import Session

from .models import Subscription, UsageCounter, User

APP_TZ = ZoneInfo(os.getenv("APP_TZ", "Asia/Kolkata"))


@dataclass(frozen=True)
class Limit:
    kind: str
    limit: int
    period: str  # "day" or "week"


LIMITS = {
    "chat": Limit("chat", int(os.getenv("FREE_CHAT_LIMIT", "5")), "day"),
    "plan": Limit("plan", int(os.getenv("FREE_PLAN_LIMIT", "1")), "week"),
    "meal_scan": Limit("meal_scan", int(os.getenv("FREE_MEAL_SCAN_LIMIT", "2")), "day"),
}
FREE_HISTORY_DAYS = int(os.getenv("FREE_HISTORY_DAYS", "30"))


def period_window(period: str, now: datetime | None = None) -> tuple[date, datetime]:
    """Returns (period start date, reset time in UTC) in the app's local time zone."""
    local = (now or datetime.now(timezone.utc)).astimezone(APP_TZ)
    start = local.date() if period == "day" else local.date() - timedelta(days=local.weekday())
    end = start + timedelta(days=1 if period == "day" else 7)
    return start, datetime.combine(end, time.min, APP_TZ).astimezone(timezone.utc)


def is_pro(db: Session, user_id: int, now: datetime | None = None) -> bool:
    sub = db.scalar(select(Subscription).where(Subscription.user_id == user_id))
    if not sub or not sub.expires_at:
        return False
    expires = sub.expires_at if sub.expires_at.tzinfo else sub.expires_at.replace(tzinfo=timezone.utc)
    return expires > (now or datetime.now(timezone.utc))


def _counter(db: Session, user_id: int, kind: str, start: date) -> UsageCounter | None:
    return db.scalar(select(UsageCounter).where(
        UsageCounter.user_id == user_id, UsageCounter.kind == kind, UsageCounter.period_start == start))


def usage(db: Session, user_id: int) -> dict:
    out = {}
    for kind, lim in LIMITS.items():
        start, resets = period_window(lim.period)
        row = _counter(db, user_id, kind, start)
        out[kind] = {"used": row.count if row else 0, "limit": lim.limit, "period": lim.period, "resets_at": resets.isoformat()}
    return out


def consume(db: Session, user_id: int, kind: str) -> None:
    """Counts one use; raises HTTP 402 when a free user is over the limit. Pro users are never limited."""
    if is_pro(db, user_id):
        return
    lim = LIMITS[kind]
    start, resets = period_window(lim.period)
    row = _counter(db, user_id, kind, start)
    used = row.count if row else 0
    if used >= lim.limit:
        raise HTTPException(status_code=402, detail={
            "code": "limit_reached", "kind": kind, "limit": lim.limit, "period": lim.period,
            "resets_at": resets.isoformat(),
            "message": f"You've used all {lim.limit} free {kind.replace('_', ' ')}s this {lim.period}. Upgrade to FitGPT Pro for unlimited access.",
        })
    if row:
        row.count += 1
    else:
        db.add(UsageCounter(user_id=user_id, kind=kind, period_start=start, count=1))
    db.commit()


# RevenueCat webhook event types that grant or extend Pro
GRANT_EVENTS = {"INITIAL_PURCHASE", "RENEWAL", "PRODUCT_CHANGE", "UNCANCELLATION", "NON_RENEWING_PURCHASE", "SUBSCRIPTION_EXTENDED", "TEMPORARY_ENTITLEMENT_GRANT"}
REVOKE_EVENTS = {"EXPIRATION"}


def apply_store_event(db: Session, event: dict) -> str:
    """Updates a user's subscription from a RevenueCat event. Returns what happened."""
    etype = event.get("type", "")
    try:
        user_id = int(str(event.get("app_user_id", "")))
    except ValueError:
        return "ignored: unknown app_user_id"
    if db.get(User, user_id) is None:
        return "ignored: no such user"
    sub = db.scalar(select(Subscription).where(Subscription.user_id == user_id))
    if sub is None:
        sub = Subscription(user_id=user_id)
        db.add(sub)
    sub.product_id = event.get("product_id") or sub.product_id
    sub.store = event.get("store") or sub.store
    exp_ms = event.get("expiration_at_ms")
    if etype in GRANT_EVENTS and exp_ms:
        sub.expires_at = datetime.fromtimestamp(int(exp_ms) / 1000, tz=timezone.utc)
        sub.status = "active"
    elif etype in REVOKE_EVENTS:
        sub.expires_at = datetime.now(timezone.utc)
        sub.status = "expired"
    elif etype == "CANCELLATION":
        sub.status = "cancelled"  # stays Pro until expires_at
    elif etype == "BILLING_ISSUE":
        sub.status = "billing_issue"
    else:
        db.rollback()
        return f"ignored: {etype}"
    sub.updated_at = datetime.now(timezone.utc)
    db.commit()
    return f"{etype} -> {sub.status}"
