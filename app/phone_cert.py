"""An https certificate for the phone page, from Let's Encrypt, for a name on your own
domain (phone_host, e.g. atri.example.com) whose DNS is on Cloudflare.

iPhone Safari only lets a page use the microphone over https, and only trusts real
certificates. The name points at this computer's address on the home network (a
DNS-only record, so it works only on your Wi-Fi), and Let's Encrypt checks you own it
through a TXT record (DNS-01): nothing has to be reachable from the internet.

Needs a Cloudflare API token with Zone → DNS → Edit for that domain, in the file
phone_dns_token_file (first line). The token is read here and sent only to Cloudflare.
Asking for a certificate agrees to the Let's Encrypt Subscriber Agreement.
Certificates last 90 days; a new one is fetched when fewer than 30 are left."""
import base64
import datetime
import hashlib
import json
import os
import socket
import time

import requests
from cryptography import x509
from cryptography.hazmat.primitives import hashes, serialization
from cryptography.hazmat.primitives.asymmetric import ec
from cryptography.hazmat.primitives.asymmetric.utils import decode_dss_signature
from cryptography.x509.oid import NameOID

DIRECTORY = "https://acme-v02.api.letsencrypt.org/directory"
CF_API = "https://api.cloudflare.com/client/v4"
CERT_DIR = "data/phone_cert"
RENEW_DAYS = 30


def _b64(data):
    if isinstance(data, str):
        data = data.encode()
    return base64.urlsafe_b64encode(data).rstrip(b"=").decode()


def lan_ip(config=None):
    """This computer's address on the home network (no packet is sent)."""
    fixed = str((config or {}).get("phone_lan_ip") or "").strip()
    if fixed:
        return fixed
    s = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
    try:
        s.connect(("192.168.0.1", 9))
        return s.getsockname()[0]
    finally:
        s.close()


def paths():
    return os.path.join(CERT_DIR, "fullchain.pem"), os.path.join(CERT_DIR, "key.pem")


def days_left():
    cert_path, key_path = paths()
    if not (os.path.exists(cert_path) and os.path.exists(key_path)):
        return -1
    with open(cert_path, "rb") as f:
        cert = x509.load_pem_x509_certificate(f.read())
    end = getattr(cert, "not_valid_after_utc", None) or cert.not_valid_after.replace(tzinfo=datetime.timezone.utc)
    return (end - datetime.datetime.now(datetime.timezone.utc)).days


def _load_or_make_key(path):
    if os.path.exists(path):
        with open(path, "rb") as f:
            return serialization.load_pem_private_key(f.read(), None)
    key = ec.generate_private_key(ec.SECP256R1())
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path, "wb") as f:
        f.write(key.private_bytes(serialization.Encoding.PEM, serialization.PrivateFormat.PKCS8,
                                  serialization.NoEncryption()))
    return key


# ---------------------------------------------------------------- Cloudflare DNS
class Cloudflare:
    def __init__(self, token):
        self.s = requests.Session()
        self.s.headers["Authorization"] = f"Bearer {token}"

    def _call(self, method, path, **kw):
        r = self.s.request(method, CF_API + path, timeout=20, **kw)
        body = r.json()
        if not body.get("success"):
            msgs = "; ".join(e.get("message", "") for e in body.get("errors", [])) or r.status_code
            raise RuntimeError(f"Cloudflare：{msgs}")
        return body["result"]

    def zone_of(self, host):
        parts = host.split(".")
        for i in range(len(parts) - 1):
            found = self._call("GET", "/zones", params={"name": ".".join(parts[i:])})
            if found:
                return found[0]["id"]
        raise RuntimeError(f"Cloudflare 上找不到 {host} 所在的域名（令牌要有这个域名的 DNS 编辑权限）")

    def set_record(self, zone, kind, name, content):
        """Create or update the one record of this kind and name."""
        old = self._call("GET", f"/zones/{zone}/dns_records", params={"type": kind, "name": name})
        data = {"type": kind, "name": name, "content": content, "ttl": 60, "proxied": False}
        if old:
            if old[0]["content"] == content:
                return old[0]["id"]
            return self._call("PUT", f"/zones/{zone}/dns_records/{old[0]['id']}", json=data)["id"]
        return self._call("POST", f"/zones/{zone}/dns_records", json=data)["id"]

    def delete_record(self, zone, record_id):
        self._call("DELETE", f"/zones/{zone}/dns_records/{record_id}")


