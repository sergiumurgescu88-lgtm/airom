#!/bin/bash
# Backup automat pentru SSociety data
BACKUP_DIR="/root/upss/backups"
DATE=$(date +%Y-%m-%d_%H%M)
mkdir -p $BACKUP_DIR
tar -czf "$BACKUP_DIR/ssociety-data-$DATE.tar.gz" -C /root/upss data/
# Păstrează doar ultimele 7 backup-uri
ls -t $BACKUP_DIR/ssociety-data-*.tar.gz | tail -n +8 | xargs -r rm
echo "[$(date)] Backup creat: ssociety-data-$DATE.tar.gz"
