#!/bin/bash

# ============================================
#  Digital Store Pro - Production Setup
#  Domain: digitalstorepro.online
# ============================================

echo "╔══════════════════════════════════════════════════════════╗"
echo "║  Digital Store Pro - Production Config Setup             ║"
echo "║  Domain: digitalstorepro.online                          ║"
echo "╚══════════════════════════════════════════════════════════╝"
echo ""

# Prompt for new admin password
echo " Enter a new admin password (min 8 characters):"
read -s NEW_PASSWORD

if [ ${#NEW_PASSWORD} -lt 8 ]; then
    echo "❌ Password too short! Minimum 8 characters."
    exit 1
fi

echo ""
echo "️  Updating configuration..."

# Create .env file for future use
cat > .env << ENVEOF
NODE_ENV=production
ADMIN_PASSWORD=${NEW_PASSWORD}
PAYPAL_EMAIL=erreny928@gmail.com
SITE_URL=https://digitalstorepro.online
ENVEOF

# Update server.js with new domain
sed -i "s|SITE_URL: 'https://localhost:3000'|SITE_URL: 'https://digitalstorepro.online'|" server.js
sed -i "s|ADMIN_PASSWORD: 'admin2026'|ADMIN_PASSWORD: '${NEW_PASSWORD}'|" server.js

# Create Procfile if not exists
if [ ! -f Procfile ]; then
    echo "web: node server.js" > Procfile
fi

# Create render.yaml
cat > render.yaml << RENDEREOF
services:
  - type: web
    name: digital-store-pro
    env: node
    buildCommand: npm install --production
    startCommand: npm start
    envVars:
      - key: NODE_ENV
        value: production
      - key: ADMIN_PASSWORD
        value: ${NEW_PASSWORD}
      - key: SITE_URL
        value: https://digitalstorepro.online
    disk:
      name: store-data
      mountPath: /app/data
      sizeGB: 1
RENDEREOF

echo ""
echo "✅ Configuration updated!"
echo ""
echo "📋 Next Steps:"
echo "   1. git add . && git commit -m 'Production setup for digitalstorepro.online'"
echo "   2. git push origin main"
echo "   3. Deploy to Render.com"
echo "   4. Setup Cloudflare DNS"
echo ""
echo "🔐 New admin password set. Save it somewhere safe!"
echo ""
echo "Your store will be live at: https://digitalstorepro.online"
echo ""
