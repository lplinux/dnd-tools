#!/usr/bin/env bash
# ─────────────────────────────────────────────────────────────────────────────
#  D&D Tools — run.sh
#
#  From a fresh clone:   ./run.sh
#
#  Steps:
#    1.  Verify prerequisites (Node.js 20+, npm, Docker/Podman + Compose)
#    2.  Copy .env.example → .env if missing
#    3.  npm install         (backend, skipped if up to date)
#    4.  npm install         (frontend, skipped if up to date)
#    5.  npm test            (vitest, ~1s; SKIP_TESTS=1 to bypass)
#    6.  npm run build       (React → public/app/, skipped if built & unchanged)
#    7.  docker compose build  (builds the multi-stage image)
#    8.  Start postgres container
#    9.  Wait for postgres to be healthy
#    10. node scripts/setup-db.js --db-only  (create DB if missing)
#    11. Start dnd-tools container, then:
#          - wait for the backend to return HTTP 200
#          - if ENABLE_HTTPS=true: start Caddy (HTTPS on HTTPS_PORT, default 8443)
#          - node scripts/setup-db.js        (create initial admin if missing)
#          - print the banner and keep running; Ctrl+C stops everything cleanly
#
#  The numbers match the "N/11" banners the script prints. The last four actions
#  share step 11 because they share one banner.
# ─────────────────────────────────────────────────────────────────────────────

set -euo pipefail

# ── Colours ───────────────────────────────────────────────────────────────────
RED='\033[0;31m'; GREEN='\033[0;32m'; YELLOW='\033[1;33m'
CYAN='\033[0;36m'; BOLD='\033[1m'; RESET='\033[0m'

info()    { echo -e "${CYAN}  ▸ $*${RESET}"; }
success() { echo -e "${GREEN}  ✓ $*${RESET}"; }
warn()    { echo -e "${YELLOW}  ⚠ $*${RESET}"; }
err()     { echo -e "${RED}  ✗ $*${RESET}"; }
header()  { echo -e "\n${BOLD}$*${RESET}"; }

# ── Guard: must run from repo root ────────────────────────────────────────────
# Only TRACKED paths may be tested here. This used to require `public/` too,
# which is gitignored Vite build output — so on a fresh clone (the very case
# step 6 exists to handle, and the header advertises) the script aborted here
# with a message blaming the working directory, which was not the problem.
if [[ ! -f "app.js" || ! -d "frontend" ]]; then
  err "Please run this script from the dnd-tools repository root."
  exit 1
fi

CREDS_FILE="/tmp/dndtools-init-creds.txt"
rm -f "$CREDS_FILE"
# Also clear it on the way out, however we leave. setup-db.js writes the initial
# admin password here at 0600 and the banner below reads it back — but with
# `set -euo pipefail`, anything failing between those two points aborted the
# script and left the password sitting in /tmp until the next run.
#
# A file-only EXIT trap, kept separate from cleanup() further down: cleanup()
# handles SIGINT/SIGTERM and owns the "Ctrl+C is exit 0, failures are exit 1"
# contract, and folding this into it would either change that or stop the file
# being cleared on the plain-`exit 1` paths that bypass it entirely.
trap 'rm -f "$CREDS_FILE"' EXIT

# The app's HTTP port. docker-compose.yml interpolates the same PORT from .env
# for both the publish mapping and the container env, so the two cannot drift;
# this reads it too, for the preflight, the readiness poll and the banner, which
# all used to hardcode 3080 and would otherwise have pointed at the wrong place.
# Read before step 2, because the port preflight below runs before .env is made
# — on a fresh install there is nothing to read yet and 3080 is what step 2 writes.
# A commented "# PORT=3080" deliberately does not match.
#
# A variable that is NOT in .env must read as empty, not fail: under
# `set -euo pipefail` grep's "no match" status would end the whole script,
# silently, at the assignment that called this — `|| true` is load-bearing.
read_env_var() {
  [[ -f .env ]] || return 0
  { grep -E "^[[:space:]]*$1=" .env 2>/dev/null || true; } | tail -n1 | cut -d= -f2- \
    | sed -e 's/^[[:space:]]*//' -e 's/[[:space:]]*$//' -e "s/^['\"]//" -e "s/['\"]$//"
}
APP_PORT="$(read_env_var PORT)"
APP_PORT="${APP_PORT:-3080}"