# ---------------------------------------------------------------- ACME (RFC 8555)
class Acme:
    def __init__(self, account_key):
        self.key = account_key
        self.s = requests.Session()
        self.dir = self.s.get(DIRECTORY, timeout=20).json()
        self.kid = None
        self.nonce = None
        nums = account_key.public_key().public_numbers()
        self.jwk = {"crv": "P-256", "kty": "EC",
                    "x": _b64(nums.x.to_bytes(32, "big")), "y": _b64(nums.y.to_bytes(32, "big"))}
        thumb = json.dumps(self.jwk, sort_keys=True, separators=(",", ":"))
        self.thumbprint = _b64(hashlib.sha256(thumb.encode()).digest())

    def _nonce(self):
        if self.nonce:
            n, self.nonce = self.nonce, None
            return n
        return self.s.head(self.dir["newNonce"], timeout=20).headers["Replay-Nonce"]

    def post(self, url, payload, retry=True):
        """payload None: POST-as-GET."""
        protected = {"alg": "ES256", "nonce": self._nonce(), "url": url}
        if self.kid:
            protected["kid"] = self.kid
        else:
            protected["jwk"] = self.jwk
        p64 = _b64(json.dumps(protected))
        b64 = "" if payload is None else _b64(json.dumps(payload))
        der = self.key.sign(f"{p64}.{b64}".encode(), ec.ECDSA(hashes.SHA256()))
        r_, s_ = decode_dss_signature(der)
        body = {"protected": p64, "payload": b64,
                "signature": _b64(r_.to_bytes(32, "big") + s_.to_bytes(32, "big"))}
        r = self.s.post(url, json=body, headers={"Content-Type": "application/jose+json"}, timeout=30)
        self.nonce = r.headers.get("Replay-Nonce")
        if r.status_code >= 400:
            try:
                err = r.json()
            except ValueError:
                err = {"detail": r.text[:200]}
            if retry and err.get("type", "").endswith("badNonce"):
                return self.post(url, payload, retry=False)
            raise RuntimeError(f"Let's Encrypt：{err.get('detail') or err}")
        return r

    def account(self):
        r = self.post(self.dir["newAccount"], {"termsOfServiceAgreed": True})
        self.kid = r.headers["Location"]

    def poll(self, url, done=("valid",), timeout=120):
        end = time.time() + timeout
        while True:
            obj = self.post(url, None).json()
            if obj["status"] in done:
                return obj
            if obj["status"] == "invalid":
                detail = json.dumps(obj.get("challenges", obj.get("error", obj)), ensure_ascii=False)[:400]
                raise RuntimeError(f"Let's Encrypt 验证没通过：{detail}")
            if time.time() > end:
                raise RuntimeError("Let's Encrypt 等太久了，下次启动再试")
            time.sleep(3)


def obtain(host, token, config=None, log=print):
    """Point `host` at this computer and get a certificate for it. Returns (cert, key) paths."""
    cf = Cloudflare(token)
    zone = cf.zone_of(host)
    ip = lan_ip(config)
    cf.set_record(zone, "A", host, ip)
    log(f"[phone] {host} → {ip}")

    acme = Acme(_load_or_make_key(os.path.join(CERT_DIR, "account.pem")))
    acme.account()
    r = acme.post(acme.dir["newOrder"], {"identifiers": [{"type": "dns", "value": host}]})
    order_url, order = r.headers["Location"], r.json()
    for authz_url in order["authorizations"]:
        authz = acme.post(authz_url, None).json()
        if authz["status"] == "valid":
            continue
        chal = next(c for c in authz["challenges"] if c["type"] == "dns-01")
        key_auth = f"{chal['token']}.{acme.thumbprint}"
        txt = _b64(hashlib.sha256(key_auth.encode()).digest())
        record = cf.set_record(zone, "TXT", f"_acme-challenge.{host}", txt)
        try:
            log("[phone] 等 DNS 记录生效…")
            time.sleep(15)
            acme.post(chal["url"], {})
            acme.poll(authz_url)
        finally:
            try:
                cf.delete_record(zone, record)
            except Exception as e:  # noqa: BLE001 - a leftover TXT record does no harm
                log(f"[phone] could not remove the TXT record: {e}")

    key = ec.generate_private_key(ec.SECP256R1())
    csr = (x509.CertificateSigningRequestBuilder()
           .subject_name(x509.Name([x509.NameAttribute(NameOID.COMMON_NAME, host)]))
           .add_extension(x509.SubjectAlternativeName([x509.DNSName(host)]), critical=False)
           .sign(key, hashes.SHA256()))
    acme.poll(order_url, done=("ready", "valid"))
    acme.post(order["finalize"], {"csr": _b64(csr.public_bytes(serialization.Encoding.DER))})
    order = acme.poll(order_url)
    pem = acme.post(order["certificate"], None).text

    cert_path, key_path = paths()
    os.makedirs(CERT_DIR, exist_ok=True)
    with open(key_path, "wb") as f:
        f.write(key.private_bytes(serialization.Encoding.PEM, serialization.PrivateFormat.PKCS8,
                                  serialization.NoEncryption()))
    with open(cert_path, "w", encoding="utf-8") as f:
        f.write(pem)
    log(f"[phone] 证书拿到了，{days_left()} 天后到期")
    return cert_path, key_path


def read_token(config):
    path = str(config.get("phone_dns_token_file") or "").strip()
    if not path or not os.path.exists(path):
        return ""
    with open(path, encoding="utf-8") as f:
        return f.readline().strip()


def ensure(config, log=print):
    """A usable (cert, key), fetching or renewing as needed; None if https is not set up.
    Also keeps the DNS record pointing at this computer when its address changes."""
    host = str(config.get("phone_host") or "").strip().lower()
    token = read_token(config)
    if not host or not token:
        return None
    if days_left() >= RENEW_DAYS:
        try:
            cf = Cloudflare(token)
            cf.set_record(cf.zone_of(host), "A", host, lan_ip(config))
        except Exception as e:  # noqa: BLE001 - the old record may still be right
            log(f"[phone] could not update the DNS record: {e}")
        return paths()
    return obtain(host, token, config, log)
