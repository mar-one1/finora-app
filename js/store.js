/**
 * FINORA - STATE MANAGEMENT & MULTI-USER AUTHENTICATION
 * User Registration, Login, Logout, LocalStorage sync, Data Isolation
 */

import { Utils } from './utils.js';

export const DEFAULT_CATEGORIES = [
  // Expense Categories
  { id: 'food', name: 'Food & Dining', icon: 'utensils', color: '#EF4444', type: 'expense' },
  { id: 'shopping', name: 'Shopping', icon: 'shopping-bag', color: '#F59E0B', type: 'expense' },
  { id: 'housing', name: 'Housing & Rent', icon: 'home', color: '#3B82F6', type: 'expense' },
  { id: 'transport', name: 'Transportation', icon: 'car', color: '#8B5CF6', type: 'expense' },
  { id: 'entertainment', name: 'Entertainment', icon: 'film', color: '#EC4899', type: 'expense' },
  { id: 'health', name: 'Health & Fitness', icon: 'heart-pulse', color: '#10B981', type: 'expense' },
  { id: 'utilities', name: 'Bills & Utilities', icon: 'zap', color: '#EA580C', type: 'expense' },
  { id: 'education', name: 'Education & Books', icon: 'book-open', color: '#0284C7', type: 'expense' },
  { id: 'travel', name: 'Travel & Vacations', icon: 'plane', color: '#06B6D4', type: 'expense' },
  { id: 'transfer', name: 'Account Transfer', icon: 'arrow-left-right', color: '#6366F1', type: 'expense' },
  { id: 'other_expense', name: 'General & Other', icon: 'more-horizontal', color: '#94A3B8', type: 'expense' },

  // Income Categories
  { id: 'salary', name: 'Salary & Wages', icon: 'briefcase', color: '#10B981', type: 'income' },
  { id: 'freelance', name: 'Freelance & Side Gig', icon: 'laptop', color: '#0EA5E9', type: 'income' },
  { id: 'investment', name: 'Investments & Dividends', icon: 'trending-up', color: '#6366F1', type: 'income' },
  { id: 'cashback', name: 'Refunds & Cashback', icon: 'gift', color: '#F59E0B', type: 'income' },
  { id: 'transfer_in', name: 'Received Transfer', icon: 'arrow-left-right', color: '#6366F1', type: 'income' },
  { id: 'other_income', name: 'Other Income', icon: 'dollar-sign', color: '#34D399', type: 'income' }
];

export const DEFAULT_USERS = [
  {
    id: 'usr_demo',
    name: 'Alex Rivera',
    email: 'alex.rivera@finora.io',
    password: 'password123',
    region: 'US',
    currency: 'USD',
    avatarInitials: 'AR',
    joinedDate: '2026-01-15T00:00:00.000Z'
  }
];

export const DEFAULT_ACCOUNTS = [
  {
    id: 'acc_checking',
    name: 'Chase Premier Checking',
    type: 'checking',
    balance: 4850.00,
    accountNumber: '•••• 4821',
    color: '#4F46E5',
    icon: 'landmark'
  },
  {
    id: 'acc_savings',
    name: 'High Yield Savings (4.75%)',
    type: 'savings',
    balance: 6500.00,
    accountNumber: '•••• 8910',
    color: '#10B981',
    icon: 'shield-check'
  },
  {
    id: 'acc_credit',
    name: 'Sapphire Reserve Card',
    type: 'credit',
    balance: -620.00,
    accountNumber: '•••• 3349',
    color: '#F43F5E',
    icon: 'credit-card'
  },
  {
    id: 'acc_cash',
    name: 'Cash Wallet',
    type: 'cash',
    balance: 250.00,
    accountNumber: 'Cash in Hand',
    color: '#F59E0B',
    icon: 'wallet'
  },
  {
    id: 'acc_investment',
    name: 'Vanguard Portfolio',
    type: 'investment',
    balance: 1500.00,
    accountNumber: '•••• 7720',
    color: '#8B5CF6',
    icon: 'trending-up'
  }
];

const STORAGE_KEY_PREFIX = 'finora_';

