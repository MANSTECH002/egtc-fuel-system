#!/bin/bash
# Daily encrypted backup script for EGTC Fuel Management System

# Configuration
BACKUP_DIR="/opt/egtc-fuel-system/backups"
DATE=$(date +%Y%m%d_%H%M)
DB_NAME="egtc_fuel"
DB_USER="egtc_user"
DB_PASS="your_db_password_here"  # Use environment variable in production
GPG_RECIPIENT="audit@egtc-fuel.store"  # Your auditor's public key email

# Create backup directory if it doesn't exist
mkdir -p $BACKUP_DIR

echo "Starting backup: $(date)"

# Create database dump
mysqldump -u$DB_USER -p$DB_PASS $DB_NAME | gzip > $BACKUP_DIR/db_$DATE.sql.gz

# Encrypt with GPG
gpg --encrypt --recipient $GPG_RECIPIENT --output $BACKUP_DIR/db_$DATE.sql.gz.gpg $BACKUP_DIR/db_$DATE.sql.gz

# Remove unencrypted file
rm $BACKUP_DIR/db_$DATE.sql.gz

# Keep only last 30 days of backups
find $BACKUP_DIR -name "db_*.gpg" -mtime +30 -delete

echo "Backup completed: $BACKUP_DIR/db_$DATE.sql.gz.gpg"
echo "Backup size: $(du -h $BACKUP_DIR/db_$DATE.sql.gz.gpg | cut -f1)"

# Log backup
echo "$(date): Backup completed - $BACKUP_DIR/db_$DATE.sql.gz.gpg" >> /var/log/egtc-backup.log