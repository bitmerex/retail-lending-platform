import { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { useGetAllLoans, useGetBids, usePlaceBid, useGetUserProfileByEmail } from '../../hooks/useQueries';
import { useAuth } from '../../hooks/useAuth';
import { LoanType, ProfileType } from '../../backend';
import { Gavel, DollarSign, TrendingDown, AlertCircle } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { toast } from 'sonner';
import { Separator } from '@/components/ui/separator';
import { ScrollArea } from '@/components/ui/scroll-area';

export default function DefaultedLoansTab() {
  const { user } = useAuth();
  const [selectedLoanId, setSelectedLoanId] = useState<bigint | null>(null);
  const [bidAmount, setBidAmount] = useState('');
  const [biddingOpen, setBiddingOpen] = useState(false);

  const { data: allLoans = [], isLoading: loansLoading } = useGetAllLoans();
  const { data: userProfile } = useGetUserProfileByEmail(user?.email || '');
  const placeBid = usePlaceBid();

  // Filter for defaulted mortgage and asset-backed loans
  const defaultedLoans = allLoans.filter(loan => {
    return loan.config.loanType === LoanType.mortgage;
  });

  const handleOpenBidding = (loanId: bigint) => {
    setSelectedLoanId(loanId);
    setBidAmount('');
    setBiddingOpen(true);
  };

  const handlePlaceBid = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedLoanId || !bidAmount) {
      toast.error('Please enter a bid amount');
      return;
    }

    placeBid.mutate({
      loanId: selectedLoanId,
      amount: BigInt(bidAmount),
    }, {
      onSuccess: () => {
        setBiddingOpen(false);
        setBidAmount('');
        setSelectedLoanId(null);
      },
    });
  };

  const getLoanTypeLabel = (type: LoanType): string => {
    switch (type) {
      case LoanType.business: return 'Business';
      case LoanType.mortgage: return 'Mortgage';
      case LoanType.startup: return 'Startup';
      default: return 'Unknown';
    }
  };

  const getLoanTypeIcon = (type: LoanType): string => {
    switch (type) {
      case LoanType.business: return '/assets/generated/business-loan-icon-transparent.dim_64x64.png';
      case LoanType.mortgage: return '/assets/generated/mortgage-loan-icon-transparent.dim_64x64.png';
      case LoanType.startup: return '/assets/generated/startup-loan-icon-transparent.dim_64x64.png';
      default: return '/assets/generated/business-loan-icon-transparent.dim_64x64.png';
    }
  };

  const isAuthorized = userProfile?.profileType === ProfileType.repo || 
                       userProfile?.profileType === ProfileType.auctioneer;

  if (!isAuthorized) {
    return (
      <div className="space-y-6">
        <div>
          <h2 className="text-3xl font-bold tracking-tight">Defaulted Loans</h2>
          <p className="text-muted-foreground">Access restricted to repo and auctioneer service providers</p>
        </div>
        <Card>
          <CardContent className="pt-6">
            <div className="text-center py-12">
              <AlertCircle className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
              <p className="text-muted-foreground">
                You need to be registered as a repo or auctioneer service provider to access this section.
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-3xl font-bold tracking-tight">Defaulted Loans</h2>
          <p className="text-muted-foreground">Browse and bid on defaulted mortgage and asset-backed loans</p>
        </div>
        <div className="flex items-center gap-2">
          <img 
            src={userProfile?.profileType === ProfileType.repo 
              ? '/assets/generated/repo-service-icon-transparent.dim_48x48.png' 
              : '/assets/generated/auctioneer-service-icon-transparent.dim_48x48.png'
            } 
            alt="Service Provider" 
            className="h-8 w-8" 
          />
          <Badge variant="outline" className="text-sm">
            {userProfile?.profileType === ProfileType.repo ? 'Repo Service' : 'Auctioneer'}
          </Badge>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardHeader>
            <div className="flex items-center gap-3">
              <img src="/assets/generated/defaulted-loan-icon-transparent.dim_48x48.png" alt="Defaulted" className="h-12 w-12" />
              <div>
                <CardTitle>Total Defaulted</CardTitle>
                <CardDescription>Available for bidding</CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold">{defaultedLoans.length}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div className="flex items-center gap-3">
              <DollarSign className="h-12 w-12 text-primary" />
              <div>
                <CardTitle>Total Value</CardTitle>
                <CardDescription>Combined loan amounts</CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold">
              ${defaultedLoans.reduce((sum, loan) => sum + Number(loan.config.amount), 0).toLocaleString()}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div className="flex items-center gap-3">
              <Gavel className="h-12 w-12 text-accent" />
              <div>
                <CardTitle>Active Bids</CardTitle>
                <CardDescription>Your pending bids</CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold">0</div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Defaulted Loan Opportunities</CardTitle>
          <CardDescription>Place bids on defaulted mortgage and asset-backed loans</CardDescription>
        </CardHeader>
        <CardContent>
          {loansLoading ? (
            <div className="text-center py-12 text-muted-foreground">
              <p>Loading defaulted loans...</p>
            </div>
          ) : defaultedLoans.length === 0 ? (
            <div className="text-center py-12 text-muted-foreground">
              <TrendingDown className="h-12 w-12 mx-auto mb-4 opacity-50" />
              <p>No defaulted loans available at the moment</p>
              <p className="text-sm mt-2">Check back later for new opportunities</p>
            </div>
          ) : (
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {defaultedLoans.map((loan) => (
                <DefaultedLoanCard
                  key={loan.id.toString()}
                  loan={loan}
                  onBid={handleOpenBidding}
                />
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {selectedLoanId !== null && (
        <Dialog open={biddingOpen} onOpenChange={setBiddingOpen}>
          <DialogContent className="sm:max-w-[500px]">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <img src="/assets/generated/bidding-icon-transparent.dim_48x48.png" alt="Bidding" className="h-6 w-6" />
                Place Your Bid
              </DialogTitle>
              <DialogDescription>
                Enter your bid amount for this defaulted loan
              </DialogDescription>
            </DialogHeader>
            <form onSubmit={handlePlaceBid} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="bidAmount">Bid Amount ($)</Label>
                <Input
                  id="bidAmount"
                  type="number"
                  placeholder="Enter your bid amount"
                  value={bidAmount}
                  onChange={(e) => setBidAmount(e.target.value)}
                  min="1"
                  required
                />
                <p className="text-xs text-muted-foreground">
                  Your bid will be reviewed by the platform administrators
                </p>
              </div>

              <BidHistory loanId={selectedLoanId} />

              <div className="flex gap-3">
                <Button
                  type="button"
                  variant="outline"
                  className="flex-1"
                  onClick={() => setBiddingOpen(false)}
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  className="flex-1"
                  disabled={placeBid.isPending || !bidAmount}
                >
                  {placeBid.isPending ? (
                    <>
                      <div className="mr-2 h-4 w-4 animate-spin rounded-full border-2 border-primary-foreground border-t-transparent" />
                      Placing Bid...
                    </>
                  ) : (
                    <>
                      <Gavel className="mr-2 h-4 w-4" />
                      Place Bid
                    </>
                  )}
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
}

function DefaultedLoanCard({ 
  loan, 
  onBid 
}: { 
  loan: { id: bigint; config: any }; 
  onBid: (loanId: bigint) => void;
}) {
  const { data: bids = [] } = useGetBids(loan.id);
  
  const getLoanTypeLabel = (type: LoanType): string => {
    switch (type) {
      case LoanType.business: return 'Business';
      case LoanType.mortgage: return 'Mortgage';
      case LoanType.startup: return 'Startup';
      default: return 'Unknown';
    }
  };

  const getLoanTypeIcon = (type: LoanType): string => {
    switch (type) {
      case LoanType.business: return '/assets/generated/business-loan-icon-transparent.dim_64x64.png';
      case LoanType.mortgage: return '/assets/generated/mortgage-loan-icon-transparent.dim_64x64.png';
      case LoanType.startup: return '/assets/generated/startup-loan-icon-transparent.dim_64x64.png';
      default: return '/assets/generated/business-loan-icon-transparent.dim_64x64.png';
    }
  };

  return (
    <Card className="hover:shadow-lg transition-all border-2 hover:border-destructive/50">
      <CardHeader>
        <div className="flex items-center gap-3">
          <img 
            src={getLoanTypeIcon(loan.config.loanType)} 
            alt={getLoanTypeLabel(loan.config.loanType)} 
            className="h-10 w-10" 
          />
          <div className="flex-1">
            <CardTitle className="text-base">
              {getLoanTypeLabel(loan.config.loanType)} Loan
            </CardTitle>
            <CardDescription className="text-xs">
              ID: #{loan.id.toString()}
            </CardDescription>
          </div>
          <Badge variant="destructive" className="gap-1">
            <AlertCircle className="h-3 w-3" />
            Defaulted
          </Badge>
        </div>
      </CardHeader>
      <CardContent className="space-y-3">
        <div className="space-y-2">
          <div className="flex justify-between text-sm">
            <span className="text-muted-foreground">Original Amount</span>
            <span className="font-bold text-destructive">
              ${Number(loan.config.amount).toLocaleString()}
            </span>
          </div>
          <div className="flex justify-between text-sm">
            <span className="text-muted-foreground">Interest Rate</span>
            <span className="font-medium">{Number(loan.config.interestRate)}%</span>
          </div>
          <div className="flex justify-between text-sm">
            <span className="text-muted-foreground">Duration</span>
            <span className="font-medium">{Number(loan.config.duration)} months</span>
          </div>
          <div className="flex justify-between text-sm">
            <span className="text-muted-foreground">Current Bids</span>
            <span className="font-medium">{bids.length}</span>
          </div>
        </div>
        <Separator />
        <Button 
          className="w-full" 
          onClick={() => onBid(loan.id)}
        >
          <Gavel className="mr-2 h-4 w-4" />
          Place Bid
        </Button>
      </CardContent>
    </Card>
  );
}

function BidHistory({ loanId }: { loanId: bigint }) {
  const { data: bids = [], isLoading } = useGetBids(loanId);

  const getBidStatusVariant = (status: string): 'default' | 'destructive' | 'secondary' => {
    switch (status) {
      case 'accepted': return 'default';
      case 'rejected': return 'destructive';
      default: return 'secondary';
    }
  };

  const getBidStatusLabel = (status: string): string => {
    switch (status) {
      case 'pending': return 'Pending';
      case 'accepted': return 'Accepted';
      case 'rejected': return 'Rejected';
      default: return 'Unknown';
    }
  };

  if (isLoading) {
    return (
      <div className="space-y-2">
        <Label>Bid History</Label>
        <div className="text-sm text-muted-foreground">Loading bids...</div>
      </div>
    );
  };

  if (bids.length === 0) {
    return (
      <div className="space-y-2">
        <Label>Bid History</Label>
        <div className="text-sm text-muted-foreground">No bids placed yet. Be the first!</div>
      </div>
    );
  }

  return (
    <div className="space-y-2">
      <Label>Bid History ({bids.length})</Label>
      <ScrollArea className="h-[150px] rounded-md border p-3">
        <div className="space-y-2">
          {bids.map((bid, idx) => (
            <div key={idx} className="flex items-center justify-between text-sm p-2 rounded-md bg-muted/50">
              <div>
                <p className="font-medium">${Number(bid.amount).toLocaleString()}</p>
                <p className="text-xs text-muted-foreground">
                  {new Date(Number(bid.timestamp) / 1000000).toLocaleDateString()}
                </p>
              </div>
              <Badge variant={getBidStatusVariant(bid.status.__kind__)} className="text-xs">
                {getBidStatusLabel(bid.status.__kind__)}
              </Badge>
            </div>
          ))}
        </div>
      </ScrollArea>
    </div>
  );
}
