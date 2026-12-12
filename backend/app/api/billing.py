from __future__ import annotations

import hashlib
import hmac
import json
import uuid
from datetime import datetime, timezone
from urllib.parse import quote

import httpx
from fastapi import APIRouter, Depends, Header, HTTPException, Request, status
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.core.deps import get_current_user, require_admin
from app.database.session import get_db
from app.models.entities import PaymentTransaction, User

router = APIRouter(prefix="/billing", tags=["INR Billing & Bank Settlement"])

PLANS_INR = {
    "free": {
        "tier": "free",
        "name": "Free",
        "monthly_inr": 0,
        "annual_inr": 0,
        "features": [
            "3 practice AI interviews / month",
            "Basic PDF/DOCX resume completeness check",
            "Standard post-interview score summary",
        ],
    },
    "pro": {
        "tier": "pro",
        "name": "Pro",
        "monthly_inr": 999,
        "annual_inr": 9999,
        "features": [
            "25 AI interview sessions / month",
            "Advanced resume & JD gap matching",
            "Technical, HR & Coding Studio modes",
            "Downloadable PDF evaluation scorecards",
        ],
    },
    "premium": {
        "tier": "premium",
        "name": "Premium",
        "monthly_inr": 2499,
        "annual_inr": 24999,
        "features": [
            "Unlimited photorealistic Tavus avatar interviews",
            "Multi-agent 4-person corporate panel interviews",
            "Full Live Coding Studio + AI complexity review",
            "Personal AI Career Coach & interview video replay",
        ],
    },
}


class CreateOrderRequest(BaseModel):
    plan_tier: str = Field(pattern="^(pro|premium)$")
    billing_cycle: str = Field(default="monthly", pattern="^(monthly|annual)$")


class VerifyPaymentRequest(BaseModel):
    razorpay_order_id: str
    razorpay_payment_id: str
    razorpay_signature: str


class SubmitUtrRequest(BaseModel):
    transaction_id: str
    utr_reference: str = Field(min_length=6, max_length=64)


def _plan_amount_inr(plan_tier: str, billing_cycle: str) -> int:
    plan = PLANS_INR[plan_tier]
    return plan["annual_inr"] if billing_cycle == "annual" else plan["monthly_inr"]


@router.get("/plans")
def get_billing_plans():
    settings = get_settings()
    razorpay_ready = bool(settings.RAZORPAY_KEY_ID.strip() and settings.RAZORPAY_KEY_SECRET.strip())
    direct_upi_ready = bool(settings.MERCHANT_UPI_ID.strip())
    return {
        "currency": "INR",
        "billing_enabled": settings.BILLING_ENABLED,
        "free_launch_mode": not settings.BILLING_ENABLED,
        "plans": list(PLANS_INR.values()),
        "razorpay_configured": razorpay_ready,
        "direct_upi_configured": direct_upi_ready,
        "merchant_name": settings.MERCHANT_NAME,
        "merchant_upi_id": settings.MERCHANT_UPI_ID if direct_upi_ready else None,
        "settlement_note": (
            "All features are currently 100% free of cost. Paid billing is disabled until enabled in .env."
            if not settings.BILLING_ENABLED
            else "Razorpay UPI/Card/Netbanking payments settle directly into your linked Indian bank account."
        ),
    }


