#!/bin/sh
set -e
cd /var/www/html
if [ ! -f vendor/autoload.php ]; then
  echo "[em-taxi] vendor/ missing — running composer install..."
  composer install --no-interaction --optimize-autoloader
fi
exec docker-php-entrypoint "$@"
