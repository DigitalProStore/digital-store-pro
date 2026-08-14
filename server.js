const express = require('express');
const path = require('path');
const crypto = require('crypto');
const db = require('./database');

const app = express();
const PORT = 3000;

// ===== CONFIGURATION =====
const CONFIG = {
  PAYPAL_EMAIL: process.env.PAYPAL_EMAIL || 'erreny928@gmail.com',
  ADMIN_PASSWORD: process.env.ADMIN_PASSWORD || 'admin2026',
  SESSION_SECRET: process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex'),
  PAYPAL_FEE_RATE: 0.029,
  PAYPAL_FEE_FIXED: 0.30,
  STORE_NAME: 'Digital Store Pro',
  SITE_URL: process.env.SITE_URL || 'http://localhost:3000',
  // Product ID -> file mapping
  PRODUCT_FILES: {
    1: 'resume_templates.txt',
    2: 'social_media_calendar.txt',
    3: 'budget_planner.txt',
    4: 'marketing_kit.txt',
    5: 'meal_planner.txt',
    6: 'wedding_planner.txt',
    7: 'fitness_tracker.txt',
    8: 'lightroom_presets.txt'
  }
};

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, 'public')));

// Serve product files only through authenticated download route
app.use('/products', (req, res) => res.status(403).json({ error: 'Forbidden' }));

// Initialize products
db.initializeProducts();

// ===== SESSION MANAGEMENT =====
const sessions = new Map();

function createSession() {
  const token = crypto.randomBytes(24).toString('hex');
  sessions.set(token, { created: Date.now(), authenticated: true });
  return token;
}

function isAuthenticated(req) {
  const token = req.headers['x-admin-token'];
  return token && sessions.has(token);
}

// Admin auth middleware
function adminOnly(req, res, next) {
  if (!isAuthenticated(req)) {
    return res.status(401).json({ error: 'Admin authentication required' });
  }
  next();
}

// ===== AUTH ROUTES =====
app.post('/api/admin/login', (req, res) => {
  const { password } = req.body;
  if (password === CONFIG.ADMIN_PASSWORD) {
    const token = createSession();
    res.json({ success: true, token });
  } else {
    res.status(401).json({ error: 'Invalid password' });
  }
});

app.post('/api/admin/logout', adminOnly, (req, res) => {
  const token = req.headers['x-admin-token'];
  sessions.delete(token);
  res.json({ success: true });
});

app.get('/api/admin/check', (req, res) => {
  res.json({ authenticated: isAuthenticated(req) });
});

// ===== PRODUCT ROUTES =====
app.get('/api/products', (req, res) => {
  const products = db.getAllProducts();
  res.json(products);
});

app.get('/api/products/:id', (req, res) => {
  const product = db.getProduct(req.params.id);
  if (!product) return res.status(404).json({ error: 'Product not found' });
  res.json(product);
});

// ===== CUSTOMER ROUTES =====
app.post('/api/customers', (req, res) => {
  const { name, email } = req.body;
  if (!name || !email) return res.status(400).json({ error: 'Name and email required' });
  let customer = db.getCustomerByEmail(email);
  if (customer) return res.json(customer);
  customer = db.addCustomer({ name, email });
  res.status(201).json(customer);
});

app.get('/api/customers', adminOnly, (req, res) => {
  res.json(db.getAllCustomers());
});

// ===== TRANSACTION ROUTES =====
app.post('/api/transactions', (req, res) => {
  const { productId, customerId, customerEmail, customerName } = req.body;
  const product = db.getProduct(productId);
  if (!product) return res.status(404).json({ error: 'Product not found' });
  
  let customer = db.getCustomerByEmail(customerEmail);
  if (!customer) {
    customer = db.addCustomer({ name: customerName || 'Guest', email: customerEmail });
  }
  
  const transaction = db.recordSale({
    productId: product.id,
    productTitle: product.title,
    productPrice: product.price,
    amount: product.price,
    customerId: customer.id,
    customerEmail: customer.email,
    customerName: customer.name,
    status: 'pending'
  });
  
  const feeAmount = product.price * CONFIG.PAYPAL_FEE_RATE + CONFIG.PAYPAL_FEE_FIXED;
  db.recordPayPalFees(transaction.id, feeAmount);
  
  // Generate PayPal URL
  const paypalUrl = `https://www.paypal.com/cgi-bin/webscr?cmd=_xclick&business=${encodeURIComponent(CONFIG.PAYPAL_EMAIL)}&item_name=${encodeURIComponent(product.title)}&amount=${product.price}&currency_code=USD&return=${encodeURIComponent(CONFIG.SITE_URL)}/payment-success?tx=${transaction.id}&cancel_return=${encodeURIComponent(CONFIG.SITE_URL)}/payment-cancel`;
  
  res.status(201).json({ transaction, paypalUrl });
});

