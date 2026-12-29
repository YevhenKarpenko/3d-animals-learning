#!/bin/zsh
# Double-click to open the site on this Mac: http://localhost:8801
# To stop it, press Ctrl+C or close this window.
cd "$(dirname "$0")" || exit 1
PORT=8801
up() { curl -s --max-time 2 "http://127.0.0.1:$PORT/" | grep -q 'js/app.js'; }
if up; then echo "Сайт уже работает: http://localhost:$PORT"; open "http://localhost:$PORT/"; exit 0; fi
NODE=$(command -v node || ls -t ~/.nvm/versions/node/*/bin/node /opt/homebrew/bin/node /usr/local/bin/node 2>/dev/null | head -1)
( for i in {1..50}; do up && break; sleep 0.2; done; up && open "http://localhost:$PORT/" ) &
echo "Сайт работает: http://localhost:$PORT   Чтобы остановить, нажми Ctrl+C."
if [ -n "$NODE" ]; then "$NODE" tools/serve.mjs $PORT; else python3 -m http.server $PORT --bind 127.0.0.1 --directory site; fi