@router.post("/create-order")
async def create_razorpay_order(
    payload: CreateOrderRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    settings = get_settings()
    if not settings.RAZORPAY_KEY_ID.strip() or not settings.RAZORPAY_KEY_SECRET.strip():
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=(
                "Razorpay is not configured yet. Add RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET in .env "
                "after linking your Indian bank account in Razorpay Dashboard."
            ),
        )

    amount_inr = _plan_amount_inr(payload.plan_tier, payload.billing_cycle)
    amount_paise = amount_inr * 100
    receipt = f"rcpt_{uuid.uuid4().hex[:12]}"

    order_payload = {
        "amount": amount_paise,
        "currency": "INR",
        "receipt": receipt,
        "notes": {
            "user_id": current_user.id,
            "plan_tier": payload.plan_tier,
            "billing_cycle": payload.billing_cycle,
        },
    }

    try:
        async with httpx.AsyncClient(timeout=15.0) as client:
            resp = await client.post(
                "https://api.razorpay.com/v1/orders",
                auth=(settings.RAZORPAY_KEY_ID, settings.RAZORPAY_KEY_SECRET),
                json=order_payload,
            )
            if resp.status_code >= 400:
                raise HTTPException(
                    status_code=502,
                    detail=f"Razorpay order creation failed ({resp.status_code}): {resp.text[:200]}",
                )
            order_data = resp.json()
    except httpx.HTTPError as exc:
        raise HTTPException(status_code=502, detail=f"Unable to reach Razorpay API: {exc}") from exc

    txn = PaymentTransaction(
        user_id=current_user.id,
        plan_tier=payload.plan_tier,
        billing_cycle=payload.billing_cycle,
        amount_inr=amount_inr,
        amount_paise=amount_paise,
        currency="INR",
        gateway="razorpay",
        razorpay_order_id=order_data["id"],
        status="created",
        receipt_number=receipt,
    )
    db.add(txn)
    db.commit()

    return {
        "order_id": order_data["id"],
        "amount_paise": amount_paise,
        "amount_inr": amount_inr,
        "currency": "INR",
        "key_id": settings.RAZORPAY_KEY_ID,
        "receipt_number": receipt,
        "merchant_name": settings.MERCHANT_NAME,
        "prefill": {
            "name": current_user.full_name,
            "email": current_user.email,
        },
    }