class StoreManager {
  constructor() {
    this.users = [];
    this.currentUser = null;
    this.accounts = [];
    this.transactions = [];
    this.budgets = [];
    this.goals = [];
    this.categories = [];
    this.settings = {
      theme: 'dark',
      currency: 'USD',
      soundEnabled: true,
      privacyMode: false,
      pinEnabled: false,
      pinCode: '1234',
      notifications: {
        budgetAlerts: true,
        dailySummary: true,
        largeTransactions: true
      }
    };
    this.init();
  }

  init() {
    // 1. Load Registered Users
    const savedUsers = localStorage.getItem(`${STORAGE_KEY_PREFIX}users`);
    if (savedUsers) {
      this.users = JSON.parse(savedUsers);
    } else {
      this.users = [...DEFAULT_USERS];
      this.saveUsers();
    }

    // 2. Load Categories
    const savedCategories = localStorage.getItem(`${STORAGE_KEY_PREFIX}categories`);
    if (savedCategories) {
      this.categories = JSON.parse(savedCategories);
    } else {
      this.categories = [...DEFAULT_CATEGORIES];
      this.saveCategories();
    }

    // 3. Load Current User Session
    const savedCurrentUserId = localStorage.getItem(`${STORAGE_KEY_PREFIX}current_user_id`);
    if (savedCurrentUserId) {
      const user = this.users.find(u => u.id === savedCurrentUserId);
      if (user) {
        this.currentUser = user;
        this.loadUserData(user.id);
        return;
      }
    }

    // If no active session, try default demo user or start logged in as demo
    const demoUser = this.users[0] || DEFAULT_USERS[0];
    this.currentUser = demoUser;
    localStorage.setItem(`${STORAGE_KEY_PREFIX}current_user_id`, demoUser.id);
    this.loadUserData(demoUser.id);
  }

  // --- USER AUTHENTICATION API ---
  getUsers() {
    return this.users;
  }

  getCurrentUser() {
    return this.currentUser;
  }

  registerUser(name, email, password, currency = 'USD', region = 'US') {
    const trimmedEmail = email.trim().toLowerCase();
    const existing = this.users.find(u => u.email.toLowerCase() === trimmedEmail);
    if (existing) {
      throw new Error('An account with this email already exists.');
    }

    const nameParts = name.trim().split(' ');
    const initials = (nameParts[0][0] + (nameParts[1] ? nameParts[1][0] : '')).toUpperCase();

    const newUser = {
      id: Utils.generateId('usr'),
      name: name.trim(),
      email: trimmedEmail,
      password: password,
      currency: currency || 'USD',
      region: region || 'US',
      avatarInitials: initials || 'FN',
      joinedDate: new Date().toISOString()
    };

    this.users.push(newUser);
    this.saveUsers();

    // Create fresh starter data for this new user with $0 for all budgets
    this.createStarterDataForUser(newUser);

    // Auto-login
    this.currentUser = newUser;
    this.settings.currency = newUser.currency;
    this.settings.region = newUser.region;
    localStorage.setItem(`${STORAGE_KEY_PREFIX}current_user_id`, newUser.id);
    this.loadUserData(newUser.id);

    return newUser;
  }

  loginUser(email, password) {
    const trimmedEmail = email.trim().toLowerCase();
    const user = this.users.find(u => u.email.toLowerCase() === trimmedEmail);
    if (!user) {
      throw new Error('No user found with this email address.');
    }
    if (user.password !== password) {
      throw new Error('Incorrect password. Please try again.');
    }

    this.currentUser = user;
    localStorage.setItem(`${STORAGE_KEY_PREFIX}current_user_id`, user.id);
    this.loadUserData(user.id);
    return user;
  }

  loginDemoUser() {
    let demoUser = this.users.find(u => u.id === 'usr_demo');
    if (!demoUser) {
      demoUser = DEFAULT_USERS[0];
      this.users.push(demoUser);
      this.saveUsers();
    }
    this.currentUser = demoUser;
    localStorage.setItem(`${STORAGE_KEY_PREFIX}current_user_id`, demoUser.id);
    this.loadUserData(demoUser.id);
    return demoUser;
  }

  logoutUser() {
    this.saveCurrentUserData();
    this.currentUser = null;
    localStorage.removeItem(`${STORAGE_KEY_PREFIX}current_user_id`);
  }

