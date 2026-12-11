#!/usr/bin/env bash
set -Eeuo pipefail
umask 077

project=/opt/apate
proxy=charmapp-caddy-1
caddyfile=/opt/charmapp/Caddyfile
domain=apate.evrimmutlu.io
service=apate-app
upstream=$service:3000

die() {
    printf '%s\n' "$*" >&2
    exit 1
}

read_live_config() {
    docker exec "$proxy" wget -T 6 -qO- http://127.0.0.1:2019/config/
}

load_config() {
    docker exec -i "$proxy" caddy reload --config - < "$1"
}

same_json() {
    python3 - "$1" "$2" <<'PY'
import json
import sys

try:
    with open(sys.argv[1]) as first, open(sys.argv[2]) as second:
        sys.exit(0 if json.load(first) == json.load(second) else 1)
except (OSError, ValueError):
    sys.exit(2)
PY
}

adapt_config() {
    docker run --rm --entrypoint caddy \
        --mount "type=bind,src=$1,dst=/etc/caddy/Caddyfile,readonly" \
        "$image" adapt --config /etc/caddy/Caddyfile --adapter caddyfile
}

inspect_route() {
    python3 - "$domain" "$upstream" "$@" <<'PY'
import json
import sys

domain, upstream, before_file, *after_file = sys.argv[1:]
expected = {
    "match": [{"host": [domain]}],
    "handle": [{"handler": "subroute", "routes": [{
        "handle": [{"handler": "reverse_proxy", "upstreams": [{"dial": upstream}]}],
    }]}],
    "terminal": True,
}


def load(path):
    with open(path) as source:
        return json.load(source)


def domain_routes(routes, top_level):
    for route in routes:
        if any(
            host.lower().rstrip(".") == domain
            for matcher in route.get("match", [])
            for host in matcher.get("host", [])
        ):
            yield routes, route, top_level
        for handler in route.get("handle", []):
            if handler.get("handler") == "subroute":
                yield from domain_routes(handler.get("routes", []), False)


def current_route(config):
    servers = config["apps"]["http"]["servers"]
    matches = [
        match
        for server in servers.values()
        for match in domain_routes(server.get("routes", []), True)
    ]
    if not matches:
        return None
    if len(matches) != 1 or matches[0][1] != expected or not matches[0][2]:
        sys.exit(f"Caddy already assigns {domain} to a different route.")
    return matches[0]


before = load(before_file)
existing = current_route(before)
if not after_file:
    print(int(existing is not None))
    sys.exit(0)

after = load(after_file[0])
candidate = current_route(after)
if candidate is None:
    sys.exit(f"The candidate has no standard Caddy route for {domain}.")
if existing is None:
    routes, route, _ = candidate
    routes.remove(route)
if before != after:
    sys.exit(f"The candidate modifies more than the {domain} route.")
PY
}

health_response() {
    python3 -c 'import json, sys; sys.exit(0 if json.load(sys.stdin) == {"ok": True} else 1)'
}

apate_homepage() {
    python3 -c 'import sys; page = sys.stdin.buffer.read().decode("utf-8"); sys.exit(0 if "<title>Apate · Büyü Akademisi</title>" in page and "src=\"/app.js\"" in page else 1)'
}

check_upstream() {
    docker exec "$proxy" wget -T 6 -qO- "http://$upstream/api/health" | health_response &&
        docker exec "$proxy" wget -T 6 -qO- "http://$upstream/" | apate_homepage
}

https_get() {
    curl --fail --silent --show-error --noproxy '*' --max-time 6 \
        --resolve "$domain:443:127.0.0.1" "https://$domain$1"
}

check_https() {
    local started=$SECONDS
    until { https_get /api/health | health_response && https_get / | apate_homepage; } > "$backup/https-check.log" 2>&1; do
        if (( SECONDS - started >= 90 )); then
            cat "$backup/https-check.log" >&2
            return 1
        fi
        sleep 3
    done
}

check_unchanged() {
    local snapshot=$1
    cmp -s -- "$caddyfile" "$backup/Caddyfile" || die 'The Caddyfile changed during deployment.'
    read_live_config > "$snapshot"
    same_json "$backup/live.json" "$snapshot" || die 'The live Caddy configuration changed during deployment.'
}

cd "$project"
[[ -f compose.yaml && -f Dockerfile && -f seed.mjs && -f server.mjs && -f public/index.html && -f public/app.js ]] ||
    die 'Apate source files are missing.'
[[ -f .env && ! -L .env ]] || die 'The Apate environment file is missing or has changed.'
exec 9>"$project/.deploy.lock"
flock -n 9 || die 'A Apate deployment is already running.'
exec 8>"/opt/charmapp/.caddy-config.lock"
flock -n 8 || die 'A Caddy deployment is already running.'
compose=(docker compose --project-name apate --env-file "$project/.env")
"${compose[@]}" config --quiet >/dev/null 2>&1 || die 'The Apate Compose configuration is invalid.'
network=$("${compose[@]}" config --format json |
    python3 -c 'import json, sys; print(json.load(sys.stdin)["networks"]["proxy"]["name"])')

