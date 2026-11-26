// Exchange rate utilities for multi-currency conversion
// Crypto rates are exclusively updated from CoinMarketCap API via backend
// Fiat rates are updated from apilayer.com API via backend

export interface ExchangeRates {
  [key: string]: number;
}

// Base rates relative to USD - these are fallback values only used when API is unavailable
// In production, crypto rates are EXCLUSIVELY updated from CoinMarketCap API
// Fiat rates are updated from apilayer.com API
const FALLBACK_EXCHANGE_RATES: ExchangeRates = {
  usd: 1.0,
  eur: 0.92,
  gbp: 0.79,
  jpy: 149.50,
  cad: 1.36,
  aud: 1.52,
  chf: 0.88,
  inr: 83.12,
  cny: 7.24,
  zar: 18.65,
  btc: 0.0000105, // Fallback only - actual rate from CoinMarketCap
  eth: 0.00029, // Fallback only - actual rate from CoinMarketCap
  bnb: 0.00163, // Fallback only - actual rate from CoinMarketCap
  usdt: 1.0, // Fallback only - actual rate from CoinMarketCap
  usdc: 1.0, // Fallback only - actual rate from CoinMarketCap
  icp: 0.108, // Fallback only - actual rate from CoinMarketCap
  bankTransfer: 1.0,
};

// Store for live exchange rates (updated from API)
let liveExchangeRates: ExchangeRates = { ...FALLBACK_EXCHANGE_RATES };

/**
 * Update live exchange rates from crypto price data (CoinMarketCap API only)
 * @param prices Object containing cryptocurrency prices in USD from CoinMarketCap
 */
export function updateLiveCryptoRates(prices: { [symbol: string]: number }): void {
  const updatedRates: ExchangeRates = { ...liveExchangeRates };
  
  // Update rates based on live prices from CoinMarketCap API exclusively
  if (prices.BTC && prices.BTC > 0) {
    updatedRates.btc = 1 / prices.BTC;
  }
  if (prices.ETH && prices.ETH > 0) {
    updatedRates.eth = 1 / prices.ETH;
  }
  if (prices.BNB && prices.BNB > 0) {
    updatedRates.bnb = 1 / prices.BNB;
  }
  if (prices.ICP && prices.ICP > 0) {
    updatedRates.icp = 1 / prices.ICP;
  }
  if (prices.USDT && prices.USDT > 0) {
    updatedRates.usdt = 1 / prices.USDT;
  }
  if (prices.USDC && prices.USDC > 0) {
    updatedRates.usdc = 1 / prices.USDC;
  }
  
  liveExchangeRates = updatedRates;
}

/**
 * Update live fiat exchange rates from apilayer.com data
 * @param rates Object containing fiat exchange rates relative to EUR (base currency from API)
 */
export function updateLiveFiatRates(rates: { [currency: string]: number }): void {
  const updatedRates: ExchangeRates = { ...liveExchangeRates };
  
  // apilayer.com returns rates relative to EUR by default
  // We need to convert them to USD-based rates for consistency
  const eurToUsd = rates.USD || 1.0;
  
  // Update fiat rates
  if (rates.USD && rates.USD > 0) {
    updatedRates.usd = 1.0; // USD is our base
    updatedRates.eur = 1 / eurToUsd; // EUR relative to USD
  }
  
  if (rates.GBP && rates.GBP > 0) {
    updatedRates.gbp = rates.GBP / eurToUsd;
  }
  
  if (rates.JPY && rates.JPY > 0) {
    updatedRates.jpy = rates.JPY / eurToUsd;
  }
  
  if (rates.CAD && rates.CAD > 0) {
    updatedRates.cad = rates.CAD / eurToUsd;
  }
  
  if (rates.AUD && rates.AUD > 0) {
    updatedRates.aud = rates.AUD / eurToUsd;
  }
  
  if (rates.CHF && rates.CHF > 0) {
    updatedRates.chf = rates.CHF / eurToUsd;
  }
  
  if (rates.INR && rates.INR > 0) {
    updatedRates.inr = rates.INR / eurToUsd;
  }
  
  if (rates.CNY && rates.CNY > 0) {
    updatedRates.cny = rates.CNY / eurToUsd;
  }
  
  if (rates.ZAR && rates.ZAR > 0) {
    updatedRates.zar = rates.ZAR / eurToUsd;
  }
  
  liveExchangeRates = updatedRates;
}

/**
 * Get current exchange rates (live if available, fallback otherwise)
 * Note: Crypto rates are exclusively from CoinMarketCap API
 */
export function getCurrentRates(): ExchangeRates {
  return { ...liveExchangeRates };
}

/**
 * Convert amount from one currency to another
 * @param amount Amount to convert
 * @param fromCurrency Source currency
 * @param toCurrency Target currency
 * @returns Converted amount
 */
export function convertCurrency(
  amount: number,
  fromCurrency: string,
  toCurrency: string
): number {
  const rates = getCurrentRates();
  const fromRate = rates[fromCurrency.toLowerCase()] || 1;
  const toRate = rates[toCurrency.toLowerCase()] || 1;
  
  // Convert to USD first, then to target currency
  const amountInUSD = amount / fromRate;
  return amountInUSD * toRate;
}

/**
 * Get exchange rate between two currencies
 * @param fromCurrency Source currency
 * @param toCurrency Target currency
 * @returns Exchange rate
 */
export function getExchangeRate(fromCurrency: string, toCurrency: string): number {
  const rates = getCurrentRates();
  const fromRate = rates[fromCurrency.toLowerCase()] || 1;
  const toRate = rates[toCurrency.toLowerCase()] || 1;
  return toRate / fromRate;
}

/**
 * Format currency amount with appropriate decimals and symbol
 * @param amount Amount to format
 * @param currency Currency code
 * @param showSymbol Whether to show currency symbol
 * @returns Formatted currency string
 */
export function formatCurrencyAmount(
  amount: number,
  currency: string,
  showSymbol: boolean = true
): string {
  const currencyUpper = currency.toUpperCase();
  
  // Crypto currencies show more decimal places
  const isCrypto = ['BTC', 'ETH', 'BNB', 'USDT', 'USDC', 'ICP'].includes(currencyUpper);
  const decimals = isCrypto ? 8 : 2;
  
  const formatted = amount.toLocaleString('en-US', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
  
  if (!showSymbol) return formatted;
  
  const symbols: { [key: string]: string } = {
    USD: '$',
    EUR: '€',
    GBP: '£',
    JPY: '¥',
    CAD: 'C$',
    AUD: 'A$',
    CHF: 'CHF',
    INR: '₹',
    CNY: '¥',
    ZAR: 'R',
  };
  
  const symbol = symbols[currencyUpper] || '';
  return symbol ? `${symbol}${formatted}` : `${formatted} ${currencyUpper}`;
}

/**
 * Get price in USD for a given cryptocurrency (from CoinMarketCap API exclusively)
 * @param currency Cryptocurrency symbol
 * @returns Price in USD
 */
export function getCryptoPriceInUSD(currency: string): number {
  const rates = getCurrentRates();
  const rate = rates[currency.toLowerCase()];
  return rate ? 1 / rate : 0;
}
