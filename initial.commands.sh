#!/bin/bash

# initial db
docker exec -it psycho-realm-web_api-1 /bin/sh
npm run prisma:migrate
npm run prisma:seed

# backup db
docker exec -t postgresql pg_dumpall -c -U old_user > db_backup.sql
# remove all data in db (remove volume of postgredb and others)
docker-compose down -v

# find env of containers
docker exec -it postgresql env

# connect to db
psql -h postgresql -p 5432 -U REDACTED_DB_USER -d lof_main

# docker logs for container
docker logs psycho-realm-web_api-1

# Clean up old images, stopped containers, unused volumes, and networks
docker system prune -af --volumes

# add new nginx config to site enable
sudo ln -s /etc/nginx/sites-available/app.fortunehunters.org /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl reload nginx
