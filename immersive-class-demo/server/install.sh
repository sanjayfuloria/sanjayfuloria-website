#!/usr/bin/env bash
# Switches on the live 3D class on the web server. Run as root. Safe to run again.
# It asks for a presenter key the first time; "install.sh --new-key" changes it later.
set -euo pipefail
here=$(cd "$(dirname "$0")" && pwd)
site=$(readlink -f "${SITE:-/etc/nginx/sites-enabled/sanjayfuloria.tech}")
env=/etc/immersive-live-class.env
snippet=/etc/nginx/snippets/immersive-live-class.conf
line="include snippets/immersive-live-class.conf;"
fail() { echo "STOPPED: $*" >&2; exit 1; }

[ "$(id -u)" = 0 ] || fail "run this as root"
command -v node >/dev/null || fail "Node.js was not found"
[ -f "$site" ] || fail "no nginx site file at $site"
nginx -t 2>/dev/null || fail "nginx already reports a problem, so nothing was changed. Run: nginx -t"

if [ ! -f "$env" ] || [ "${1:-}" = "--new-key" ]; then
  while :; do
    read -rsp "Choose a presenter key (8 or more letters and numbers; it stays hidden as you type): " key </dev/tty; echo
    [[ $key =~ ^[A-Za-z0-9_-]{8,64}$ ]] || { echo "Use 8 to 64 letters, numbers, - or _."; continue; }
    read -rsp "Type it once more: " again </dev/tty; echo
    [ "$key" = "$again" ] && break
    echo "Those didn't match."
  done
  (umask 077; echo "PRESENTER_KEY=$key" > "$env")
fi

cp "$here/immersive-live-class.service" /etc/systemd/system/
systemctl daemon-reload
systemctl enable immersive-live-class >/dev/null 2>&1
systemctl restart immersive-live-class
for _ in 1 2 3 4 5 6 7 8 9 10; do curl -fs http://127.0.0.1:8790/status >/dev/null && break; sleep 0.5; done
curl -fs http://127.0.0.1:8790/status >/dev/null || fail "the class server did not start. Run: journalctl -u immersive-live-class -n 20"

mkdir -p /etc/nginx/snippets
cp "$here/nginx-snippet.conf" "$snippet"
if ! grep -qF "$line" "$site"; then
  # Goes next to an app already forwarded on this site, so it lands in the right server block.
  grep -qE '^\s*location\s+/virtual-classrooms/api/' "$site" || fail "could not find where to add the nginx line in $site. The website is unchanged."
  backup=/root/$(basename "$site").bak-$(date +%F-%H%M%S)
  cp "$site" "$backup"
  sed -i -E "s#^(\s*)(location\s+/virtual-classrooms/api/)#\1$line\n\1\2#" "$site"
  if ! nginx -t 2>/dev/null; then cp "$backup" "$site"; fail "nginx did not accept the change, so it was undone. The website is unchanged."; fi
  echo "The old nginx file is saved as $backup"
fi
nginx -t 2>/dev/null || fail "nginx reports a problem and was not reloaded. Run: nginx -t"
systemctl reload nginx
echo "LIVE CLASS READY: https://www.sanjayfuloria.tech/immersive-class-demo/class.html"
