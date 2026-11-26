import { useEffect, useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { TrendingUp, TrendingDown, RefreshCw, AlertCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useFetchCryptoPrices, useFetchFiatRates } from '../hooks/useQueries';
import { Skeleton } from '@/components/ui/skeleton';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { updateLiveCryptoRates, updateLiveFiatRates } from '../lib/exchangeRates';

interface CryptoPrice {
  symbol: string;
  name: string;
  price: number;
  change24h: number;
}

// Supported cryptocurrencies with their CoinMarketCap symbols
const SUPPORTED_CRYPTOS = [
  { symbol: 'BTC', name: 'Bitcoin', cmcSymbol: 'BTC' },
  { symbol: 'ETH', name: 'Ethereum', cmcSymbol: 'ETH' },
  { symbol: 'BNB', name: 'BNB', cmcSymbol: 'BNB' },
  { symbol: 'USDT', name: 'Tether', cmcSymbol: 'USDT' },
  { symbol: 'USDC', name: 'USD Coin', cmcSymbol: 'USDC' },
  { symbol: 'ICP', name: 'Internet Computer', cmcSymbol: 'ICP' },
];

export default function CryptoPriceWidget() {
  const [prices, setPrices] = useState<CryptoPrice[]>([]);
  const [lastUpdate, setLastUpdate] = useState<Date | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const fetchCryptoPrices = useFetchCryptoPrices();
  const fetchFiatRates = useFetchFiatRates();

  const parseCryptoPrices = (responseText: string): CryptoPrice[] => {
    try {
      // Parse the JSON response from CoinMarketCap API
      const data = JSON.parse(responseText);
      
      // CoinMarketCap API returns data in the format: { data: [...] }
      const cryptoData = data.data || [];
      
      // Map the response to our supported cryptocurrencies
      const parsedPrices: CryptoPrice[] = SUPPORTED_CRYPTOS.map(crypto => {
        const cmcData = cryptoData.find((item: any) => 
          item.symbol === crypto.cmcSymbol
        );
        
        if (cmcData && cmcData.quote && cmcData.quote.USD) {
          return {
            symbol: crypto.symbol,
            name: crypto.name,
            price: cmcData.quote.USD.price || 0,
            change24h: cmcData.quote.USD.percent_change_24h || 0,
          };
        }
        
        // Return zero values if data not found (no fallback)
        return {
          symbol: crypto.symbol,
          name: crypto.name,
          price: 0,
          change24h: 0,
        };
      });
      
      // Update exchange rates with live crypto prices from CoinMarketCap
      const priceMap: { [key: string]: number } = {};
      parsedPrices.forEach(p => {
        if (p.price > 0) {
          priceMap[p.symbol] = p.price;
        }
      });
      updateLiveCryptoRates(priceMap);
      
      return parsedPrices;
    } catch (err) {
      console.error('Failed to parse crypto prices from CoinMarketCap:', err);
      throw new Error('Failed to parse CoinMarketCap data');
    }
  };

  const parseFiatRates = (responseText: string): void => {
    try {
      // Parse the JSON response from apilayer.com
      const data = JSON.parse(responseText);
      
      // apilayer.com returns data in the format: { success: true, rates: {...} }
      if (data.success && data.rates) {
        updateLiveFiatRates(data.rates);
      }
    } catch (err) {
      console.error('Failed to parse fiat rates from apilayer.com:', err);
    }
  };

  const loadPrices = async () => {
    setIsLoading(true);
    setError(null);
    
    try {
      // Fetch both crypto prices and fiat rates in parallel
      const [cryptoResponse, fiatResponse] = await Promise.all([
        fetchCryptoPrices.mutateAsync(),
        fetchFiatRates.mutateAsync(),
      ]);
      
      // Parse crypto prices from CoinMarketCap
      const parsedPrices = parseCryptoPrices(cryptoResponse);
      setPrices(parsedPrices);
      
      // Parse fiat rates from apilayer.com
      parseFiatRates(fiatResponse);
      
      setLastUpdate(new Date());
    } catch (err) {
      console.error('Failed to fetch prices from CoinMarketCap:', err);
      setError('Failed to fetch live prices from CoinMarketCap. Please try again.');
      
      // Set empty prices array on error (no fallback data)
      setPrices(SUPPORTED_CRYPTOS.map(crypto => ({
        symbol: crypto.symbol,
        name: crypto.name,
        price: 0,
        change24h: 0,
      })));
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadPrices();
    
    // Auto-refresh every 5 minutes
    const interval = setInterval(loadPrices, 5 * 60 * 1000);
    
    return () => clearInterval(interval);
  }, []);

  const formatPrice = (price: number, symbol: string): string => {
    if (price === 0) return 'N/A';
    
    // Stablecoins show 4 decimal places, others show 2
    const decimals = ['USDT', 'USDC'].includes(symbol) ? 4 : 2;
    return price.toLocaleString('en-US', {
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals,
    });
  };

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <img 
              src="/assets/generated/coinmarketcap-logo-transparent.png" 
              alt="CoinMarketCap" 
              className="h-6 w-6" 
            />
            <CardTitle className="text-lg">Live Crypto Prices</CardTitle>
          </div>
          <Button 
            variant="ghost" 
            size="icon"
            onClick={loadPrices}
            disabled={fetchCryptoPrices.isPending || fetchFiatRates.isPending || isLoading}
            title="Refresh prices"
          >
            <RefreshCw className={`h-4 w-4 ${(fetchCryptoPrices.isPending || fetchFiatRates.isPending || isLoading) ? 'animate-spin' : ''}`} />
          </Button>
        </div>
        <CardDescription className="text-xs">
          Real-time prices from CoinMarketCap API
          {lastUpdate && (
            <span className="ml-2">
              • Updated {lastUpdate.toLocaleTimeString()}
            </span>
          )}
        </CardDescription>
      </CardHeader>
      <CardContent>
        {error && (
          <Alert variant="destructive" className="mb-4">
            <AlertCircle className="h-4 w-4" />
            <AlertDescription className="text-xs">{error}</AlertDescription>
          </Alert>
        )}
        
        <div className="space-y-2">
          {isLoading && prices.length === 0 ? (
            // Loading skeletons
            Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="flex items-center justify-between p-3 rounded-lg border">
                <div className="flex items-center gap-3">
                  <Skeleton className="h-10 w-10 rounded-full" />
                  <div className="space-y-1">
                    <Skeleton className="h-4 w-24" />
                    <Skeleton className="h-3 w-16" />
                  </div>
                </div>
                <div className="text-right space-y-1">
                  <Skeleton className="h-4 w-20" />
                  <Skeleton className="h-3 w-16" />
                </div>
              </div>
            ))
          ) : (
            prices.map((crypto) => (
              <div 
                key={crypto.symbol} 
                className="flex items-center justify-between p-3 rounded-lg border hover:bg-accent/50 transition-colors"
              >
                <div className="flex items-center gap-3">
                  <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center">
                    <span className="text-sm font-bold text-primary">
                      {crypto.symbol.substring(0, 2)}
                    </span>
                  </div>
                  <div>
                    <p className="text-sm font-medium">{crypto.name}</p>
                    <p className="text-xs text-muted-foreground">{crypto.symbol}</p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="text-sm font-semibold">
                    ${formatPrice(crypto.price, crypto.symbol)}
                  </p>
                  {crypto.price > 0 && (
                    <div className="flex items-center gap-1 justify-end">
                      {crypto.change24h >= 0 ? (
                        <TrendingUp className="h-3 w-3 text-green-600 dark:text-green-500" />
                      ) : (
                        <TrendingDown className="h-3 w-3 text-red-600 dark:text-red-500" />
                      )}
                      <span 
                        className={`text-xs font-medium ${
                          crypto.change24h >= 0 
                            ? 'text-green-600 dark:text-green-500' 
                            : 'text-red-600 dark:text-red-500'
                        }`}
                      >
                        {crypto.change24h >= 0 ? '+' : ''}{crypto.change24h.toFixed(2)}%
                      </span>
                    </div>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
        
        <div className="mt-4 pt-3 border-t">
          <p className="text-xs text-muted-foreground text-center">
            Powered by CoinMarketCap • Auto-refreshes every 5 minutes
          </p>
        </div>
      </CardContent>
    </Card>
  );
}
