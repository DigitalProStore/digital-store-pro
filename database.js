const fs = require('fs');
const path = require('path');

// On Vercel serverless, only /tmp is writable
const isVercel = process.env.VERCEL === '1';
const DATA_DIR = isVercel ? '/tmp' : path.join(__dirname, 'data');
const DB_FILE = path.join(DATA_DIR, 'database.json');

// Ensure data directory exists
if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

// Initialize database
function getDatabase() {
  if (!fs.existsSync(DB_FILE)) {
    const initial = {
      products: [],
      customers: [],
      transactions: [],
      journalEntries: [],
      settings: {
        paypalEmail: 'erreny928@gmail.com',
        storeName: 'Digital Store Pro',
        currency: 'USD'
      }
    };
    fs.writeFileSync(DB_FILE, JSON.stringify(initial, null, 2));
    return initial;
  }
  return JSON.parse(fs.readFileSync(DB_FILE, 'utf8'));
}

function saveDatabase(db) {
  fs.writeFileSync(DB_FILE, JSON.stringify(db, null, 2));
}

// Products
function getAllProducts() {
  const db = getDatabase();
  return db.products;
}

function getProduct(id) {
  const db = getDatabase();
  return db.products.find(p => p.id === parseInt(id));
}

function saveProduct(product) {
  const db = getDatabase();
  const existingIndex = db.products.findIndex(p => p.id === product.id);
  if (existingIndex >= 0) {
    db.products[existingIndex] = product;
  } else {
    product.id = db.products.length > 0 ? Math.max(...db.products.map(p => p.id)) + 1 : 1;
    db.products.push(product);
  }
  saveDatabase(db);
  return product;
}

// Customers
function addCustomer(customer) {
  const db = getDatabase();
  customer.id = Date.now();
  customer.createdAt = new Date().toISOString();
  db.customers.push(customer);
  saveDatabase(db);
  return customer;
}

function getAllCustomers() {
  const db = getDatabase();
  return db.customers;
}

function getCustomer(id) {
  const db = getDatabase();
  return db.customers.find(c => c.id === parseInt(id));
}

function getCustomerByEmail(email) {
  const db = getDatabase();
  return db.customers.find(c => c.email.toLowerCase() === email.toLowerCase());
}

// Transactions
function addTransaction(transaction) {
  const db = getDatabase();
  transaction.id = Date.now();
  transaction.createdAt = new Date().toISOString();
  transaction.status = transaction.status || 'pending';
  db.transactions.push(transaction);
  saveDatabase(db);
  return transaction;
}

function updateTransaction(id, updates) {
  const db = getDatabase();
  const index = db.transactions.findIndex(t => t.id === parseInt(id));
  if (index >= 0) {
    db.transactions[index] = { ...db.transactions[index], ...updates };
    saveDatabase(db);
    return db.transactions[index];
  }
  return null;
}

function getAllTransactions() {
  const db = getDatabase();
  return db.transactions;
}

function getTransactionsByCustomer(customerId) {
  const db = getDatabase();
  return db.transactions.filter(t => t.customerId === parseInt(customerId));
}

// Journal Entries (Double-Entry Bookkeeping)
function addJournalEntry(entry) {
  const db = getDatabase();
  entry.id = Date.now() + Math.random();
  entry.timestamp = new Date().toISOString();
  db.journalEntries.push(entry);
  saveDatabase(db);
  return entry;
}

function getJournalEntries() {
  const db = getDatabase();
  return db.journalEntries;
}

// Create sale transaction with journal entries
function recordSale(transactionData) {
  const db = getDatabase();
  
  // Add transaction
  const transaction = addTransaction(transactionData);
  
  // Create double-entry journal entries
  // Debit: Cash/PayPal (asset increases)
  addJournalEntry({
    transactionId: transaction.id,
    type: 'debit',
    account: 'Cash - PayPal',
    amount: transaction.amount,
    description: `Sale: ${transaction.productTitle}`,
    category: 'revenue'
  });
  
  // Credit: Sales Revenue (revenue increases)
  addJournalEntry({
    transactionId: transaction.id,
    type: 'credit',
    account: 'Sales Revenue',
    amount: transaction.amount,
    description: `Sale: ${transaction.productTitle}`,
    category: 'revenue'
  });
  
  return transaction;
}