  saveUsers() {
    localStorage.setItem(`${STORAGE_KEY_PREFIX}users`, JSON.stringify(this.users));
  }

  // --- USER DATA ISOLATION ---
  getUserStorageKey(userId, key) {
    return `${STORAGE_KEY_PREFIX}${userId}_${key}`;
  }

  loadUserData(userId) {
    const savedAccounts = localStorage.getItem(this.getUserStorageKey(userId, 'accounts'));
    const savedTx = localStorage.getItem(this.getUserStorageKey(userId, 'transactions'));
    const savedBudgets = localStorage.getItem(this.getUserStorageKey(userId, 'budgets'));
    const savedGoals = localStorage.getItem(this.getUserStorageKey(userId, 'goals'));
    const savedSettings = localStorage.getItem(this.getUserStorageKey(userId, 'settings'));

    if (savedAccounts && savedTx && savedBudgets && savedGoals) {
      this.accounts = JSON.parse(savedAccounts);
      this.transactions = JSON.parse(savedTx);
      this.budgets = JSON.parse(savedBudgets);
      this.goals = JSON.parse(savedGoals);
    } else {
      // If user has no data yet, load sample dataset with $0 budgets
      this.loadSampleData();
    }

    if (savedSettings) {
      this.settings = { ...this.settings, ...JSON.parse(savedSettings) };
    } else {
      this.settings.currency = this.currentUser ? this.currentUser.currency : 'USD';
      this.settings.region = this.currentUser ? (this.currentUser.region || 'US') : 'US';
      this.saveSettings();
    }
  }

  saveCurrentUserData() {
    if (!this.currentUser) return;
    const uid = this.currentUser.id;
    localStorage.setItem(this.getUserStorageKey(uid, 'accounts'), JSON.stringify(this.accounts));
    localStorage.setItem(this.getUserStorageKey(uid, 'transactions'), JSON.stringify(this.transactions));
    localStorage.setItem(this.getUserStorageKey(uid, 'budgets'), JSON.stringify(this.budgets));
    localStorage.setItem(this.getUserStorageKey(uid, 'goals'), JSON.stringify(this.goals));
    localStorage.setItem(this.getUserStorageKey(uid, 'settings'), JSON.stringify(this.settings));
  }

  createStarterDataForUser(user) {
    const uid = user.id;
    const starterAccounts = [
      {
        id: Utils.generateId('acc'),
        name: 'Primary Checking',
        type: 'checking',
        balance: 2500.00,
        accountNumber: `•••• ${Math.floor(1000 + Math.random() * 9000)}`,
        color: '#4F46E5',
        icon: 'landmark'
      },
      {
        id: Utils.generateId('acc'),
        name: 'Savings Vault',
        type: 'savings',
        balance: 1000.00,
        accountNumber: `•••• ${Math.floor(1000 + Math.random() * 9000)}`,
        color: '#10B981',
        icon: 'shield-check'
      }
    ];

    // ALL category budgets created with $0 limit
    const starterBudgets = [
      { id: 'b_food', category: 'food', limit: 0.00, period: 'monthly' },
      { id: 'b_shopping', category: 'shopping', limit: 0.00, period: 'monthly' },
      { id: 'b_housing', category: 'housing', limit: 0.00, period: 'monthly' },
      { id: 'b_transport', category: 'transport', limit: 0.00, period: 'monthly' },
      { id: 'b_entertainment', category: 'entertainment', limit: 0.00, period: 'monthly' },
      { id: 'b_health', category: 'health', limit: 0.00, period: 'monthly' },
      { id: 'b_utilities', category: 'utilities', limit: 0.00, period: 'monthly' },
      { id: 'b_education', category: 'education', limit: 0.00, period: 'monthly' },
      { id: 'b_travel', category: 'travel', limit: 0.00, period: 'monthly' },
      { id: 'b_other_expense', category: 'other_expense', limit: 0.00, period: 'monthly' }
    ];

    const starterGoals = [
      {
        id: Utils.generateId('goal'),
        name: 'First Emergency Fund',
        targetAmount: 3000.00,
        currentAmount: 500.00,
        targetDate: new Date(new Date().setMonth(new Date().getMonth() + 6)).toISOString(),
        category: 'Emergency',
        icon: 'shield-alert',
        color: '#10B981'
      }
    ];

    localStorage.setItem(this.getUserStorageKey(uid, 'accounts'), JSON.stringify(starterAccounts));
    localStorage.setItem(this.getUserStorageKey(uid, 'transactions'), JSON.stringify([]));
    localStorage.setItem(this.getUserStorageKey(uid, 'budgets'), JSON.stringify(starterBudgets));
    localStorage.setItem(this.getUserStorageKey(uid, 'goals'), JSON.stringify(starterGoals));
  }

