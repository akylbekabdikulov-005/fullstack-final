#!/usr/bin/env python3
"""Manage the site's admin accounts (e-mail + password). Plain passwords stay on THIS machine only.

    python scripts/admin_password.py a@x.kz b@x.kz     add accounts (existing ones keep their password)
    python scripts/admin_password.py --reset a@x.kz    give a@x.kz a new password
    python scripts/admin_password.py --remove a@x.kz   delete the account
    python scripts/admin_password.py                    just rewrite the files

Files (git-ignored):
    secrets/admin-accounts.json     source of truth: e-mail, password, hash
    secrets/admin-credentials.txt   readable list of all logins + the ADMIN_ACCOUNTS line for the server .env
The server gets only ADMIN_ACCOUNTS=email|hash,email|hash (hash format = backend PasswordHasher:
pbkdf2-sha256:<iterations>:<salt b64>:<hash b64>). After a change: put that line into ~/app/.env and
run ./deploy.sh <current tag> there.
"""
import base64, datetime, hashlib, json, os, re, secrets, string, sys

ITERATIONS = 210_000
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SECRETS = os.path.join(ROOT, "secrets")
STORE = os.path.join(SECRETS, "admin-accounts.json")
TXT = os.path.join(SECRETS, "admin-credentials.txt")
EMAIL = re.compile(r"^[^@\s|,]+@[^@\s|,]+\.[^@\s|,]+$")


def new_password():
    alphabet = string.ascii_letters + string.digits
    return "-".join("".join(secrets.choice(alphabet) for _ in range(6)) for _ in range(4))  # ~143 bits


def hash_password(password):
    salt = os.urandom(16)
    digest = hashlib.pbkdf2_hmac("sha256", password.encode("utf-8"), salt, ITERATIONS, dklen=32)
    return f"pbkdf2-sha256:{ITERATIONS}:{base64.b64encode(salt).decode()}:{base64.b64encode(digest).decode()}"


def verify(password, stored):
    _, it, salt, h = stored.split(":")
    return hashlib.pbkdf2_hmac("sha256", password.encode(), base64.b64decode(salt), int(it), dklen=32) == base64.b64decode(h)


def load():
    if os.path.exists(STORE):
        with open(STORE, encoding="utf-8") as f:
            return json.load(f)
    accounts = []
    if os.path.exists(TXT):  # migrate the single-admin file written by the first version of this script
        text = open(TXT, encoding="utf-8").read()
        e = re.search(r"^E-mail:\s*(\S+)", text, re.M)
        p = re.search(r"^Password:\s*(\S+)", text, re.M)
        h = re.search(r"^ADMIN_PASSWORD_HASH=(\S+)", text, re.M)
        if e and p and h and verify(p.group(1), h.group(1)):
            accounts.append({"email": e.group(1).lower(), "password": p.group(1), "hash": h.group(1)})
    return accounts


def main(argv):
    mode, emails = "add", []
    for a in argv:
        if a in ("--reset", "--remove"):
            mode = a[2:]
        elif EMAIL.match(a):
            emails.append(a.lower())
        else:
            sys.exit(f"not an e-mail: {a}")

    accounts = load()
    by_email = {a["email"]: a for a in accounts}
    for e in emails:
        if mode == "remove":
            by_email.pop(e, None)
        elif mode == "reset" or e not in by_email:
            pw = new_password()
            by_email[e] = {"email": e, "password": pw, "hash": hash_password(pw)}
    accounts = list(by_email.values())

    os.makedirs(SECRETS, exist_ok=True)
    with open(STORE, "w", encoding="utf-8", newline="\n") as f:
        json.dump(accounts, f, indent=2)
    line = "ADMIN_ACCOUNTS=" + ",".join(f"{a['email']}|{a['hash']}" for a in accounts)
    width = max([len(a["email"]) for a in accounts] + [6])
    with open(TXT, "w", encoding="utf-8", newline="\n") as f:
        f.write(f"Admin sign-in for the site (updated {datetime.datetime.now():%Y-%m-%d %H:%M})\n")
        f.write("URL: https://<your domain>/portal-control\n\n")
        f.write(f"{'E-mail'.ljust(width)}  Password\n")
        for a in accounts:
            f.write(f"{a['email'].ljust(width)}  {a['password']}\n")
        f.write("\nServer ~/app/.env line (hashes only, never the passwords):\n")
        f.write(line + "\n")
    print(f"{len(accounts)} admin account(s): " + ", ".join(a["email"] for a in accounts))
    print(f"Passwords: {TXT}")


if __name__ == "__main__":
    main(sys.argv[1:])