// Payment success return (from PayPal redirect)
app.put('/api/transactions/:id/confirm', (req, res) => {
  const transaction = db.getAllTransactions().find(t => t.id === parseInt(req.params.id));
  if (!transaction) return res.status(404).json({ error: 'Transaction not found' });
  
  const updated = db.updateTransaction(req.params.id, { 
    status: 'completed', 
    completedAt: new Date().toISOString(),
    paymentConfirmed: true
  });
  
  res.json(updated);
});

app.put('/api/transactions/:id/complete', adminOnly, (req, res) => {
  const updated = db.updateTransaction(req.params.id, { 
    status: 'completed', 
    completedAt: new Date().toISOString(),
    confirmedBy: 'admin'
  });
  if (!updated) return res.status(404).json({ error: 'Transaction not found' });
  res.json(updated);
});

app.put('/api/transactions/:id/refund', adminOnly, (req, res) => {
  const { amount } = req.body;
  const result = db.recordRefund(req.params.id, amount || 0);
  if (!result) return res.status(404).json({ error: 'Transaction not found' });
  res.json(result);
});

app.get('/api/transactions', adminOnly, (req, res) => {
  res.json(db.getAllTransactions());
});

// Public transaction lookup (for payment confirmation)
app.get('/api/transactions/lookup/:id', (req, res) => {
  const all = db.getAllTransactions();
  const t = all.find(t => t.id === parseInt(req.params.id));
  if (!t) return res.status(404).json({ error: 'Not found' });
  res.json({ id: t.id, status: t.status, productTitle: t.productTitle });
});

// ===== DOWNLOAD DELIVERY =====
app.get('/api/download/:transactionId', (req, res) => {
  const transactionId = parseInt(req.params.transactionId);
  const all = db.getAllTransactions();
  const transaction = all.find(t => t.id === transactionId);
  
  if (!transaction) {
    return res.status(404).json({ error: 'Transaction not found' });
  }
  
  if (transaction.status !== 'completed') {
    return res.status(403).json({ error: 'Payment must be completed before download' });
  }
  
  const productFile = CONFIG.PRODUCT_FILES[transaction.productId];
  if (!productFile) {
    return res.status(404).json({ error: 'Product file not found' });
  }
  
  const filePath = path.join(__dirname, 'products', productFile);
  const product = db.getProduct(transaction.productId);
  
  res.download(filePath, `${product.title.replace(/[^a-z0-9]/gi, '_')}.txt`);
});

// ===== INVOICE GENERATION =====
app.get('/api/invoice/:transactionId', (req, res) => {
  const transactionId = parseInt(req.params.transactionId);
  const all = db.getAllTransactions();
  const transaction = all.find(t => t.id === transactionId);
  
  if (!transaction) {
    return res.status(404).json({ error: 'Transaction not found' });
  }
  
  const product = db.getProduct(transaction.productId);
  const fee = transaction.amount * CONFIG.PAYPAL_FEE_RATE + CONFIG.PAYPAL_FEE_FIXED;
  const invoiceNum = `INV-${transaction.id}`;
  const date = new Date(transaction.createdAt).toLocaleDateString('en-US', { 
    year: 'numeric', month: 'long', day: 'numeric' 
  });
  
  const invoice = {
    number: invoiceNum,
    date: date,
    from: {
      name: CONFIG.STORE_NAME,
      email: CONFIG.PAYPAL_EMAIL
    },
    to: {
      name: transaction.customerName,
      email: transaction.customerEmail
    },
    items: [{
      description: product.title,
      quantity: 1,
      unitPrice: product.price,
      total: product.price
    }],
    subtotal: transaction.amount,
    fees: fee,
    total: transaction.amount,
    status: transaction.status,
    paymentMethod: 'PayPal'
  };
  
  res.json(invoice);
});

// ===== JOURNAL & REPORTS =====
app.get('/api/journal', adminOnly, (req, res) => {
  res.json(db.getJournalEntries());
});

app.get('/api/reports/financial', adminOnly, (req, res) => {
  const { startDate, endDate } = req.query;
  const report = db.generateFinancialReport(startDate, endDate);
  res.json(report);
});

app.get('/api/reports/balance-sheet', adminOnly, (req, res) => {
  res.json(db.generateBalanceSheet());
});