  loadSampleData() {
    const now = new Date();
    const currentYear = now.getFullYear();
    const currentMonth = now.getMonth();

    const d = (dayOffset = 0, hour = 12, min = 30) => {
      const target = new Date(currentYear, currentMonth, now.getDate() - dayOffset, hour, min);
      return target.toISOString();
    };

    this.accounts = [...DEFAULT_ACCOUNTS];

    // Realistic Sample Transactions
    this.transactions = [
      {
        id: 'tx_1',
        title: 'Monthly Tech Corp Salary',
        amount: 5450.00,
        type: 'income',
        category: 'salary',
        accountId: 'acc_checking',
        paymentMethod: 'checking',
        date: d(2, 9, 0),
        notes: 'Direct deposit for August pay period',
        merchant: 'Tech Innovations Inc.'
      },
      {
        id: 'tx_2',
        title: 'Whole Foods Market',
        amount: 142.80,
        type: 'expense',
        category: 'food',
        accountId: 'acc_credit',
        paymentMethod: 'credit',
        date: d(0, 18, 15),
        notes: 'Organic groceries & weekly meal prep supplies',
        merchant: 'Whole Foods'
      },
      {
        id: 'tx_3',
        title: 'Blue Bottle Coffee',
        amount: 8.75,
        type: 'expense',
        category: 'food',
        accountId: 'acc_checking',
        paymentMethod: 'apple_pay',
        date: d(0, 8, 45),
        notes: 'Oat milk latte + almond croissant',
        merchant: 'Blue Bottle'
      },
      {
        id: 'tx_4',
        title: 'Downtown Apartment Rent',
        amount: 1750.00,
        type: 'expense',
        category: 'housing',
        accountId: 'acc_checking',
        paymentMethod: 'checking',
        date: d(16, 10, 0),
        notes: 'Monthly modern loft lease payment',
        merchant: 'Apex Residences'
      },
      {
        id: 'tx_5',
        title: 'UI/UX Client Freelance Contract',
        amount: 1200.00,
        type: 'income',
        category: 'freelance',
        accountId: 'acc_checking',
        paymentMethod: 'checking',
        date: d(4, 15, 30),
        notes: 'Mobile app design sprint milestone 2',
        merchant: 'Fintech Studio'
      },
      {
        id: 'tx_6',
        title: 'Apple Store Flagship',
        amount: 219.00,
        type: 'expense',
        category: 'shopping',
        accountId: 'acc_credit',
        paymentMethod: 'credit',
        date: d(1, 14, 20),
        notes: 'AirPods Pro replacement tips & MagSafe charger',
        merchant: 'Apple Inc.'
      },
      {
        id: 'tx_7',
        title: 'Uber Premier Ride',
        amount: 34.50,
        type: 'expense',
        category: 'transport',
        accountId: 'acc_credit',
        paymentMethod: 'credit',
        date: d(1, 22, 10),
        notes: 'Airport transfer from business trip',
        merchant: 'Uber'
      },
      {
        id: 'tx_8',
        title: 'Equinox Gym Membership',
        amount: 185.00,
        type: 'expense',
        category: 'health',
        accountId: 'acc_credit',
        paymentMethod: 'credit',
        date: d(6, 7, 0),
        notes: 'Monthly all-club fitness access',
        merchant: 'Equinox'
      },
      {
        id: 'tx_9',
        title: 'Netflix & Spotify Premium',
        amount: 32.98,
        type: 'expense',
        category: 'entertainment',
        accountId: 'acc_credit',
        paymentMethod: 'credit',
        date: d(7, 11, 40),
        notes: 'Digital media streaming subscriptions',
        merchant: 'Subscriptions'
      },
      {
        id: 'tx_10',
        title: 'Electric & Fiber Internet',
        amount: 118.40,
        type: 'expense',
        category: 'utilities',
        accountId: 'acc_checking',
        paymentMethod: 'checking',
        date: d(8, 16, 0),
        notes: 'Gigabit fiber & city power',
        merchant: 'City Utility Power'
      },
      {
        id: 'tx_11',
        title: 'Vanguard Index ETF Dividend',
        amount: 165.50,
        type: 'income',
        category: 'investment',
        accountId: 'acc_investment',
        paymentMethod: 'savings',
        date: d(10, 8, 30),
        notes: 'Q3 VOO dividend reinvestment',
        merchant: 'Vanguard Brokerage'
      },
      {
        id: 'tx_12',
        title: 'Nobu Japanese Dining',
        amount: 188.00,
        type: 'expense',
        category: 'food',
        accountId: 'acc_credit',
        paymentMethod: 'credit',
        date: d(3, 20, 0),
        notes: 'Dinner celebration with colleagues',
        merchant: 'Nobu'
      }
    ];

    // All 10 Budgets default to 0
    this.budgets = [
      { id: 'b_food', category: 'food', limit: 0.00, period: 'monthly' },
      { id: 'b_shopping', category: 'shopping', limit: 0.00, period: 'monthly' },
      { id: 'b_housing', category: 'housing', limit: 0.00, period: 'monthly' },
      { id: 'b_transport', category: 'transport', limit: 0.00, period: 'monthly' },
      { id: 'b_entertainment', category: 'entertainment', limit: 0.00, period: 'monthly' },
      { id: 'b_health', category: 'health', limit: 0.00, period: 'monthly' },
      { id: 'b_utilities', category: 'utilities', limit: 0.00, period: 'monthly' },
      { id: 'b_education', category: 'education', limit: 0.00, period: 'monthly' },
      { id: 'b_travel', category: 'travel', limit: 0.00, period: 'monthly' },
      { id: 'b_other_expense', category: 'other_expense', limit: 0.00, period: 'monthly' }
    ];

    // Savings Goals
    this.goals = [
      {
        id: 'g_emergency',
        name: 'Emergency Rainy Day Fund',
        targetAmount: 10000.00,
        currentAmount: 7850.00,
        targetDate: new Date(currentYear, 11, 31).toISOString(),
        category: 'Emergency',
        icon: 'shield-alert',
        color: '#10B981'
      },
      {
        id: 'g_japan',
        name: 'Dream Trip to Tokyo & Kyoto',
        targetAmount: 4500.00,
        currentAmount: 3200.00,
        targetDate: new Date(currentYear + 1, 3, 15).toISOString(),
        category: 'Travel',
        icon: 'plane',
        color: '#6366F1'
      },
      {
        id: 'g_tech',
        name: 'MacBook Pro M3 Max Workstation',
        targetAmount: 3499.00,
        currentAmount: 3499.00,
        targetDate: new Date(currentYear, currentMonth, 1).toISOString(),
        category: 'Tech',
        icon: 'laptop',
        color: '#F59E0B'
      }
    ];

    this.saveAccounts();
    this.saveTransactions();
    this.saveBudgets();
    this.saveGoals();
  }

