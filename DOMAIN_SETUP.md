# 🌐 Domain & Deployment Setup Guide

## Step 1: Choose Your Domain Name

### Recommended Domain Names for Your Store:

**Brandable Options:**
- `digitalstorepro.com` (matches your app name)
- `digitalempire.com`
- `instantdigital.com`
- `premiumtemplates.com`
- `digitalproducts.com`

**Descriptive Options:**
- `templatesmarket.com`
- `digitaldownloads.com`
- `instanttemplates.com`
- `protemplates.com`

**Creative Options:**
- `downloadly.com`
- `templatevault.com`
- `digitalgold.com`
- `instantaccess.com`

### Where to Buy Your Domain:

**Recommended Registrars:**
1. **Namecheap** (https://namecheap.com) - Best prices, free WHOIS privacy
2. **Cloudflare Registrar** (https://cloudflare.com) - At-cost pricing, integrated with Cloudflare
3. **Porkbun** (https://porkbun.com) - Cheap, free privacy protection
4. **Google Domains** (https://domains.google) - Clean interface, reliable

**Avoid:** GoDaddy (expensive renewals, aggressive upsells)

### Expected Costs:
- `.com` domain: $8-12/year
- `.store` domain: $3-50/year
- `.digital` domain: $30-50/year
- WHOIS privacy: FREE (with recommended registrars)

---

## Step 2: Deploy to Render.com

### 2.1 Create Render Account

1. Go to https://render.com
2. Click "Get Started" → Sign up with GitHub
3. Verify your email

### 2.2 Push Your Code to GitHub

```bash
# In your digital-store folder
git init
git add .
git commit -m "Initial deployment"

# Create new repo on GitHub, then:
git remote add origin https://github.com/YOUR_USERNAME/digital-store-pro.git
git branch -M main
git push -u origin main
```

### 2.3 Deploy on Render

1. **Create Web Service:**
   - Go to Render Dashboard
   - Click "New +" → "Web Service"
   - Connect your GitHub repository
   - Select the repo: `digital-store-pro`

2. **Configure Service:**
   ```
   Name: digital-store-pro
   Region: Oregon (or closest to your customers)
   Branch: main
   Root Directory: (leave blank)
   Runtime: Node
   Build Command: npm install
   Start Command: npm start
   Instance Type: Free (or Starter $7/month for always-on)
   ```

3. **Add Environment Variables:**
   ```
   NODE_ENV = production
   ```

4. **Add Persistent Disk (CRITICAL):**
   - Go to "Disks" tab in your service
   - Click "Add Disk"
   ```
   Name: store-data
   Mount Path: /app/data
   Size: 1 GB
   ```

5. **Deploy:**
   - Click "Create Web Service"
   - Wait 2-3 minutes for deployment
   - You'll get a URL like: `digital-store-pro.onrender.com`

### 2.4 Test Your Deployment

1. Open your Render URL
2. Test buying a product
3. Login to admin (password: admin2026)
4. Verify data persists after restart

---

## Step 3: Set Up Cloudflare

### 3.1 Create Cloudflare Account

1. Go to https://cloudflare.com
2. Sign up for FREE account
3. Verify email

### 3.2 Add Your Domain

1. Click "Add a Site"
2. Enter your domain (e.g., `digitalstorepro.com`)
3. Select **FREE plan**
4. Cloudflare will scan existing DNS records
5. Click "Continue"

### 3.3 Update Nameservers

Cloudflare will give you 2 nameservers like:
```
anna.ns.cloudflare.com
bob.ns.cloudflare.com
```

**Go to your domain registrar** (Namecheap, etc.) and:
1. Find "Nameservers" or "Custom DNS" settings
2. Replace existing nameservers with Cloudflare's
3. Save changes
4. Wait 5-30 minutes for propagation

### 3.4 Configure DNS in Cloudflare

Once nameservers are active:

1. **Add A Record (if using Render's IP):**
   - Get Render's IP from service settings
   - Type: A
   - Name: @ (or www)
   - IPv4: [Render IP]
   - Proxy: ✅ Proxied (orange cloud)

2. **Add CNAME Record (Recommended for Render):**
   ```
   Type: CNAME
   Name: www
   Target: digital-store-pro.onrender.com
   Proxy: ✅ Proxied (orange cloud)
   ```

   ```
   Type: CNAME
   Name: @
   Target: digital-store-pro.onrender.com
   Proxy: ✅ Proxied (orange cloud)
   ```

### 3.5 Enable SSL/TLS

1. Go to **SSL/TLS** → **Overview**
2. Set encryption mode: **Full (strict)**
3. Go to **Edge Certificates**
4. Enable: **Always Use HTTPS**
5. Enable: **Automatic HTTPS Rewrites**

### 3.6 Additional Cloudflare Settings

**Speed:**
- Enable **Auto Minify** (JavaScript, CSS, HTML)
- Enable **Brotli** compression
- Enable **Early Hints**

**Security:**
- Set **Security Level** to Medium
- Enable **Browser Integrity Check**
- Enable **Challenge Passage** (30 minutes)

**Caching:**
- Set **Browser Cache TTL** to 1 month
- Enable **Always Online**

---

## Step 4: Configure Custom Domain in Render

### 4.1 Add Custom Domain to Render

1. Go to your Render service
2. Click "Settings" → "Custom Domains"
3. Click "Add Custom Domain"
4. Enter: `yourdomain.com`
5. Click "Add Domain"
6. Repeat for `www.yourdomain.com`

### 4.2 Verify DNS

Render will show you DNS records to add. They should match what you set in Cloudflare.

Wait for verification (usually 5-15 minutes).

### 4.3 SSL Certificate

Render will automatically provision a free SSL certificate from Let's Encrypt once DNS is verified.

---

## Step 5: Update App Configuration

### 5.1 Update server.js

Edit your `server.js` CONFIG section:

```javascript
const CONFIG = {
  PAYPAL_EMAIL: 'erreny928@gmail.com',
  ADMIN_PASSWORD: 'NEW_STRONG_PASSWORD_HERE',  // ⚠️ CHANGE THIS!
  STORE_NAME: 'Digital Store Pro',
  PAYPAL_FEE_RATE: 0.029,
  PAYPAL_FEE_FIXED: 0.30,
  SITE_URL: 'https://yourdomain.com',  // ← ADD THIS
  PRODUCT_FILES: {
    // ... existing config
  }
};
```

### 5.2 Update PayPal Return URLs

In `server.js`, update the PayPal URL generation:

```javascript
const paypalUrl = `https://www.paypal.com/cgi-bin/webscr?cmd=_xclick&business=${encodeURIComponent(CONFIG.PAYPAL_EMAIL)}&item_name=${encodeURIComponent(product.title)}&amount=${product.price}&currency_code=USD&return=${encodeURIComponent(CONFIG.SITE_URL)}/payment-success?tx=${transaction.id}&cancel_return=${encodeURIComponent(CONFIG.SITE_URL)}/payment-cancel`;
```

### 5.3 Commit and Push

```bash
git add .
git commit -m "Update domain configuration"
git push origin main
```

Render will automatically redeploy.

---

## Step 6: Test Everything

### ✅ Pre-Launch Checklist

- [ ] Domain purchased and active
- [ ] Code deployed to Render
- [ ] Cloudflare nameservers updated
- [ ] DNS records configured
- [ ] SSL certificate active
- [ ] Custom domain working in Render
- [ ] Admin password changed
- [ ] Test purchase completed
- [ ] Download working
- [ ] Admin dashboards accessible
- [ ] HTTPS working
- [ ] www and non-www both work

### Test URLs:
- `https://yourdomain.com`
- `https://www.yourdomain.com`
- Both should redirect and work

---

## Step 7: Post-Launch Setup

### 7.1 Update PayPal Settings

1. Login to PayPal → Account Settings
2. Update business email if needed
3. Enable IPN (Instant Payment Notification) for auto-confirmation
4. Set return URL to: `https://yourdomain.com/payment-success`

### 7.2 Setup Monitoring

**Render Dashboard:**
- Monitor logs: `https://dashboard.render.com/web/digital-store-pro/logs`
- Set up alerts for errors
- Monitor request count and response times

**Uptime Monitoring:**
- Use UptimeRobot (free): https://uptimerobot.com
- Monitor: `https://yourdomain.com/api/products`
- Get alerts if site goes down

### 7.3 Setup Email

**Option A: Use PayPal email**
- Keep using: erreny928@gmail.com

**Option B: Custom email**
- Set up: support@yourdomain.com
- Use Zoho Mail (free for 5 users) or Google Workspace ($6/month)

### 7.4 Setup Analytics

**Google Analytics (Free):**
1. Go to https://analytics.google.com
2. Create property for yourdomain.com
3. Add tracking code to `public/index.html`

**Or use Plausible (Privacy-focused, $9/month):**
- No cookie banner needed
- GDPR compliant
- Simple dashboard

---

## Step 8: Marketing Launch

### 8.1 Social Media Setup

Create accounts with your domain:
- Instagram: @yourdomain
- Twitter/X: @yourdomain
- Facebook: Your Domain
- TikTok: @yourdomain

### 8.2 Launch Promotion

**First Week Offer:**
```
🎉 GRAND OPENING! 🎉

Get 20% OFF all digital products!
Use code: LAUNCH20

✅ Instant Download
✅ Lifetime Access
✅ Money-Back Guarantee

Shop now: https://yourdomain.com
```

### 8.3 Submit to Directories

Submit your store to:
- Product Hunt: https://producthunt.com
- Indie Hackers: https://indiehackers.com
- Hacker News: https://news.ycombinator.com
- Reddit: r/SideProject, r/Entrepreneur

---

## 🎯 Complete Timeline

| Step | Time | Status |
|------|------|--------|
| 1. Buy domain | 5 min | ⏳ |
| 2. Deploy to Render | 10 min | ⏳ |
| 3. Setup Cloudflare | 15 min | ⏳ |
| 4. Configure custom domain | 10 min | ⏳ |
| 5. Update app config | 5 min | ⏳ |
| 6. Test everything | 10 min | ⏳ |
| 7. Post-launch setup | 20 min | ⏳ |
| 8. Marketing launch | 30 min | ⏳ |

**Total Time: ~2 hours**

---

## 💰 Total Costs

| Item | Cost | Frequency |
|------|------|-----------|
| Domain (.com) | $10 | /year |
| Render (Free tier) | $0 | /month |
| Render (Starter, optional) | $7 | /month |
| Cloudflare | $0 | /month |
| SSL Certificate | $0 | /month |
| **Total (Free tier)** | **$10** | **/year** |
| **Total (Starter)** | **$94** | **/year** |

---

## 🆘 Troubleshooting

### Domain not resolving?
- Check nameservers (can take 24-48 hours)
- Verify DNS records in Cloudflare
- Clear browser cache

### SSL not working?
- Set SSL mode to "Full (strict)" in Cloudflare
- Wait 5-10 minutes for certificate
- Check "Always Use HTTPS" is enabled

### Render not deploying?
- Check build logs in Render dashboard
- Verify package.json has start script
- Ensure all dependencies in package.json

### Data lost on restart?
- Verify disk is mounted at `/app/data`
- Check disk size (needs at least 1GB)
- Confirm disk is attached to service

---

## 📞 Need Help?

**Render Support:** https://render-community.onrender.com  
**Cloudflare Support:** https://support.cloudflare.com  
**Domain Registrar:** Check your registrar's help docs

---

## ✅ You're Live!

Once complete:
- Your store: `https://yourdomain.com`
- Admin access: Click "🔐 Admin" button
- Start selling! 🚀

**Next Steps:**
1. Share on social media
2. Run launch promotion
3. Monitor sales daily
4. Scale as you grow

Good luck! 🎉