# Optional HTTPS: a Caddy container in front of the app (docker-compose.yml,
# `https` profile). Off unless ENABLE_HTTPS=true, from the shell or from .env —
# the shell wins, as it does for compose's own interpolation.
#
# The app has to be told about the proxy, or it never sends its Secure cookie:
# that is TRUST_PROXY_HOPS=1, set here so the two cannot be switched apart. An
# explicit non-zero value in the shell or .env is kept — someone counting their
# own proxies knows better than this script.
#
# Exported, not passed per command: COMPOSE_PROFILES must reach EVERY compose
# call, `down` in the cleanup included, or Ctrl+C leaves Caddy running.
ENABLE_HTTPS="${ENABLE_HTTPS:-$(read_env_var ENABLE_HTTPS)}"
HTTPS_PORT="${HTTPS_PORT:-$(read_env_var HTTPS_PORT)}"
HTTPS_PORT="${HTTPS_PORT:-8443}"
HTTPS_HOST="${HTTPS_HOST:-$(read_env_var HTTPS_HOST)}"
HTTPS_HOST="${HTTPS_HOST:-localhost}"
TRUST_PROXY_HOPS="${TRUST_PROXY_HOPS:-$(read_env_var TRUST_PROXY_HOPS)}"
case "$(echo "${ENABLE_HTTPS:-}" | tr '[:upper:]' '[:lower:]')" in
  true|1|yes|on) HTTPS_ON=true ;;
  *)             HTTPS_ON=false ;;
esac
if $HTTPS_ON; then
  export COMPOSE_PROFILES=https HTTPS_PORT HTTPS_HOST
  [[ "${TRUST_PROXY_HOPS:-0}" =~ ^[1-9][0-9]*$ ]] || TRUST_PROXY_HOPS=1
  export TRUST_PROXY_HOPS
fi

header "═══════════════════════════════════════════"
header " 🎲  D&D Campaign Tools"
header "═══════════════════════════════════════════"

# ── 1. Prerequisites ──────────────────────────────────────────────────────────
header "1/11  Checking prerequisites…"

# Node.js (20+). Shared by both failure paths below so they cannot drift apart
# again — the "not installed" message used to say v18+ while the version check
# demanded 20, which would have sent someone to install a runtime the very next
# line rejects.
node_install_help() {
  local want
  want=$(cat .nvmrc 2>/dev/null || echo 24)
  echo "  This project needs Node 20 or later; it targets ${want} (.nvmrc), and the"
  echo "  container image runs Node 24 LTS."
  case "$(uname -s)" in
    Darwin) echo "    brew install node@${want}      — or, with nvm installed:  nvm install" ;;
    Linux)  echo "    https://nodejs.org/en/download — or, with nvm installed:  nvm install" ;;
    *)      echo "    https://nodejs.org/en/download" ;;
  esac
  echo "  (nvm reads .nvmrc, so a bare 'nvm install' in this directory is enough.)"
  echo "  Note: Node 18 reached end-of-life in April 2025 and Node 20 in April 2026."
}

if ! command -v node &>/dev/null; then
  err "Node.js is not installed."
  node_install_help
  exit 1
fi
NODE_MAJOR=$(node -e 'process.stdout.write(process.versions.node.split(".")[0])')
if [[ "$NODE_MAJOR" -lt 20 ]]; then
  err "Node.js v$NODE_MAJOR found — v20 or later is required."
  node_install_help
  exit 1
fi
success "Node.js $(node -e 'process.stdout.write(process.versions.node)')"

# npm
if ! command -v npm &>/dev/null; then
  err "npm is not installed (should come with Node.js)."; exit 1
fi
success "npm $(npm --version)"

