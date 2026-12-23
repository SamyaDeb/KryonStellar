#!/usr/bin/env bash
#
# ship-web-tier.sh — build the Next app HERE and release it to the web-tier box.
#
#   bash ship-web-tier.sh                    # build + release
#   SKIP_BUILD=1 bash ship-web-tier.sh       # release the existing .next/ only
#
# .github/workflows/deploy-production.yml runs this same script on every push to
# main, so a manual release and an automatic one behave identically.
#
# The new bundle is staged beside the live one and has to answer on a private
# port before it is swapped in. If the live service then fails its health check,
# the previous bundle is put back.
#
# WHY THE BUILD IS NOT ON THE BOX
# -------------------------------
# The web tier runs on a 945MB E2.1.Micro. `next build` needs well over a
# gigabyte and would OOM. `output: "standalone"` emits a self-contained server
# plus only the traced node_modules, so the box only serves.
set -euo pipefail

REPO="${REPO:-$(cd "$(dirname "${BASH_SOURCE[0]}")/../../.." && pwd)}"
CLIENT="${REPO}/client"
WEB_HOST="${WEB_HOST:-130.210.27.190}"
WEB_USER="${WEB_USER:-opc}"
KEY="${KEY:-$HOME/.ssh/kryon-vm}"
KNOWN_HOSTS="${REPO}/kryon-protocol/infra/a1flex/web-tier.known_hosts"

log() { printf '\n==> %s\n' "$*"; }
die() { printf 'error: %s\n' "$*" >&2; exit 1; }

# The host key is pinned in the repo, so a changed key stops the release.
SSH_OPTS=(-i "$KEY" -o IdentitiesOnly=yes -o BatchMode=yes -o ConnectTimeout=20
  -o ServerAliveInterval=15 -o StrictHostKeyChecking=yes -o "UserKnownHostsFile=$KNOWN_HOSTS")

# ── Build ────────────────────────────────────────────────────────────────────
if [[ -z "${SKIP_BUILD:-}" ]]; then
  log "Building"
  cd "$CLIENT"
  # NEXT_PUBLIC_* values are inlined into the browser bundle at build time, so
  # the committed production values are used, not whatever is in this shell.
  set -a
  # shellcheck disable=SC1091
  source .env.production.example
  [[ ! -f .env.production.local ]] || source .env.production.local
  set +a
  [[ -d ../docs/node_modules ]] || npm --prefix ../docs ci --no-audit --no-fund
  npm run docs:build
  npm run build
fi
[[ -f "${CLIENT}/.next/standalone/server.js" ]] || die "no standalone build in ${CLIENT}/.next"
[[ -f "${CLIENT}/public/docs/index.html" ]] || die "docs are not built, so /docs would 404"
[[ -f "${CLIENT}/public/landing/index.html" ]] || die "homepage is not built, so / would 404"
BUILD_ID=$(cat "${CLIENT}/.next/BUILD_ID")
[[ "$BUILD_ID" =~ ^[A-Za-z0-9_-]+$ ]] || die "unexpected build id"

# ── Assemble ─────────────────────────────────────────────────────────────────
# standalone omits static assets and public/ by design; both must be laid in.
log "Assembling ${BUILD_ID}"
WORK=$(mktemp -d)
trap 'rm -rf "$WORK"' EXIT
STAGE="${WORK}/bundle"
mkdir -m 755 "$STAGE"
cp -R "${CLIENT}/.next/standalone/." "$STAGE/"
cp -R "${CLIENT}/.next/static" "$STAGE/.next/static"
rm -rf "$STAGE/public"
cp -R "${CLIENT}/public" "$STAGE/public"
# Server secrets live only on the box. Never let a local env file travel.
find "$STAGE" -name '.env*' -not -path '*/node_modules/*' -delete

# sharp is native: a bundle built on macOS needs the Linux binaries added.
SHARP="$STAGE/node_modules/sharp/package.json"
if [[ -f "$SHARP" && ! -d "$STAGE/node_modules/@img/sharp-linux-x64" ]]; then
  for pkg in sharp-linux-x64 sharp-libvips-linux-x64; do
    version=$(node -p "require('$SHARP').optionalDependencies['@img/$pkg']")
    (cd "$WORK" && npm pack --silent "@img/${pkg}@${version}" >/dev/null)
    mkdir -p "$STAGE/node_modules/@img/$pkg"
    tar -xzf "$WORK/img-${pkg}-${version}.tgz" --strip-components=1 -C "$STAGE/node_modules/@img/$pkg"
  done