// ===== DASHBOARD DATA =====
app.get('/api/sales/dashboard', adminOnly, (req, res) => {
  const transactions = db.getAllTransactions();
  const products = db.getAllProducts();
  const customers = db.getAllCustomers();
  
  const completed = transactions.filter(t => t.status === 'completed');
  const pending = transactions.filter(t => t.status === 'pending');
  const totalRevenue = completed.reduce((sum, t) => sum + t.amount, 0);
  
  const productPerformance = products.map(p => {
    const sales = completed.filter(t => t.productId === p.id);
    return {
      ...p,
      salesCount: sales.length,
      revenue: sales.reduce((sum, t) => sum + t.amount, 0),
      conversionRate: p.downloads > 0 ? ((sales.length / p.downloads) * 100).toFixed(1) : 0
    };
  }).sort((a, b) => b.revenue - a.revenue);
  
  const customerInsights = {
    totalCustomers: customers.length,
    repeatCustomers: customers.filter(c => 
      transactions.filter(t => t.customerId === c.id && t.status === 'completed').length > 1
    ).length,
    newCustomersThisMonth: customers.filter(c => {
      const created = new Date(c.createdAt);
      const now = new Date();
      return created.getMonth() === now.getMonth() && created.getFullYear() === now.getFullYear();
    }).length
  };
  
  // Sales trends (last 7 days)
  const trends = [];
  for (let i = 6; i >= 0; i--) {
    const date = new Date();
    date.setDate(date.getDate() - i);
    const dayStr = date.toISOString().split('T')[0];
    const daySales = completed.filter(t => t.completedAt && t.completedAt.startsWith(dayStr));
    trends.push({
      date: dayStr,
      sales: daySales.length,
      revenue: daySales.reduce((sum, t) => sum + t.amount, 0)
    });
  }
  
  res.json({
    totalRevenue,
    completedSales: completed.length,
    pendingSales: pending.length,
    avgOrderValue: completed.length > 0 ? totalRevenue / completed.length : 0,
    productPerformance,
    customerInsights,
    trends
  });
});

app.get('/api/accountant/dashboard', adminOnly, (req, res) => {
  const transactions = db.getAllTransactions();
  const journalEntries = db.getJournalEntries();
  
  const completed = transactions.filter(t => t.status === 'completed');
  const pending = transactions.filter(t => t.status === 'pending');
  const refunded = transactions.filter(t => t.status === 'refunded');
  
  const grossRevenue = completed.reduce((sum, t) => sum + t.amount, 0);
  const pendingRevenue = pending.reduce((sum, t) => sum + t.amount, 0);
  const refundedAmount = refunded.reduce((sum, t) => sum + (t.refundAmount || 0), 0);
  const estimatedFees = completed.reduce((sum, t) => sum + (t.amount * CONFIG.PAYPAL_FEE_RATE + CONFIG.PAYPAL_FEE_FIXED), 0);
  
  res.json({
    grossRevenue,
    pendingRevenue,
    refundedAmount,
    estimatedFees,
    netRevenue: grossRevenue - estimatedFees - refundedAmount,
    totalTransactions: transactions.length,
    completedCount: completed.length,
    pendingCount: pending.length,
    refundedCount: refunded.length,
    avgOrderValue: completed.length > 0 ? grossRevenue / completed.length : 0,
    journalEntriesCount: journalEntries.length,
    lastTransaction: transactions.length > 0 ? transactions[transactions.length - 1] : null
  });
});

// ===== SETTINGS =====
app.get('/api/settings', (req, res) => {
  res.json({
    storeName: CONFIG.STORE_NAME,
    paypalEmail: CONFIG.PAYPAL_EMAIL,
    currency: 'USD'
  });
});

// ===== SIMULATE PAYMENT (Demo mode) =====
app.post('/api/simulate-payment/:transactionId', (req, res) => {
  const transactionId = parseInt(req.params.transactionId);
  const updated = db.updateTransaction(transactionId, { 
    status: 'completed', 
    completedAt: new Date().toISOString(),
    simulatedPayment: true
  });
  if (!updated) return res.status(404).json({ error: 'Transaction not found' });
  res.json({ success: true, message: 'Payment simulated successfully' });
});

// Catch-all for SPA
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(`\n╔══════════════════════════════════════════════╗`);
  console.log(`║  🚀 Digital Store Pro v2.0 - LIVE            ║`);
  console.log(`║  📍 http://0.0.0.0:${PORT}                      ║`);
  console.log(`║  💳 PayPal: ${CONFIG.PAYPAL_EMAIL}    ║`);
  console.log(`║  🔐 Admin password: ${CONFIG.ADMIN_PASSWORD}             ║`);
  console.log(`║  📦 Products: ${Object.keys(CONFIG.PRODUCT_FILES).length} loaded                  ║`);
  console.log(`╚══════════════════════════════════════════════╝\n`);
});
