/**
 * FINORA - MAIN APPLICATION CONTROLLER
 * Routing, Authentication (Create Account, Login, Logout),
 * Screen Rendering, Account Manager, Modals, Forms, Event Orchestration
 */

import { Store, DEFAULT_CATEGORIES } from './store.js';
import { Currency, CURRENCIES, REGIONS } from './currency.js';
import { Charts } from './charts.js';
import { Sound } from './audio.js';
import { Utils } from './utils.js';

class FinoraApp {
  constructor() {
    this.currentScreen = 'home';
    this.selectedCategory = null;
    this.currentTxType = 'expense';
    this.txFilters = { type: 'all', category: 'all', accountId: 'all', search: '' };
    this.activeTxDetail = null;
    this.enteredPin = '';
  }

  init() {
    // Apply Settings
    const settings = Store.getSettings();
    if (settings.region) Currency.setRegion(settings.region);
    Currency.setCurrency(settings.currency);
    Sound.setEnabled(settings.soundEnabled);

    // Apply Theme
    this.applyTheme(settings.theme);

    // Setup Event Listeners
    this.setupAuth();
    this.setupNavigation();
    this.setupDesktopControls();
    this.setupQuickAddModal();
    this.setupSearchAndFilters();
    this.setupModals();
    this.setupAccountManager();
    this.setupPINLock();

    // Check if user is logged in
    const currentUser = Store.getCurrentUser();
    if (currentUser) {
      if (currentUser.region) Currency.setRegion(currentUser.region);
      if (currentUser.currency) Currency.setCurrency(currentUser.currency);
      this.switchScreen('home');
    } else {
      this.switchScreen('auth');
    }

    // Check if PIN lock is active on start
    if (settings.pinEnabled && currentUser) {
      this.showPINOverlay();
    }
  }

  applyTheme(theme) {
    if (theme === 'light') {
      document.documentElement.setAttribute('data-theme', 'light');
    } else {
      document.documentElement.removeAttribute('data-theme');
    }
  }

  /**
   * Universal Toast Notification
   */
  toast(message, type = 'info') {
    const container = document.getElementById('toast-container');
    if (!container) return;

    const toastEl = document.createElement('div');
    toastEl.className = `toast toast-${type}`;
    
    let iconSvg = '<i data-lucide="info"></i>';
    if (type === 'success') iconSvg = '<i data-lucide="check-circle-2"></i>';
    if (type === 'error') iconSvg = '<i data-lucide="alert-circle"></i>';

    toastEl.innerHTML = `
      ${iconSvg}
      <span>${Utils.escapeHTML(message)}</span>
    `;

    container.appendChild(toastEl);
    if (window.lucide) window.lucide.createIcons();

    setTimeout(() => toastEl.classList.add('show'), 10);
    setTimeout(() => {
      toastEl.classList.remove('show');
      setTimeout(() => toastEl.remove(), 300);
    }, 3200);
  }