  saveAccounts() {
    if (this.currentUser) {
      localStorage.setItem(this.getUserStorageKey(this.currentUser.id, 'accounts'), JSON.stringify(this.accounts));
    }
  }

  saveTransactions() {
    if (this.currentUser) {
      localStorage.setItem(this.getUserStorageKey(this.currentUser.id, 'transactions'), JSON.stringify(this.transactions));
    }
  }

  saveBudgets() {
    if (this.currentUser) {
      localStorage.setItem(this.getUserStorageKey(this.currentUser.id, 'budgets'), JSON.stringify(this.budgets));
    }
  }

  saveGoals() {
    if (this.currentUser) {
      localStorage.setItem(this.getUserStorageKey(this.currentUser.id, 'goals'), JSON.stringify(this.goals));
    }
  }

  saveCategories() {
    localStorage.setItem(`${STORAGE_KEY_PREFIX}categories`, JSON.stringify(this.categories));
  }

  saveSettings() {
    if (this.currentUser) {
      localStorage.setItem(this.getUserStorageKey(this.currentUser.id, 'settings'), JSON.stringify(this.settings));
    }
  }

  // --- ACCOUNTS MANAGER API ---
  getAccounts() {
    return this.accounts;
  }

  getAccount(id) {
    return this.accounts.find(a => a.id === id) || null;
  }

