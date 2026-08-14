# 🚀 DEPLOYMENT GUIDE - Digital Store Pro

Your store is production-ready! Choose your deployment platform below.

---

## ✅ PRE-DEPLOYMENT CHECKLIST

Before deploying, update these settings in `server.js`:

```javascript
const CONFIG = {
  PAYPAL_EMAIL: 'erreny928@gmail.com',  // ✓ Your PayPal
  ADMIN_PASSWORD: 'CHANGE_THIS_TO_STRONG_PASSWORD',  // ⚠️ CHANGE THIS!
  // ... rest of config
};
```

**Security Actions:**
- [ ] Change admin password to something strong (12+ characters)
- [ ] Verify PayPal email is correct
- [ ] Test all features locally first
- [ ] Ensure product files exist in `/products` folder

---

## 🐳 OPTION 1: DOCKER (Recommended for VPS/Cloud)

### Prerequisites
- Docker installed
- Domain name (optional but recommended)
- SSL certificate (Let's Encrypt - free)

### Deploy Steps

1. **Build the image:**
```bash
docker build -t digital-store-pro .
```

2. **Run the container:**
```bash
docker run -d \
  --name digital-store \
  -p 3000:3000 \
  -v store-data:/app/data \
  --restart unless-stopped \
  digital-store-pro
```

3. **Or use Docker Compose (easier):**
```bash
docker-compose up -d
```

4. **View logs:**
```bash
docker logs -f digital-store-pro
```

5. **Stop:**
```bash
docker-compose down
```

### Recommended Hosting Providers
- **DigitalOcean** ($5-20/month) - Simple, reliable
- **Vultr** ($5-10/month) - Good performance
- **Linode** ($5-10/month) - Developer-friendly
- **AWS Lightsail** ($5/month) - Amazon's simple VPS

### Setup with Nginx Reverse Proxy (for custom domain)

1. Install Nginx:
```bash
sudo apt update
sudo apt install nginx
```

2. Create site config `/etc/nginx/sites-available/digital-store`:
```nginx
server {
    listen 80;
    server_name yourdomain.com;

    location / {
        proxy_pass http://localhost:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
    }
}
```

3. Enable SSL with Let's Encrypt:
```bash
sudo apt install certbot python3-certbot-nginx
sudo certbot --nginx -d yourdomain.com
```

---

## 🎯 OPTION 2: HEROKU (Easiest - Free Tier Available)

### Prerequisites
- Heroku account (free)
- Heroku CLI installed

### Deploy Steps

1. **Install Heroku CLI:**
```bash
# macOS
brew install heroku/brew/heroku

# Linux
curl https://cli-assets.heroku.com/install.sh | sh

# Windows
# Download from: https://devcenter.heroku.com/articles/heroku-cli
```

2. **Login to Heroku:**
```bash
heroku login
```

3. **Create Heroku app:**
```bash
heroku create your-store-name
```

4. **Add persistent storage (required for data):**
```bash
heroku addons:create heroku-postgresql:hobby-dev
```

5. **Deploy:**
```bash
git init
git add .
git commit -m "Initial commit"
git push heroku main
```

6. **Open your app:**
```bash
heroku open
```

### Limitations
- Free tier: App sleeps after 30 min inactivity
- Data resets on restart (need PostgreSQL addon for persistence)
- Cost: $7-25/month for persistent storage

---

## ▲ OPTION 3: VERCEL (Best for Serverless)

### Prerequisites
- Vercel account (free)
- Vercel CLI installed

### Deploy Steps

1. **Install Vercel CLI:**
```bash
npm i -g vercel
```

2. **Login:**
```bash
vercel login
```

3. **Deploy:**
```bash
vercel
```

4. **Follow prompts:**
- Set up and deploy? **Y**
- Which scope? **(your account)**
- Link to existing project? **N**
- Project name? **digital-store-pro**
- Directory? **./  (current directory)**
- Override settings? **N**

5. **Production deploy:**
```bash
vercel --prod
```

### Limitations
- Serverless = data resets on each deploy
- Need external database (Supabase, PlanetScale)
- Best for: High traffic, global CDN
- Cost: Free tier available, $20/month for pro

---

## 🎨 OPTION 4: RENDER (Great Balance)

### Prerequisites
- Render account (free)
- GitHub account

### Deploy Steps

1. **Push to GitHub:**
```bash
git init
git add .
git commit -m "Initial commit"
git remote add origin https://github.com/yourusername/digital-store.git
git push -u origin main
```

2. **Go to Render.com:**
   - Sign up/Login
   - Click "New +" → "Web Service"
   - Connect your GitHub repo

3. **Configure:**
   - **Name:** digital-store-pro
   - **Environment:** Node
   - **Build Command:** `npm install`
   - **Start Command:** `npm start`
   - **Plan:** Free (spins down after 15 min) or Starter ($7/month)

4. **Add Disk (for data persistence):**
   - Go to "Disks" tab
   - Click "Add Disk"
   - **Name:** store-data
   - **Mount Path:** `/app/data`
   - **Size:** 1 GB

5. **Deploy:**
   - Click "Create Web Service"
   - Wait for build (~2-3 minutes)

### Cost
- Free tier: Available (spins down)
- Starter: $7/month (always on)
- Standard: $15/month (more resources)

---

## ☁️ OPTION 5: RAILWAY (Developer Friendly)

### Prerequisites
- Railway account
- GitHub account

### Deploy Steps

1. **Install Railway CLI:**
```bash
npm i -g @railway/cli
```

2. **Login:**
```bash
railway login
```

3. **Initialize project:**
```bash
railway init
```

4. **Add volume (for data):**
```bash
railway volume create store-data
```

5. **Deploy:**
```bash
railway up
```

6. **Generate domain:**
```bash
railway domain
```

### Cost
- Free tier: $5 credit/month
- Hobby: $5/month
- Pro: $20/month

---

## 🔧 OPTION 6: MANUAL VPS (Most Control)

### Prerequisites
- Linux VPS (Ubuntu 20.04+)
- SSH access
- Basic Linux knowledge

### Deploy Steps

1. **Connect to server:**
```bash
ssh root@your-server-ip
```

2. **Install Node.js:**
```bash
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
sudo apt-get install -y nodejs
```

3. **Install Git:**
```bash
sudo apt install git
```

4. **Clone your repo (or upload files):**
```bash
cd /var/www
git clone https://github.com/yourusername/digital-store.git
cd digital-store
```

5. **Install dependencies:**
```bash
npm install --production
```

6. **Install PM2 (process manager):**
```bash
sudo npm install -g pm2
```

7. **Start with PM2:**
```bash
pm2 start server.js --name digital-store
pm2 startup
pm2 save
```

8. **Setup Nginx (see Docker section above)**

### Recommended VPS Providers
- **DigitalOcean** - $5/month for 1GB RAM
- **Vultr** - $5/month for 1GB RAM
- **Linode** - $5/month for 1GB RAM
- **Hetzner** - €3.79/month (Europe, great value)

---

## 📊 AFTER DEPLOYMENT

### 1. Test Everything
- [ ] Browse products
- [ ] Make a test purchase (Demo Buy)
- [ ] Login to admin
- [ ] Check Sales Agent dashboard
- [ ] Check Accountant dashboard
- [ ] Download a product

### 2. Setup Monitoring
```bash
# If using PM2
pm2 logs digital-store

# If using Docker
docker logs -f digital-store-pro
```

### 3. Backup Data
```bash
# Manual backup
docker cp digital-store-pro:/app/data ./backup

# Automated (cron job)
0 2 * * * docker cp digital-store-pro:/app/data /backups/store-$(date +\%Y\%m\%d)
```

### 4. Setup SSL (if not done)
- Use Cloudflare (free SSL + CDN)
- Or Let's Encrypt (free, auto-renew)

### 5. Custom Domain
- Point DNS to your server/VPS IP
- Update CONFIG in server.js if needed

---

## 💳 PAYPAL INTEGRATION

Your PayPal is already configured:
- **Email:** erreny928@gmail.com
- **Fees:** 2.9% + $0.30 per transaction
- **Payout:** Instant to PayPal balance, 1-3 days to bank

### Optional: PayPal IPN (Instant Payment Notification)

For automatic payment confirmation (advanced):

1. Go to PayPal → Account Settings → Website preferences
2. Enable "Instant Payment Notification"
3. Set IPN URL: `https://yourdomain.com/api/paypal/ipn`
4. Add IPN handler to server.js (contact support for code)

---

## 🎯 MARKETING CHECKLIST

After deployment:

- [ ] Share store link on social media
- [ ] Create Instagram/Facebook page
- [ ] Run initial promotion (20% off first 10 customers)
- [ ] Ask friends/family to buy & leave reviews
- [ ] Set up email list (Mailchimp free tier)
- [ ] Create content calendar (use your Social Media Calendar product!)

---

## 🆘 TROUBLESHOOTING

### Server won't start
```bash
# Check logs
pm2 logs digital-store
# or
docker logs digital-store-pro

# Common issues:
# - Port 3000 in use: Change PORT in server.js
# - Missing dependencies: npm install
# - Data folder missing: mkdir data
```

### Can't access admin
- Default password: `admin2026`
- Change in server.js CONFIG
- Clear browser cache

### Products not downloading
- Check `/products` folder exists
- Verify files are there: `ls products/`
- Check file permissions: `chmod 644 products/*`

### Data lost on restart
- Need persistent storage (volume/disk)
- Docker: `-v store-data:/app/data`
- VPS: Store data in `/var/www/digital-store/data`

---

## 📞 SUPPORT

**Email:** erreny928@gmail.com  
**Documentation:** See README.md  
**Issues:** Check logs first, then email support

---

## 🎉 CONGRATULATIONS!

Your digital products business is now LIVE!

**Next Steps:**
1. Deploy using guide above
2. Test everything thoroughly
3. Start marketing
4. Monitor sales daily
5. Scale as you grow

**Revenue Potential:**
- 10 sales/day = $4,500/month
- 50 sales/day = $22,500/month
- 100 sales/day = $45,000/month

Good luck! 🚀
