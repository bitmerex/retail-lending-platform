import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useGetWalletHoldings, useDeposit, useWithdraw } from '../hooks/useQueries';
import { useAuth } from '../hooks/useAuth';
import { useState } from 'react';
import { Currency } from '../backend';
import { Wallet, Plus, Minus } from 'lucide-react';
import { toast } from 'sonner';
import CryptoAddressManager from './CryptoAddressManager';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';

export default function WalletHoldings() {
  const { user } = useAuth();
  const [depositOpen, setDepositOpen] = useState(false);
  const [withdrawOpen, setWithdrawOpen] = useState(false);
  const [selectedCurrency, setSelectedCurrency] = useState<Currency | ''>('');
  const [amount, setAmount] = useState('');
  const [withdrawalAddress, setWithdrawalAddress] = useState('');

  const { data: holdings = [] } = useGetWalletHoldings(user?.email || '');
  const deposit = useDeposit();
  const withdraw = useWithdraw();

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
      default: return 'Unknown';
    }
  };

  const getCurrencyIcon = (currency: Currency): string => {
    switch (currency) {
      case Currency.icp: return '/assets/generated/icp-logo-transparent.dim_64x64.png';
      case Currency.usd: return '/assets/generated/native-deposit-icon-transparent.dim_48x48.png';
      case Currency.eur: return '/assets/generated/euro-icon-transparent.dim_48x48.png';
      case Currency.gbp: return '/assets/generated/gbp-icon-transparent.dim_48x48.png';
      default: return '/assets/generated/platform-logo-transparent.dim_200x200.png';
    }
  };

  const isCryptoCurrency = (curr: Currency): boolean => {
    return [Currency.btc, Currency.eth, Currency.bnb, Currency.usdt, Currency.usdc, Currency.icp].includes(curr);
  };

  const handleDeposit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCurrency || !amount) {
      toast.error('Please fill in all fields');
      return;
    }

    deposit.mutate({
      currency: selectedCurrency as Currency,
      amount: BigInt(Math.floor(parseFloat(amount) * 100000000)),
    }, {
      onSuccess: () => {
        setDepositOpen(false);
        setSelectedCurrency('');
        setAmount('');
      }
    });
  };

  const handleWithdraw = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCurrency || !amount) {
      toast.error('Please fill in all fields');
      return;
    }

    if (isCryptoCurrency(selectedCurrency as Currency) && !withdrawalAddress) {
      toast.error('Please enter a withdrawal address');
      return;
    }

    withdraw.mutate({
      currency: selectedCurrency as Currency,
      amount: BigInt(Math.floor(parseFloat(amount) * 100000000)),
    }, {
      onSuccess: () => {
        setWithdrawOpen(false);
        setSelectedCurrency('');
        setAmount('');
        setWithdrawalAddress('');
      }
    });
  };

  const handleQuickDeposit = (currency: Currency) => {
    setSelectedCurrency(currency);
    setDepositOpen(true);
  };

  const handleQuickWithdraw = (currency: Currency) => {
    setSelectedCurrency(currency);
    setWithdrawOpen(true);
  };

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle>Wallet Holdings</CardTitle>
            <CardDescription>Your asset balances with live blockchain integration</CardDescription>
          </div>
          <div className="flex gap-2">
            <Dialog open={depositOpen} onOpenChange={setDepositOpen}>
              <DialogTrigger asChild>
                <Button size="sm">
                  <Plus className="mr-2 h-4 w-4" />
                  Deposit
                </Button>
              </DialogTrigger>
              <DialogContent className="sm:max-w-[650px] max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                  <DialogTitle>Deposit Funds via Blockchain</DialogTitle>
                  <DialogDescription>Add funds to your wallet using live blockchain deposits</DialogDescription>
                </DialogHeader>
                <form onSubmit={handleDeposit} className="space-y-4">
                  <Tabs defaultValue="details" className="w-full">
                    <TabsList className="grid w-full grid-cols-2">
                      <TabsTrigger value="details">Deposit Details</TabsTrigger>
                      <TabsTrigger value="address" disabled={!selectedCurrency || !isCryptoCurrency(selectedCurrency as Currency)}>
                        Blockchain Address
                      </TabsTrigger>
                    </TabsList>

                    <TabsContent value="details" className="space-y-4 mt-4">
                      <div className="space-y-2">
                        <Label htmlFor="deposit-currency">Currency</Label>
                        <Select value={selectedCurrency as string} onValueChange={(val) => setSelectedCurrency(val as Currency)}>
                          <SelectTrigger>
                            <SelectValue placeholder="Select currency" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value={Currency.usd}>USD - US Dollar</SelectItem>
                            <SelectItem value={Currency.eur}>EUR - Euro</SelectItem>
                            <SelectItem value={Currency.gbp}>GBP - British Pound</SelectItem>
                            <SelectItem value={Currency.btc}>BTC - Bitcoin</SelectItem>
                            <SelectItem value={Currency.eth}>ETH - Ethereum</SelectItem>
                            <SelectItem value={Currency.bnb}>BNB - Binance Coin</SelectItem>
                            <SelectItem value={Currency.usdt}>USDT - Tether</SelectItem>
                            <SelectItem value={Currency.usdc}>USDC - USD Coin</SelectItem>
                            <SelectItem value={Currency.icp}>ICP - Internet Computer</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="deposit-amount">Amount</Label>
                        <Input
                          id="deposit-amount"
                          type="number"
                          placeholder="Enter amount"
                          value={amount}
                          onChange={(e) => setAmount(e.target.value)}
                          min="0.00000001"
                          step="0.00000001"
                        />
                      </div>
                    </TabsContent>

                    <TabsContent value="address" className="mt-4">
                      {selectedCurrency && isCryptoCurrency(selectedCurrency as Currency) && (
                        <CryptoAddressManager currency={selectedCurrency as Currency} />
                      )}
                    </TabsContent>
                  </Tabs>

                  <Button type="submit" className="w-full" disabled={deposit.isPending}>
                    {deposit.isPending ? 'Processing...' : 'Confirm Deposit'}
                  </Button>
                </form>
              </DialogContent>
            </Dialog>

            <Dialog open={withdrawOpen} onOpenChange={setWithdrawOpen}>
              <DialogTrigger asChild>
                <Button size="sm" variant="outline">
                  <Minus className="mr-2 h-4 w-4" />
                  Withdraw
                </Button>
              </DialogTrigger>
              <DialogContent className="sm:max-w-[650px] max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                  <DialogTitle>Withdraw Funds via Blockchain</DialogTitle>
                  <DialogDescription>Withdraw funds from your wallet to blockchain address</DialogDescription>
                </DialogHeader>
                <form onSubmit={handleWithdraw} className="space-y-4">
                  <Tabs defaultValue="details" className="w-full">
                    <TabsList className="grid w-full grid-cols-2">
                      <TabsTrigger value="details">Withdrawal Details</TabsTrigger>
                      <TabsTrigger value="address" disabled={!selectedCurrency || !isCryptoCurrency(selectedCurrency as Currency)}>
                        Blockchain Address
                      </TabsTrigger>
                    </TabsList>

                    <TabsContent value="details" className="space-y-4 mt-4">
                      <div className="space-y-2">
                        <Label htmlFor="withdraw-currency">Currency</Label>
                        <Select value={selectedCurrency as string} onValueChange={(val) => setSelectedCurrency(val as Currency)}>
                          <SelectTrigger>
                            <SelectValue placeholder="Select currency" />
                          </SelectTrigger>
                          <SelectContent>
                            {holdings.map((holding) => (
                              <SelectItem key={getCurrencyLabel(holding.currency)} value={holding.currency}>
                                {getCurrencyLabel(holding.currency)} - Balance: {(Number(holding.balance) / 100000000).toFixed(8)}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="withdraw-amount">Amount</Label>
                        <Input
                          id="withdraw-amount"
                          type="number"
                          placeholder="Enter amount"
                          value={amount}
                          onChange={(e) => setAmount(e.target.value)}
                          min="0.00000001"
                          step="0.00000001"
                        />
                      </div>
                    </TabsContent>

                    <TabsContent value="address" className="mt-4">
                      {selectedCurrency && isCryptoCurrency(selectedCurrency as Currency) && (
                        <CryptoAddressManager 
                          currency={selectedCurrency as Currency}
                          onWithdrawalAddressChange={setWithdrawalAddress}
                        />
                      )}
                    </TabsContent>
                  </Tabs>

                  <Button type="submit" className="w-full" disabled={withdraw.isPending}>
                    {withdraw.isPending ? 'Processing...' : 'Confirm Withdrawal'}
                  </Button>
                </form>
              </DialogContent>
            </Dialog>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        {holdings.length === 0 ? (
          <div className="text-center py-12 text-muted-foreground">
            <Wallet className="h-12 w-12 mx-auto mb-4 opacity-50" />
            <p>No holdings yet</p>
            <p className="text-sm mt-2">Start by depositing funds via blockchain</p>
          </div>
        ) : (
          <div className="space-y-3">
            {holdings.map((holding) => (
              <div key={getCurrencyLabel(holding.currency)} className="flex items-center justify-between p-4 rounded-lg border hover:bg-accent/50 transition-colors">
                <div className="flex items-center gap-3">
                  <img src={getCurrencyIcon(holding.currency)} alt={getCurrencyLabel(holding.currency)} className="h-8 w-8" />
                  <div>
                    <p className="font-medium">{getCurrencyLabel(holding.currency)}</p>
                    <p className="text-sm text-muted-foreground">
                      {(Number(holding.balance) / 100000000).toFixed(8)}
                    </p>
                  </div>
                </div>
                <div className="flex gap-2">
                  <Button size="sm" variant="outline" onClick={() => handleQuickDeposit(holding.currency)}>
                    <Plus className="h-4 w-4" />
                  </Button>
                  <Button size="sm" variant="outline" onClick={() => handleQuickWithdraw(holding.currency)}>
                    <Minus className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