  addAccount(acc) {
    const newAcc = {
      id: Utils.generateId('acc'),
      name: acc.name || 'New Account',
      type: acc.type || 'checking',
      balance: parseFloat(acc.balance) || 0.00,
      accountNumber: acc.accountNumber || `•••• ${Math.floor(1000 + Math.random() * 9000)}`,
      color: acc.color || '#4F46E5',
      icon: acc.icon || (acc.type === 'credit' ? 'credit-card' : acc.type === 'savings' ? 'shield-check' : acc.type === 'cash' ? 'wallet' : 'landmark')
    };

    this.accounts.push(newAcc);
    this.saveAccounts();
    return newAcc;
  }

  updateAccount(id, updatedFields) {
    const idx = this.accounts.findIndex(a => a.id === id);
    if (idx !== -1) {
      this.accounts[idx] = {
        ...this.accounts[idx],
        ...updatedFields,
        balance: updatedFields.balance !== undefined ? parseFloat(updatedFields.balance) : this.accounts[idx].balance
      };
      this.saveAccounts();
      return this.accounts[idx];
    }
    return null;
  }

  deleteAccount(id) {
    this.accounts = this.accounts.filter(a => a.id !== id);
    this.saveAccounts();
  }

  transferFunds(fromId, toId, amount, date = null, notes = '') {
    const fromAcc = this.getAccount(fromId);
    const toAcc = this.getAccount(toId);
    const val = Math.abs(parseFloat(amount)) || 0;

    if (!fromAcc || !toAcc || val <= 0) return null;

    fromAcc.balance -= val;
    toAcc.balance += val;
    this.saveAccounts();

    const txOut = this.addTransaction({
      title: `Transfer to ${toAcc.name}`,
      amount: val,
      type: 'expense',
      category: 'transfer',
      accountId: fromAcc.id,
      paymentMethod: fromAcc.type,
      date: date || new Date().toISOString(),
      notes: notes || `Funds transferred from ${fromAcc.name} to ${toAcc.name}`,
      merchant: toAcc.name
    });

    return { fromAcc, toAcc, txOut };
  }

  // --- Transactions API ---
  getTransactions(filter = {}) {
    let list = [...this.transactions];

    if (filter.type && filter.type !== 'all') {
      list = list.filter(t => t.type === filter.type);
    }
    if (filter.category && filter.category !== 'all') {
      list = list.filter(t => t.category === filter.category);
    }
    if (filter.accountId && filter.accountId !== 'all') {
      list = list.filter(t => t.accountId === filter.accountId);
    }
    if (filter.search) {
      const q = filter.search.toLowerCase();
      list = list.filter(t =>
        (t.title && t.title.toLowerCase().includes(q)) ||
        (t.merchant && t.merchant.toLowerCase().includes(q)) ||
        (t.notes && t.notes.toLowerCase().includes(q))
      );
    }
    if (filter.month && filter.year) {
      list = list.filter(t => {
        const d = new Date(t.date);
        return d.getMonth() === filter.month && d.getFullYear() === filter.year;
      });
    }

    list.sort((a, b) => new Date(b.date) - new Date(a.date));
    return list;
  }

  addTransaction(tx) {
    const accountId = tx.accountId || (this.accounts[0] ? this.accounts[0].id : 'acc_checking');
    const amountVal = Math.abs(parseFloat(tx.amount)) || 0;

    const newTx = {
      id: Utils.generateId('tx'),
      title: tx.title || 'Untitled Transaction',
      amount: amountVal,
      type: tx.type || 'expense',
      category: tx.category || (tx.type === 'income' ? 'other_income' : 'other_expense'),
      accountId,
      paymentMethod: tx.paymentMethod || 'checking',
      date: tx.date || new Date().toISOString(),
      notes: tx.notes || '',
      merchant: tx.merchant || tx.title || ''
    };

    this.transactions.unshift(newTx);
    this.saveTransactions();

    const acc = this.getAccount(accountId);
    if (acc) {
      if (newTx.type === 'income') {
        acc.balance += amountVal;
      } else if (newTx.type === 'expense') {
        acc.balance -= amountVal;
      }
      this.saveAccounts();
    }

    return newTx;
  }

