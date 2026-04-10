[central-admin-creation.service]

1. create central user
2. write mq_outbox
--------------------------------
(transaction commit)

[MQ Publisher]

3. publish to RabbitMQ

[login-service consumer]

4. provision tenant user


[central-service]
   ↓
mq_outbox

[MQ publisher]
   ↓
RabbitMQ

[login-service consumer]
   ↓
auth.service.provisionTenantUserLogin()