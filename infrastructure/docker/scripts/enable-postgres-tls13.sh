#!/usr/bin/env bash
set -euo pipefail

if [[ $# -lt 2 ]]; then
  echo "Usage: $0 <container_name> <db_name> [db_user] [dns_name]" >&2
  echo "Example: $0 tenant_b_db tenant_b_db postgres tenant_b_db" >&2
  exit 1
fi

CONTAINER_NAME="$1"
DB_NAME="$2"
DB_USER="${3:-postgres}"
DNS_NAME="${4:-$CONTAINER_NAME}"

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
CERT_DIR="$SCRIPT_DIR/../certs/$CONTAINER_NAME"
CRT_PATH="$CERT_DIR/server.crt"
KEY_PATH="$CERT_DIR/server.key"

mkdir -p "$CERT_DIR"

if [[ ! -f "$CRT_PATH" || ! -f "$KEY_PATH" ]]; then
  openssl req -x509 -nodes -newkey rsa:2048 \
    -keyout "$KEY_PATH" \
    -out "$CRT_PATH" \
    -days 3650 \
    -subj "/CN=$DNS_NAME" \
    -addext "subjectAltName=DNS:$DNS_NAME,DNS:localhost,IP:127.0.0.1"
fi

chmod 600 "$KEY_PATH"
chmod 644 "$CRT_PATH"

# Copy certs into container

docker cp "$CRT_PATH" "$CONTAINER_NAME":/var/lib/postgresql/server.crt

docker cp "$KEY_PATH" "$CONTAINER_NAME":/var/lib/postgresql/server.key

# PostgreSQL requires strict permissions on key file

docker exec "$CONTAINER_NAME" sh -lc "chown postgres:postgres /var/lib/postgresql/server.crt /var/lib/postgresql/server.key && chmod 600 /var/lib/postgresql/server.key && chmod 644 /var/lib/postgresql/server.crt"

# Enable TLSv1.3

docker exec -i -u postgres "$CONTAINER_NAME" psql -d "$DB_NAME" -v ON_ERROR_STOP=1 <<SQL
ALTER SYSTEM SET ssl = 'on';
ALTER SYSTEM SET ssl_cert_file = '/var/lib/postgresql/server.crt';
ALTER SYSTEM SET ssl_key_file = '/var/lib/postgresql/server.key';
ALTER SYSTEM SET ssl_min_protocol_version = 'TLSv1.3';
SQL

# Restart to apply SSL settings

docker restart "$CONTAINER_NAME" >/dev/null

# Verify

docker exec -i "$CONTAINER_NAME" psql -U "$DB_USER" -d "$DB_NAME" -Atqc "show ssl; show ssl_min_protocol_version;"

echo "TLSv1.3 enabled for $CONTAINER_NAME (db=$DB_NAME, user=$DB_USER, dns=$DNS_NAME)"
