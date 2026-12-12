#!/usr/bin/env bash
set -euo pipefail

BASE_URL="${ABAGS_PRODUCTION_URL:-https://abagshandmade.pl}"
BASE_URL="${BASE_URL%/}"
TMP_DIR="$(mktemp -d)"
trap 'rm -rf "$TMP_DIR"' EXIT

CURL_COMMON=(
  --silent
  --show-error
  --retry 5
  --retry-all-errors
  --retry-delay 4
  --connect-timeout 10
  --max-time 30
)

fail() {
  echo "SMOKE FAIL: $*" >&2
  exit 1
}

request_follow() {
  local path="$1"
  local name="$2"
  curl "${CURL_COMMON[@]}" --location \
    --dump-header "$TMP_DIR/${name}.headers" \
    --output "$TMP_DIR/${name}.body" \
    --write-out '%{http_code}' \
    "$BASE_URL$path"
}

request_no_follow() {
  local path="$1"
  local name="$2"
  curl "${CURL_COMMON[@]}" \
    --dump-header "$TMP_DIR/${name}.headers" \
    --output "$TMP_DIR/${name}.body" \
    --write-out '%{http_code}' \
    "$BASE_URL$path"
}

assert_200() {
  local path="$1"
  local name="$2"
  local code
  code="$(request_follow "$path" "$name")"
  [[ "$code" == "200" ]] || fail "$path returned HTTP $code"
}

assert_protected() {
  local path="$1"
  local name="$2"
  local code
  code="$(request_no_follow "$path" "$name")"
  case "$code" in
    302|303|307|308|401|403) ;;
    *) fail "$path returned unexpected anonymous HTTP $code" ;;
  esac
  echo "$code"
}

site_content_has_developer_credit() {
  # The owner can edit the role label. Keep accepting both formats observed
  # on the official storefront without overwriting her published settings.
  grep -Fq 'Full-Stack/all-in-one Developer: Klaudia Weronika Bartczak' "$1" ||
    grep -Fq 'Full-Stack Developer: Klaudia Weronika Bartczak' "$1"
}

site_content_contract_ready() {
  local body="$TMP_DIR/site-content.body"

  node scripts/verify-owner-site-contract.mjs "$body" || return 1
  grep -Fq "Ręcznie szydełkowane" "$body" || return 1
  grep -Fq "Porozmawiajmy o Twojej nowej torebce" "$body" || return 1
  grep -Fq "Zostaw swoją opinię" "$body" || return 1
  grep -Fq "Copyright 2026 a_bags.handmade All rights reserved" "$body" || return 1
  site_content_has_developer_credit "$body" || return 1

  if grep -Fq "Ręcznie plecione" "$body"; then return 1; fi
  if grep -Fq "ręcznie pleciona" "$body"; then return 1; fi
  if grep -Fq "ręcznie plecione" "$body"; then return 1; fi

  return 0
}

wait_for_site_content() {
  local attempt code cache_bust

  # Wrangler can report a successful deploy before every edge request observes
  # the newly activated Worker. Retry only the semantic site-content contract;
  # a persistently stale or invalid payload still fails the deployment.
  for attempt in 1 2 3 4 5 6 7 8; do
    cache_bust="smoke_attempt=${attempt}&ts=$(date +%s%N)"
    code="$(curl "${CURL_COMMON[@]}" --location \
      --header 'Cache-Control: no-cache' \
      --header 'Pragma: no-cache' \
      --dump-header "$TMP_DIR/site-content.headers" \
      --output "$TMP_DIR/site-content.body" \
      --write-out '%{http_code}' \
      "$BASE_URL/api/site-content?$cache_bust")"

    if [[ "$code" == "200" ]] && site_content_contract_ready; then
      return 0
    fi

    if [[ "$attempt" -lt 8 ]]; then
      echo "SMOKE INFO: /api/site-content not converged yet (attempt $attempt/8); retrying in 3s" >&2
      sleep 3
    fi
  done

  [[ "$code" == "200" ]] || fail "/api/site-content returned HTTP $code after post-deploy convergence window"
  fail "storefront site-content did not converge to approved production contract after post-deploy retries"
}

assert_200 "/" "home"
grep -Fq "a_bags.handmade" "$TMP_DIR/home.body" || fail "home page does not contain the A-Bags brand"
grep -Fq "Ręcznie szydełkowane torebki tworzone w Polsce." "$TMP_DIR/home.body" || fail "home metadata does not expose crochet-accurate brand description"
if grep -Fq "Ręcznie plecione torebki tworzone w Polsce" "$TMP_DIR/home.body"; then
  fail "legacy woven SEO description is still exposed"
fi
grep -Eqi '^cache-control:.*no-store' "$TMP_DIR/home.headers" || fail "HTML is missing Cache-Control: no-store"
grep -Eqi '^vary:.*cookie' "$TMP_DIR/home.headers" || fail "HTML is missing Vary: Cookie"
grep -Eqi '^content-security-policy:' "$TMP_DIR/home.headers" || fail "HTML is missing Content-Security-Policy"
grep -Eqi '^strict-transport-security:' "$TMP_DIR/home.headers" || fail "HTML is missing HSTS"
grep -Eqi '^x-content-type-options:[[:space:]]*nosniff' "$TMP_DIR/home.headers" || fail "HTML is missing X-Content-Type-Options: nosniff"

assert_200 "/robots.txt" "robots"
grep -Fq "Disallow: /panel" "$TMP_DIR/robots.body" || fail "robots.txt does not exclude owner panel"
grep -Fq "Sitemap: https://abagshandmade.pl/sitemap.xml" "$TMP_DIR/robots.body" || fail "robots.txt does not expose the production sitemap"

