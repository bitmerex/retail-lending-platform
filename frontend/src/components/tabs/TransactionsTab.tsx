import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { useGetTransactions, useGetUserProfileByEmail, useDeposit, useWithdraw } from '../../hooks/useQueries';
import { useAuth } from '../../hooks/useAuth';
import { useState } from 'react';
import { Currency, TransactionType, CustodyType, CustodyProvider } from '../../backend';
import { Plus, ArrowUpRight, ArrowDownRight, Wallet } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { toast } from 'sonner';
import { convertCurrency, formatCurrencyAmount } from '../../lib/exchangeRates';
import CryptoAddressManager from '../CryptoAddressManager';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';

const CUSTODY_PROVIDERS = [
  { value: 'bitgo', label: 'BitGo', logo: '/assets/generated/bitgo-logo-transparent.dim_64x64.png' },
  { value: 'fireblocks', label: 'Fireblocks', logo: '/assets/generated/fireblocks-logo-transparent.dim_64x64.png' },
  { value: 'bitcoinSuisse', label: 'Bitcoin Suisse', logo: '/assets/generated/bitcoin-suisse-logo-transparent.dim_64x64.png' },
  { value: 'bakkt', label: 'Bakkt', logo: '/assets/generated/bakkt-logo-transparent.dim_64x64.png' },
  { value: 'gemini', label: 'Gemini', logo: '/assets/generated/gemini-logo-transparent.dim_64x64.png' },
  { value: 'trezor', label: 'Trezor', logo: '/assets/generated/trezor-logo-transparent.dim_64x64.png' },
];

