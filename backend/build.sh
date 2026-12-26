#!/usr/bin/env bash
# exit on error
set -o errexit

pip install -r requirements.txt

python manage.py collectstatic --no-input
python manage.py migrate

# Create or refresh the demo accounts and sample data when a password is set
if [ -n "$DEMO_PASSWORD" ]; then
  python manage.py seed_demo
fi