# Docker or Podman
CONTAINER_CMD=""
if   command -v podman &>/dev/null; then CONTAINER_CMD="podman"
elif command -v docker &>/dev/null; then CONTAINER_CMD="docker"
else err "Neither Docker nor Podman found. Install one to continue."; exit 1
fi
success "$CONTAINER_CMD $(${CONTAINER_CMD} --version | head -1)"

# Docker Compose
if $CONTAINER_CMD compose version &>/dev/null 2>&1; then
  COMPOSE="$CONTAINER_CMD compose"
elif command -v docker-compose &>/dev/null; then
  COMPOSE="docker-compose"
else
  err "Docker Compose plugin not found."
  echo "  Install it: https://docs.docker.com/compose/install/"
  exit 1
fi
success "compose (${COMPOSE})"

# The daemon must be RUNNING, not merely installed. `compose version` answers
# without it, so without this check the first real contact is the image build,
# which fails with a raw "Cannot connect to the Docker daemon" and no guidance.
if ! $CONTAINER_CMD info &>/dev/null 2>&1; then
  err "$CONTAINER_CMD is installed but its daemon is not responding."
  if [[ "$CONTAINER_CMD" == "podman" ]]; then
    echo "  Start it:  podman machine start"
  else
    echo "  Start Docker Desktop, or:  sudo systemctl start docker"
  fi
  exit 1
fi
success "$CONTAINER_CMD daemon responding"

# Ports must be free before compose tries to bind them. Without this, 15432 in
# use fails with an opaque bind error — and 3080 in use is worse: the readiness
# poll later goes green against whatever else is answering, and the banner then
# points you at a foreign service.
# /dev/tcp is a bash builtin, which is why this script requires bash.
port_busy() { (exec 3<>"/dev/tcp/127.0.0.1/$1") 2>/dev/null && return 0 || return 1; }
# `--filter name=` deliberately, NOT `publish=`: the latter is Docker-only and
# podman rejects it outright, which under `set -e` aborted the whole run with no
# message at all.
ours_running() { $CONTAINER_CMD ps --filter "name=$1" --format '{{.Names}}' 2>/dev/null | grep -qx "$1"; }

PORTS_OK=true
PORT_SPECS=("$APP_PORT:dnd-tools" "15432:dnd-tools-ref-db")
$HTTPS_ON && PORT_SPECS+=("$HTTPS_PORT:dnd-tools-caddy")
for spec in "${PORT_SPECS[@]}"; do
  p="${spec%%:*}"; owner="${spec##*:}"
  if port_busy "$p"; then
    # Our own container holding the port is the normal re-run case, not a clash.
    if ours_running "$owner"; then
      info "port $p held by $owner (this project) — it will be reused"
    else
      err "Port $p is in use by something that is not this project."
      echo "  Find it:  lsof -nP -iTCP:$p -sTCP:LISTEN"
      echo "  Free that port, or change the mapping in docker-compose.yml."
      PORTS_OK=false
    fi
  fi
done
[[ "$PORTS_OK" == "true" ]] || exit 1
if $HTTPS_ON; then success "ports $APP_PORT, 15432 and $HTTPS_PORT are usable"
else success "ports $APP_PORT and 15432 are usable"; fi

# curl (optional — used for health check)
HAS_CURL=true
if ! command -v curl &>/dev/null; then
  warn "curl not found — backend health check will use a sleep fallback."
  HAS_CURL=false
fi

# ── 2. .env setup ─────────────────────────────────────────────────────────────
header "2/11  Environment configuration…"

