import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useGetBlockchainAddresses, useGetWithdrawalAddresses, useGetTransactions } from '../../hooks/useQueries';
import { useAuth } from '../../hooks/useAuth';
import { Currency, CustodyProvider, TransactionType } from '../../backend';
import { Shield, Database, TrendingUp, Activity, Lock } from 'lucide-react';
import { ScrollArea } from '@/components/ui/scroll-area';

const CUSTODY_PROVIDERS = [
  { 
    value: CustodyProvider.bitgo, 
    label: 'BitGo', 
    logo: '/assets/generated/bitgo-logo-transparent.dim_64x64.png',
    description: 'Industry-leading multi-signature security and institutional custody'
  },
  { 
    value: CustodyProvider.fireblocks, 
    label: 'Fireblocks', 
    logo: '/assets/generated/fireblocks-logo-transparent.dim_64x64.png',
    description: 'Enterprise-grade digital asset custody and transfer platform'
  },
  { 
    value: CustodyProvider.bitcoinSuisse, 
    label: 'Bitcoin Suisse', 
    logo: '/assets/generated/bitcoin-suisse-logo-transparent.dim_64x64.png',
    description: 'Swiss-regulated crypto financial services and custody'
  },
  { 
    value: CustodyProvider.bakkt, 
    label: 'Bakkt', 
    logo: '/assets/generated/bakkt-logo-transparent.dim_64x64.png',
    description: 'Regulated digital asset marketplace with secure custody'
  },
  { 
    value: CustodyProvider.gemini, 
    label: 'Gemini', 
    logo: '/assets/generated/gemini-logo-transparent.dim_64x64.png',
    description: 'New York-regulated exchange with SOC 2 Type 2 custody'
  },
  { 
    value: CustodyProvider.trezor, 
    label: 'Trezor', 
    logo: '/assets/generated/trezor-logo-transparent.dim_64x64.png',
    description: 'Hardware wallet integration for cold storage security'
  },
];