mount_source=$(docker inspect -f '{{range .Mounts}}{{if eq .Destination "/etc/caddy/Caddyfile"}}{{.Source}}{{end}}{{end}}' "$proxy")
[[ "$mount_source" == "$caddyfile" && -f "$caddyfile" && ! -L "$caddyfile" ]] || die 'The Caddyfile mount has changed.'
docker network inspect -f '{{range .Containers}}{{println .Name}}{{end}}' "$network" |
    awk -v proxy="$proxy" '$0 == proxy { found=1 } END { exit !found }' || die "Caddy is missing from $network."
image=$(docker inspect -f '{{.Image}}' "$proxy")

mount_hash=$(docker exec "$proxy" sha256sum /etc/caddy/Caddyfile | awk '{print $1}')
host_hash=$(sha256sum "$caddyfile" | awk '{print $1}')
if [[ "$mount_hash" != "$host_hash" ]]; then
    printf '%s\n' 'Caddy has an older Caddyfile mount. Applying validated JSON to the running container.'
fi

mkdir -p "$project/caddy-backups"
backup=$(mktemp -d "$project/caddy-backups/$(date -u +%Y%m%dT%H%M%SZ).XXXXXX")
candidate=''
reload_attempted=0
route_present=0
app_attempted=0
previous_container=$("${compose[@]}" ps --all --quiet "$service")

cleanup() {
    local status=$?
    local previous_caddy_verified=1
    if (( status != 0 && reload_attempted )); then
        previous_caddy_verified=0
        if ! read_live_config > "$backup/live-after-error.json"; then
            printf 'Could not read the live Caddy configuration. Backup at %s\n' "$backup" >&2
        elif same_json "$backup/live-after-error.json" "$backup/candidate.json"; then
            if cmp -s -- "$caddyfile" "$backup/Caddyfile.candidate"; then
                printf 'The Caddy route and host file were committed before interruption. Backup at %s\n' "$backup" >&2
            elif cmp -s -- "$caddyfile" "$backup/Caddyfile" &&
                load_config "$backup/live.json" && read_live_config > "$backup/live-rollback.json" &&
                same_json "$backup/live.json" "$backup/live-rollback.json"; then
                previous_caddy_verified=1
                printf '%s\n' 'Previous Caddy configuration restored.' >&2
            else
                printf 'Caddy rollback could not be verified. Backup at %s\n' "$backup" >&2
            fi
        elif same_json "$backup/live-after-error.json" "$backup/live.json"; then
            previous_caddy_verified=1
        else
            printf 'Caddy configuration changed during deployment. Backup at %s\n' "$backup" >&2
        fi
    fi
    if (( status != 0 && app_attempted )); then
        "${compose[@]}" logs --no-color --tail=60 "$service" > "$backup/app-after-error.log" 2>&1 || true
        if (( ! route_present && previous_caddy_verified )) && [[ -z "$previous_container" ]]; then
            "${compose[@]}" stop "$service" >&2 || true
        fi
        printf 'Apate deployment checks failed. Diagnostic files are in %s\n' "$backup" >&2
    fi
    if [[ -n "$candidate" ]]; then rm -f -- "$candidate"; fi
    exit "$status"
}
trap cleanup EXIT
trap 'exit 130' INT
trap 'exit 143' TERM

cp -p -- "$caddyfile" "$backup/Caddyfile"
read_live_config > "$backup/live.json"
adapt_config "$backup/Caddyfile" > "$backup/host.json"
same_json "$backup/host.json" "$backup/live.json" || die "Host and live Caddy configurations differ. Backup at $backup"

route_present=$(inspect_route "$backup/host.json")
candidate=$(mktemp /opt/charmapp/.Apate-Caddyfile.XXXXXX)
cp -p -- "$backup/Caddyfile" "$candidate"
if (( ! route_present )); then
    printf '\n%s {\n\treverse_proxy %s\n}\n' "$domain" "$upstream" >> "$candidate"
fi
cp -p -- "$candidate" "$backup/Caddyfile.candidate"
adapt_config "$candidate" > "$backup/candidate.json"
inspect_route "$backup/host.json" "$backup/candidate.json"
docker exec -i "$proxy" caddy validate --config - < "$backup/candidate.json"

app_attempted=1
"${compose[@]}" up -d --build --wait --wait-timeout 90 "$service"
check_upstream || die 'Caddy could not reach the Apate health endpoint and homepage over the Docker network.'
check_unchanged "$backup/live-before-reload.json"

if (( route_present )); then
    check_https || die 'Apate did not return its homepage and health endpoint over verified HTTPS.'
    check_unchanged "$backup/live-after-https.json"
    printf '%s\n' 'Apate is healthy and its Caddy route is already active.'
    exit 0
fi

reload_attempted=1
load_config "$backup/candidate.json"
read_live_config > "$backup/live-after-reload.json"
same_json "$backup/candidate.json" "$backup/live-after-reload.json" || die 'The live Caddy configuration differs from the validated candidate.'
check_https || die 'Apate did not return its homepage and health endpoint over verified HTTPS.'
check_upstream || die 'Caddy lost access to the Apate service after reload.'
cmp -s -- "$caddyfile" "$backup/Caddyfile" || die 'The Caddyfile changed during deployment.'
read_live_config > "$backup/live-before-commit.json"
same_json "$backup/candidate.json" "$backup/live-before-commit.json" || die 'The live Caddy configuration changed before the host file was updated.'

# Commit the host file after the live route and protected upstream both pass.
mv -fT -- "$candidate" "$caddyfile"
candidate=''
reload_attempted=0
printf 'Apate route active. Previous Caddy configuration saved at %s\n' "$backup"
