#!/usr/bin/env bash
SOA6="/home/vodailoc/soa6"
PID_FILE="$SOA6/.pids"

if [ -f "$PID_FILE" ]; then
    while read -r pid; do
        [ -n "$pid" ] && kill "$pid" 2>/dev/null || true
    done < "$PID_FILE"
    rm -f "$PID_FILE"
fi

pkill -f "com.soa.lab" 2>/dev/null || true
pkill -f "http.server 3000" 2>/dev/null || true
echo "Stopped all SOA6 services."