  updateTransaction(id, updatedFields) {
    const idx = this.transactions.findIndex(t => t.id === id);
    if (idx !== -1) {
      this.transactions[idx] = {
        ...this.transactions[idx],
        ...updatedFields,
        amount: Math.abs(parseFloat(updatedFields.amount || this.transactions[idx].amount))
      };
      this.saveTransactions();
      return this.transactions[idx];
    }
    return null;
  }

  deleteTransaction(id) {
    this.transactions = this.transactions.filter(t => t.id !== id);
    this.saveTransactions();
  }

  // --- Financial Balances & Summaries ---
  getFinancialTotals() {
    const netWorth = this.accounts.reduce((sum, acc) => sum + (acc.balance || 0), 0);

    let totalIncome = 0;
    let totalExpenses = 0;

    this.transactions.forEach(t => {
      if (t.type === 'income') totalIncome += t.amount;
      if (t.type === 'expense') totalExpenses += t.amount;
    });

    const now = new Date();
    const currentMonth = now.getMonth();
    const currentYear = now.getFullYear();

    let monthIncome = 0;
    let monthExpense = 0;

    this.transactions.forEach(t => {
      const d = new Date(t.date);
      if (d.getMonth() === currentMonth && d.getFullYear() === currentYear) {
        if (t.type === 'income') monthIncome += t.amount;
        if (t.type === 'expense') monthExpense += t.amount;
      }
    });

    const totalMonthlyBudget = this.budgets.reduce((acc, b) => acc + (b.limit || 0), 0);
    const budgetRemaining = Math.max(0, totalMonthlyBudget - monthExpense);
    const budgetProgressPercent = totalMonthlyBudget > 0 ? Math.min(100, Math.round((monthExpense / totalMonthlyBudget) * 100)) : 0;

    return {
      netWorth,
      totalIncome,
      totalExpenses,
      monthIncome,
      monthExpense,
      totalMonthlyBudget,
      budgetRemaining,
      budgetProgressPercent,
      savingsRate: monthIncome > 0 ? Math.max(0, Math.round(((monthIncome - monthExpense) / monthIncome) * 100)) : 0
    };
  }

  // --- Budgets API ---
  getBudgets() {
    const now = new Date();
    const currentMonth = now.getMonth();
    const currentYear = now.getFullYear();

    const categorySpending = {};
    this.transactions.forEach(t => {
      if (t.type === 'expense') {
        const d = new Date(t.date);
        if (d.getMonth() === currentMonth && d.getFullYear() === currentYear) {
          categorySpending[t.category] = (categorySpending[t.category] || 0) + t.amount;
        }
      }
    });

    return this.budgets.map(b => {
      const spent = categorySpending[b.category] || 0;
      const percent = b.limit > 0 ? Math.min(150, Math.round((spent / b.limit) * 100)) : (spent > 0 ? 100 : 0);
      const remaining = Math.max(0, b.limit - spent);
      const catObj = this.getCategory(b.category);

      return {
        ...b,
        categoryName: catObj.name,
        categoryIcon: catObj.icon,
        categoryColor: catObj.color,
        spent,
        percent,
        remaining,
        isOver: b.limit > 0 && spent > b.limit
      };
    });
  }

  addBudget(category, limit) {
    const existing = this.budgets.find(b => b.category === category);
    if (existing) {
      existing.limit = parseFloat(limit) || 0.00;
    } else {
      this.budgets.push({
        id: Utils.generateId('budget'),
        category,
        limit: parseFloat(limit) || 0.00,
        period: 'monthly'
      });
    }
    this.saveBudgets();
  }

  resetAllBudgetsToZero() {
    this.budgets.forEach(b => {
      b.limit = 0.00;
    });
    this.saveBudgets();
  }

