#!/bin/bash
# scripts/setup-ssl.sh

DOMAIN="egtc-fuel.store"
EMAIL="admin@egtc-fuel.store"

echo "Setting up SSL certificate for $DOMAIN..."

# Stop NGINX temporarily
docker-compose down

# Get SSL certificate using certbot
sudo certbot certonly --standalone \
  --email $EMAIL \
  --agree-tos \
  --no-eff-email \
  --domains $DOMAIN,www.$DOMAIN

# Copy certificates to project
sudo mkdir -p ./ssl
sudo cp /etc/letsencrypt/live/$DOMAIN/fullchain.pem ./ssl/
sudo cp /etc/letsencrypt/live/$DOMAIN/privkey.pem ./ssl/
sudo chown -R $USER:$USER ./ssl

echo "✅ SSL certificates copied to ./ssl/"
echo "🔄 Starting services with SSL..."

# Start services
docker-compose up -d

echo "✅ SSL setup complete!"
echo "🌐 Your EGTC Fuel Management System is now available at: https://$DOMAIN"