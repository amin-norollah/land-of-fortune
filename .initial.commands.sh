#!/bin/bash

# initial db
sudo docker exec -it psycho-realm-web_api-1 /bin/sh
npm run prisma:migrate
npm run prisma:seed

# backup db
sudo docker exec -t postgresql pg_dumpall -c -U old_user > db_backup.sql
# remove all data in db (remove volume of postgredb and others)
sudo docker-compose down -v

# find env of containers
sudo docker exec -it postgresql env
sudo docker exec -it postgresql bash
sudo docker exec -it postgresql /bin/sh

# docker logs for container
sudo docker logs psycho-realm-web_api-1

# Clean up old images, stopped containers, unused volumes, and networks
sudo docker system prune -af --volumes

# add new nginx config to site enable
sudo ln -s /etc/nginx/sites-available/app.fortunehunters.org /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl reload nginx

##NOTE: DB
# connect to db (pass: REDACTED_DB_PASSWORD)
psql -h postgresql -p 5432 -U REDACTED_DB_USER -d lof_main
#db list
\l
#db connect
\c lof_main
# table list
\dt
# table select
SELECT * FROM User LIMIT 10;
# exit psql
\q
# drop the db
psql -h postgresql -p 5432 -U REDACTED_DB_USER -d postgres -c "DROP DATABASE lof_main WITH (FORCE);"

## redis
#TODO: reset each time db changes
# in redis container
redis-cli -h localhost -p 6379 -a REDACTED_REDIS_PASSWORD
# flush data
FLUSHALL
# or
sudo npx redis-cli --auth REDACTED_REDIS_PASSWORD FLUSHALL
#reset container
sudo docker restart redis-db

TODO: for access to pgadmin
sudo ufw allow 5432/tcp
sudo ufw deny 5432/tcp

sudo ufw allow from <YOUR_VPS_IP>:80 to any port 5432 proto tcp