  deleteBudget(id) {
    this.budgets = this.budgets.filter(b => b.id !== id);
    this.saveBudgets();
  }

  // --- Savings Goals API ---
  getGoals() {
    return this.goals.map(g => {
      const percent = g.targetAmount > 0 ? Math.min(100, Math.round((g.currentAmount / g.targetAmount) * 100)) : 0;
      const remaining = Math.max(0, g.targetAmount - g.currentAmount);
      return {
        ...g,
        percent,
        remaining,
        isCompleted: g.currentAmount >= g.targetAmount
      };
    });
  }

  addGoal(goalData) {
    const newGoal = {
      id: Utils.generateId('goal'),
      name: goalData.name,
      targetAmount: parseFloat(goalData.targetAmount) || 1000,
      currentAmount: parseFloat(goalData.currentAmount) || 0,
      targetDate: goalData.targetDate || new Date().toISOString(),
      category: goalData.category || 'Savings',
      icon: goalData.icon || 'shield',
      color: goalData.color || '#6366F1'
    };
    this.goals.push(newGoal);
    this.saveGoals();
    return newGoal;
  }

  depositToGoal(goalId, amount) {
    const goal = this.goals.find(g => g.id === goalId);
    if (goal) {
      const depositVal = parseFloat(amount) || 0;
      goal.currentAmount += depositVal;
      this.saveGoals();

      this.addTransaction({
        title: `Goal Deposit: ${goal.name}`,
        amount: depositVal,
        type: 'expense',
        category: 'other_expense',
        accountId: this.accounts[0] ? this.accounts[0].id : 'acc_checking',
        notes: `Contribution towards ${goal.name}`,
        merchant: 'Finora Savings Vault'
      });

      return goal;
    }
    return null;
  }

  deleteGoal(id) {
    this.goals = this.goals.filter(g => g.id !== id);
    this.saveGoals();
  }

  // --- Categories API ---
  getCategories(type = null) {
    if (!type) return this.categories;
    return this.categories.filter(c => c.type === type);
  }

  getCategory(id) {
    return this.categories.find(c => c.id === id) || {
      id: 'other',
      name: 'General',
      icon: 'more-horizontal',
      color: '#94A3B8',
      type: 'expense'
    };
  }

  // --- Settings API ---
  getSettings() {
    return this.settings;
  }

  updateSettings(newSettings) {
    this.settings = { ...this.settings, ...newSettings };
    this.saveSettings();
  }

  // --- Backup & Restore ---
  exportBackup() {
    return {
      version: '1.2.0',
      exportedAt: new Date().toISOString(),
      user: this.currentUser,
      accounts: this.accounts,
      transactions: this.transactions,
      budgets: this.budgets,
      goals: this.goals,
      categories: this.categories,
      settings: this.settings
    };
  }

  importBackup(jsonData) {
    if (!jsonData || typeof jsonData !== 'object') throw new Error('Invalid JSON format');
    if (Array.isArray(jsonData.accounts)) this.accounts = jsonData.accounts;
    if (Array.isArray(jsonData.transactions)) this.transactions = jsonData.transactions;
    if (Array.isArray(jsonData.budgets)) this.budgets = jsonData.budgets;
    if (Array.isArray(jsonData.goals)) this.goals = jsonData.goals;
    if (Array.isArray(jsonData.categories)) this.categories = jsonData.categories;
    if (jsonData.settings) this.settings = { ...this.settings, ...jsonData.settings };

    this.saveAccounts();
    this.saveTransactions();
    this.saveBudgets();
    this.saveGoals();
    this.saveCategories();
    this.saveSettings();
  }

  resetAllData() {
    if (this.currentUser) {
      const uid = this.currentUser.id;
      localStorage.removeItem(this.getUserStorageKey(uid, 'accounts'));
      localStorage.removeItem(this.getUserStorageKey(uid, 'transactions'));
      localStorage.removeItem(this.getUserStorageKey(uid, 'budgets'));
      localStorage.removeItem(this.getUserStorageKey(uid, 'goals'));
      localStorage.removeItem(this.getUserStorageKey(uid, 'settings'));
    }
    this.loadSampleData();
  }
}

export const Store = new StoreManager();