function recordRefund(transactionId, refundAmount) {
  const db = getDatabase();
  const transaction = db.transactions.find(t => t.id === parseInt(transactionId));
  if (!transaction) return null;
  
  // Update transaction status
  updateTransaction(transactionId, { status: 'refunded', refundAmount });
  
  // Journal entries for refund
  addJournalEntry({
    transactionId: parseInt(transactionId),
    type: 'credit',
    account: 'Cash - PayPal',
    amount: refundAmount,
    description: `Refund: ${transaction.productTitle}`,
    category: 'refund'
  });
  
  addJournalEntry({
    transactionId: parseInt(transactionId),
    type: 'debit',
    account: 'Sales Returns',
    amount: refundAmount,
    description: `Refund: ${transaction.productTitle}`,
    category: 'refund'
  });
  
  return { success: true };
}

function recordPayPalFees(transactionId, feeAmount) {
  // Debit: PayPal Fees (expense)
  addJournalEntry({
    transactionId: parseInt(transactionId),
    type: 'debit',
    account: 'PayPal Processing Fees',
    amount: feeAmount,
    description: `PayPal fee for transaction #${transactionId}`,
    category: 'expense'
  });
  
  // Credit: Cash (asset decreases)
  addJournalEntry({
    transactionId: parseInt(transactionId),
    type: 'credit',
    account: 'Cash - PayPal',
    amount: feeAmount,
    description: `PayPal fee for transaction #${transactionId}`,
    category: 'expense'
  });
}

// Financial Reports
function generateFinancialReport(startDate, endDate) {
  const db = getDatabase();
  const transactions = db.transactions.filter(t => {
    const date = new Date(t.createdAt);
    return (!startDate || date >= new Date(startDate)) && (!endDate || date <= new Date(endDate));
  });
  
  const completed = transactions.filter(t => t.status === 'completed');
  const pending = transactions.filter(t => t.status === 'pending');
  const refunded = transactions.filter(t => t.status === 'refunded');
  
  const grossRevenue = completed.reduce((sum, t) => sum + t.amount, 0);
  const pendingRevenue = pending.reduce((sum, t) => sum + t.amount, 0);
  const refundedAmount = refunded.reduce((sum, t) => sum + (t.refundAmount || 0), 0);
  
  // Estimate PayPal fees (2.9% + $0.30 per transaction)
  const estimatedFees = completed.reduce((sum, t) => sum + (t.amount * 0.029 + 0.30), 0);
  
  // Product breakdown
  const productBreakdown = {};
  completed.forEach(t => {
    if (!productBreakdown[t.productTitle]) {
      productBreakdown[t.productTitle] = { count: 0, revenue: 0 };
    }
    productBreakdown[t.productTitle].count++;
    productBreakdown[t.productTitle].revenue += t.amount;
  });
  
  return {
    period: { startDate, endDate },
    summary: {
      grossRevenue,
      pendingRevenue,
      refundedAmount,
      estimatedFees,
      netRevenue: grossRevenue - estimatedFees - refundedAmount,
      totalTransactions: transactions.length,
      completedCount: completed.length,
      pendingCount: pending.length,
      refundedCount: refunded.length,
      avgOrderValue: completed.length > 0 ? grossRevenue / completed.length : 0
    },
    productBreakdown
  };
}

