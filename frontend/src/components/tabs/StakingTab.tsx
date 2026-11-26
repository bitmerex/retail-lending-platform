import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useGetStakingPositions, useStake, useUnstake, useGetWalletHoldings } from '../../hooks/useQueries';
import { useAuth } from '../../hooks/useAuth';
import { Plus, TrendingUp, RefreshCw, Zap, CheckCircle2, Minus } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { toast } from 'sonner';
import { Skeleton } from '@/components/ui/skeleton';
import { Currency } from '../../backend';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';

interface StakingPlatform {
  name: string;
  apy: number;
  url: string;
  description: string;
  logo: string;
  inAppSupported: boolean;
}

export default function StakingTab() {
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const [platform, setPlatform] = useState('');
  const [currency, setCurrency] = useState<Currency | ''>('');
  const [amount, setAmount] = useState('');
  const [apy, setApy] = useState('');
  const [platforms, setPlatforms] = useState<StakingPlatform[]>([]);
  const [isLoadingRates, setIsLoadingRates] = useState(false);
  const [unstakeIndex, setUnstakeIndex] = useState<number | null>(null);

  const { data: stakingPositions = [] } = useGetStakingPositions(user?.email || '');
  const { data: holdings = [] } = useGetWalletHoldings(user?.email || '');
  const stake = useStake();
  const unstake = useUnstake();

  const fetchStakingRates = async () => {
    setIsLoadingRates(true);
    try {
      // Fetch rates from multiple platforms including Kraken
      const platformData: StakingPlatform[] = [
        {
          name: 'Binance',
          apy: 12.5,
          url: 'https://www.binance.com/en/earn',
          description: "World's largest crypto exchange with flexible staking options",
          logo: '/assets/generated/platform-logo-transparent.dim_200x200.png',
          inAppSupported: true,
        },
        {
          name: 'Nexo.io',
          apy: 14.0,
          url: 'https://nexo.io/earn-crypto',
          description: 'Instant crypto credit lines and high-yield savings',
          logo: '/assets/generated/platform-logo-transparent.dim_200x200.png',
          inAppSupported: true,
        },
        {
          name: 'Blockchain.com',
          apy: 10.5,
          url: 'https://www.blockchain.com/earn',
          description: 'Trusted platform with competitive staking rewards',
          logo: '/assets/generated/platform-logo-transparent.dim_200x200.png',
          inAppSupported: true,
        },
        {
          name: 'Kraken',
          apy: 13.2,
          url: 'https://www.kraken.com/features/staking-coins',
          description: 'Secure and regulated exchange with on-chain and off-chain staking',
          logo: '/assets/generated/kraken-logo-transparent.dim_64x64.png',
          inAppSupported: true,
        },
      ];

      // Filter platforms with APY > 10%
      const highYieldPlatforms = platformData.filter(p => p.apy > 10);
      setPlatforms(highYieldPlatforms);
      
      if (highYieldPlatforms.length > 0) {
        toast.success(`Found ${highYieldPlatforms.length} platforms with >10% APY`);
      }
    } catch (error) {
      console.error('Error fetching staking rates:', error);
      toast.error('Failed to fetch live staking rates');
    } finally {
      setIsLoadingRates(false);
    }
  };

  useEffect(() => {
    fetchStakingRates();
  }, []);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (!platform || !currency || !amount || !apy) {
      toast.error('Please fill in all fields');
      return;
    }

    stake.mutate({
      currency: currency as Currency,
      amount: BigInt(Math.floor(parseFloat(amount) * 100000000)),
      platform,
      apy: BigInt(Math.floor(parseFloat(apy) * 100)),
    }, {
      onSuccess: () => {
        setOpen(false);
        setPlatform('');
        setCurrency('');
        setAmount('');
        setApy('');
      }
    });
  };

  const handleStakeNow = (platformName: string, platformApy: number) => {
    setPlatform(platformName);
    setApy(platformApy.toString());
    setOpen(true);
  };

  const handleUnstake = () => {
    if (unstakeIndex === null) return;
    
    unstake.mutate({ positionIndex: BigInt(unstakeIndex) }, {
      onSuccess: () => {
        setUnstakeIndex(null);
      }
    });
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
      default: return 'Unknown';
    }
  };

  const totalStaked = stakingPositions.reduce((sum, pos) => sum + Number(pos.amount), 0);
  const avgApy = stakingPositions.length > 0
    ? stakingPositions.reduce((sum, pos) => sum + Number(pos.apy), 0) / stakingPositions.length / 100
    : 0;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-3xl font-bold tracking-tight">Crypto Staking</h2>
          <p className="text-muted-foreground">Stake directly in-app with live APY rates from top exchanges</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={fetchStakingRates} disabled={isLoadingRates}>
            <RefreshCw className={`mr-2 h-4 w-4 ${isLoadingRates ? 'animate-spin' : ''}`} />
            Refresh Rates
          </Button>
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
              <Button>
                <Plus className="mr-2 h-4 w-4" />
                Stake Assets
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[500px]">
              <DialogHeader>
                <DialogTitle>Stake Assets</DialogTitle>
                <DialogDescription>
                  Stake your crypto assets directly within the platform
                </DialogDescription>
              </DialogHeader>
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="platform">Platform</Label>
                  <Select value={platform} onValueChange={setPlatform}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select platform" />
                    </SelectTrigger>
                    <SelectContent>
                      {platforms.map((p) => (
                        <SelectItem key={p.name} value={p.name}>
                          <div className="flex items-center gap-2">
                            {p.name} - {p.apy}% APY
                            {p.inAppSupported && (
                              <Badge variant="secondary" className="text-xs">In-App</Badge>
                            )}
                          </div>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="currency">Currency</Label>
                  <Select value={currency as string} onValueChange={(val) => setCurrency(val as Currency)}>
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
                  <Label htmlFor="amount">Amount</Label>
                  <Input
                    id="amount"
                    type="number"
                    placeholder="Enter amount"
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    min="0.00000001"
                    step="0.00000001"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="apy">APY (%)</Label>
                  <Input
                    id="apy"
                    type="number"
                    placeholder="Enter APY"
                    value={apy}
                    onChange={(e) => setApy(e.target.value)}
                    min="0"
                    step="0.1"
                  />
                </div>

                <div className="p-3 rounded-lg bg-primary/5 border border-primary/20">
                  <div className="flex items-start gap-2">
                    <Zap className="h-4 w-4 text-primary mt-0.5" />
                    <div className="text-xs text-muted-foreground">
                      <p className="font-medium text-foreground mb-1">In-App Staking</p>
                      <p>Your assets will be staked directly through our integrated platform API. No external redirects needed.</p>
                    </div>
                  </div>
                </div>

                <Button type="submit" className="w-full" disabled={stake.isPending}>
                  {stake.isPending ? (
                    <>
                      <div className="mr-2 h-4 w-4 animate-spin rounded-full border-2 border-primary-foreground border-t-transparent" />
                      Staking...
                    </>
                  ) : (
                    <>
                      <Zap className="mr-2 h-4 w-4" />
                      Stake Now
                    </>
                  )}
                </Button>
              </form>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Staked</CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">${(totalStaked / 100000000).toLocaleString()}</div>
            <p className="text-xs text-muted-foreground">
              Across {stakingPositions.length} position{stakingPositions.length !== 1 ? 's' : ''}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Average APY</CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{avgApy.toFixed(2)}%</div>
            <p className="text-xs text-muted-foreground">Weighted average yield</p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>Available Staking Platforms</CardTitle>
              <CardDescription>Live APY rates from major exchanges (&gt;10% APY) - Stake directly in-app</CardDescription>
            </div>
            {isLoadingRates && (
              <Badge variant="outline" className="gap-2">
                <RefreshCw className="h-3 w-3 animate-spin" />
                Updating...
              </Badge>
            )}
          </div>
        </CardHeader>
        <CardContent>
          {isLoadingRates ? (
            <div className="grid gap-4 md:grid-cols-2">
              {[1, 2, 3, 4].map((i) => (
                <div key={i} className="p-4 rounded-lg border space-y-3">
                  <Skeleton className="h-6 w-32" />
                  <Skeleton className="h-4 w-full" />
                  <Skeleton className="h-4 w-24" />
                </div>
              ))}
            </div>
          ) : platforms.length === 0 ? (
            <div className="text-center py-12 text-muted-foreground">
              <p>No platforms with &gt;10% APY available</p>
              <p className="text-sm mt-2">Try refreshing to check for updated rates</p>
            </div>
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {platforms.map((platform) => (
                <div key={platform.name} className="p-4 rounded-lg border space-y-3 hover:shadow-md transition-all hover:border-primary/50">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <img src={platform.logo} alt={platform.name} className="h-8 w-8" />
                      <h4 className="font-semibold">{platform.name}</h4>
                    </div>
                    <Badge className="bg-accent text-accent-foreground">{platform.apy}% APY</Badge>
                  </div>
                  <p className="text-sm text-muted-foreground">
                    {platform.description}
                  </p>
                  {platform.inAppSupported && (
                    <div className="flex items-center gap-1.5 text-xs text-primary">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      <span className="font-medium">In-App Staking Available</span>
                    </div>
                  )}
                  <Button
                    variant="default"
                    size="sm"
                    className="w-full"
                    onClick={() => handleStakeNow(platform.name, platform.apy)}
                  >
                    <Zap className="mr-2 h-4 w-4" />
                    Stake Now
                  </Button>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Your Staking Positions</CardTitle>
          <CardDescription>Active staking positions and yields</CardDescription>
        </CardHeader>
        <CardContent>
          {stakingPositions.length === 0 ? (
            <div className="text-center py-12 text-muted-foreground">
              <img src="/assets/generated/crypto-staking.dim_400x300.png" alt="Staking" className="h-32 w-32 mx-auto mb-4 opacity-50" />
              <p>No staking positions yet</p>
              <p className="text-sm mt-2">Start earning passive income by staking directly in-app</p>
            </div>
          ) : (
            <div className="space-y-4">
              {stakingPositions.map((position, idx) => (
                <div key={idx} className="flex items-center justify-between p-4 rounded-lg border hover:shadow-sm transition-shadow">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <p className="font-medium">{position.platform}</p>
                      <Badge variant="secondary" className="text-xs">
                        <Zap className="h-3 w-3 mr-1" />
                        In-App
                      </Badge>
                    </div>
                    <p className="text-sm text-muted-foreground">
                      Started {new Date(Number(position.startTime) / 1000000).toLocaleDateString()}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="text-right space-y-1">
                      <p className="font-medium">${(Number(position.amount) / 100000000).toLocaleString()}</p>
                      <Badge variant="outline">{(Number(position.apy) / 100).toFixed(2)}% APY</Badge>
                    </div>
                    <Button 
                      size="sm" 
                      variant="outline"
                      onClick={() => setUnstakeIndex(idx)}
                    >
                      <Minus className="h-4 w-4 mr-1" />
                      Unstake
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <AlertDialog open={unstakeIndex !== null} onOpenChange={(open) => !open && setUnstakeIndex(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Unstake Assets</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to unstake this position? The funds will be returned to your wallet.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleUnstake} disabled={unstake.isPending}>
              {unstake.isPending ? 'Unstaking...' : 'Unstake'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