@router.post("/verify-payment")
def verify_razorpay_payment(
    payload: VerifyPaymentRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    settings = get_settings()
    if not settings.RAZORPAY_KEY_SECRET.strip():
        raise HTTPException(status_code=503, detail="Razorpay secret is not configured.")

    txn = (
        db.query(PaymentTransaction)
        .filter(
            PaymentTransaction.razorpay_order_id == payload.razorpay_order_id,
            PaymentTransaction.user_id == current_user.id,
        )
        .first()
    )
    if not txn:
        raise HTTPException(status_code=404, detail="Order transaction not found.")

    message = f"{payload.razorpay_order_id}|{payload.razorpay_payment_id}"
    expected_signature = hmac.new(
        settings.RAZORPAY_KEY_SECRET.encode("utf-8"),
        message.encode("utf-8"),
        hashlib.sha256,
    ).hexdigest()

    if not hmac.compare_digest(expected_signature, payload.razorpay_signature):
        txn.status = "failed"
        db.commit()
        raise HTTPException(status_code=400, detail="Invalid Razorpay payment signature.")

    txn.razorpay_payment_id = payload.razorpay_payment_id
    txn.status = "paid"
    txn.paid_at = datetime.now(timezone.utc)
    current_user.subscription_tier = txn.plan_tier
    db.commit()

    return {
        "status": "paid",
        "plan_tier": current_user.subscription_tier,
        "amount_inr": txn.amount_inr,
        "receipt_number": txn.receipt_number,
        "message": f"Payment verified! Upgraded to {txn.plan_tier.title()} plan.",
    }


@router.post("/webhook")
async def razorpay_webhook(
    request: Request,
    x_razorpay_signature: str = Header(default=""),
    db: Session = Depends(get_db),
):
    """Server-to-server Razorpay webhook for guaranteed asynchronous settlement updates."""
    settings = get_settings()
    if not settings.RAZORPAY_WEBHOOK_SECRET.strip():
        raise HTTPException(status_code=503, detail="RAZORPAY_WEBHOOK_SECRET is not configured.")

    raw_body = await request.body()
    expected = hmac.new(
        settings.RAZORPAY_WEBHOOK_SECRET.encode("utf-8"),
        raw_body,
        hashlib.sha256,
    ).hexdigest()

    if not x_razorpay_signature or not hmac.compare_digest(expected, x_razorpay_signature):
        raise HTTPException(status_code=400, detail="Invalid webhook signature.")

    event = json.loads(raw_body.decode("utf-8"))
    if event.get("event") in ("payment.captured", "order.paid"):
        entity = event.get("payload", {}).get("payment", {}).get("entity", {})
        order_id = entity.get("order_id")
        payment_id = entity.get("id")
        if order_id:
            txn = (
                db.query(PaymentTransaction)
                .filter(PaymentTransaction.razorpay_order_id == order_id)
                .first()
            )
            if txn and txn.status != "paid":
                txn.status = "paid"
                txn.razorpay_payment_id = payment_id
                txn.paid_at = datetime.now(timezone.utc)
                user = db.get(User, txn.user_id)
                if user:
                    user.subscription_tier = txn.plan_tier
                db.commit()

    return {"received": True}


@router.post("/direct-upi")
def create_direct_upi_intent(
    payload: CreateOrderRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Generate a direct INR UPI payment link (upi://pay) to the merchant's bank-linked VPA."""
    settings = get_settings()
    upi_id = settings.MERCHANT_UPI_ID.strip()
    if not upi_id:
        raise HTTPException(
            status_code=503,
            detail="MERCHANT_UPI_ID is not configured in .env for direct bank UPI links.",
        )

    amount_inr = _plan_amount_inr(payload.plan_tier, payload.billing_cycle)
    receipt = f"upi_{uuid.uuid4().hex[:10]}"
    note = f"InterviewX {payload.plan_tier.title()} ({receipt})"
    upi_uri = (
        f"upi://pay?pa={quote(upi_id)}&pn={quote(settings.MERCHANT_NAME)}"
        f"&am={amount_inr}&cu=INR&tn={quote(note)}"
    )

    txn = PaymentTransaction(
        user_id=current_user.id,
        plan_tier=payload.plan_tier,
        billing_cycle=payload.billing_cycle,
        amount_inr=amount_inr,
        amount_paise=amount_inr * 100,
        currency="INR",
        gateway="direct_upi",
        status="created",
        receipt_number=receipt,
    )
    db.add(txn)
    db.commit()
    db.refresh(txn)

    return {
        "transaction_id": txn.id,
        "upi_uri": upi_uri,
        "merchant_upi_id": upi_id,
        "merchant_name": settings.MERCHANT_NAME,
        "amount_inr": amount_inr,
        "receipt_number": receipt,
    }


@router.post("/submit-upi-utr")
def submit_upi_utr(
    payload: SubmitUtrRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    txn = (
        db.query(PaymentTransaction)
        .filter(
            PaymentTransaction.id == payload.transaction_id,
            PaymentTransaction.user_id == current_user.id,
        )
        .first()
    )
    if not txn:
        raise HTTPException(status_code=404, detail="UPI transaction not found.")
    txn.upi_utr = payload.utr_reference.strip()
    txn.status = "pending_verification"
    db.commit()
    return {
        "status": txn.status,
        "message": "UTR reference submitted. Once verified against your bank credit, your plan will activate.",
    }


@router.get("/history")
def billing_history(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    txns = (
        db.query(PaymentTransaction)
        .filter(PaymentTransaction.user_id == current_user.id)
        .order_by(PaymentTransaction.created_at.desc())
        .all()
    )
    return [
        {
            "id": t.id,
            "plan_tier": t.plan_tier,
            "billing_cycle": t.billing_cycle,
            "amount_inr": t.amount_inr,
            "currency": t.currency,
            "gateway": t.gateway,
            "status": t.status,
            "receipt_number": t.receipt_number,
            "razorpay_payment_id": t.razorpay_payment_id,
            "upi_utr": t.upi_utr,
            "created_at": t.created_at.isoformat(),
        }
        for t in txns
    ]


@router.get("/admin/transactions")
def admin_all_transactions(
    _: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    txns = db.query(PaymentTransaction).order_by(PaymentTransaction.created_at.desc()).all()
    total_inr_paid = sum(t.amount_inr for t in txns if t.status == "paid")
    return {
        "total_inr_collected": total_inr_paid,
        "transactions": [
            {
                "id": t.id,
                "user_id": t.user_id,
                "plan_tier": t.plan_tier,
                "amount_inr": t.amount_inr,
                "gateway": t.gateway,
                "status": t.status,
                "receipt_number": t.receipt_number,
                "upi_utr": t.upi_utr,
                "razorpay_payment_id": t.razorpay_payment_id,
                "created_at": t.created_at.isoformat(),
            }
            for t in txns
        ],
    }


@router.post("/admin/transactions/{transaction_id}/approve")
def admin_approve_upi_transaction(
    transaction_id: str,
    _: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    txn = db.get(PaymentTransaction, transaction_id)
    if not txn:
        raise HTTPException(status_code=404, detail="Transaction not found.")
    txn.status = "paid"
    txn.paid_at = datetime.now(timezone.utc)
    user = db.get(User, txn.user_id)
    if user:
        user.subscription_tier = txn.plan_tier
    db.commit()
    return {"message": "Transaction approved and user plan upgraded.", "status": "paid"}
