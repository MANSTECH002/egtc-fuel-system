# 1. Clone repository
git clone https://github.com/your-repo/egtc-fuel-system.git
cd egtc-fuel-system

# 2. Create environment files
cp .env.example .env
# Edit .env with your secrets

# 3. Create directory structure
mkdir -p backend/uploads/{evidence,invoices,dispenses}
mkdir -p ssl backups docs/user-guides
sudo chown -R $USER:$USER backend/uploads

# 4. Get SSL certificate for egtc-fuel.store
sudo certbot certonly --standalone -d egtc-fuel.store -d www.egtc-fuel.store
sudo cp /etc/letsencrypt/live/egtc-fuel.store/fullchain.pem ./ssl/
sudo cp /etc/letsencrypt/live/egtc-fuel.store/privkey.pem ./ssl/
sudo chown -R $USER:$USER ./ssl

# 5. Build and deploy
docker-compose up -d --build

# 6. Initialize database
docker-compose exec backend mysql -u egtc_user -p egtc_fuel < backend/db/schema.sql

# 7. Create admin user
docker-compose exec backend node scripts/create-admin.js

# 8. Set up cron jobs
echo "0 2 * * * docker-compose -f /opt/egtc-fuel-system/docker-compose.yml run --rm backend node /scripts/backup.js" | crontab -
echo "0 1 * * * docker-compose -f /opt/egtc-fuel-system/docker-compose.yml run --rm backend node /scripts/expiry-cron.js" | crontab -
echo "0 3 * * 1 /opt/egtc-fuel-system/scripts/renew-ssl.sh" | crontab -