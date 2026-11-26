import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { useGetTransactions, useGetStakingPositions, useGetUserProfileByEmail } from '../../hooks/useQueries';
import { useAuth } from '../../hooks/useAuth';
import { Wallet, TrendingUp, ArrowUpRight, ArrowDownRight } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { TransactionType, Currency } from '../../backend';
import { convertCurrency, formatCurrencyAmount } from '../../lib/exchangeRates';
import WalletHoldings from '../WalletHoldings';

interface OverviewTabProps {
  onNavigate?: (tab: string) => void;
}

export default function OverviewTab({ onNavigate }: OverviewTabProps) {
  const { user } = useAuth();
  const { data: transactions = [] } = useGetTransactions(user?.email || '');
  const { data: stakingPositions = [] } = useGetStakingPositions(user?.email || '');
  const { data: userProfile } = useGetUserProfileByEmail(user?.email || '');

  const defaultCurrency = userProfile?.defaultCurrency || Currency.usd;

  const getCurrencyString = (currency: Currency): string => {
    switch (currency) {
      case Currency.btc: return 'btc';
      case Currency.eth: return 'eth';
      case Currency.bnb: return 'bnb';
      case Currency.usdt: return 'usdt';
      case Currency.usdc: return 'usdc';
      case Currency.icp: return 'icp';
      case Currency.usd: return 'usd';
      case Currency.eur: return 'eur';
      case Currency.gbp: return 'gbp';
      case Currency.jpy: return 'jpy';
      case Currency.cad: return 'cad';
      case Currency.aud: return 'aud';
      case Currency.chf: return 'chf';
      case Currency.inr: return 'inr';
      case Currency.cny: return 'cny';
      case Currency.zar: return 'zar';
      case Currency.bankTransfer: return 'usd';
      default: return 'usd';
    }
  };

  // Calculate total balance in default currency
  const totalBalance = transactions.reduce((sum, tx) => {
    const amount = Number(tx.valueInDefaultCurrency) / 100000000;
    return tx.transactionType === TransactionType.deposit 
      ? sum + amount 
      : sum - amount;
  }, 0);

  // Calculate total staked in default currency
  const totalStaked = stakingPositions.reduce((sum, pos) => {
    const amountInDefault = convertCurrency(
      Number(pos.amount),
      'usd', // Assuming staking positions are in USD
      getCurrencyString(defaultCurrency)
    );
    return sum + amountInDefault;
  }, 0);

  const recentTransactions = [...transactions].sort((a, b) => Number(b.timestamp - a.timestamp)).slice(0, 5);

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
      case Currency.jpy: return 'JPY';
      case Currency.cad: return 'CAD';
      case Currency.aud: return 'AUD';
      case Currency.chf: return 'CHF';
      case Currency.inr: return 'INR';
      case Currency.cny: return 'CNY';
      case Currency.zar: return 'ZAR';
      case Currency.bankTransfer: return 'Bank';
      default: return 'unknown';
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-3xl font-bold tracking-tight">Dashboard Overview</h2>
          <p className="text-muted-foreground">Welcome back! Here's your portfolio summary.</p>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Balance</CardTitle>
            <Wallet className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {formatCurrencyAmount(totalBalance, getCurrencyString(defaultCurrency))}
            </div>
            <p className="text-xs text-muted-foreground">Available for lending or staking</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Staked Amount</CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {formatCurrencyAmount(totalStaked, getCurrencyString(defaultCurrency))}
            </div>
            <p className="text-xs text-muted-foreground">
              {stakingPositions.length} active position{stakingPositions.length !== 1 ? 's' : ''}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Active Loans</CardTitle>
            <Wallet className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">0</div>
            <p className="text-xs text-muted-foreground">No active loans yet</p>
          </CardContent>
        </Card>
      </div>

      <WalletHoldings />

      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Recent Activity</CardTitle>
            <CardDescription>Your latest transactions</CardDescription>
          </CardHeader>
          <CardContent>
            {recentTransactions.length === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-8">No transactions yet</p>
            ) : (
              <div className="space-y-4">
                {recentTransactions.map((tx, idx) => (
                  <div key={idx} className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className={`p-2 rounded-lg ${
                        tx.transactionType === TransactionType.deposit ? 'bg-primary/10' : 'bg-destructive/10'
                      }`}>
                        {tx.transactionType === TransactionType.deposit ? (
                          <ArrowDownRight className="h-4 w-4 text-primary" />
                        ) : (
                          <ArrowUpRight className="h-4 w-4 text-destructive" />
                        )}
                      </div>
                      <div>
                        <p className="text-sm font-medium capitalize">{getTransactionTypeLabel(tx.transactionType)}</p>
                        <p className="text-xs text-muted-foreground">
                          {new Date(Number(tx.timestamp) / 1000000).toLocaleDateString()}
                        </p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-medium">
                        {tx.transactionType === TransactionType.deposit ? '+' : '-'}
                        {formatCurrencyAmount(
                          Number(tx.valueInDefaultCurrency) / 100000000,
                          getCurrencyString(defaultCurrency)
                        )}
                      </p>
                      <Badge variant="outline" className="text-xs">
                        {getCurrencyLabel(tx.currency)}
                      </Badge>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Quick Actions</CardTitle>
            <CardDescription>Get started with these actions</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <div 
              className="p-4 rounded-lg border hover:bg-accent/50 transition-colors cursor-pointer"
              onClick={() => onNavigate?.('loans')}
            >
              <div className="flex items-center gap-3">
                <img src="/assets/generated/business-loan-icon-transparent.dim_64x64.png" alt="Business Loan" className="h-10 w-10" />
                <div>
                  <p className="font-medium">Apply for Business Loan</p>
                  <p className="text-xs text-muted-foreground">Get funding for your business</p>
                </div>
              </div>
            </div>

            <div 
              className="p-4 rounded-lg border hover:bg-accent/50 transition-colors cursor-pointer"
              onClick={() => onNavigate?.('staking')}
            >
              <div className="flex items-center gap-3">
                <img src="/assets/generated/crypto-staking.dim_400x300.png" alt="Staking" className="h-10 w-10 rounded" />
                <div>
                  <p className="font-medium">Start Staking</p>
                  <p className="text-xs text-muted-foreground">Earn up to 10%+ APY</p>
                </div>
              </div>
            </div>

            <div 
              className="p-4 rounded-lg border hover:bg-accent/50 transition-colors cursor-pointer"
              onClick={() => onNavigate?.('transactions')}
            >
              <div className="flex items-center gap-3">
                <Wallet className="h-10 w-10 text-primary" />
                <div>
                  <p className="font-medium">Fund Your Account</p>
                  <p className="text-xs text-muted-foreground">Deposit crypto or fiat</p>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
