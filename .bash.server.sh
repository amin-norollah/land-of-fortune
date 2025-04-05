#!/bin/bash
#IMPORTANT: INITIAL SERVER

# Update package list
sudo apt update

# Install PostgreSQL and PostgreSQL contrib
sudo apt install postgresql postgresql-contrib -y

# Install Docker prerequisites
sudo apt install apt-transport-https ca-certificates curl software-properties-common -y

# Add Docker's GPG key
curl -fsSL https://download.docker.com/linux/ubuntu/gpg | sudo gpg --dearmor -o /usr/share/keyrings/docker-archive-keyring.gpg

# Add Docker repository to APT sources
echo "deb [arch=amd64 signed-by=/usr/share/keyrings/docker-archive-keyring.gpg] https://download.docker.com/linux/ubuntu $(lsb_release -cs) stable" | sudo tee /etc/apt/sources.list.d/docker.list > /dev/null

# Install Docker
sudo apt update
sudo apt install docker-ce -y

# Allow SSH through UFW
sudo ufw allow ssh

# Allow PostgreSQL access from the VPS IP address (<YOUR_VPS_IP>)
sudo ufw allow from <YOUR_VPS_IP> to any port 5432

# Allow PostgreSQL access from Docker's default bridge network (172.17.0.0/16)
sudo ufw allow from 172.17.0.0/16 to any port 5432

# Enable UFW firewall
sudo ufw enable

# Edit PostgreSQL configuration to listen on localhost and the VPS IP
sudo sed -i "s/#listen_addresses = 'localhost'/listen_addresses = 'localhost, <YOUR_VPS_IP>, 172.17.0.1'/" /etc/postgresql/14/main/postgresql.conf

# Add PostgreSQL access rules for your IP and Docker network in pg_hba.conf
echo "host    all             all             <YOUR_VPS_IP>/32           md5" | sudo tee -a /etc/postgresql/14/main/pg_hba.conf
echo "host    all             all             172.17.0.0/16             md5" | sudo tee -a /etc/postgresql/14/main/pg_hba.conf

# Restart PostgreSQL to apply changes
sudo systemctl restart postgresql

# Check UFW status to confirm rules
sudo ufw status

# Connecting GitHub CI/CD to the Server
# Set Up SSH Access with GitHub Actions
ssh-keygen -t rsa -b 4096 -C "<your-email@example.com>"

# Append the public key to the authorized_keys file
cat ~/.ssh/id_rsa.pub >> ~/.ssh/authorized_keys

# MANUAL - Add the Public Key as a Deploy Key in GitHub in its setting section
cat ~/.ssh/id_rsa.pub

# MANUAL - copy ssh private key to Github secret variable
cat ~/.ssh/id_rsa

# Install Docker Compose
sudo curl -L "https://github.com/docker/compose/releases/latest/download/docker-compose-$(uname -s)-$(uname -m)" -o /usr/local/bin/docker-compose
sudo chmod +x /usr/local/bin/docker-compose
sudo ln -s /usr/local/bin/docker-compose /usr/bin/docker-compose
docker-compose --version

# Install grep for cicd copy env
sudo apt install grep

# Install nginix
sudo apt install nginx -y
sudo systemctl start nginx
sudo systemctl enable nginx
sudo ufw allow 'Nginx Full'
# creating reserve proxy for subdomains
sudo nano /etc/nginx/sites-available/api.fortunehunters.org
#copy following and press ctrl+o
# server {
#     listen 80;
#     server_name api.fortunehunters.org;

#     location / {
#         proxy_pass http://localhost:3000;
#         proxy_set_header Host $host;
#         proxy_set_header X-Real-IP $remote_addr;
#         proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
#         proxy_set_header X-Forwarded-Proto $scheme;

#         # Timeout and buffering settings (optional)
#         proxy_connect_timeout 60s;
#         proxy_read_timeout 60s;
#         proxy_send_timeout 60s;
#         proxy_buffer_size 128k;
#         proxy_buffers 4 256k;
#         proxy_busy_buffers_size 256k;
#         proxy_temp_file_write_size 256k;
#     }

#     # Error handling (optional)
#     error_page 502 503 504 /50x.html;
#     location = /50x.html {
#         root /usr/share/nginx/html;
#     }
# }

sudo ln -s /etc/nginx/sites-available/api.fortunehunters.org /etc/nginx/sites-enabled/

# Secure the Subdomain with SSL
sudo apt install certbot python3-certbot-nginx
sudo certbot --nginx -d api.fortunehunters.org

# ncdu is a lightweight, command-line disk usage analyzer.
sudo apt install ncdu
sudo ncdu /

# Fail2Ban protects your server from brute-force login
sudo apt install fail2ban -y
sudo nano /etc/fail2ban/jail.local
# add following
# [sshd]
# enabled = true
# maxretry = 3
# bantime  = 3600
sudo systemctl restart fail2ban

# Changing the default SSH port
# Open the file in a text editor:

# bash
# Copy code
# sudo nano /etc/ssh/sshd_config
# 2. Find and Modify the Port Directive
# Look for the line that defines the SSH port. It will look like this:

# plaintext
# Copy code
# #Port 22
# Uncomment this line (remove the #) and change 22 to your desired port number. For example, to change the SSH port to 2222:

# plaintext
# Copy code
# Port 2222
# You can use any unused port above 1024 (as ports below this are reserved for system use). Commonly used alternatives include 2222, 2200, or 2022.

# 3. Update the Firewall Rules
# After changing the SSH port, you need to allow traffic on the new port in your firewall.

# If you are using UFW (Uncomplicated Firewall):

# Allow the new port (e.g., 2222):

# bash
# Copy code
# sudo ufw allow 2222/tcp
# After that, remove the rule for port 22:

# bash
# Copy code
# sudo ufw delete allow 22/tcp
# Then reload the firewall rules:

# bash
# Copy code
# sudo ufw reload
# If you are using iptables:

# You can add a rule to allow the new SSH port (replace 2222 with your chosen port):

# bash
# Copy code
# sudo iptables -A INPUT -p tcp --dport 2222 -j ACCEPT
# To make the change permanent, you need to save the rules:

# bash
# Copy code
# sudo apt-get install iptables-persistent
# sudo service iptables save
# 4. Restart the SSH Service
# After editing the sshd_config file and updating the firewall, restart the SSH service to apply the changes:

# bash
# Copy code
# sudo systemctl restart sshd
# For CentOS or RHEL systems, the service might be called sshd:

# bash
# Copy code
# sudo systemctl restart sshd
# 5. Test the New SSH Port
# Before you log out of your current SSH session, open a new terminal window and attempt to connect to the server using the new SSH port:

# bash
# Copy code
# ssh -p 2222 your_user@your_server_ip
# This ensures that you can still access the server using the new port.

##########
# install mongodb
