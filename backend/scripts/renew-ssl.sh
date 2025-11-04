#!/bin/bash
# SSL certificate renewal script for egtc-fuel.store

cd /opt/egtc-fuel-system

echo "Starting SSL renewal: $(date)"

# Renew certificate
sudo certbot renew --quiet

if [ $? -eq 0 ]; then
  echo "✅ SSL renewal successful"
  
  # Copy new certificates
  sudo cp /etc/letsencrypt/live/egtc-fuel.store/fullchain.pem ./ssl/
  sudo cp /etc/letsencrypt/live/egtc-fuel.store/privkey.pem ./ssl/
  sudo chown -R $USER:$USER ./ssl/
  
  # Reload NGINX in Docker
  docker-compose exec nginx nginx -s reload
  
  echo "✅ NGINX reloaded with new certificates"
  
  # Log success
  echo "$(date): SSL renewal completed successfully" >> /var/log/ssl-renew.log
else
  echo "❌ SSL renewal failed"
  
  # Log failure
  echo "$(date): SSL renewal failed" >> /var/log/ssl-renew.log
  
  # Send alert to admin
  echo "SSL renewal failed for egtc-fuel.store" | mail -s "SSL Renewal Failed" admin@egtc-fuel.store
fi

echo "SSL renewal job completed: $(date)"