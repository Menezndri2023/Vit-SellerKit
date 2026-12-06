#!/usr/bin/env bash
# Regional pricing: finds the two "standard" Margokit Pro memberships on Gumroad (monthly $9 and
# yearly $79, sold to Europe / North America, see src/lib/pricing.ts) and saves their IDs and URLs
# on Vercel (production). Token typed hidden. Usage (from app/):
#   bash scripts/gumroad-standard-setup.sh
set -euo pipefail
cd "$(dirname "$0")/.."
EXPECTED_MONTHLY=${EXPECTED_MONTHLY:-9}
EXPECTED_ANNUAL=${EXPECTED_ANNUAL:-79}

read -rsp "Gumroad access token (hidden): " TOKEN; echo
TOKEN=$(printf '%s' "$TOKEN" | tr -d '[:space:]')
JSON=$(curl -sS -G https://api.gumroad.com/v2/products --data-urlencode "access_token=$TOKEN") || { echo "Network error"; exit 1; }

RESULT=$(GUMROAD_JSON="$JSON" EXPECTED_MONTHLY="$EXPECTED_MONTHLY" EXPECTED_ANNUAL="$EXPECTED_ANNUAL" python3 - <<'PY'
import json, os
d = json.loads(os.environ.get("GUMROAD_JSON") or "{}")
if not d.get("success"):
    print("ERROR " + str(d.get("message", "token refused")))
    raise SystemExit
def prices(p):
    """Recurrence -> USD price of a membership (prices live in the tier options)."""
    out = {}
    for v in p.get("variants") or []:
        for o in v.get("options") or []:
            for k, rp in (o.get("recurrence_prices") or {}).items():
                if (rp or {}).get("price_cents"):
                    out.setdefault(k, rp["price_cents"] / 100)
    if p.get("subscription_duration") and p.get("price"):
        out.setdefault(p["subscription_duration"], p["price"] / 100)
    return out
want = {"monthly": float(os.environ["EXPECTED_MONTHLY"]), "yearly": float(os.environ["EXPECTED_ANNUAL"])}
products = [p for p in d.get("products", []) if p.get("published", True)]
print("INFO Your Gumroad products:")
for p in products:
    print("INFO   - %s | %s | %s" % (p.get("name"), prices(p) or p.get("formatted_price"), p.get("short_url")))
for key, label in (("monthly", "MONTHLY"), ("yearly", "ANNUAL")):
    found = [p for p in products if abs(prices(p).get(key, -1) - want[key]) < 0.001]
    if len(found) != 1:
        print("ERROR Found %d membership(s) at %g $ %s: create exactly one (see private/A-FAIRE-tarifs-regionaux.md)." % (len(found), want[key], key))
        raise SystemExit
    print("%s %s %s" % (label, found[0]["id"], found[0].get("short_url")))
PY
)

printf '%s\n' "$RESULT" | grep -E '^INFO' | sed -E 's/^INFO ?//' || true
if printf '%s\n' "$RESULT" | grep -q '^ERROR'; then printf '%s\n' "$RESULT" | grep '^ERROR' | sed 's/^ERROR /✗ /'; exit 1; fi
read -r _ MID MURL <<< "$(printf '%s\n' "$RESULT" | grep '^MONTHLY')"
read -r _ AID AURL <<< "$(printf '%s\n' "$RESULT" | grep '^ANNUAL')"
echo
echo "Standard monthly ($EXPECTED_MONTHLY \$): $MURL"
echo "Standard annual ($EXPECTED_ANNUAL \$):  $AURL"
read -rp "Save them on Vercel (Europe / North America will see these prices after the next deploy)? [y/N] " OK
[ "$OK" = "y" ] || [ "$OK" = "Y" ] || { echo "Nothing saved."; exit 0; }
printf '%s' "$MID" | vercel env add GUMROAD_PRODUCT_ID_MONTHLY_STANDARD production --force >/dev/null 2>&1 && echo "✓ GUMROAD_PRODUCT_ID_MONTHLY_STANDARD"
printf '%s' "$MURL" | vercel env add GUMROAD_URL_MONTHLY_STANDARD production --force >/dev/null 2>&1 && echo "✓ GUMROAD_URL_MONTHLY_STANDARD"
printf '%s' "$AID" | vercel env add GUMROAD_PRODUCT_ID_ANNUAL_STANDARD production --force >/dev/null 2>&1 && echo "✓ GUMROAD_PRODUCT_ID_ANNUAL_STANDARD"
printf '%s' "$AURL" | vercel env add GUMROAD_URL_ANNUAL_STANDARD production --force >/dev/null 2>&1 && echo "✓ GUMROAD_URL_ANNUAL_STANDARD"
echo "Done. Ask Claude to deploy."