export default function TransactionsTab() {
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const [type, setType] = useState('');
  const [currency, setCurrency] = useState('');
  const [amount, setAmount] = useState('');
  const [custodyType, setCustodyType] = useState<string>('hotWallet');
  const [custodyProvider, setCustodyProvider] = useState<string>('bitgo');
  const [withdrawalAddress, setWithdrawalAddress] = useState('');

  const { data: transactions = [] } = useGetTransactions(user?.email || '');
  const { data: userProfile } = useGetUserProfileByEmail(user?.email || '');
  const deposit = useDeposit();
  const withdraw = useWithdraw();

  const isCryptoCurrency = (curr: string) => {
    return ['btc', 'eth', 'bnb', 'usdt', 'usdc', 'icp'].includes(curr);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (!type || !currency || !amount) {
      toast.error('Please fill in all fields');
      return;
    }

    if (type === 'withdrawal' && isCryptoCurrency(currency) && !withdrawalAddress) {
      toast.error('Please enter a withdrawal address');
      return;
    }

    const currencyEnum = currency === 'btc' ? Currency.btc :
                         currency === 'eth' ? Currency.eth :
                         currency === 'bnb' ? Currency.bnb :
                         currency === 'usdt' ? Currency.usdt :
                         currency === 'usdc' ? Currency.usdc :
                         currency === 'icp' ? Currency.icp :
                         currency === 'usd' ? Currency.usd :
                         currency === 'eur' ? Currency.eur :
                         currency === 'gbp' ? Currency.gbp :
                         Currency.bankTransfer;

    const amountBigInt = BigInt(Math.floor(parseFloat(amount) * 100000000));

    if (type === 'deposit') {
      deposit.mutate({
        currency: currencyEnum,
        amount: amountBigInt,
      }, {
        onSuccess: () => {
          setOpen(false);
          setType('');
          setCurrency('');
          setAmount('');
          setCustodyType('hotWallet');
          setCustodyProvider('bitgo');
          setWithdrawalAddress('');
        }
      });
    } else {
      withdraw.mutate({
        currency: currencyEnum,
        amount: amountBigInt,
      }, {
        onSuccess: () => {
          setOpen(false);
          setType('');
          setCurrency('');
          setAmount('');
          setCustodyType('hotWallet');
          setCustodyProvider('bitgo');
          setWithdrawalAddress('');
        }
      });
    }
  };

  const sortedTransactions = [...transactions].sort((a, b) => Number(b.timestamp - a.timestamp));

  const getTransactionTypeLabel = (type: TransactionType): string => {
    switch (type) {
      case TransactionType.deposit: return 'deposit';
      case TransactionType.withdrawal: return 'withdrawal';
      case TransactionType.repayment: return 'repayment';
      case TransactionType.disbursement: return 'disbursement';
      default: return 'unknown';
    }
  };

  const getCurrencyLabel = (currency: Currency): string => {
    switch (currency) {
      case Currency.btc: return 'BTC';
      case Currency.eth: return 'ETH';
      case Currency.bnb: return 'BNB';
      case Currency.usdt: return 'USDT';
      case Currency.usdc: return 'USDC';
      case Currency.icp: return 'ICP';
      case Currency.usd: return 'USD';
      case Currency.eur: return 'EUR';
      case Currency.gbp: return 'GBP';
      case Currency.bankTransfer: return 'Bank';
      default: return 'unknown';
    }
  };

  const getCurrencyString = (currency: Currency): string => {
    return getCurrencyLabel(currency).toLowerCase();
  };

  const getCurrencyEnum = (currStr: string): Currency => {
    switch (currStr) {
      case 'btc': return Currency.btc;
      case 'eth': return Currency.eth;
      case 'bnb': return Currency.bnb;
      case 'usdt': return Currency.usdt;
      case 'usdc': return Currency.usdc;
      case 'icp': return Currency.icp;
      case 'usd': return Currency.usd;
      case 'eur': return Currency.eur;
      case 'gbp': return Currency.gbp;
      default: return Currency.usd;
    }
  };

  const getCustodyProviderLabel = (provider?: CustodyProvider): string => {
    if (!provider) return '';
    switch (provider) {
      case CustodyProvider.bitgo: return 'BitGo';
      case CustodyProvider.fireblocks: return 'Fireblocks';
      case CustodyProvider.bitcoinSuisse: return 'Bitcoin Suisse';
      case CustodyProvider.bakkt: return 'Bakkt';
      case CustodyProvider.gemini: return 'Gemini';
      case CustodyProvider.trezor: return 'Trezor';
      default: return '';
    }
  };

  const defaultCurrency = userProfile?.defaultCurrency || Currency.usd;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-3xl font-bold tracking-tight">Transactions</h2>
          <p className="text-muted-foreground">View and manage your transaction history with blockchain integration</p>
        </div>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button>
              <Plus className="mr-2 h-4 w-4" />
              New Transaction
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-[650px] max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Record Transaction</DialogTitle>
              <DialogDescription>
                Deposit or withdraw funds with blockchain address management
              </DialogDescription>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4">
              <Tabs defaultValue="details" className="w-full">
                <TabsList className="grid w-full grid-cols-2">
                  <TabsTrigger value="details">Transaction Details</TabsTrigger>
                  <TabsTrigger value="addresses" disabled={!isCryptoCurrency(currency)}>
                    Blockchain Addresses
                  </TabsTrigger>
                </TabsList>

                <TabsContent value="details" className="space-y-4 mt-4">
                  <div className="space-y-2">
                    <Label htmlFor="type">Transaction Type</Label>
                    <Select value={type} onValueChange={setType}>
                      <SelectTrigger>
                        <SelectValue placeholder="Select type" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="deposit">Deposit</SelectItem>
                        <SelectItem value="withdrawal">Withdrawal</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="currency">Currency</Label>
                    <Select value={currency} onValueChange={setCurrency}>
                      <SelectTrigger>
                        <SelectValue placeholder="Select currency" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="usd">USD - US Dollar</SelectItem>
                        <SelectItem value="eur">EUR - Euro</SelectItem>
                        <SelectItem value="gbp">GBP - British Pound</SelectItem>
                        <SelectItem value="btc">BTC - Bitcoin</SelectItem>
                        <SelectItem value="eth">ETH - Ethereum</SelectItem>
                        <SelectItem value="bnb">BNB - Binance Coin</SelectItem>
                        <SelectItem value="usdt">USDT - Tether</SelectItem>
                        <SelectItem value="usdc">USDC - USD Coin</SelectItem>
                        <SelectItem value="icp">ICP - Internet Computer</SelectItem>
                        <SelectItem value="bankTransfer">Bank Transfer</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  {isCryptoCurrency(currency) && (
                    <>
                      <div className="space-y-2">
                        <Label>Custody Provider</Label>
                        <Select value={custodyProvider} onValueChange={setCustodyProvider}>
                          <SelectTrigger>
                            <SelectValue placeholder="Select provider" />
                          </SelectTrigger>
                          <SelectContent>
                            {CUSTODY_PROVIDERS.map((provider) => (
                              <SelectItem key={provider.value} value={provider.value}>
                                <div className="flex items-center gap-2">
                                  <img src={provider.logo} alt={provider.label} className="h-4 w-4" />
                                  <span>{provider.label}</span>
                                </div>
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>

                      <div className="space-y-2">
                        <Label>Custody Type</Label>
                        <RadioGroup value={custodyType} onValueChange={setCustodyType}>
                          <div className="flex items-center space-x-2 p-3 rounded-lg border hover:bg-accent/50 transition-colors">
                            <RadioGroupItem value="hotWallet" id="hot" />
                            <Label htmlFor="hot" className="flex items-center gap-2 cursor-pointer flex-1">
                              <img src="/assets/generated/hot-wallet-icon-transparent.dim_48x48.png" alt="Hot Wallet" className="h-6 w-6" />
                              <div>
                                <p className="font-medium">Hot Wallet</p>
                                <p className="text-xs text-muted-foreground">Online storage, instant access</p>
                              </div>
                            </Label>
                          </div>
                          <div className="flex items-center space-x-2 p-3 rounded-lg border hover:bg-accent/50 transition-colors">
                            <RadioGroupItem value="coldWallet" id="cold" />
                            <Label htmlFor="cold" className="flex items-center gap-2 cursor-pointer flex-1">
                              <img src="/assets/generated/cold-wallet-icon-transparent.dim_48x48.png" alt="Cold Wallet" className="h-6 w-6" />
                              <div>
                                <p className="font-medium">Cold Wallet</p>
                                <p className="text-xs text-muted-foreground">Offline storage, enhanced security</p>
                              </div>
                            </Label>
                          </div>
                        </RadioGroup>
                      </div>
                    </>
                  )}

                  <div className="space-y-2">
                    <Label htmlFor="amount">Amount (Native Currency)</Label>
                    <Input
                      id="amount"
                      type="number"
                      placeholder="Enter amount"
                      value={amount}
                      onChange={(e) => setAmount(e.target.value)}
                      min="0.00000001"
                      step="0.00000001"
                    />
                    {amount && currency && (
                      <div className="flex items-center gap-2 text-sm text-muted-foreground p-2 bg-accent/50 rounded">
                        <img src="/assets/generated/exchange-rate-icon-transparent.dim_48x48.png" alt="Exchange" className="h-4 w-4" />
                        <span>
                          ≈ {formatCurrencyAmount(
                            convertCurrency(parseFloat(amount), currency, getCurrencyString(defaultCurrency)),
                            getCurrencyString(defaultCurrency)
                          )} in your default currency
                        </span>
                      </div>
                    )}
                  </div>
                </TabsContent>

                <TabsContent value="addresses" className="mt-4">
                  {isCryptoCurrency(currency) && (
                    <CryptoAddressManager 
                      currency={getCurrencyEnum(currency)}
                      onWithdrawalAddressChange={setWithdrawalAddress}
                    />
                  )}
                </TabsContent>
              </Tabs>

              <Button type="submit" className="w-full" disabled={deposit.isPending || withdraw.isPending}>
                {deposit.isPending || withdraw.isPending ? 'Processing...' : 'Submit Transaction'}
              </Button>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Transaction History</CardTitle>
          <CardDescription>All your deposits and withdrawals with custody information</CardDescription>
        </CardHeader>
        <CardContent>
          {sortedTransactions.length === 0 ? (
            <div className="text-center py-12 text-muted-foreground">
              <Wallet className="h-12 w-12 mx-auto mb-4 opacity-50" />
              <p>No transactions yet</p>
              <p className="text-sm mt-2">Start by making a deposit</p>
            </div>
          ) : (
            <div className="space-y-3">
              {sortedTransactions.map((tx, idx) => (
                <div key={idx} className="flex items-center justify-between p-4 rounded-lg border hover:bg-accent/50 transition-colors">
                  <div className="flex items-center gap-4">
                    <div className={`p-2 rounded-lg ${
                      tx.transactionType === TransactionType.deposit ? 'bg-primary/10' : 'bg-destructive/10'
                    }`}>
                      {tx.transactionType === TransactionType.deposit ? (
                        <ArrowDownRight className="h-5 w-5 text-primary" />
                      ) : (
                        <ArrowUpRight className="h-5 w-5 text-destructive" />
                      )}
                    </div>
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <p className="font-medium capitalize">{getTransactionTypeLabel(tx.transactionType)}</p>
                        {tx.custodyType && (
                          <Badge variant="outline" className="text-xs">
                            {tx.custodyType === CustodyType.hotWallet ? 'Hot' : 'Cold'}
                          </Badge>
                        )}
                        {tx.custodyProvider && (
                          <Badge variant="secondary" className="text-xs">
                            {getCustodyProviderLabel(tx.custodyProvider)}
                          </Badge>
                        )}
                      </div>
                      <p className="text-sm text-muted-foreground">
                        {new Date(Number(tx.timestamp) / 1000000).toLocaleString()}
                      </p>
                    </div>
                  </div>
                  <div className="text-right space-y-1">
                    <p className="font-medium">
                      {tx.transactionType === TransactionType.deposit ? '+' : '-'}
                      {formatCurrencyAmount(
                        Number(tx.amount) / 100000000,
                        getCurrencyString(tx.currency)
                      )}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      ≈ {formatCurrencyAmount(
                        Number(tx.valueInDefaultCurrency) / 100000000,
                        getCurrencyString(defaultCurrency)
                      )}
                    </p>
                    <Badge variant="outline" className="text-xs uppercase">
                      {getCurrencyLabel(tx.currency)}
                    </Badge>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
