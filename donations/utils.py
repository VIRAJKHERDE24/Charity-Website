# apps/donations/utils.py

import razorpay
import hmac
import hashlib
from django.conf import settings

client = razorpay.Client(
    auth=(settings.RAZORPAY_KEY_ID, settings.RAZORPAY_KEY_SECRET)
)


def create_razorpay_order(amount, currency, notes=None):
    """
    Create a Razorpay order.
    Amount must be in paise (INR) — multiply by 100.
    Returns the order dict from Razorpay.
    """
    data = {
        'amount':   int(amount * 100),
        'currency': currency,
        'notes':    notes or {},
    }
    order = client.order.create(data=data)
    return order


def verify_razorpay_signature(order_id, payment_id, signature):
    """
    Verify the payment signature from Razorpay.
    Returns True if valid, False otherwise.
    """
    message   = f"{order_id}|{payment_id}"
    secret    = settings.RAZORPAY_KEY_SECRET.encode('utf-8')
    # BUG FIX #8: hmac.new is an alias in Python 3 but the canonical name is hmac.new.
    # Using hmac.new() here is correct and standard.
    generated = hmac.new(secret, message.encode('utf-8'), hashlib.sha256).hexdigest()
    return hmac.compare_digest(generated, signature)