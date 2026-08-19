# Finora — Modern & Premium Personal Finance App

Finora is a fintech-grade, mobile-first personal finance and wealth management application built with modern web technologies (HTML5, Vanilla CSS Design System, Modular ES6 JavaScript).

---

## Key Features

1. **User Authentication & Profiles**:
   - **Create Account (Register)**: Full Name, Email, Password, and Preferred Currency.
   - **Sign In (Login)**: Secure email/password login with remember me and password reveal eye toggle.
   - **1-Tap Quick Demo Access**: Instantly test with pre-loaded demo financial data as Alex Rivera.
   - **User Data Isolation**: Separate finances, accounts, budgets, and goals per user account stored locally.
   - **Logout**: Safe session clearance from Profile/Settings with redirection to the auth screen.

2. **Home Dashboard**:
   - Total Net Worth & balance overview with privacy masking (`••••`).
   - Monthly income vs. spending metrics with growth badges.
   - Monthly budget health meter with dynamic safe daily spend allowance.
   - Financial Health Score indicator (92/100 "Excellent").
   - Quick action shortcuts (`+ Expense`, `+ Income`, `Transfer`, `New Goal`).
   - Savings goals glance & recent transactions feed.

2. **Activity & Transactions Hub**:
   - Live real-time search across merchants, titles, and notes.
   - Filter chips: All, Expenses, Income.
   - Grouping by chronological dates with daily sums.
   - Transaction detail bottom drawer with categorization, payment method tags, and deletion.
   - One-click CSV export.

3. **Category Budgets**:
   - Dynamic monthly budget progress tracker with threshold indicators (Safe, Warning >80%, Danger >100%).
   - Interactive category cards for Food, Shopping, Housing, Transport, Entertainment, and Utilities.
   - Custom budget limit creator & editor.

4. **Statistics & Analytics**:
   - Spending Distribution interactive Donut Chart with center total and interactive legend.
   - 6-Month Income vs. Expenses comparison bar chart.
   - Net Wealth Trajectory 14-day area cashflow trend curve.
   - Financial velocity metrics: Savings Rate %, Net Cashflow, Average Daily Spend, Top Merchant ranking.

5. **Savings Vaults & Goals**:
   - Dedicated goal cards (e.g. Emergency Fund, Tokyo Vacation, MacBook Pro Workstation).
   - "Deposit Funds" modal with fast-add amount pills (+$50, +$100, +$250).
   - Milestone celebration with full-screen confetti animation and victory fanfare chord.

6. **Settings & Customization**:
   - Multi-Currency conversion (USD $, EUR €, GBP £, JPY ¥, CAD $, AUD $, INR ₹, SGD $, CHF, AED) with instant live recalculation across the entire app.
   - Dark / Light mode instant switcher.
   - Web Audio API haptic sound effects (synthesized button taps, cash chimes, celebration fanfares).
   - Balance Privacy Blur Mode.
   - PIN Lock screen simulator (Default PIN: `1234`).
   - Data backup (JSON export), restore (JSON import), and sample reset.

7. **Responsive & Presentation Controls**:
   - Desktop view switcher: toggle between a high-end mobile iPhone bezel mockup shell and an expanded tablet/desktop layout.

---

## Quick Start

```bash
# Navigate to the app directory
cd finora-app

# Start the local server
npm start
# or: node server.js
```

Open `http://localhost:3000` in your web browser.
