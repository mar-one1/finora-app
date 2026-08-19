/**
 * FINORA - CURRENCY & REGION MANAGEMENT & FORMATTING
 * Multi-currency support, regional presets, exchange rates, locale formatting
 */

export const REGIONS = [
  { id: 'US', name: 'United States (USD - $)', currency: 'USD', locale: 'en-US', flag: '🇺🇸' },
  { id: 'GB', name: 'United Kingdom (GBP - £)', currency: 'GBP', locale: 'en-GB', flag: '🇬🇧' },
  { id: 'EU', name: 'European Union (EUR - €)', currency: 'EUR', locale: 'de-DE', flag: '🇪🇺' },
  { id: 'JP', name: 'Japan (JPY - ¥)', currency: 'JPY', locale: 'ja-JP', flag: '🇯🇵' },
  { id: 'CA', name: 'Canada (CAD - CA$)', currency: 'CAD', locale: 'en-CA', flag: '🇨🇦' },
  { id: 'AU', name: 'Australia (AUD - AU$)', currency: 'AUD', locale: 'en-AU', flag: '🇦🇺' },
  { id: 'IN', name: 'India (INR - ₹)', currency: 'INR', locale: 'en-IN', flag: '🇮🇳' },
  { id: 'SG', name: 'Singapore (SGD - SG$)', currency: 'SGD', locale: 'en-SG', flag: '🇸🇬' },
  { id: 'CH', name: 'Switzerland (CHF - CHF)', currency: 'CHF', locale: 'de-CH', flag: '🇨🇭' },
  { id: 'AE', name: 'United Arab Emirates (AED - AED)', currency: 'AED', locale: 'ar-AE', flag: '🇦🇪' },
  { id: 'BR', name: 'Brazil (BRL - R$)', currency: 'BRL', locale: 'pt-BR', flag: '🇧🇷' },
  { id: 'MX', name: 'Mexico (MXN - Mex$)', currency: 'MXN', locale: 'es-MX', flag: '🇲🇽' }
];

export const CURRENCIES = {
  USD: { code: 'USD', symbol: '$', name: 'US Dollar', rate: 1.0, locale: 'en-US', decimals: 2 },
  EUR: { code: 'EUR', symbol: '€', name: 'Euro', rate: 0.92, locale: 'de-DE', decimals: 2 },
  GBP: { code: 'GBP', symbol: '£', name: 'British Pound', rate: 0.79, locale: 'en-GB', decimals: 2 },
  JPY: { code: 'JPY', symbol: '¥', name: 'Japanese Yen', rate: 155.0, locale: 'ja-JP', decimals: 0 },
  CAD: { code: 'CAD', symbol: 'CA$', name: 'Canadian Dollar', rate: 1.36, locale: 'en-CA', decimals: 2 },
  AUD: { code: 'AUD', symbol: 'AU$', name: 'Australian Dollar', rate: 1.52, locale: 'en-AU', decimals: 2 },
  INR: { code: 'INR', symbol: '₹', name: 'Indian Rupee', rate: 83.5, locale: 'en-IN', decimals: 2 },
  SGD: { code: 'SGD', symbol: 'SG$', name: 'Singapore Dollar', rate: 1.34, locale: 'en-SG', decimals: 2 },
  CHF: { code: 'CHF', symbol: 'CHF', name: 'Swiss Franc', rate: 0.90, locale: 'de-CH', decimals: 2 },
  AED: { code: 'AED', symbol: 'AED', name: 'UAE Dirham', rate: 3.67, locale: 'ar-AE', decimals: 2 },
  BRL: { code: 'BRL', symbol: 'R$', name: 'Brazilian Real', rate: 5.42, locale: 'pt-BR', decimals: 2 },
  MXN: { code: 'MXN', symbol: 'Mex$', name: 'Mexican Peso', rate: 18.60, locale: 'es-MX', decimals: 2 }
};

class CurrencyManager {
  constructor() {
    this.currentCode = 'USD';
    this.currentRegion = 'US';
  }

  setCurrency(code) {
    if (CURRENCIES[code]) {
      this.currentCode = code;
    }
  }

  setRegion(regionId) {
    const reg = REGIONS.find(r => r.id === regionId);
    if (reg) {
      this.currentRegion = regionId;
      this.setCurrency(reg.currency);
    }
  }

  getCurrency() {
    return CURRENCIES[this.currentCode] || CURRENCIES.USD;
  }

  getRegion() {
    return REGIONS.find(r => r.id === this.currentRegion) || REGIONS[0];
  }

  /**
   * Format numerical amount in current currency
   */
  format(amount, options = {}) {
    const curr = this.getCurrency();
    const val = Number(amount) || 0;
    const hideSymbol = options.hideSymbol || false;
    const decimals = options.decimals !== undefined ? options.decimals : curr.decimals;

    const formattedNum = new Intl.NumberFormat(curr.locale, {
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals
    }).format(Math.abs(val));

    if (hideSymbol) {
      return (val < 0 ? '-' : '') + formattedNum;
    }

    if (val < 0) {
      return `-${curr.symbol}${formattedNum}`;
    }
    return `${curr.symbol}${formattedNum}`;
  }

  /**
   * Format without decimals if integer
   */
  formatCompact(amount) {
    const curr = this.getCurrency();
    const val = Number(amount) || 0;
    if (Math.abs(val) >= 1000000) {
      return `${curr.symbol}${(val / 1000000).toFixed(1)}M`;
    }
    if (Math.abs(val) >= 1000) {
      return `${curr.symbol}${(val / 1000).toFixed(1)}k`;
    }
    return this.format(val);
  }

  /**
   * Convert base USD value to current selected currency
   */
  convertFromBase(usdAmount) {
    const curr = this.getCurrency();
    return Number(usdAmount) * curr.rate;
  }

  /**
   * Convert current selected currency value to base USD
   */
  convertToBase(localAmount) {
    const curr = this.getCurrency();
    return Number(localAmount) / curr.rate;
  }
}

export const Currency = new CurrencyManager();
