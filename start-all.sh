#!/usr/bin/env bash
set -e

SOA6="$(cd "$(dirname "$0")" && pwd)"
LOG_DIR="$SOA6/logs"
PID_FILE="$SOA6/.pids"

mkdir -p "$LOG_DIR"
: > "$PID_FILE"

start_service() {
    local name="$1"
    local dir="$2"
    echo "Starting $name..."
    (cd "$dir" && ./mvnw -q spring-boot:run > "$LOG_DIR/$name.log" 2>&1) &
    echo "$!" >> "$PID_FILE"
}

start_service "auth-service" "$SOA6/auth-service"
start_service "product-service" "$SOA6/product-service"
start_service "order-service" "$SOA6/order-service"
start_service "report-service" "$SOA6/report-service"

echo "Starting soa6 client on http://localhost:3000 ..."
(cd "$SOA6" && python3 -m http.server 3000 > "$LOG_DIR/client.log" 2>&1) &
echo "$!" >> "$PID_FILE"

echo "Waiting for services (8080, 8081, 8082, 8083, 3000)..."
for port in 8080 8081 8082 8083 3000; do
    for i in $(seq 1 40); do
        if ss -tln 2>/dev/null | grep -q ":$port "; then
            echo "  - Port $port ready"
            break
        fi
        sleep 1
    done
done

echo "Done. Open http://localhost:3000"