assert_200 "/sitemap.xml" "sitemap"
grep -Fq "<loc>https://abagshandmade.pl/</loc>" "$TMP_DIR/sitemap.body" || fail "sitemap.xml does not contain the canonical storefront"
grep -Fq "<loc>https://abagshandmade.pl/zwroty-i-reklamacje/zgloszenie</loc>" "$TMP_DIR/sitemap.body" || fail "sitemap.xml does not contain the customer-case form"

assert_200 "/manifest.webmanifest" "manifest"
grep -Eq '"display"[[:space:]]*:[[:space:]]*"standalone"' "$TMP_DIR/manifest.body" || fail "PWA manifest is not standalone"
grep -Eq '"scope"[[:space:]]*:[[:space:]]*"/"' "$TMP_DIR/manifest.body" || fail "PWA manifest has an unexpected scope"
grep -Fq '"description": "Ręcznie szydełkowane torebki a_bags.handmade"' "$TMP_DIR/manifest.body" || fail "PWA manifest does not use crochet-accurate brand copy"
if grep -Fq "Ręcznie plecione" "$TMP_DIR/manifest.body"; then
  fail "legacy woven PWA description is still exposed"
fi
grep -Fq '"src": "/favicon.svg"' "$TMP_DIR/manifest.body" || fail "PWA manifest is missing the standard A-Bags icon"
grep -Fq '"src": "/icon-maskable.svg"' "$TMP_DIR/manifest.body" || fail "PWA manifest is missing the maskable A-Bags icon"

assert_200 "/api/products" "products"
grep -Eq '"products"[[:space:]]*:' "$TMP_DIR/products.body" || fail "product API response is malformed"

wait_for_site_content
grep -Fq "Ręcznie szydełkowane" "$TMP_DIR/site-content.body" || fail "storefront does not expose crochet-accurate hero terminology"
grep -Fq "Porozmawiajmy o Twojej nowej torebce" "$TMP_DIR/site-content.body" || fail "storefront does not expose the approved new-bag email CTA"
grep -Fq "Zostaw swoją opinię" "$TMP_DIR/site-content.body" || fail "storefront does not expose the approved review form title"
grep -Fq "Copyright 2026 a_bags.handmade All rights reserved" "$TMP_DIR/site-content.body" || fail "storefront does not expose the approved copyright footer"
site_content_has_developer_credit "$TMP_DIR/site-content.body" || fail "storefront does not expose the approved developer credit"
if grep -Fq "Ręcznie plecione" "$TMP_DIR/site-content.body"; then
  fail "legacy woven hero terminology is still exposed"
fi
if grep -Fq "ręcznie pleciona" "$TMP_DIR/site-content.body"; then
  fail "legacy woven image terminology is still exposed"
fi
if grep -Fq "ręcznie plecione" "$TMP_DIR/site-content.body"; then
  fail "legacy woven collection terminology is still exposed"
fi

assert_200 "/api/legal-status" "legal"
grep -Eq '"launchReady"[[:space:]]*:' "$TMP_DIR/legal.body" || fail "legal-status API response is malformed"
if grep -Eq '"onlineSalesPaused"[[:space:]]*:[[:space:]]*true' "$TMP_DIR/legal.body"; then
  grep -Eq '"onlineCheckoutAvailable"[[:space:]]*:[[:space:]]*false' "$TMP_DIR/legal.body" || fail "showroom must keep online checkout disabled"
  grep -Fq "Sprzedaż online wkrótce" "$TMP_DIR/home.body" || fail "showroom launch notice missing"
  grep -Fq "Moja lista" "$TMP_DIR/home.body" || fail "showroom enquiry list missing"
  grep -Fq "Przeglądarka zapamiętuje modele dodane do Twojej listy." "$TMP_DIR/home.body" || fail "showroom privacy copy missing"
  grep -Fq "https://abagshandmade.pl/images/limitowana-kolekcja.jpg" "$TMP_DIR/home.body" || fail "showroom share photo missing"
fi

assert_200 "/zwroty-i-reklamacje/zgloszenie" "customer-case-form"
grep -Fq "Zgłoś zwrot lub reklamację" "$TMP_DIR/customer-case-form.body" || fail "customer-case form page is malformed"

admin_code="$(assert_protected "/api/admin/status" "admin")"
cases_admin_code="$(assert_protected "/api/admin/customer-cases" "admin-cases")"
site_admin_code="$(assert_protected "/api/admin/site-content" "admin-site-content")"

# A successful HTTP storefront is not enough: every customer-facing builder decision
# must produce a distinct verified composited realtime frame in the deployed production build.
ABAGS_PRODUCTION_URL="$BASE_URL" node scripts/smoke-customizer-all-options.mjs

echo "SMOKE PASS: $BASE_URL"
echo "- storefront: 200"
echo "- security/cache headers: present"
echo "- robots/sitemap/manifest: valid"
echo "- PWA/SEO crochet terminology and app icons: valid"
echo "- products/legal APIs: 200"
echo "- approved CTA, review form and footer copy: present"
echo "- crochet-accurate storefront terminology: present"
echo "- returns/complaints form: 200"
echo "- admin status API: protected (HTTP $admin_code)"
echo "- admin customer-cases API: protected (HTTP $cases_admin_code)"
echo "- admin site-content API: protected (HTTP $site_admin_code)"
echo "- public owner-managed catalog contract and revision: valid"
echo "- all eight Bag Builder decisions visibly redraw the verified realtime composition: yes"