  /**
   * 0. Authentication Logic (Create Account, Login, Logout)
   */
  setupAuth() {
    const tabLogin = document.getElementById('auth-tab-login');
    const tabRegister = document.getElementById('auth-tab-register');
    const formLogin = document.getElementById('auth-login-form');
    const formRegister = document.getElementById('auth-register-form');
    const regRegionSelect = document.getElementById('register-region');
    const regCurrencySelect = document.getElementById('register-currency');

    // Populate Region & Currency in Register Form
    if (regRegionSelect) {
      regRegionSelect.innerHTML = REGIONS.map(r => `
        <option value="${r.id}">${r.flag} ${r.name}</option>
      `).join('');

      regRegionSelect.addEventListener('change', (e) => {
        const selectedRegion = REGIONS.find(r => r.id === e.target.value);
        if (selectedRegion && regCurrencySelect) {
          regCurrencySelect.value = selectedRegion.currency;
        }
      });
    }

    if (regCurrencySelect) {
      regCurrencySelect.innerHTML = Object.keys(CURRENCIES).map(code => {
        const c = CURRENCIES[code];
        return `<option value="${code}">${c.code} (${c.symbol}) - ${c.name}</option>`;
      }).join('');
    }

    // Switch between Sign In and Create Account tabs
    if (tabLogin && tabRegister) {
      tabLogin.addEventListener('click', () => {
        tabLogin.classList.add('active');
        tabRegister.classList.remove('active');
        formLogin.style.display = 'block';
        formRegister.style.display = 'none';
        Sound.click();
      });

      tabRegister.addEventListener('click', () => {
        tabRegister.classList.add('active');
        tabLogin.classList.remove('active');
        formLogin.style.display = 'none';
        formRegister.style.display = 'block';
        Sound.click();
      });
    }

    // Password Reveal Eye Buttons
    document.querySelectorAll('.password-toggle-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const targetId = btn.dataset.target;
        const input = document.getElementById(targetId);
        if (input) {
          const isPassword = input.type === 'password';
          input.type = isPassword ? 'text' : 'password';
          btn.innerHTML = `<i data-lucide="${isPassword ? 'eye-off' : 'eye'}" style="width: 18px; height: 18px;"></i>`;
          if (window.lucide) window.lucide.createIcons();
        }
      });
    });

    // Handle Login Submission
    formLogin?.addEventListener('submit', (e) => {
      e.preventDefault();
      const email = document.getElementById('login-email').value;
      const password = document.getElementById('login-password').value;

      try {
        const user = Store.loginUser(email, password);
        if (user.region) Currency.setRegion(user.region);
        Currency.setCurrency(user.currency || 'USD');
        Sound.success();
        this.toast(`Welcome back, ${user.name}!`, 'success');
        this.switchScreen('home');
      } catch (err) {
        Sound.deleteWarning();
        this.toast(err.message, 'error');
      }
    });

    // Handle Register / Create Account Submission (With Region & Currency)
    formRegister?.addEventListener('submit', (e) => {
      e.preventDefault();
      const name = document.getElementById('register-name').value;
      const email = document.getElementById('register-email').value;
      const region = document.getElementById('register-region')?.value || 'US';
      const currency = document.getElementById('register-currency')?.value || 'USD';
      const password = document.getElementById('register-password').value;

      try {
        const user = Store.registerUser(name, email, password, currency, region);
        Currency.setRegion(region);
        Currency.setCurrency(currency);
        Sound.success();
        Utils.triggerCelebration();
        this.toast(`Account created! All budgets set to $0. Welcome, ${user.name}!`, 'success');
        this.switchScreen('home');
      } catch (err) {
        Sound.deleteWarning();
        this.toast(err.message, 'error');
      }
    });

    // 1-Tap Quick Demo Login
    document.getElementById('btn-quick-demo-login')?.addEventListener('click', () => {
      const demoUser = Store.loginDemoUser();
      if (demoUser.region) Currency.setRegion(demoUser.region);
      Currency.setCurrency(demoUser.currency || 'USD');
      Sound.success();
      this.toast(`Logged in as Demo User (${demoUser.name})`, 'success');
      this.switchScreen('home');
    });

    // Forgot password link simulator
    document.getElementById('btn-forgot-password')?.addEventListener('click', () => {
      const email = document.getElementById('login-email').value;
      this.toast(`Password reset instructions sent to ${email || 'your email'}`, 'info');
    });

    // Logout Button in Profile Screen
    document.getElementById('btn-profile-logout')?.addEventListener('click', () => {
      if (confirm('Are you sure you want to log out of Finora?')) {
        Store.logoutUser();
        Sound.click();
        this.toast('You have been logged out safely', 'info');
        this.switchScreen('auth');
      }
    });
  }

  /**
   * Bottom Navigation & Screen Switching
   */
  setupNavigation() {
    const tabs = document.querySelectorAll('.nav-tab');
    tabs.forEach(tab => {
      tab.addEventListener('click', () => {
        const targetScreen = tab.dataset.screen;
        if (!targetScreen) return;

        Sound.click();
        this.switchScreen(targetScreen);
      });
    });
  }

  switchScreen(screenName) {
    // If not logged in and trying to access protected screen, redirect to auth
    if (screenName !== 'auth' && !Store.getCurrentUser()) {
      screenName = 'auth';
    }

    this.currentScreen = screenName;

    // Toggle Bottom Navigation Bar Visibility
    const navDock = document.querySelector('.bottom-nav-dock');
    if (navDock) {
      navDock.style.display = screenName === 'auth' ? 'none' : 'flex';
    }

    // Update Tab UI
    document.querySelectorAll('.nav-tab').forEach(tab => {
      tab.classList.toggle('active', tab.dataset.screen === screenName);
    });

    // Update Screen Visibility
    document.querySelectorAll('.screen-section').forEach(sec => {
      sec.classList.remove('active');
    });

    const activeSec = document.getElementById(`screen-${screenName}`);
    if (activeSec) {
      activeSec.classList.add('active');
    }

    // Render screen specific content
    if (screenName !== 'auth') {
      this.render();
    }

    // Scroll viewport to top
    const viewport = document.querySelector('.app-viewport');
    if (viewport) viewport.scrollTop = 0;
  }

  /**
   * Desktop Top Toolbar Controls
   */
  setupDesktopControls() {
    const btnFrame = document.getElementById('btn-toggle-frame');
    const btnTheme = document.getElementById('btn-toggle-theme');
    const btnSound = document.getElementById('btn-toggle-sound');

    if (btnFrame) {
      btnFrame.addEventListener('click', () => {
        document.body.classList.toggle('expanded-mode');
        btnFrame.classList.toggle('active', document.body.classList.contains('expanded-mode'));
        Sound.click();
        setTimeout(() => this.renderCharts(), 200);
      });
    }

    if (btnTheme) {
      btnTheme.addEventListener('click', () => {
        const currentTheme = Store.getSettings().theme;
        const newTheme = currentTheme === 'light' ? 'dark' : 'light';
        Store.updateSettings({ theme: newTheme });
        this.applyTheme(newTheme);
        Sound.click();
        this.renderCharts();
      });
    }

    if (btnSound) {
      btnSound.addEventListener('click', () => {
        const currentSound = Sound.isEnabled();
        Sound.setEnabled(!currentSound);
        Store.updateSettings({ soundEnabled: !currentSound });
        btnSound.classList.toggle('active', !currentSound);
        this.toast(Sound.isEnabled() ? 'Sound effects enabled' : 'Sound effects muted', 'info');
      });
    }
  }

  /**
   * Main Render Dispatcher
   */
  render() {
    if (!Store.getCurrentUser()) return;

    switch (this.currentScreen) {
      case 'home':
        this.renderHomeScreen();
        break;
      case 'transactions':
        this.renderTransactionsScreen();
        break;
      case 'budgets':
        this.renderBudgetsScreen();
        break;
      case 'statistics':
        this.renderStatisticsScreen();
        break;
      case 'profile':
        this.renderProfileScreen();
        break;
    }

    if (window.lucide) {
      window.lucide.createIcons();
    }
  }

  /**
   * 1. Render Home Dashboard Screen
   */
  renderHomeScreen() {
    const totals = Store.getFinancialTotals();
    const currentUser = Store.getCurrentUser();

    // User greeting & name
    const greetingNameEl = document.getElementById('home-user-name');
    const userAvatarEl = document.querySelector('.user-avatar-sm');
    if (greetingNameEl && currentUser) greetingNameEl.textContent = currentUser.name || 'Alex Rivera';
    if (userAvatarEl && currentUser) userAvatarEl.textContent = currentUser.avatarInitials || 'AR';

    // Total Balance & Monthly In/Out
    const balanceEl = document.getElementById('home-total-balance');
    const incomeEl = document.getElementById('home-month-income');
    const expenseEl = document.getElementById('home-month-expense');

    if (balanceEl) balanceEl.textContent = Currency.format(totals.netWorth);
    if (incomeEl) incomeEl.textContent = Currency.format(totals.monthIncome);
    if (expenseEl) expenseEl.textContent = Currency.format(totals.monthExpense);

    // Render Accounts Carousel
    this.renderAccountsCarousel();

    // Monthly Budget Widget
    const { daysRemaining } = Utils.getMonthDayStats();
    const dailySafeSpend = totals.budgetRemaining > 0 ? (totals.budgetRemaining / daysRemaining) : 0;

    const budgetSpentEl = document.getElementById('home-budget-spent');
    const budgetTotalEl = document.getElementById('home-budget-total');
    const budgetProgressFill = document.getElementById('home-budget-progress-fill');
    const budgetPaceText = document.getElementById('home-budget-pace-text');
    const budgetDailyText = document.getElementById('home-budget-daily-text');

    if (budgetSpentEl) budgetSpentEl.textContent = Currency.format(totals.monthExpense);
    if (budgetTotalEl) budgetTotalEl.textContent = `/ ${Currency.format(totals.totalMonthlyBudget)}`;
    
    if (budgetProgressFill) {
      if (totals.totalMonthlyBudget === 0) {
        budgetProgressFill.style.width = '0%';
        budgetProgressFill.className = 'progress-bar-fill';
      } else {
        budgetProgressFill.style.width = `${Math.min(100, totals.budgetProgressPercent)}%`;
        budgetProgressFill.className = `progress-bar-fill ${totals.budgetProgressPercent > 90 ? 'danger' : totals.budgetProgressPercent > 75 ? 'warning' : 'safe'}`;
      }
    }

    if (budgetPaceText) {
      if (totals.totalMonthlyBudget === 0) {
        budgetPaceText.innerHTML = '<span class="badge badge-muted">Budget at $0 (Click to set)</span>';
      } else if (totals.budgetProgressPercent > 100) {
        budgetPaceText.innerHTML = '<span class="badge badge-expense">Over Budget</span>';
      } else if (totals.budgetProgressPercent > 80) {
        budgetPaceText.innerHTML = '<span class="badge badge-warning">Near Limit</span>';
      } else {
        budgetPaceText.innerHTML = '<span class="badge badge-income">On Track</span>';
      }
    }

    if (budgetDailyText) {
      if (totals.totalMonthlyBudget === 0) {
        budgetDailyText.textContent = `No monthly budget limit set yet`;
      } else {
        budgetDailyText.textContent = `Safe daily spend: ${Currency.format(dailySafeSpend)}/day (${daysRemaining}d left)`;
      }
    }

    // Savings Goals Preview Card
    const goalsContainer = document.getElementById('home-goals-preview');
    if (goalsContainer) {
      const goals = Store.getGoals();
      if (goals.length === 0) {
        goalsContainer.innerHTML = `
          <div class="card" style="text-align: center; padding: 20px;">
            <p class="text-secondary text-sm">No savings goals created yet.</p>
            <button class="btn btn-primary btn-sm" style="margin-top: 10px;" id="btn-home-create-goal">Create First Goal</button>
          </div>
        `;
        document.getElementById('btn-home-create-goal')?.addEventListener('click', () => {
          this.openGoalModal();
        });
      } else {
        goalsContainer.innerHTML = goals.slice(0, 2).map(goal => `
          <div class="card card-interactive" style="margin-bottom: 10px;" data-goal-id="${goal.id}">
            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 8px;">
              <div style="display: flex; align-items: center; gap: 10px;">
                <div style="width: 36px; height: 36px; border-radius: 10px; background: ${goal.color}22; color: ${goal.color}; display: flex; align-items: center; justify-content: center;">
                  <i data-lucide="${goal.icon || 'shield'}"></i>
                </div>
                <div>
                  <h4 style="font-size: 0.9rem;">${Utils.escapeHTML(goal.name)}</h4>
                  <span class="text-xs text-muted">${Currency.format(goal.currentAmount)} of ${Currency.format(goal.targetAmount)}</span>
                </div>
              </div>
              <span class="badge ${goal.percent >= 100 ? 'badge-income' : 'badge-primary'}">${goal.percent}%</span>
            </div>
            <div class="progress-bar-container">
              <div class="progress-bar-fill safe" style="width: ${goal.percent}%;"></div>
            </div>
          </div>
        `).join('');

        goalsContainer.querySelectorAll('[data-goal-id]').forEach(card => {
          card.addEventListener('click', () => {
            const goalId = card.dataset.goalId;
            this.openDepositModal(goalId);
          });
        });
      }
    }

    // Recent Transactions List (Top 5)
    const txContainer = document.getElementById('home-recent-tx-list');
    if (txContainer) {
      const recentTx = Store.getTransactions().slice(0, 5);
      if (recentTx.length === 0) {
        txContainer.innerHTML = '<div style="text-align: center; padding: 24px; color: var(--text-muted);">No transactions recorded yet.</div>';
      } else {
        txContainer.innerHTML = recentTx.map(t => this.createTransactionItemHTML(t)).join('');
        this.attachTxClickEvents(txContainer);
      }
    }
  }

  /**
   * Render Accounts Carousel on Home Screen
   */
  renderAccountsCarousel() {
    const container = document.getElementById('home-accounts-carousel');
    if (!container) return;

    const accounts = Store.getAccounts();
    if (accounts.length === 0) {
      container.innerHTML = `
        <div class="account-card-mini" style="min-width: 100%; text-align: center;" id="btn-empty-add-account">
          <span class="text-sm font-semibold text-primary-color">+ Add First Account</span>
        </div>
      `;
      document.getElementById('btn-empty-add-account')?.addEventListener('click', () => {
        this.openAccountForm();
      });
      return;
    }

    container.innerHTML = accounts.map(acc => `
      <div class="account-card-mini" data-acc-id="${acc.id}">
        <div class="account-card-top">
          <div class="account-icon-pill" style="background: ${acc.color}22; color: ${acc.color};">
            <i data-lucide="${acc.icon || 'landmark'}"></i>
          </div>
          <span class="account-num">${Utils.escapeHTML(acc.accountNumber || '')}</span>
        </div>
        <div>
          <div class="account-name">${Utils.escapeHTML(acc.name)}</div>
          <div class="account-balance-val ${acc.balance < 0 ? 'text-expense' : 'text-primary'} privacy-mask">
            ${Currency.format(acc.balance)}
          </div>
        </div>
      </div>
    `).join('') + `
      <div class="account-card-mini" style="display: flex; align-items: center; justify-content: center; min-width: 110px; border-style: dashed;" id="btn-carousel-add-account">
        <div style="text-align: center;">
          <div style="font-size: 1.3rem; color: var(--primary-light); margin-bottom: 2px;"><i data-lucide="plus-circle"></i></div>
          <span class="text-xs font-semibold text-secondary">Add Account</span>
        </div>
      </div>
    `;

    container.querySelectorAll('[data-acc-id]').forEach(card => {
      card.addEventListener('click', () => {
        const accId = card.dataset.accId;
        this.openAccountForm(accId);
      });
    });

    document.getElementById('btn-carousel-add-account')?.addEventListener('click', () => {
      this.openAccountForm();
    });
  }

  /**
   * Helper to generate Transaction Row HTML
   */
  createTransactionItemHTML(tx) {
    const cat = Store.getCategory(tx.category);
    const isIncome = tx.type === 'income';
    const isTransfer = tx.category === 'transfer';
    const amountPrefix = isIncome ? '+' : '-';
    const formattedAmount = `${amountPrefix}${Currency.format(tx.amount)}`;

    const acc = tx.accountId ? Store.getAccount(tx.accountId) : null;
    const accountLabel = acc ? acc.name : (tx.paymentMethod ? tx.paymentMethod.replace('_', ' ').toUpperCase() : 'CHECKING');

    return `
      <div class="transaction-item" data-tx-id="${tx.id}">
        <div class="transaction-left">
          <div class="category-icon cat-${cat.id}" style="background: ${cat.color}20; color: ${cat.color};">
            <i data-lucide="${cat.icon || 'circle-dollar-sign'}"></i>
          </div>
          <div class="transaction-info">
            <span class="transaction-title">${Utils.escapeHTML(tx.title)}</span>
            <div class="transaction-meta">
              <span>${Utils.formatDate(tx.date)}</span>
              <span>•</span>
              <span class="transaction-category-badge">${Utils.escapeHTML(cat.name)}</span>
            </div>
          </div>
        </div>
        <div class="transaction-right">
          <span class="transaction-amount ${isIncome ? 'income' : isTransfer ? 'text-primary' : 'expense'} privacy-mask">${formattedAmount}</span>
          <span class="text-xs text-muted" style="max-width: 90px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;">${Utils.escapeHTML(accountLabel)}</span>
        </div>
      </div>
    `;
  }

  attachTxClickEvents(container) {
    container.querySelectorAll('.transaction-item').forEach(item => {
      item.addEventListener('click', () => {
        const txId = item.dataset.txId;
        this.openTransactionDetail(txId);
      });
    });
  }

  /**
   * 2. Render Transactions Hub Screen
   */
  renderTransactionsScreen() {
    const list = Store.getTransactions(this.txFilters);
    const container = document.getElementById('tx-full-list');
    const countEl = document.getElementById('tx-filter-count');
    const totalEl = document.getElementById('tx-filter-total');

    if (countEl) countEl.textContent = `${list.length} transactions`;

    const netFiltered = list.reduce((acc, t) => acc + (t.type === 'income' ? t.amount : -t.amount), 0);
    if (totalEl) totalEl.textContent = Currency.format(netFiltered);

    if (!container) return;

    if (list.length === 0) {
      container.innerHTML = `
        <div style="text-align: center; padding: 40px 20px;">
          <div style="font-size: 2rem; color: var(--text-muted); margin-bottom: 8px;">🔍</div>
          <h4 style="font-size: 1.05rem; margin-bottom: 4px;">No Transactions Found</h4>
          <p class="text-sm text-secondary">Try adjusting your search query or active filter chips.</p>
        </div>
      `;
      return;
    }

    const groups = {};
    list.forEach(t => {
      const dateKey = new Date(t.date).toDateString();
      if (!groups[dateKey]) groups[dateKey] = [];
      groups[dateKey].push(t);
    });

    let html = '';
    Object.keys(groups).forEach(dateKey => {
      const groupTx = groups[dateKey];
      const headerTitle = Utils.formatDateGroupHeader(groupTx[0].date);
      const dayTotal = groupTx.reduce((acc, t) => acc + (t.type === 'income' ? t.amount : -t.amount), 0);
      const dayTotalFormatted = (dayTotal >= 0 ? '+' : '') + Currency.format(dayTotal);

      html += `
        <div class="transaction-group-date">
          <span>${headerTitle}</span>
          <span class="privacy-mask">${dayTotalFormatted}</span>
        </div>
        <div class="transaction-list">
          ${groupTx.map(t => this.createTransactionItemHTML(t)).join('')}
        </div>
      `;
    });

    container.innerHTML = html;
    this.attachTxClickEvents(container);
  }

  /**
   * 3. Render Budgets Screen (With Budget = 0 Support)
   */
  renderBudgetsScreen() {
    const budgets = Store.getBudgets();
    const totals = Store.getFinancialTotals();
    const container = document.getElementById('budget-categories-list');

    const totalSpentEl = document.getElementById('budgets-overview-spent');
    const totalLimitEl = document.getElementById('budgets-overview-limit');
    const totalRemainEl = document.getElementById('budgets-overview-remaining');
    const progressFill = document.getElementById('budgets-overview-progress');

    if (totalSpentEl) totalSpentEl.textContent = Currency.format(totals.monthExpense);
    if (totalLimitEl) totalLimitEl.textContent = Currency.format(totals.totalMonthlyBudget);
    if (totalRemainEl) totalRemainEl.textContent = totals.totalMonthlyBudget > 0 ? Currency.format(totals.budgetRemaining) : Currency.format(0);
    
    if (progressFill) {
      if (totals.totalMonthlyBudget === 0) {
        progressFill.style.width = '0%';
      } else {
        progressFill.style.width = `${Math.min(100, totals.budgetProgressPercent)}%`;
        progressFill.className = `progress-bar-fill ${totals.budgetProgressPercent > 90 ? 'danger' : totals.budgetProgressPercent > 75 ? 'warning' : 'safe'}`;
      }
    }

    if (!container) return;

    if (budgets.length === 0) {
      container.innerHTML = '<div style="text-align: center; padding: 30px; color: var(--text-muted);">No category budgets set up yet.</div>';
      return;
    }

    container.innerHTML = budgets.map(b => {
      let statusBadge = `<span class="badge badge-income">${b.percent}% spent</span>`;
      let barClass = 'safe';

      if (b.limit === 0) {
        statusBadge = `<span class="badge badge-muted">No limit set ($0)</span>`;
        barClass = 'safe';
      } else if (b.percent >= 100) {
        statusBadge = `<span class="badge badge-expense">Exceeded by ${Currency.format(Math.abs(b.spent - b.limit))}</span>`;
        barClass = 'danger';
      } else if (b.percent >= 80) {
        statusBadge = `<span class="badge badge-warning">${b.percent}% near limit</span>`;
        barClass = 'warning';
      }

      return `
        <div class="budget-category-card" data-budget-id="${b.id}">
          <div class="budget-card-header">
            <div class="budget-card-category">
              <div class="category-icon" style="background: ${b.categoryColor}20; color: ${b.categoryColor}; width: 38px; height: 38px;">
                <i data-lucide="${b.categoryIcon || 'tag'}"></i>
              </div>
              <div>
                <h4 style="font-size: 0.95rem;">${Utils.escapeHTML(b.categoryName)}</h4>
                <span class="text-xs text-muted">${b.limit > 0 ? (b.remaining >= 0 ? `${Currency.format(b.remaining)} left` : 'Over limit') : 'Set monthly limit'}</span>
              </div>
            </div>
            <div class="budget-card-amounts">
              <div class="budget-card-spent privacy-mask">${Currency.format(b.spent)}</div>
              <div class="budget-card-limit">${b.limit > 0 ? `of ${Currency.format(b.limit)}` : 'Limit: $0.00'}</div>
            </div>
          </div>
          <div class="progress-bar-container">
            <div class="progress-bar-fill ${barClass}" style="width: ${b.limit > 0 ? Math.min(100, b.percent) : 0}%;"></div>
          </div>
          <div class="budget-card-footer">
            ${statusBadge}
            <button class="btn-ghost btn-sm" style="padding: 2px 8px; font-size: 0.75rem;" data-edit-budget="${b.category}" data-limit="${b.limit}">
              ${b.limit > 0 ? 'Edit Limit' : '+ Set Limit'}
            </button>
          </div>
        </div>
      `;
    }).join('');

    // Attach edit budget buttons
    container.querySelectorAll('[data-edit-budget]').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const cat = btn.dataset.editBudget;
        const limit = btn.dataset.limit;
        this.openBudgetModal(cat, limit);
      });
    });

    // Reset Budgets to 0 button
    document.getElementById('btn-reset-budgets-zero')?.addEventListener('click', () => {
      if (confirm('Reset all category budgets to $0.00?')) {
        Store.resetAllBudgetsToZero();
        Sound.deleteWarning();
        this.toast('All budget limits set to $0.00', 'info');
        this.renderBudgetsScreen();
      }
    });
  }

  /**
   * 4. Render Statistics & Analytics Screen
   */
  renderStatisticsScreen() {
    const totals = Store.getFinancialTotals();
    const timeframe = document.querySelector('.stats-timeframe-btn.active')?.dataset.timeframe || 'month';

    const savingsRateEl = document.getElementById('stat-savings-rate');
    const netCashflowEl = document.getElementById('stat-net-cashflow');
    const avgDailyEl = document.getElementById('stat-avg-daily');
    const topMerchantEl = document.getElementById('stat-top-merchant');

    if (savingsRateEl) savingsRateEl.textContent = `${totals.savingsRate}%`;
    if (netCashflowEl) {
      const net = totals.monthIncome - totals.monthExpense;
      netCashflowEl.textContent = `${net >= 0 ? '+' : ''}${Currency.format(net)}`;
      netCashflowEl.className = `insight-val ${net >= 0 ? 'text-income' : 'text-expense'}`;
    }

    const { currentDay } = Utils.getMonthDayStats();
    const avgDaily = currentDay > 0 ? (totals.monthExpense / currentDay) : 0;
    if (avgDailyEl) avgDailyEl.textContent = Currency.format(avgDaily);

    const merchantMap = {};
    Store.getTransactions().filter(t => t.type === 'expense').forEach(t => {
      const m = t.merchant || t.title;
      merchantMap[m] = (merchantMap[m] || 0) + t.amount;
    });
    const topMerchants = Object.entries(merchantMap).sort((a, b) => b[1] - a[1]);
    if (topMerchantEl) topMerchantEl.textContent = topMerchants.length > 0 ? topMerchants[0][0] : 'N/A';

    this.renderCharts(timeframe);
  }

  renderCharts(timeframe = 'month') {
    const donutResult = Charts.renderSpendingDonut('chart-spending-donut', timeframe);
    const legendContainer = document.getElementById('donut-chart-legend');
    const centerVal = document.getElementById('donut-center-amount');

    if (donutResult) {
      if (centerVal) centerVal.textContent = Currency.format(donutResult.total);
      if (legendContainer) {
        if (donutResult.data.length === 0) {
          legendContainer.innerHTML = '<div class="text-xs text-muted" style="grid-column: 1/-1; text-align: center;">No expenses recorded</div>';
        } else {
          legendContainer.innerHTML = donutResult.data.slice(0, 6).map(item => `
            <div class="legend-item">
              <div style="display: flex; align-items: center; min-width: 0;">
                <span class="legend-color-dot" style="background: ${item.color};"></span>
                <span class="legend-name" style="white-space: nowrap; overflow: hidden; text-overflow: ellipsis; max-width: 80px;">${Utils.escapeHTML(item.name)}</span>
              </div>
              <span class="legend-percent">${item.percent}%</span>
            </div>
          `).join('');
        }
      }
    }

    Charts.renderIncomeVsExpenseBar('chart-income-expense-bar');
    Charts.renderCashflowTrend('chart-cashflow-trend');
  }

  /**
   * 5. Render Savings Goals Screen
   */
  renderGoalsScreen() {
    const goals = Store.getGoals();
    const container = document.getElementById('goals-full-list');
    const totalSavedEl = document.getElementById('goals-total-saved');

    const totalSaved = goals.reduce((acc, g) => acc + g.currentAmount, 0);
    if (totalSavedEl) totalSavedEl.textContent = Currency.format(totalSaved);

    if (!container) return;

    if (goals.length === 0) {
      container.innerHTML = `
        <div style="text-align: center; padding: 40px 20px;">
          <div style="font-size: 2.2rem; margin-bottom: 8px;">🎯</div>
          <h4 style="font-size: 1.1rem; margin-bottom: 4px;">No Goals Set</h4>
          <p class="text-sm text-secondary" style="margin-bottom: 16px;">Set a savings target for a trip, gadget, or rainy day emergency fund.</p>
          <button class="btn btn-primary" id="btn-empty-add-goal">Create First Goal</button>
        </div>
      `;
      document.getElementById('btn-empty-add-goal')?.addEventListener('click', () => this.openGoalModal());
      return;
    }

    container.innerHTML = goals.map(g => `
      <div class="savings-goal-card" data-goal-id="${g.id}">
        <div class="goal-card-header">
          <div class="goal-card-title-group">
            <div class="goal-icon-badge" style="background: ${g.color};">
              <i data-lucide="${g.icon || 'target'}"></i>
            </div>
            <div>
              <h4 style="font-size: 1rem;">${Utils.escapeHTML(g.name)}</h4>
              <span class="text-xs text-muted">Target: ${new Date(g.targetDate).toLocaleDateString('en-US', { month: 'short', year: 'numeric' })}</span>
            </div>
          </div>
          <span class="badge ${g.percent >= 100 ? 'badge-income' : 'badge-primary'}">${g.percent}%</span>
        </div>

        <div>
          <div style="display: flex; justify-content: space-between; font-size: 0.88rem; margin-bottom: 6px;">
            <span class="font-bold text-primary-color privacy-mask">${Currency.format(g.currentAmount)}</span>
            <span class="text-muted">Target: ${Currency.format(g.targetAmount)}</span>
          </div>
          <div class="progress-bar-container" style="height: 10px;">
            <div class="progress-bar-fill safe" style="width: ${g.percent}%;"></div>
          </div>
        </div>

        <div class="goal-card-actions">
          <button class="btn btn-primary btn-sm btn-block" data-action="deposit" data-goal-id="${g.id}">
            <i data-lucide="plus-circle"></i> Deposit Funds
          </button>
          <button class="btn btn-secondary btn-sm" data-action="delete" data-goal-id="${g.id}">
            <i data-lucide="trash-2"></i>
          </button>
        </div>
      </div>
    `).join('');

    container.querySelectorAll('[data-action="deposit"]').forEach(btn => {
      btn.addEventListener('click', () => {
        this.openDepositModal(btn.dataset.goalId);
      });
    });

    container.querySelectorAll('[data-action="delete"]').forEach(btn => {
      btn.addEventListener('click', () => {
        if (confirm('Are you sure you want to delete this savings goal?')) {
          Store.deleteGoal(btn.dataset.goalId);
          Sound.deleteWarning();
          this.toast('Savings goal deleted', 'info');
          this.renderGoalsScreen();
        }
      });
    });
  }

  /**
   * 6. Render Settings & Profile Screen
   */
  renderProfileScreen() {
    const settings = Store.getSettings();
    const currentUser = Store.getCurrentUser();

    // Update Profile Card Information
    const profileNameEl = document.querySelector('.profile-card h3');
    const profileEmailEl = document.querySelector('.profile-card p');
    const profileAvatarEl = document.querySelector('.profile-avatar-large');

    if (profileNameEl && currentUser) profileNameEl.textContent = currentUser.name;
    if (profileEmailEl && currentUser) profileEmailEl.textContent = currentUser.email;
    if (profileAvatarEl && currentUser) profileAvatarEl.textContent = currentUser.avatarInitials || 'FN';

    const currSelect = document.getElementById('settings-currency-select');
    if (currSelect) {
      currSelect.innerHTML = Object.keys(CURRENCIES).map(code => {
        const c = CURRENCIES[code];
        return `<option value="${code}" ${settings.currency === code ? 'selected' : ''}>${c.code} (${c.symbol}) - ${c.name}</option>`;
      }).join('');

      currSelect.onchange = (e) => {
        const newCode = e.target.value;
        Currency.setCurrency(newCode);
        Store.updateSettings({ currency: newCode });
        Sound.click();
        this.toast(`Currency updated to ${newCode}`, 'success');
        this.render();
      };
    }

    const themeSwitch = document.getElementById('setting-theme-toggle');
    const soundSwitch = document.getElementById('setting-sound-toggle');
    const privacySwitch = document.getElementById('setting-privacy-toggle');
    const pinSwitch = document.getElementById('setting-pin-toggle');

    if (themeSwitch) {
      themeSwitch.checked = settings.theme === 'light';
      themeSwitch.onchange = (e) => {
        const t = e.target.checked ? 'light' : 'dark';
        Store.updateSettings({ theme: t });
        this.applyTheme(t);
        Sound.click();
        this.renderCharts();
      };
    }

    if (soundSwitch) {
      soundSwitch.checked = settings.soundEnabled;
      soundSwitch.onchange = (e) => {
        Sound.setEnabled(e.target.checked);
        Store.updateSettings({ soundEnabled: e.target.checked });
        Sound.click();
      };
    }

    if (privacySwitch) {
      privacySwitch.checked = document.body.classList.contains('privacy-active');
      privacySwitch.onchange = (e) => {
        document.body.classList.toggle('privacy-active', e.target.checked);
        Store.updateSettings({ privacyMode: e.target.checked });
        Sound.click();
      };
    }

    if (pinSwitch) {
      pinSwitch.checked = settings.pinEnabled;
      pinSwitch.onchange = (e) => {
        Store.updateSettings({ pinEnabled: e.target.checked });
        Sound.click();
        this.toast(e.target.checked ? 'App PIN Lock activated (PIN: 1234)' : 'App PIN Lock deactivated', 'info');
      };
    }
  }

  /**
   * Search and Filter Setup
   */
  setupSearchAndFilters() {
    const searchInput = document.getElementById('tx-search-input');
    if (searchInput) {
      searchInput.addEventListener('input', (e) => {
        this.txFilters.search = e.target.value;
        this.renderTransactionsScreen();
      });
    }

    const typeChips = document.querySelectorAll('.tx-type-filter');
    typeChips.forEach(chip => {
      chip.addEventListener('click', () => {
        typeChips.forEach(c => c.classList.remove('active'));
        chip.classList.add('active');
        this.txFilters.type = chip.dataset.type;
        Sound.click();
        this.renderTransactionsScreen();
      });
    });

    document.getElementById('btn-export-csv')?.addEventListener('click', () => {
      const list = Store.getTransactions();
      let csv = 'ID,Title,Amount,Type,Category,Account,Date,Merchant,Notes\n';
      list.forEach(t => {
        const acc = t.accountId ? Store.getAccount(t.accountId) : null;
        const accName = acc ? acc.name : (t.paymentMethod || '');
        csv += `"${t.id}","${t.title.replace(/"/g, '""')}",${t.amount},"${t.type}","${t.category}","${accName}","${t.date}","${(t.merchant || '').replace(/"/g, '""')}","${(t.notes || '').replace(/"/g, '""')}"\n`;
      });
      Utils.downloadCSV(csv);
      Sound.success();
      this.toast('Transactions exported to CSV', 'success');
    });

    document.querySelectorAll('.stats-timeframe-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('.stats-timeframe-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        Sound.click();
        this.renderStatisticsScreen();
      });
    });
  }

  /**
   * Quick Add Transaction Modal Logic (FAB +)
   */
  setupQuickAddModal() {
    const fabBtn = document.getElementById('nav-fab-btn');
    const closeBtn = document.getElementById('btn-close-add-tx');
    const saveBtn = document.getElementById('btn-save-tx');

    if (fabBtn) {
      fabBtn.addEventListener('click', () => {
        Sound.click();
        this.openAddTxModal();
      });
    }

    if (closeBtn) {
      closeBtn.addEventListener('click', () => {
        this.closeModal('modal-add-tx');
      });
    }

    document.getElementById('quick-btn-expense')?.addEventListener('click', () => this.openAddTxModal('expense'));
    document.getElementById('quick-btn-income')?.addEventListener('click', () => this.openAddTxModal('income'));
    document.getElementById('quick-btn-transfer')?.addEventListener('click', () => this.openTransferModal());
    document.getElementById('quick-btn-accounts')?.addEventListener('click', () => this.openAccountsManager());

    const typeSegments = document.querySelectorAll('.add-tx-type-btn');
    typeSegments.forEach(seg => {
      seg.addEventListener('click', () => {
        typeSegments.forEach(s => s.classList.remove('active', 'expense', 'income'));
        seg.classList.add('active', seg.dataset.type);
        this.currentTxType = seg.dataset.type;
        this.populateCategoryGrid(this.currentTxType);
        Sound.click();
      });
    });

    if (saveBtn) {
      saveBtn.addEventListener('click', () => {
        const amountInput = document.getElementById('add-tx-amount');
        const titleInput = document.getElementById('add-tx-title');
        const notesInput = document.getElementById('add-tx-notes');
        const accountSelect = document.getElementById('add-tx-payment-method');
        const dateInput = document.getElementById('add-tx-date');

        const amount = parseFloat(amountInput.value);
        if (!amount || amount <= 0) {
          this.toast('Please enter a valid amount', 'error');
          amountInput.focus();
          return;
        }

        const title = titleInput.value.trim() || (this.selectedCategory ? Store.getCategory(this.selectedCategory).name : 'Transaction');
        const selectedAccountId = accountSelect ? accountSelect.value : null;

        Store.addTransaction({
          title,
          amount,
          type: this.currentTxType,
          category: this.selectedCategory || (this.currentTxType === 'income' ? 'salary' : 'food'),
          accountId: selectedAccountId,
          date: dateInput.value ? new Date(dateInput.value).toISOString() : new Date().toISOString(),
          notes: notesInput.value.trim(),
          merchant: title
        });

        Sound.success();
        this.toast('Transaction saved successfully!', 'success');
        this.closeModal('modal-add-tx');
        this.render();
      });
    }
  }

  openAddTxModal(type = 'expense') {
    this.currentTxType = type;
    const modal = document.getElementById('modal-add-tx');
    if (!modal) return;

    document.getElementById('add-tx-amount').value = '';
    document.getElementById('add-tx-title').value = '';
    document.getElementById('add-tx-notes').value = '';
    document.getElementById('add-tx-date').value = new Date().toISOString().split('T')[0];

    const accSelect = document.getElementById('add-tx-payment-method');
    if (accSelect) {
      const accounts = Store.getAccounts();
      accSelect.innerHTML = accounts.map(a => `
        <option value="${a.id}">${a.name} (${Currency.format(a.balance)})</option>
      `).join('');
    }

    const symbolEl = document.getElementById('add-tx-currency-symbol');
    if (symbolEl) symbolEl.textContent = Currency.getCurrency().symbol;

    document.querySelectorAll('.add-tx-type-btn').forEach(btn => {
      btn.classList.remove('active', 'expense', 'income');
      if (btn.dataset.type === type) {
        btn.classList.add('active', type);
      }
    });

    this.populateCategoryGrid(type);
    modal.classList.add('active');
  }

  populateCategoryGrid(type) {
    const grid = document.getElementById('add-tx-category-grid');
    if (!grid) return;

    const cats = Store.getCategories(type);
    this.selectedCategory = cats.length > 0 ? cats[0].id : null;

    grid.innerHTML = cats.map((c, i) => `
      <div class="category-select-pill ${i === 0 ? 'selected' : ''}" data-cat-id="${c.id}">
        <div style="width: 32px; height: 32px; border-radius: 8px; background: ${c.color}22; color: ${c.color}; display: flex; align-items: center; justify-content: center; font-size: 1rem;">
          <i data-lucide="${c.icon || 'tag'}"></i>
        </div>
        <span>${Utils.escapeHTML(c.name)}</span>
      </div>
    `).join('');

    grid.querySelectorAll('.category-select-pill').forEach(pill => {
      pill.addEventListener('click', () => {
        grid.querySelectorAll('.category-select-pill').forEach(p => p.classList.remove('selected'));
        pill.classList.add('selected');
        this.selectedCategory = pill.dataset.catId;
        Sound.click();
      });
    });

    if (window.lucide) window.lucide.createIcons();
  }

  /**
   * Transaction Detail Bottom Sheet Drawer
   */
  openTransactionDetail(txId) {
    const tx = Store.getTransactions().find(t => t.id === txId);
    if (!tx) return;

    this.activeTxDetail = tx;
    const cat = Store.getCategory(tx.category);
    const modal = document.getElementById('modal-tx-detail');
    if (!modal) return;

    const titleEl = document.getElementById('detail-tx-title');
    const amountEl = document.getElementById('detail-tx-amount');
    const dateEl = document.getElementById('detail-tx-date');
    const categoryEl = document.getElementById('detail-tx-category');
    const accountEl = document.getElementById('detail-tx-account');
    const notesEl = document.getElementById('detail-tx-notes');
    const iconEl = document.getElementById('detail-tx-icon');

    const acc = tx.accountId ? Store.getAccount(tx.accountId) : null;
    const accountName = acc ? acc.name : (tx.paymentMethod || 'Checking').toUpperCase();

    if (titleEl) titleEl.textContent = tx.title;
    if (amountEl) {
      amountEl.textContent = `${tx.type === 'income' ? '+' : '-'}${Currency.format(tx.amount)}`;
      amountEl.className = `text-3xl font-extrabold ${tx.type === 'income' ? 'text-income' : 'text-expense'}`;
    }
    if (dateEl) dateEl.textContent = Utils.formatDate(tx.date);
    if (categoryEl) categoryEl.textContent = cat.name;
    if (accountEl) accountEl.textContent = accountName;
    if (notesEl) notesEl.textContent = tx.notes || 'No additional notes provided.';
    if (iconEl) {
      iconEl.style.background = `${cat.color}25`;
      iconEl.style.color = cat.color;
      iconEl.innerHTML = `<i data-lucide="${cat.icon || 'tag'}"></i>`;
    }

    modal.classList.add('active');
    if (window.lucide) window.lucide.createIcons();
  }

  /**
   * Account Manager Setup & Event Listeners
   */
  setupAccountManager() {
    document.getElementById('btn-home-manage-accounts')?.addEventListener('click', () => {
      this.openAccountsManager();
    });

    document.getElementById('btn-modal-add-account')?.addEventListener('click', () => {
      this.openAccountForm();
    });

    document.getElementById('btn-manager-transfer')?.addEventListener('click', () => {
      this.closeModal('modal-accounts-manager');
      this.openTransferModal();
    });

    document.getElementById('btn-save-account')?.addEventListener('click', () => {
      const idInput = document.getElementById('account-form-id');
      const nameInput = document.getElementById('account-form-name');
      const typeSelect = document.getElementById('account-form-type');
      const balanceInput = document.getElementById('account-form-balance');
      const numInput = document.getElementById('account-form-num');
      const colorSelect = document.getElementById('account-form-color');

      if (!nameInput.value.trim()) {
        this.toast('Please enter account name', 'error');
        return;
      }

      const accId = idInput.value;
      const accData = {
        name: nameInput.value.trim(),
        type: typeSelect.value,
        balance: parseFloat(balanceInput.value) || 0.00,
        accountNumber: numInput.value.trim() || `•••• ${Math.floor(1000 + Math.random() * 9000)}`,
        color: colorSelect.value
      };

      if (accId) {
        Store.updateAccount(accId, accData);
        this.toast('Account updated successfully', 'success');
      } else {
        Store.addAccount(accData);
        this.toast('New account created!', 'success');
      }

      Sound.success();
      this.closeModal('modal-account-form');
      this.render();
      if (document.getElementById('modal-accounts-manager')?.classList.contains('active')) {
        this.renderAccountManagerList();
      }
    });

    document.getElementById('btn-confirm-transfer')?.addEventListener('click', () => {
      const fromSelect = document.getElementById('transfer-from-account');
      const toSelect = document.getElementById('transfer-to-account');
      const amountInput = document.getElementById('transfer-amount-input');
      const notesInput = document.getElementById('transfer-notes-input');

      const fromId = fromSelect.value;
      const toId = toSelect.value;
      const amount = parseFloat(amountInput.value);

      if (fromId === toId) {
        this.toast('Source and destination accounts must be different', 'error');
        return;
      }

      if (!amount || amount <= 0) {
        this.toast('Please enter a valid transfer amount', 'error');
        return;
      }

      const res = Store.transferFunds(fromId, toId, amount, new Date().toISOString(), notesInput.value.trim());
      if (res) {
        Sound.success();
        this.toast(`Transferred ${Currency.format(amount)} to ${res.toAcc.name}`, 'success');
        this.closeModal('modal-transfer');
        this.render();
      } else {
        this.toast('Transfer failed', 'error');
      }
    });
  }

  openAccountsManager() {
    const modal = document.getElementById('modal-accounts-manager');
    if (!modal) return;
    this.renderAccountManagerList();
    modal.classList.add('active');
    if (window.lucide) window.lucide.createIcons();
  }

  renderAccountManagerList() {
    const container = document.getElementById('account-manager-list-container');
    if (!container) return;

    const accounts = Store.getAccounts();
    if (accounts.length === 0) {
      container.innerHTML = '<div style="text-align: center; padding: 20px; color: var(--text-muted);">No accounts found.</div>';
      return;
    }

    container.innerHTML = accounts.map(a => `
      <div class="account-manage-item">
        <div class="account-manage-left">
          <div class="account-icon-pill" style="background: ${a.color}22; color: ${a.color}; width: 42px; height: 42px;">
            <i data-lucide="${a.icon || 'landmark'}"></i>
          </div>
          <div>
            <h4 style="font-size: 0.95rem;">${Utils.escapeHTML(a.name)}</h4>
            <span class="text-xs text-muted">${Utils.escapeHTML(a.accountNumber || '')} • ${a.type.toUpperCase()}</span>
          </div>
        </div>
        <div class="account-manage-right">
          <span class="account-balance-val ${a.balance < 0 ? 'text-expense' : 'text-primary'} privacy-mask">${Currency.format(a.balance)}</span>
          <div style="display: flex; gap: 6px; margin-top: 4px;">
            <button class="btn-ghost btn-sm" style="padding: 2px 6px; font-size: 0.72rem;" data-action="edit-acc" data-id="${a.id}">Edit</button>
            <button class="btn-ghost btn-sm" style="padding: 2px 6px; font-size: 0.72rem; color: var(--expense);" data-action="delete-acc" data-id="${a.id}">Delete</button>
          </div>
        </div>
      </div>
    `).join('');

    container.querySelectorAll('[data-action="edit-acc"]').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        this.openAccountForm(btn.dataset.id);
      });
    });

    container.querySelectorAll('[data-action="delete-acc"]').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        if (confirm('Are you sure you want to delete this account?')) {
          Store.deleteAccount(btn.dataset.id);
          Sound.deleteWarning();
          this.toast('Account deleted', 'info');
          this.renderAccountManagerList();
          this.render();
        }
      });
    });

    if (window.lucide) window.lucide.createIcons();
  }

  openAccountForm(accId = null) {
    const modal = document.getElementById('modal-account-form');
    if (!modal) return;

    const titleEl = document.getElementById('account-form-modal-title');
    const idInput = document.getElementById('account-form-id');
    const nameInput = document.getElementById('account-form-name');
    const typeSelect = document.getElementById('account-form-type');
    const balanceInput = document.getElementById('account-form-balance');
    const numInput = document.getElementById('account-form-num');
    const colorSelect = document.getElementById('account-form-color');

    if (accId) {
      const acc = Store.getAccount(accId);
      if (acc) {
        titleEl.textContent = 'Edit Account';
        idInput.value = acc.id;
        nameInput.value = acc.name;
        typeSelect.value = acc.type;
        balanceInput.value = acc.balance;
        numInput.value = acc.accountNumber || '';
        colorSelect.value = acc.color || '#4F46E5';
      }
    } else {
      titleEl.textContent = 'Add New Account';
      idInput.value = '';
      nameInput.value = '';
      typeSelect.value = 'checking';
      balanceInput.value = '';
      numInput.value = '';
      colorSelect.value = '#4F46E5';
    }

    modal.classList.add('active');
  }

  openTransferModal() {
    const modal = document.getElementById('modal-transfer');
    if (!modal) return;

    const fromSelect = document.getElementById('transfer-from-account');
    const toSelect = document.getElementById('transfer-to-account');
    const amountInput = document.getElementById('transfer-amount-input');
    const notesInput = document.getElementById('transfer-notes-input');

    const accounts = Store.getAccounts();
    const optionsHTML = accounts.map(a => `
      <option value="${a.id}">${a.name} (${Currency.format(a.balance)})</option>
    `).join('');

    if (fromSelect) fromSelect.innerHTML = optionsHTML;
    if (toSelect) {
      toSelect.innerHTML = optionsHTML;
      if (accounts.length > 1) {
        toSelect.selectedIndex = 1;
      }
    }

    amountInput.value = '';
    notesInput.value = '';

    modal.classList.add('active');
  }

  /**
   * Modals Setup (Budget, Goal, Deposit, Detail, Backup)
   */
  setupModals() {
    document.querySelectorAll('.modal-overlay').forEach(modal => {
      modal.addEventListener('click', (e) => {
        if (e.target === modal) {
          modal.classList.remove('active');
        }
      });
    });

    document.querySelectorAll('[data-close-modal]').forEach(btn => {
      btn.addEventListener('click', () => {
        const target = btn.dataset.closeModal;
        document.getElementById(target)?.classList.remove('active');
      });
    });

    document.getElementById('btn-detail-delete-tx')?.addEventListener('click', () => {
      if (!this.activeTxDetail) return;
      if (confirm('Delete this transaction?')) {
        Store.deleteTransaction(this.activeTxDetail.id);
        Sound.deleteWarning();
        this.toast('Transaction deleted', 'info');
        this.closeModal('modal-tx-detail');
        this.render();
      }
    });

    document.getElementById('btn-save-budget')?.addEventListener('click', () => {
      const catSelect = document.getElementById('modal-budget-category-select');
      const limitInput = document.getElementById('modal-budget-limit-input');

      const limit = parseFloat(limitInput.value);
      if (isNaN(limit) || limit < 0) {
        this.toast('Please enter a valid budget limit ($0 or more)', 'error');
        return;
      }

      Store.addBudget(catSelect.value, limit);
      Sound.success();
      this.toast('Budget limit updated', 'success');
      this.closeModal('modal-budget');
      this.render();
    });

    document.getElementById('btn-save-goal')?.addEventListener('click', () => {
      const nameInput = document.getElementById('modal-goal-name');
      const targetInput = document.getElementById('modal-goal-target');
      const initialInput = document.getElementById('modal-goal-initial');
      const dateInput = document.getElementById('modal-goal-date');

      if (!nameInput.value.trim()) {
        this.toast('Please enter a goal title', 'error');
        return;
      }

      const target = parseFloat(targetInput.value);
      if (!target || target <= 0) {
        this.toast('Please enter a valid target amount', 'error');
        return;
      }

      Store.addGoal({
        name: nameInput.value.trim(),
        targetAmount: target,
        currentAmount: parseFloat(initialInput.value) || 0,
        targetDate: dateInput.value ? new Date(dateInput.value).toISOString() : new Date().toISOString(),
        icon: 'target',
        color: '#6366F1'
      });

      Sound.success();
      this.toast('Savings goal created!', 'success');
      this.closeModal('modal-goal');
      this.render();
    });

    document.getElementById('btn-confirm-deposit')?.addEventListener('click', () => {
      const goalId = document.getElementById('deposit-goal-id')?.value;
      const amountInput = document.getElementById('deposit-amount-input');
      const amount = parseFloat(amountInput.value);

      if (!amount || amount <= 0) {
        this.toast('Please enter deposit amount', 'error');
        return;
      }

      const updated = Store.depositToGoal(goalId, amount);
      if (updated) {
        if (updated.currentAmount >= updated.targetAmount) {
          Utils.triggerCelebration();
          Sound.goalCelebration();
          this.toast(`🎉 Congratulations! You reached your goal: ${updated.name}!`, 'success');
        } else {
          Sound.success();
          this.toast(`Deposited ${Currency.format(amount)} towards ${updated.name}`, 'success');
        }
      }
      this.closeModal('modal-deposit');
      this.render();
    });

    document.querySelectorAll('.quick-deposit-pill').forEach(pill => {
      pill.addEventListener('click', () => {
        const input = document.getElementById('deposit-amount-input');
        const val = parseFloat(pill.dataset.amount);
        input.value = (parseFloat(input.value) || 0) + val;
        Sound.click();
      });
    });

    document.getElementById('btn-settings-export-json')?.addEventListener('click', () => {
      const backup = Store.exportBackup();
      Utils.downloadJSON(backup);
      Sound.success();
      this.toast('Full data backup downloaded', 'success');
    });

    const fileInput = document.getElementById('settings-import-file');
    document.getElementById('btn-settings-import-json')?.addEventListener('click', () => {
      fileInput?.click();
    });

    if (fileInput) {
      fileInput.addEventListener('change', (e) => {
        const file = e.target.files[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = (event) => {
          try {
            const data = JSON.parse(event.target.result);
            Store.importBackup(data);
            Sound.success();
            this.toast('Data restored successfully!', 'success');
            this.render();
          } catch (err) {
            this.toast('Failed to parse backup file', 'error');
          }
        };
        reader.readAsText(file);
      });
    }

    document.getElementById('btn-settings-reset')?.addEventListener('click', () => {
      if (confirm('Reset all transactions, budgets and goals to fresh sample data?')) {
        Store.resetAllData();
        Sound.deleteWarning();
        this.toast('Data reset to defaults', 'info');
        this.render();
      }
    });

    document.getElementById('btn-toggle-privacy')?.addEventListener('click', () => {
      document.body.classList.toggle('privacy-active');
      Sound.click();
    });
  }

  openGoalModal() {
    const modal = document.getElementById('modal-goal');
    if (!modal) return;
    document.getElementById('modal-goal-name').value = '';
    document.getElementById('modal-goal-target').value = '';
    document.getElementById('modal-goal-initial').value = '';
    modal.classList.add('active');
  }

  openBudgetModal(category = 'food', currentLimit = 0) {
    const modal = document.getElementById('modal-budget');
    if (!modal) return;

    const select = document.getElementById('modal-budget-category-select');
    select.innerHTML = Store.getCategories('expense').map(c => `
      <option value="${c.id}" ${c.id === category ? 'selected' : ''}>${c.name}</option>
    `).join('');

    document.getElementById('modal-budget-limit-input').value = currentLimit;
    modal.classList.add('active');
  }

  openDepositModal(goalId) {
    const goal = Store.getGoals().find(g => g.id === goalId);
    if (!goal) return;

    const modal = document.getElementById('modal-deposit');
    if (!modal) return;

    document.getElementById('deposit-goal-id').value = goal.id;
    document.getElementById('deposit-goal-title').textContent = goal.name;
    document.getElementById('deposit-goal-remaining').textContent = `${Currency.format(goal.remaining)} remaining`;
    document.getElementById('deposit-amount-input').value = '';

    modal.classList.add('active');
  }

  closeModal(modalId) {
    document.getElementById(modalId)?.classList.remove('active');
  }

  /**
   * PIN Lock Simulation
   */
  setupPINLock() {
    const numpadKeys = document.querySelectorAll('.numpad-key');
    numpadKeys.forEach(key => {
      key.addEventListener('click', () => {
        const val = key.dataset.val;
        Sound.click();

        if (val === 'clear') {
          this.enteredPin = '';
        } else if (val === 'back') {
          this.enteredPin = this.enteredPin.slice(0, -1);
        } else if (this.enteredPin.length < 4) {
          this.enteredPin += val;
        }

        this.updatePINDots();

        if (this.enteredPin.length === 4) {
          const settings = Store.getSettings();
          const targetPin = settings.pinCode || '1234';

          if (this.enteredPin === targetPin) {
            Sound.success();
            this.hidePINOverlay();
            this.toast('Access Granted', 'success');
          } else {
            Sound.deleteWarning();
            this.toast('Incorrect PIN. Default is 1234', 'error');
            setTimeout(() => {
              this.enteredPin = '';
              this.updatePINDots();
            }, 500);
          }
        }
      });
    });

    document.getElementById('btn-test-pin-lock')?.addEventListener('click', () => {
      this.showPINOverlay();
    });
  }

  showPINOverlay() {
    this.enteredPin = '';
    this.updatePINDots();
    document.getElementById('pin-lock-overlay')?.classList.add('active');
  }

  hidePINOverlay() {
    document.getElementById('pin-lock-overlay')?.classList.remove('active');
  }

  updatePINDots() {
    const dots = document.querySelectorAll('.pin-dot');
    dots.forEach((dot, index) => {
      dot.classList.toggle('filled', index < this.enteredPin.length);
    });
  }
}

// Instantiate and Boot App on DOM Load
window.addEventListener('DOMContentLoaded', () => {
  const app = new FinoraApp();
  window.finora = app;
  app.init();
});