if [[ ! -f ".env" ]]; then
  if [[ -f ".env.example" ]]; then
    cp .env.example .env
    warn ".env not found — copied from .env.example."

    # Replace the published placeholder secrets with real ones. Both are in the
    # repository, so shipping them means anyone can forge a session cookie or a
    # share-link token. Node is already a verified prerequisite by this point.
    # Only ever applied to a .env we just created — an existing one is untouched.
    gen_secret() { node -e "console.log(require('crypto').randomBytes(48).toString('base64url'))"; }
    SESSION_GEN="$(gen_secret)"
    ID_GEN="$(gen_secret)"
    # -i '' is the BSD/macOS form; GNU sed wants -i with no argument.
    if sed --version >/dev/null 2>&1; then SED_INPLACE=(-i); else SED_INPLACE=(-i ''); fi
    sed "${SED_INPLACE[@]}" "s|^SESSION_SECRET=.*|SESSION_SECRET=${SESSION_GEN}|" .env
    sed "${SED_INPLACE[@]}" "s|^ID_SECRET=.*|ID_SECRET=${ID_GEN}|" .env
    success "Generated random SESSION_SECRET and ID_SECRET"

    # DB_PASSWORD too — docker-compose.yml now interpolates ${DB_PASSWORD} into
    # BOTH the app service and POSTGRES_PASSWORD, so generating it here keeps the
    # two in sync instead of shipping the published default.
    #
    # Only when there is no existing database volume. postgres applies
    # POSTGRES_PASSWORD at initdb time only, so against an already-initialised
    # volume a new password changes what the app sends but not what the server
    # expects — and pg_isready, the healthcheck, does not authenticate, so the
    # container reports healthy while every connection fails. That is a much
    # worse failure than a weak default, and it is almost impossible to diagnose.
    # (A .env this branch is writing means a fresh install; a leftover volume
    # from a previous `down` without `-v` is the case being guarded against.)
    if $CONTAINER_CMD volume ls --format '{{.Name}}' 2>/dev/null | grep -q 'dnd_tools_data'; then
      warn "Existing database volume found — keeping the default DB_PASSWORD."
      echo "    Rotating it would break auth against the initialised volume."
      echo "    To start clean:  $COMPOSE down -v"
    else
      DB_GEN="$(node -e "console.log(require('crypto').randomBytes(24).toString('base64url'))")"
      sed "${SED_INPLACE[@]}" "s|^DB_PASSWORD=.*|DB_PASSWORD=${DB_GEN}|" .env
      success "Generated random DB_PASSWORD"
    fi

    echo ""
    echo -e "  ${YELLOW}All three secrets are now generated. Optional in .env:${RESET}"
    echo "    PORT            — app port; compose follows it on both sides"
    echo "    ENABLE_HTTPS    — true to put Caddy (HTTPS, port HTTPS_PORT=8443) in front"
    echo ""
    # Only pause for a human. Under `run.sh < /dev/null` or CI, `read` hits EOF
    # and returns non-zero, which `set -e` turns into an abort — after .env has
    # already been written.
    if [[ -t 0 ]]; then
      read -r -p "  Press Enter to continue, or Ctrl+C to edit .env first… "
    fi
  else
    warn ".env not found and no .env.example — using built-in defaults."
  fi
else
  success ".env found"
fi

# ── Validate the configuration ───────────────────────────────────────────────
# Nothing downstream would complain: docker-compose.yml gives every variable a
# default, so a missing ID_SECRET silently became the one published in this
# repository, and ENABLE_HTTPS left out silently meant plain HTTP. Errors stop
# the run; warnings are things that work but should not stay as they are.
#
# A value may come from the shell or from .env — the shell wins, as it does in
# compose's own interpolation. Secret VALUES are never printed, only lengths.
env_val() { local v="${!1-}"; [[ -n "$v" ]] && { echo "$v"; return; }; read_env_var "$1"; }
is_placeholder() { [[ "$1" == change-me* || "$1" == change-this* || "$1" == dnd-id-secret-change-me ]]; }
valid_port() { [[ "$1" =~ ^[0-9]+$ ]] && (( $1 >= 1 && $1 <= 65535 )); }
gen_hint() { echo "      Generate one:  node -e \"console.log(require('crypto').randomBytes(48).toString('base64url'))\""; }

CONFIG_ERRORS=0
config_error() { err "$1"; CONFIG_ERRORS=$((CONFIG_ERRORS + 1)); }