// Balance Sheet
function generateBalanceSheet() {
  const db = getDatabase();
  const entries = db.journalEntries;
  
  const accountBalances = {};
  
  entries.forEach(entry => {
    if (!accountBalances[entry.account]) {
      accountBalances[entry.account] = 0;
    }
    
    if (entry.type === 'debit') {
      accountBalances[entry.account] += entry.amount;
    } else {
      accountBalances[entry.account] -= entry.amount;
    }
  });
  
  // Categorize accounts
  const assets = {};
  const revenue = {};
  const expenses = {};
  
  Object.entries(accountBalances).forEach(([account, balance]) => {
    if (account.includes('Cash') || account.includes('PayPal')) {
      assets[account] = balance;
    } else if (account.includes('Revenue') || account.includes('Returns')) {
      revenue[account] = balance;
    } else if (account.includes('Fees') || account.includes('Expense')) {
      expenses[account] = balance;
    }
  });
  
  return {
    assets,
    revenue,
    expenses,
    totalAssets: Object.values(assets).reduce((sum, val) => sum + val, 0),
    totalRevenue: Object.values(revenue).reduce((sum, val) => sum + Math.abs(val), 0),
    totalExpenses: Object.values(expenses).reduce((sum, val) => sum + val, 0),
    netIncome: Object.values(revenue).reduce((sum, val) => sum + Math.abs(val), 0) - Object.values(expenses).reduce((sum, val) => sum + val, 0)
  };
}

// Initialize default products
function initializeProducts() {
  const db = getDatabase();
  if (db.products.length === 0) {
    const defaultProducts = [
      {
        id: 1,
        icon: '📄',
        title: 'Professional Resume Templates',
        description: '10+ modern, ATS-friendly resume templates. Perfect for job seekers. Includes Word & PDF formats.',
        price: 19.99,
        category: 'Career',
        downloads: 1247,
        rating: 4.8
      },
      {
        id: 2,
        icon: '📱',
        title: 'Social Media Content Calendar',
        description: 'Complete 365-day content planning system for Instagram, Facebook, Twitter & LinkedIn.',
        price: 14.99,
        category: 'Marketing',
        downloads: 892,
        rating: 4.7
      },
      {
        id: 3,
        icon: '💰',
        title: 'Personal Budget Planner',
        description: 'Comprehensive Excel spreadsheet with automatic calculations. Track income, expenses & savings goals.',
        price: 9.99,
        category: 'Finance',
        downloads: 2341,
        rating: 4.9
      },
      {
        id: 4,
        icon: '🚀',
        title: 'Small Business Marketing Kit',
        description: 'Email templates, social media posts, business plan templates & marketing strategy guide.',
        price: 29.99,
        category: 'Business',
        downloads: 567,
        rating: 4.6
      },
      {
        id: 5,
        icon: '🍽️',
        title: 'Meal Prep & Grocery Planner',
        description: 'Weekly meal planning system with auto-generated grocery lists. Healthy recipes included.',
        price: 12.99,
        category: 'Lifestyle',
        downloads: 1893,
        rating: 4.8
      },
      {
        id: 6,
        icon: '💍',
        title: 'Wedding Planning Bundle',
        description: 'Complete wedding checklist, budget tracker, guest list manager & timeline planner.',
        price: 24.99,
        category: 'Events',
        downloads: 734,
        rating: 4.7
      },
      {
        id: 7,
        icon: '💪',
        title: 'Fitness Tracker & Workout Log',
        description: 'Track workouts, nutrition, progress photos & measurements. Includes 50+ workout plans.',
        price: 9.99,
        category: 'Health',
        downloads: 1567,
        rating: 4.8
      },
      {
        id: 8,
        icon: '📸',
        title: 'Photography Lightroom Presets',
        description: '25 professional Lightroom presets for portrait, landscape & wedding photography.',
        price: 19.99,
        category: 'Creative',
        downloads: 923,
        rating: 4.9
      }
    ];
    
    db.products = defaultProducts;
    saveDatabase(db);
  }
}

module.exports = {
  getDatabase,
  saveDatabase,
  getAllProducts,
  getProduct,
  saveProduct,
  addCustomer,
  getAllCustomers,
  getCustomer,
  getCustomerByEmail,
  addTransaction,
  updateTransaction,
  getAllTransactions,
  getTransactionsByCustomer,
  addJournalEntry,
  getJournalEntries,
  recordSale,
  recordRefund,
  recordPayPalFees,
  generateFinancialReport,
  generateBalanceSheet,
  initializeProducts
};
