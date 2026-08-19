/**
 * FINORA - INTERACTIVE CHARTS & VISUALIZATIONS
 * High-performance Canvas & SVG charts: Category Donut, Bar Comparison, Cashflow Trend
 */

import { Store } from './store.js';
import { Currency } from './currency.js';

export const Charts = {
  /**
   * Helper to set up HiDPI canvas
   */
  setupCanvas(canvas) {
    const dpr = window.devicePixelRatio || 1;
    const rect = canvas.getBoundingClientRect();
    canvas.width = rect.width * dpr;
    canvas.height = rect.height * dpr;
    const ctx = canvas.getContext('2d');
    ctx.scale(dpr, dpr);
    return { ctx, width: rect.width, height: rect.height };
  },

  /**
   * Render Category Spending Breakdown Donut Chart
   */
  renderSpendingDonut(canvasId, timeframe = 'month') {
    const canvas = document.getElementById(canvasId);
    if (!canvas) return;

    const { ctx, width, height } = this.setupCanvas(canvas);
    const transactions = Store.getTransactions();
    const isDark = document.documentElement.getAttribute('data-theme') !== 'light';

    // Calculate category totals for expenses
    const now = new Date();
    const catMap = {};
    let totalExpense = 0;

    transactions.forEach(t => {
      if (t.type === 'expense') {
        const d = new Date(t.date);
        let matchTime = true;

        if (timeframe === 'month') {
          matchTime = d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
        } else if (timeframe === 'week') {
          const diffDays = (now - d) / (1000 * 60 * 60 * 24);
          matchTime = diffDays <= 7;
        }

        if (matchTime) {
          catMap[t.category] = (catMap[t.category] || 0) + t.amount;
          totalExpense += t.amount;
        }
      }
    });

    const categories = Store.getCategories();
    const chartData = Object.keys(catMap).map(catId => {
      const cat = categories.find(c => c.id === catId) || { name: 'Other', color: '#94A3B8' };
      const amount = catMap[catId];
      const percent = totalExpense > 0 ? Math.round((amount / totalExpense) * 100) : 0;
      return {
        id: catId,
        name: cat.name,
        color: cat.color,
        amount,
        percent
      };
    }).sort((a, b) => b.amount - a.amount);

    // If no expense data
    if (totalExpense === 0) {
      ctx.clearRect(0, 0, width, height);
      ctx.beginPath();
      ctx.arc(width / 2, height / 2, 70, 0, Math.PI * 2);
      ctx.strokeStyle = isDark ? '#1E293B' : '#E2E8F0';
      ctx.lineWidth = 20;
      ctx.stroke();

      ctx.fillStyle = isDark ? '#64748B' : '#94A3B8';
      ctx.font = '500 13px Plus Jakarta Sans';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('No expenses yet', width / 2, height / 2);
      return { data: [], total: 0 };
    }

    // Draw donut arcs
    ctx.clearRect(0, 0, width, height);
    const centerX = width / 2;
    const centerY = height / 2;
    const radius = Math.min(width, height) / 2 - 20;
    const innerRadius = radius - 26;

    let startAngle = -Math.PI / 2;

    chartData.forEach(item => {
      const sliceAngle = (item.amount / totalExpense) * (Math.PI * 2);
      const endAngle = startAngle + sliceAngle;

      ctx.beginPath();
      ctx.arc(centerX, centerY, radius, startAngle, endAngle);
      ctx.arc(centerX, centerY, innerRadius, endAngle, startAngle, true);
      ctx.closePath();

      ctx.fillStyle = item.color;
      ctx.fill();

      // Divider gap
      ctx.strokeStyle = isDark ? '#141E33' : '#FFFFFF';
      ctx.lineWidth = 3;
      ctx.stroke();

      startAngle = endAngle;
    });

    // Center cutout glow/text
    ctx.beginPath();
    ctx.arc(centerX, centerY, innerRadius - 2, 0, Math.PI * 2);
    ctx.fillStyle = isDark ? '#141E33' : '#FFFFFF';
    ctx.fill();

    return { data: chartData, total: totalExpense };
  },

  /**
   * Render Income vs Expense Bar Chart
   */
  renderIncomeVsExpenseBar(canvasId) {
    const canvas = document.getElementById(canvasId);
    if (!canvas) return;

    const { ctx, width, height } = this.setupCanvas(canvas);
    const isDark = document.documentElement.getAttribute('data-theme') !== 'light';
    const transactions = Store.getTransactions();

    // Group by last 6 months
    const months = [];
    const now = new Date();
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      months.push({
        monthIndex: d.getMonth(),
        year: d.getFullYear(),
        label: d.toLocaleString('default', { month: 'short' }),
        income: 0,
        expense: 0
      });
    }

    transactions.forEach(t => {
      const d = new Date(t.date);
      const mItem = months.find(m => m.monthIndex === d.getMonth() && m.year === d.getFullYear());
      if (mItem) {
        if (t.type === 'income') mItem.income += t.amount;
        if (t.type === 'expense') mItem.expense += t.amount;
      }
    });

    const maxVal = Math.max(...months.map(m => Math.max(m.income, m.expense)), 1000);

    ctx.clearRect(0, 0, width, height);

    const paddingBottom = 30;
    const paddingTop = 20;
    const paddingLeft = 10;
    const paddingRight = 10;
    const chartHeight = height - paddingBottom - paddingTop;
    const groupWidth = (width - paddingLeft - paddingRight) / months.length;
    const barWidth = 14;

    // Draw horizontal grid lines
    ctx.strokeStyle = isDark ? 'rgba(255,255,255,0.06)' : 'rgba(15,23,42,0.06)';
    ctx.lineWidth = 1;
    for (let i = 0; i <= 3; i++) {
      const y = paddingTop + (chartHeight / 3) * i;
      ctx.beginPath();
      ctx.moveTo(paddingLeft, y);
      ctx.lineTo(width - paddingRight, y);
      ctx.stroke();
    }

    months.forEach((m, idx) => {
      const groupCenterX = paddingLeft + (idx * groupWidth) + (groupWidth / 2);

      // Income Bar
      const incomeHeight = (m.income / maxVal) * chartHeight;
      const incomeX = groupCenterX - barWidth - 2;
      const incomeY = height - paddingBottom - incomeHeight;

      ctx.fillStyle = '#10B981';
      this.drawRoundedRect(ctx, incomeX, incomeY, barWidth, incomeHeight, 4);

      // Expense Bar
      const expenseHeight = (m.expense / maxVal) * chartHeight;
      const expenseX = groupCenterX + 2;
      const expenseY = height - paddingBottom - expenseHeight;

      ctx.fillStyle = '#F43F5E';
      this.drawRoundedRect(ctx, expenseX, expenseY, barWidth, expenseHeight, 4);

      // Month Label
      ctx.fillStyle = isDark ? '#94A3B8' : '#64748B';
      ctx.font = '600 11px Plus Jakarta Sans';
      ctx.textAlign = 'center';
      ctx.fillText(m.label, groupCenterX, height - 10);
    });
  },

  /**
   * Render Cashflow Trajectory Curve / Area Chart
   */
  renderCashflowTrend(canvasId) {
    const canvas = document.getElementById(canvasId);
    if (!canvas) return;

    const { ctx, width, height } = this.setupCanvas(canvas);
    const isDark = document.documentElement.getAttribute('data-theme') !== 'light';
    const transactions = Store.getTransactions();

    // Group last 14 days
    const days = [];
    const now = new Date();
    for (let i = 13; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i);
      days.push({
        date: d,
        dayStr: d.getDate().toString(),
        net: 0
      });
    }

    let runningBalance = 2400; // base starter
    const points = [];

    days.forEach(dItem => {
      transactions.forEach(t => {
        const tDate = new Date(t.date);
        if (tDate.toDateString() === dItem.date.toDateString()) {
          if (t.type === 'income') runningBalance += t.amount;
          if (t.type === 'expense') runningBalance -= t.amount;
        }
      });
      dItem.net = runningBalance;
      points.push(runningBalance);
    });

    const minVal = Math.min(...points) * 0.95;
    const maxVal = Math.max(...points) * 1.05;
    const valRange = maxVal - minVal || 1;

    ctx.clearRect(0, 0, width, height);

    const paddingTop = 20;
    const paddingBottom = 30;
    const paddingLeft = 20;
    const paddingRight = 20;
    const chartWidth = width - paddingLeft - paddingRight;
    const chartHeight = height - paddingTop - paddingBottom;

    const stepX = chartWidth / (points.length - 1);
    const getCoords = (val, index) => {
      const x = paddingLeft + (index * stepX);
      const y = height - paddingBottom - ((val - minVal) / valRange) * chartHeight;
      return { x, y };
    };

    // Draw Gradient Area Under Curve
    const gradient = ctx.createLinearGradient(0, paddingTop, 0, height - paddingBottom);
    gradient.addColorStop(0, 'rgba(99, 102, 241, 0.35)');
    gradient.addColorStop(1, 'rgba(99, 102, 241, 0.0)');

    ctx.beginPath();
    const first = getCoords(points[0], 0);
    ctx.moveTo(first.x, first.y);

    for (let i = 1; i < points.length; i++) {
      const prev = getCoords(points[i - 1], i - 1);
      const curr = getCoords(points[i], i);
      const cx = (prev.x + curr.x) / 2;
      ctx.bezierCurveTo(cx, prev.y, cx, curr.y, curr.x, curr.y);
    }

    const last = getCoords(points[points.length - 1], points.length - 1);
    ctx.lineTo(last.x, height - paddingBottom);
    ctx.lineTo(first.x, height - paddingBottom);
    ctx.closePath();
    ctx.fillStyle = gradient;
    ctx.fill();

    // Draw Smooth Line
    ctx.beginPath();
    ctx.moveTo(first.x, first.y);
    for (let i = 1; i < points.length; i++) {
      const prev = getCoords(points[i - 1], i - 1);
      const curr = getCoords(points[i], i);
      const cx = (prev.x + curr.x) / 2;
      ctx.bezierCurveTo(cx, prev.y, cx, curr.y, curr.x, curr.y);
    }
    ctx.strokeStyle = '#6366F1';
    ctx.lineWidth = 3;
    ctx.stroke();

    // Draw Glowing End Point
    ctx.beginPath();
    ctx.arc(last.x, last.y, 5, 0, Math.PI * 2);
    ctx.fillStyle = '#6366F1';
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = '#FFFFFF';
    ctx.stroke();

    // Draw Date Markers
    ctx.fillStyle = isDark ? '#64748B' : '#94A3B8';
    ctx.font = '500 10px Plus Jakarta Sans';
    ctx.textAlign = 'center';
    days.forEach((d, i) => {
      if (i % 3 === 0 || i === days.length - 1) {
        const pt = getCoords(points[i], i);
        ctx.fillText(d.dayStr, pt.x, height - 10);
      }
    });
  },

  /**
   * Helper to draw rounded rectangle
   */
  drawRoundedRect(ctx, x, y, width, height, radius) {
    if (height <= 0) return;
    const r = Math.min(radius, width / 2, height / 2);
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + width - r, y);
    ctx.quadraticCurveTo(x + width, y, x + width, y + r);
    ctx.lineTo(x + width, y + height);
    ctx.lineTo(x, y + height);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
    ctx.fill();
  }
};
