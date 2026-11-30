import hmac
import hashlib
from typing import Dict, Any

class WebhookService:
    @staticmethod
    def verify_signature(payload_body: bytes, secret: str, signature_header: str) -> bool:
        if not signature_header or not secret:
            return False
        hash_object = hmac.new(secret.encode('utf-8'), msg=payload_body, digestmod=hashlib.sha256)
        expected_signature = "sha256=" + hash_object.hexdigest()
        return hmac.compare_digest(expected_signature, signature_header)