for name in SESSION_SECRET ID_SECRET; do
  val="$(env_val "$name")"
  if [[ -z "$val" ]]; then
    config_error "$name is not set (in .env or the environment)."
    echo "      Without it the app uses the default published in this repository."
    [[ "$name" == "SESSION_SECRET" ]] && echo "      SESSION_SECRET signs login cookies: anyone could forge a session."
    [[ "$name" == "ID_SECRET" ]] && echo "      ID_SECRET signs public share links: anyone could forge one."
    gen_hint
  elif is_placeholder "$val"; then
    config_error "$name is still the placeholder from .env.example."
    gen_hint
  elif (( ${#val} < 32 )); then
    warn "$name is only ${#val} characters; 32 or more is recommended."
  fi
done
# Changing either one has a cost worth knowing before doing it.
if (( CONFIG_ERRORS > 0 )); then
  echo "      Note: a new SESSION_SECRET logs everyone out; a new ID_SECRET changes"
  echo "      every public share link (any already handed out stop working)."
fi

DB_PW="$(env_val DB_PASSWORD)"
if [[ -z "$DB_PW" ]]; then
  config_error "DB_PASSWORD is not set."
elif [[ "$DB_PW" == "dndtools123" ]]; then
  # A warning, not an error: an existing database volume was initialised with
  # it, and changing .env alone breaks the connection (see .env.example).
  warn "DB_PASSWORD is the published default. It works, but rotate it deliberately"
  echo "      (ALTER ROLE first, then .env — see the DB_PASSWORD note in .env.example)."
fi

valid_port "$APP_PORT" || config_error "PORT='$APP_PORT' is not a port number (1-65535)."

RAW_HTTPS="$(env_val ENABLE_HTTPS)"
case "$(echo "$RAW_HTTPS" | tr '[:upper:]' '[:lower:]')" in
  ''|true|1|yes|on|false|0|no|off) ;;
  *) config_error "ENABLE_HTTPS='$RAW_HTTPS' is not understood. Use true or false." ;;
esac

if $HTTPS_ON; then
  valid_port "$HTTPS_PORT" || config_error "HTTPS_PORT='$HTTPS_PORT' is not a port number (1-65535)."
  [[ "$HTTPS_PORT" == "$APP_PORT" ]] && config_error "HTTPS_PORT and PORT are both $APP_PORT; they must differ."
  [[ "$HTTPS_HOST" =~ ^[A-Za-z0-9.-]+$ ]] || config_error "HTTPS_HOST='$HTTPS_HOST' is not a host name."
else
  # Settings for HTTPS without the switch: almost certainly meant to be on.
  if [[ -n "$(env_val HTTPS_PORT)$(env_val HTTPS_HOST)" ]]; then
    warn "HTTPS_PORT/HTTPS_HOST are set but ENABLE_HTTPS is not true — HTTPS is OFF."
    echo "      To turn it on: ENABLE_HTTPS=true in .env, or ENABLE_HTTPS=true ./run.sh"
  fi
fi

TPH="$(env_val TRUST_PROXY_HOPS)"
if [[ -n "$TPH" && ! "$TPH" =~ ^[0-9]+$ ]]; then
  config_error "TRUST_PROXY_HOPS='$TPH' must be a whole number (0 = no proxy)."
elif ! $HTTPS_ON && [[ "${TPH:-0}" =~ ^[1-9][0-9]*$ ]]; then
  # Fine with a TLS proxy of your own in front; on a plain local run it means
  # Secure cookies over HTTP — a login that fails with no error.
  warn "TRUST_PROXY_HOPS=$TPH but ENABLE_HTTPS is off."
  echo "      Without a TLS proxy in front, logging in over http:// will not work."
fi

if (( CONFIG_ERRORS > 0 )); then
  err "$CONFIG_ERRORS problem(s) in the configuration. Fix .env and run again."
  exit 1
fi
success "Configuration valid"
if $HTTPS_ON; then
  success "HTTPS on: Caddy on port $HTTPS_PORT for $HTTPS_HOST, TRUST_PROXY_HOPS=$TRUST_PROXY_HOPS"
fi

# ── 3. Backend npm install ────────────────────────────────────────────────────
header "3/11  Backend dependencies…"

if [[ ! -d "node_modules" ]] || [[ "package.json" -nt "node_modules" ]]; then
  info "Running npm install (backend)…"
  npm install
  success "Backend npm install complete"
else
  success "Backend node_modules up to date"
fi

# ── 4. Frontend npm install ───────────────────────────────────────────────────
header "4/11  Frontend dependencies…"

if [[ ! -d "frontend/node_modules" ]] || [[ "frontend/package.json" -nt "frontend/node_modules" ]]; then
  info "Running npm install (frontend)…"
  # --legacy-peer-deps avoids resolution failures when peer dep ranges are
  # stricter than the installed version (e.g. @vitejs/plugin-react vs vite).
  (cd frontend && npm install --legacy-peer-deps)
  success "Frontend npm install complete"
else
  success "Frontend node_modules up to date"
fi

# ── 5. Frontend build ─────────────────────────────────────────────────────────
header "5/11  Running tests…"

if [[ "${SKIP_TESTS:-0}" == "1" ]]; then
  warn "SKIP_TESTS=1 — skipping the test suite"
elif (cd frontend && npm test --silent); then
  success "Tests passed"
else
  err "Tests failed. Fix them, or re-run with SKIP_TESTS=1 to bypass."
  # Plain exit, not cleanup(): nothing is running yet at this point, and
  # cleanup() ends in `exit 0` — which would report success on a failed suite.
  exit 1
fi

# ── 6. Frontend build ─────────────────────────────────────────────────────────
header "6/11  Building React frontend…"

# Vite writes straight into public/app/ (see frontend/vite.config.js), which is
# what Express serves. Rebuild if that is missing, or if any source is newer.
#
# The watch list includes the three build-config files, not just sources: editing
# vite.config.js, postcss.config.js or package.json changes the output but used to
# leave the staleness check happy, so run.sh served a stale bundle. `2>/dev/null`
# keeps a missing path harmless — it just degrades to "not newer".
#
# Deliberately mtime-against-the-artefact rather than a hash marker: vite.config.js
# sets `emptyOutDir: true`, so any marker stored under public/app/ is wiped by the
# very build that would write it.
NEEDS_BUILD=false
if [[ ! -f "public/app/index.html" ]]; then
  NEEDS_BUILD=true
  info "public/app not built yet — building…"
elif find frontend/src frontend/index.html frontend/tailwind.config.js \
     frontend/vite.config.js frontend/postcss.config.js frontend/package.json \
     -newer public/app/index.html 2>/dev/null | grep -q .; then
  NEEDS_BUILD=true
  info "Source files changed — rebuilding…"
else
  success "public/app is up to date — skipping build"
fi

if $NEEDS_BUILD; then
  (cd frontend && npm run build)
  success "React build complete → public/app/"
fi

# ── 6. Docker image build ─────────────────────────────────────────────────────
header "7/11  Building Docker image…"

# Which code the image is built from, for the home page footer. Computed here
# because the build context has no .git (see .dockerignore and lib/buildId.js).
BUILD_ID="$(node lib/buildId.js 2>/dev/null || echo 'unknown build')"
export BUILD_ID
info "Build: $BUILD_ID"

info "Running: $COMPOSE build dnd-tools"
$COMPOSE build dnd-tools
success "Docker image built"

# ── Cleanup trap ──────────────────────────────────────────────────────────────
# Takes an exit code. Ctrl+C is a successful stop (0); the failure paths below
# pass 1, because this used to `exit 0` unconditionally — so "PostgreSQL did not
# become healthy" and "Backend did not respond" both reported success to anything
# wrapping this script.
cleanup() {
  local code="${1:-0}"
  echo ""
  header "Shutting down…"
  $COMPOSE down || true
  exit "$code"
}
trap cleanup SIGINT SIGTERM

# ── 7. Start postgres ─────────────────────────────────────────────────────────
header "8/11  Starting PostgreSQL…"

mkdir -p pdfs   # ensure the volume mount source exists

if $CONTAINER_CMD inspect dnd-tools-ref-db &>/dev/null 2>&1; then
  RUNNING=$($CONTAINER_CMD inspect --format='{{.State.Running}}' dnd-tools-ref-db 2>/dev/null || echo "false")
  if [[ "$RUNNING" == "true" ]]; then
    success "postgres container already running"
  else
    info "Restarting existing postgres container…"
    $COMPOSE up -d postgres
    success "postgres container started"
  fi
else
  info "Starting postgres service…"
  $COMPOSE up -d postgres
  success "postgres container started"
fi

# pdfs/ is already created above, before `compose up -d postgres`, because it is
# the bind-mount source. It used to be created a second time here and then
# `chmod 755`'d on every single run, which silently reverted any permissions the
# operator had tightened.
#
# The chmod was never doing anything useful: the container runs as root (no USER
# in the Dockerfile, a deliberate choice documented there), so mode bits are
# bypassed anyway — and nothing writes to pdfs/ in any case. app.js only serves
# it statically and lists it; there is no upload route. Whatever mkdir produces
# under the operator's umask is already sufficient.

# ── 8. Wait for postgres healthy ──────────────────────────────────────────────
header "9/11  Waiting for PostgreSQL to be healthy…"

MAX=60
for ((i=1; i<=MAX; i++)); do
  STATUS=$($CONTAINER_CMD inspect --format='{{.State.Health.Status}}' dnd-tools-ref-db 2>/dev/null || echo "missing")
  if [[ "$STATUS" == "healthy" ]]; then
    success "PostgreSQL is healthy"
    break
  fi
  if [[ $i -eq $MAX ]]; then
    err "PostgreSQL did not become healthy after ${MAX}s."
    err "Run: $CONTAINER_CMD logs dnd-tools-ref-db"
    cleanup 1
  fi
  printf "\r  Waiting… (%d/%ds) status=%-10s" "$i" "$MAX" "$STATUS"
  sleep 1
done
echo ""

# ── 9. Create database if missing ─────────────────────────────────────────────
header "10/11  Database initialisation…"

node scripts/setup-db.js --db-only
success "Database ready"

# ── 10. Start the app container ───────────────────────────────────────────────
header "11/11  Starting app…"

APP_RUNNING=false
if $CONTAINER_CMD inspect dnd-tools &>/dev/null 2>&1; then
  APP_RUNNING=$($CONTAINER_CMD inspect --format='{{.State.Running}}' dnd-tools 2>/dev/null || echo "false")
fi

# Unconditional: `up -d` is idempotent, and it RECREATES the container when the
# image has changed. The previous "already running, skip" short-circuit meant a
# code change rebuilt the image at step 7 and then kept serving the old one.
info "Starting dnd-tools service…"
$COMPOSE up -d dnd-tools
if [[ "$APP_RUNNING" == "true" ]]; then
  success "App container up to date with the built image"
else
  success "App container started"
fi

# ── Wait for backend ──────────────────────────────────────────────────────────
info "Waiting for backend to accept requests…"

if $HAS_CURL; then
  MAX=60
  for ((i=1; i<=MAX; i++)); do
    HTTP=$(curl -s -o /dev/null -w "%{http_code}" --max-time 2 http://localhost:$APP_PORT/ 2>/dev/null || true)
    if [[ "$HTTP" == "200" || "$HTTP" == "302" || "$HTTP" == "301" ]]; then
      success "Backend is up (HTTP $HTTP)"
      break
    fi
    if [[ $i -eq $MAX ]]; then
      err "Backend did not respond after ${MAX}s."
      err "Run: $CONTAINER_CMD logs dnd-tools"
      cleanup 1
    fi
    printf "\r  Waiting… (%d/%ds) HTTP=%-5s" "$i" "$MAX" "$HTTP"
    sleep 1
  done
  echo ""
else
  warn "No curl — waiting 10s for app startup…"
  sleep 10
fi

# ── Optional HTTPS proxy ──────────────────────────────────────────────────────
if $HTTPS_ON; then
  info "Starting Caddy (HTTPS on port $HTTPS_PORT)…"
  $COMPOSE up -d caddy
  if $HAS_CURL; then
    # -k: Caddy's local CA is not trusted by curl, and need not be — this only
    # asks whether the proxy answers and reaches the app.
    for ((i=1; i<=30; i++)); do
      HTTP=$(curl -sk -o /dev/null -w "%{http_code}" --max-time 2 "https://localhost:$HTTPS_PORT/" 2>/dev/null || true)
      if [[ "$HTTP" == "200" || "$HTTP" == "302" || "$HTTP" == "301" ]]; then
        success "HTTPS is up (HTTP $HTTP via Caddy)"
        break
      fi
      if [[ $i -eq 30 ]]; then
        err "Caddy did not answer on https://localhost:$HTTPS_PORT after 30s."
        err "Run: $CONTAINER_CMD logs dnd-tools-caddy"
        cleanup 1
      fi
      sleep 1
    done
  else
    success "Caddy started"
  fi
fi

# ── Initial admin ─────────────────────────────────────────────────────────────
# app.js runs initializeDatabase() on startup so tables exist by now
node scripts/setup-db.js
success "Setup complete"

# ── Banner ────────────────────────────────────────────────────────────────────
echo ""
echo -e "${GREEN}${BOLD}═══════════════════════════════════════════════════${RESET}"
echo -e "${GREEN}${BOLD} ✅  D&D Tools is running!${RESET}"
echo -e "${GREEN}${BOLD}═══════════════════════════════════════════════════${RESET}"
echo ""
if $HTTPS_ON; then
  HTTPS_URL="https://${HTTPS_HOST}"; [[ "$HTTPS_PORT" == "443" ]] || HTTPS_URL+=":${HTTPS_PORT}"
  echo -e "  🔒  ${CYAN}${HTTPS_URL}${RESET}   ← use this one (React SPA + API)"
  echo -e "      http://localhost:${APP_PORT} still answers, but you cannot log in there."
  echo -e "      Browser warns about the certificate? Trust Caddy's local CA once (macOS):"
  echo -e "        $CONTAINER_CMD cp dnd-tools-caddy:/data/caddy/pki/authorities/local/root.crt /tmp/caddy-root.crt"
  echo -e "        sudo security add-trusted-cert -d -r trustRoot -k /Library/Keychains/System.keychain /tmp/caddy-root.crt"
else
  echo -e "  🌐  ${CYAN}http://localhost:${APP_PORT}${RESET}   ← use this one (React SPA + API)"
fi
echo -e "  ℹ️   Port 5173 is only for local dev (${BOLD}npm run dev${RESET} inside frontend/)"
echo ""

if [[ -f "$CREDS_FILE" ]]; then
  INIT_USER=$(sed -n '1p' "$CREDS_FILE")
  INIT_PASS=$(sed -n '2p' "$CREDS_FILE")
  rm -f "$CREDS_FILE"
  echo -e "${YELLOW}${BOLD}  ╔══════════════════════════════════════════════╗${RESET}"
  echo -e "${YELLOW}${BOLD}  ║  🔑  Initial admin credentials               ║${RESET}"
  echo -e "${YELLOW}${BOLD}  ║                                              ║${RESET}"
  printf "${YELLOW}${BOLD}  ║  Username : ${RESET}${BOLD}%-30s${YELLOW}${BOLD}║${RESET}\n" "$INIT_USER"
  printf "${YELLOW}${BOLD}  ║  Password : ${RESET}${BOLD}%-30s${YELLOW}${BOLD}║${RESET}\n" "$INIT_PASS"
  echo -e "${YELLOW}${BOLD}  ║                                              ║${RESET}"
  echo -e "${YELLOW}${BOLD}  ║  ⚠  Change this password after first login  ║${RESET}"
  echo -e "${YELLOW}${BOLD}  ╚══════════════════════════════════════════════╝${RESET}"
  echo ""
fi

echo "  Useful commands:"
echo "    node scripts/create-admin.js      — add another admin account"
echo "    $CONTAINER_CMD logs -f dnd-tools          — stream app logs"
echo "    $CONTAINER_CMD logs -f dnd-tools-ref-db        — stream DB logs"
$HTTPS_ON && echo "    $CONTAINER_CMD logs -f dnd-tools-caddy         — stream HTTPS proxy logs"
echo "    $COMPOSE down                      — stop everything"
echo "    $COMPOSE down -v                   — stop and wipe DB volume"
echo ""
echo -e "  Press ${BOLD}Ctrl+C${RESET} to stop all services."
echo ""

while true; do sleep 1; done