export default function CustodiaTab() {
  const { user } = useAuth();
  const { data: blockchainAddresses = [] } = useGetBlockchainAddresses(user?.email || '');
  const { data: withdrawalAddresses = [] } = useGetWithdrawalAddresses(user?.email || '');
  const { data: transactions = [] } = useGetTransactions(user?.email || '');

  const getCurrencyLabel = (currency: Currency): string => {
    switch (currency) {
      case Currency.btc: return 'Bitcoin (BTC)';
      case Currency.eth: return 'Ethereum (ETH)';
      case Currency.bnb: return 'Binance Coin (BNB)';
      case Currency.usdt: return 'Tether (USDT)';
      case Currency.usdc: return 'USD Coin (USDC)';
      case Currency.icp: return 'Internet Computer (ICP)';
      default: return 'Unknown';
    }
  };

  const getCustodyProviderLabel = (provider?: CustodyProvider): string => {
    if (!provider) return 'Not specified';
    return CUSTODY_PROVIDERS.find(p => p.value === provider)?.label || 'Unknown';
  };

  // Filter custody-related transactions
  const custodyTransactions = transactions.filter(tx => tx.custodyProvider);

  // Group addresses by currency
  const addressesByCurrency = blockchainAddresses.reduce((acc, addr) => {
    const key = addr.currency;
    if (!acc[key]) acc[key] = [];
    acc[key].push(addr);
    return acc;
  }, {} as Record<Currency, typeof blockchainAddresses>);

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-3xl font-bold tracking-tight flex items-center gap-2">
          <Shield className="h-8 w-8 text-primary" />
          Custodia Services
        </h2>
        <p className="text-muted-foreground">
          Secure blockchain custody operations with integrated service providers
        </p>
      </div>

      {/* Overview Cards */}
      <div className="grid gap-4 md:grid-cols-3">
        <Card className="border-primary/20 bg-gradient-to-br from-primary/5 to-transparent">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Active Deposit Addresses</CardTitle>
            <Database className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{blockchainAddresses.length}</div>
            <p className="text-xs text-muted-foreground">Across all blockchains</p>
          </CardContent>
        </Card>

        <Card className="border-accent/20 bg-gradient-to-br from-accent/5 to-transparent">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Withdrawal Addresses</CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{withdrawalAddresses.length}</div>
            <p className="text-xs text-muted-foreground">Saved for quick access</p>
          </CardContent>
        </Card>

        <Card className="border-green-500/20 bg-gradient-to-br from-green-500/5 to-transparent">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Custody Transactions</CardTitle>
            <Activity className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{custodyTransactions.length}</div>
            <p className="text-xs text-muted-foreground">Secured operations</p>
          </CardContent>
        </Card>
      </div>

      <Tabs defaultValue="providers" className="space-y-6">
        <TabsList>
          <TabsTrigger value="providers">Custody Providers</TabsTrigger>
          <TabsTrigger value="addresses">Blockchain Addresses</TabsTrigger>
          <TabsTrigger value="transactions">Custody Transactions</TabsTrigger>
        </TabsList>

        <TabsContent value="providers" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Available Custody Providers</CardTitle>
              <CardDescription>
                Integrated custody services for secure blockchain operations
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid gap-4 md:grid-cols-2">
                {CUSTODY_PROVIDERS.map((provider) => (
                  <Card key={provider.value} className="border-2 hover:border-primary/50 transition-colors">
                    <CardHeader>
                      <div className="flex items-center gap-3">
                        <div className="p-2 rounded-lg bg-background border">
                          <img src={provider.logo} alt={provider.label} className="h-10 w-10" />
                        </div>
                        <div>
                          <CardTitle className="text-base">{provider.label}</CardTitle>
                          <Badge variant="outline" className="mt-1">
                            <Lock className="h-3 w-3 mr-1" />
                            Integrated
                          </Badge>
                        </div>
                      </div>
                    </CardHeader>
                    <CardContent>
                      <p className="text-sm text-muted-foreground">{provider.description}</p>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="addresses" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Blockchain Deposit Addresses</CardTitle>
              <CardDescription>
                Your unique addresses for receiving cryptocurrency deposits
              </CardDescription>
            </CardHeader>
            <CardContent>
              {blockchainAddresses.length === 0 ? (
                <div className="text-center py-12 text-muted-foreground">
                  <Database className="h-12 w-12 mx-auto mb-4 opacity-50" />
                  <p>No blockchain addresses generated yet</p>
                  <p className="text-sm mt-2">Addresses are created when you initiate deposits</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {Object.entries(addressesByCurrency).map(([currency, addresses]) => (
                    <Card key={currency} className="border-primary/20">
                      <CardHeader className="pb-3">
                        <CardTitle className="text-base flex items-center gap-2">
                          <img src="/assets/generated/blockchain-interop-icon-transparent.dim_48x48.png" alt="" className="h-5 w-5" />
                          {getCurrencyLabel(currency as Currency)}
                        </CardTitle>
                      </CardHeader>
                      <CardContent>
                        <ScrollArea className="h-[150px]">
                          <div className="space-y-2">
                            {addresses.map((addr, idx) => (
                              <div key={idx} className="p-3 rounded-lg border bg-muted/50">
                                <p className="text-xs font-mono break-all mb-1">{addr.address}</p>
                                <p className="text-xs text-muted-foreground">
                                  Created {new Date(Number(addr.timestamp) / 1000000).toLocaleString()}
                                </p>
                              </div>
                            ))}
                          </div>
                        </ScrollArea>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Saved Withdrawal Addresses</CardTitle>
              <CardDescription>
                Addresses you've saved for sending cryptocurrency
              </CardDescription>
            </CardHeader>
            <CardContent>
              {withdrawalAddresses.length === 0 ? (
                <div className="text-center py-12 text-muted-foreground">
                  <TrendingUp className="h-12 w-12 mx-auto mb-4 opacity-50" />
                  <p>No withdrawal addresses saved yet</p>
                  <p className="text-sm mt-2">Save addresses during withdrawal for quick access</p>
                </div>
              ) : (
                <ScrollArea className="h-[300px]">
                  <div className="space-y-3">
                    {withdrawalAddresses.map((addr, idx) => (
                      <div key={idx} className="p-4 rounded-lg border hover:bg-accent/50 transition-colors">
                        <div className="flex items-start justify-between mb-2">
                          <Badge variant="outline">{getCurrencyLabel(addr.currency)}</Badge>
                          <p className="text-xs text-muted-foreground">
                            {new Date(Number(addr.timestamp) / 1000000).toLocaleDateString()}
                          </p>
                        </div>
                        <p className="text-xs font-mono break-all">{addr.address}</p>
                      </div>
                    ))}
                  </div>
                </ScrollArea>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="transactions" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Custody-Secured Transactions</CardTitle>
              <CardDescription>
                All transactions processed through custody providers
              </CardDescription>
            </CardHeader>
            <CardContent>
              {custodyTransactions.length === 0 ? (
                <div className="text-center py-12 text-muted-foreground">
                  <Activity className="h-12 w-12 mx-auto mb-4 opacity-50" />
                  <p>No custody transactions yet</p>
                  <p className="text-sm mt-2">Transactions will appear here when processed through custody services</p>
                </div>
              ) : (
                <ScrollArea className="h-[400px]">
                  <div className="space-y-3">
                    {custodyTransactions.map((tx, idx) => (
                      <div key={idx} className="p-4 rounded-lg border hover:bg-accent/50 transition-colors">
                        <div className="flex items-center justify-between mb-2">
                          <div className="flex items-center gap-2">
                            <Badge variant={tx.transactionType === TransactionType.deposit ? 'default' : 'secondary'}>
                              {tx.transactionType === TransactionType.deposit ? 'Deposit' : 'Withdrawal'}
                            </Badge>
                            <Badge variant="outline">{getCurrencyLabel(tx.currency)}</Badge>
                          </div>
                          <p className="text-sm font-medium">
                            {(Number(tx.amount) / 100000000).toFixed(8)}
                          </p>
                        </div>
                        <div className="flex items-center gap-2 text-xs text-muted-foreground">
                          <img 
                            src={CUSTODY_PROVIDERS.find(p => p.value === tx.custodyProvider)?.logo} 
                            alt="" 
                            className="h-4 w-4" 
                          />
                          <span>Secured by {getCustodyProviderLabel(tx.custodyProvider)}</span>
                          <span>•</span>
                          <span>{new Date(Number(tx.timestamp) / 1000000).toLocaleString()}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </ScrollArea>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
