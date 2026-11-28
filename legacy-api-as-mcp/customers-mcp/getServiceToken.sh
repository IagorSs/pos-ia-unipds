# Get from ../nodejs-fastify-mongodb-crud-z/.env
ADMIN_SUPER_SECRET=THE_INCREDIBLE_ADMIN_SECRET_SUPER_SECRET

# Get host from docker if using or localhost if is on the root
HOST=nodejs-fastify-mongodb-crud-z-api01-test-1

RES=$(curl -X POST http://$HOST:9999/v1/auth/service-token \
  -H "Content-Type: application/json" \
  -d @- <<EOF
{
  "adminSuperSecret": "$ADMIN_SUPER_SECRET",
  "username": "erickwendel",
  "password": "123123"
}
EOF
)

echo $RES