fi

# ── Upload ───────────────────────────────────────────────────────────────────
# No -z: gzip on this box is enough to make sshd drop the connection.
log "Uploading to ${WEB_HOST}"
rsync -a --partial --delete -e "ssh ${SSH_OPTS[*]}" "$STAGE/" "${WEB_USER}@${WEB_HOST}:kryon-web-incoming/"

# ── Release ──────────────────────────────────────────────────────────────────
log "Releasing"
ssh "${SSH_OPTS[@]}" "${WEB_USER}@${WEB_HOST}" "BUILD_ID=${BUILD_ID} bash -s" <<'REMOTE'
set -euo pipefail
live=/opt/kryon-web
next=/opt/kryon-web.next
previous="/opt/kryon-web.release-$(date -u +%Y%m%d%H%M%S)"
preview=kryon-web-deploy-preview

exec 9>"$HOME/.kryon-web-deploy.lock"
flock -n 9 || { echo "another release is running" >&2; exit 1; }

healthy() { # port
  curl -fsS -m 20 --retry 20 --retry-delay 2 --retry-connrefused \
    "http://127.0.0.1:$1/api/ready?network=testnet" 2>/dev/null | grep -q '"ok":true' || return 1
  local path
  for path in / /docs /trade/XLM-PERP /markets /portfolio; do
    curl -fsSL -m 30 -o /dev/null "http://127.0.0.1:$1$path" || { echo "$path failed" >&2; return 1; }
  done
}

swapped=
finish() {
  status=$?
  trap - EXIT
  sudo systemctl stop "$preview" 2>/dev/null || true
  if [[ $status -ne 0 && -n "$swapped" ]]; then
    echo "release failed, restoring the previous bundle" >&2
    sudo journalctl -u kryon-web -n 20 --no-pager >&2 || true
    [[ ! -d "$live" ]] || sudo mv "$live" "$next"
    sudo mv "$previous" "$live"
    sudo systemctl restart kryon-web
    healthy 3000 && echo "previous bundle is serving again" >&2 || echo "ROLLBACK IS NOT HEALTHY" >&2
  fi
  exit "$status"
}
trap finish EXIT

# Stage beside the live bundle. Only this script uses $next.
sudo rm -rf "$next"
sudo install -d -o "$USER" -g "$USER" -m 0755 "$next"
rsync -a "$HOME/kryon-web-incoming/" "$next/"
[[ "$(cat "$next/.next/BUILD_ID")" == "$BUILD_ID" ]]
install -m 600 "$live/.env.local" "$next/.env.local"
# SELinux will not let systemd run a bundle that still has home-directory labels.
sudo restorecon -R "$next"
(cd "$next" && node -e 'if (!require("sharp").versions.vips) process.exit(1)')

# Prove it against the real database before any visitor sees it.
sudo systemctl reset-failed "$preview" 2>/dev/null || true
sudo systemd-run --quiet --collect --unit="$preview" -p "User=$USER" -p "WorkingDirectory=$next" \
  -p "EnvironmentFile=$next/.env.local" --setenv=NODE_ENV=production --setenv=PORT=3001 \
  --setenv=HOSTNAME=127.0.0.1 --setenv=NODE_OPTIONS=--max-old-space-size=300 \
  /usr/local/bin/node server.js
healthy 3001 || { echo "the new bundle failed its preview; the live site was not touched" >&2; exit 1; }
sudo systemctl stop "$preview"
echo "preview passed"

sudo mv "$live" "$previous"
swapped=1
sudo mv "$next" "$live"
sudo systemctl restart kryon-web
healthy 3000
swapped=
echo "live: $BUILD_ID (previous bundle: $previous)"

# Keep the last three releases made by this script. Other backups are left alone.
ls -d /opt/kryon-web.release-* | sort -r | tail -n +4 | xargs -r sudo rm -rf --
REMOTE

# ── Verify from outside ──────────────────────────────────────────────────────
SITE="${SITE:-https://kryonprotocol.live}"
log "Verifying ${SITE}"
# The build id is part of this path, so it only exists if THIS build is public.
curl -fsS -m 20 --retry 5 --retry-delay 3 --retry-all-errors -o /dev/null \
  "${SITE}/_next/static/${BUILD_ID}/_buildManifest.js"
curl -fsS -m 20 --retry 3 "${SITE}/api/ready?network=testnet" | grep '"ok":true'
echo "${SITE} is serving ${BUILD_ID}"
