import { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { useCreateLoanConfig, useGetAllLoans, useCreatePrivateLoanOffer, useCreateRewardConfig } from '../../hooks/useQueries';
import { LoanType, DisbursementMethod, RewardType } from '../../backend';
import { Plus, MessageSquare } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { toast } from 'sonner';
import LoanDiscussion from '../LoanDiscussion';

const MIN_DURATION_HOURS = 24;
const MAX_DURATION_YEARS = 20;
const MIN_DURATION_NS = BigInt(MIN_DURATION_HOURS * 60 * 60 * 1_000_000_000);
const MAX_DURATION_NS = BigInt(MAX_DURATION_YEARS * 365 * 24 * 60 * 60 * 1_000_000_000);

// Simple recipient selector component for string-based email IDs
function SimpleRecipientSelector({ 
  selectedRecipients, 
  onRecipientsChange 
}: { 
  selectedRecipients: string[]; 
  onRecipientsChange: (recipients: string[]) => void;
}) {
  const [input, setInput] = useState('');

  const handleAdd = () => {
    if (!input.trim()) {
      toast.error('Please enter a recipient email');
      return;
    }
    if (selectedRecipients.includes(input.trim())) {
      toast.error('Recipient already added');
      return;
    }
    onRecipientsChange([...selectedRecipients, input.trim()]);
    setInput('');
  };

  const handleRemove = (id: string) => {
    onRecipientsChange(selectedRecipients.filter(r => r !== id));
  };

  return (
    <div className="space-y-3">
      <div className="flex gap-2">
        <Input
          placeholder="Enter recipient email..."
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyPress={(e) => e.key === 'Enter' && (e.preventDefault(), handleAdd())}
        />
        <Button type="button" onClick={handleAdd} variant="secondary">
          Add
        </Button>
      </div>
      {selectedRecipients.length > 0 && (
        <div className="space-y-2">
          <p className="text-sm font-medium">Selected Recipients ({selectedRecipients.length})</p>
          <div className="flex flex-wrap gap-2">
            {selectedRecipients.map((id) => (
              <Badge key={id} variant="secondary" className="pr-1">
                {id.substring(0, 20)}...
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="h-4 w-4 p-0 ml-1"
                  onClick={() => handleRemove(id)}
                >
                  ×
                </Button>
              </Badge>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export default function LoansTab() {
  const [open, setOpen] = useState(false);
  const [loanType, setLoanType] = useState<string>('');
  const [amount, setAmount] = useState('');
  const [interestRate, setInterestRate] = useState('');
  const [durationValue, setDurationValue] = useState('');
  const [durationUnit, setDurationUnit] = useState<'hours' | 'days' | 'months' | 'years'>('months');
  const [disbursementMethod, setDisbursementMethod] = useState<string>('');
  const [offerType, setOfferType] = useState<string>('group');
  const [rewardType, setRewardType] = useState<string>('interestOnly');
  const [rewardAssets, setRewardAssets] = useState('');
  const [selectedRecipients, setSelectedRecipients] = useState<string[]>([]);
  const [selectedLoanId, setSelectedLoanId] = useState<bigint | null>(null);
  const [discussionOpen, setDiscussionOpen] = useState(false);

  const createLoan = useCreateLoanConfig();
  const createPrivateOffer = useCreatePrivateLoanOffer();
  const createReward = useCreateRewardConfig();
  const { data: allLoans = [], isLoading: loansLoading } = useGetAllLoans();

  // Show reward options for Business and Startup loans only
  const showRewardOptions = loanType === 'business' || loanType === 'startup';
  const isInterestDisabled = rewardType === 'assets';

  const convertDurationToNanoseconds = (value: string, unit: string): bigint => {
    const numValue = parseFloat(value);
    switch (unit) {
      case 'hours':
        return BigInt(Math.floor(numValue * 60 * 60 * 1_000_000_000));
      case 'days':
        return BigInt(Math.floor(numValue * 24 * 60 * 60 * 1_000_000_000));
      case 'months':
        return BigInt(Math.floor(numValue * 30 * 24 * 60 * 60 * 1_000_000_000));
      case 'years':
        return BigInt(Math.floor(numValue * 365 * 24 * 60 * 60 * 1_000_000_000));
      default:
        return BigInt(0);
    }
  };

  const validateDuration = (): boolean => {
    if (!durationValue) return false;
    const durationNs = convertDurationToNanoseconds(durationValue, durationUnit);
    return durationNs >= MIN_DURATION_NS && durationNs <= MAX_DURATION_NS;
  };

  const getDurationError = (): string | null => {
    if (!durationValue) return null;
    const durationNs = convertDurationToNanoseconds(durationValue, durationUnit);
    if (durationNs < MIN_DURATION_NS) {
      return `Minimum duration is ${MIN_DURATION_HOURS} hours`;
    }
    if (durationNs > MAX_DURATION_NS) {
      return `Maximum duration is ${MAX_DURATION_YEARS} years`;
    }
    return null;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!loanType || !amount || !durationValue || !disbursementMethod) {
      toast.error('Please fill in all required fields');
      return;
    }

    if (!validateDuration()) {
      toast.error(getDurationError() || 'Invalid duration');
      return;
    }

    // For mortgage loans, always use interest only
    if (loanType === 'mortgage' && !interestRate) {
      toast.error('Please enter an interest rate');
      return;
    }

    if (!isInterestDisabled && !interestRate) {
      toast.error('Please enter an interest rate');
      return;
    }

    if (offerType === 'private' && selectedRecipients.length === 0) {
      toast.error('Please select at least one recipient for private offer');
      return;
    }

    if (showRewardOptions && rewardType === 'assets' && !rewardAssets) {
      toast.error('Please describe the reward assets');
      return;
    }

    if (showRewardOptions && rewardType === 'both' && (!rewardAssets || !interestRate)) {
      toast.error('Please provide both assets and interest rate');
      return;
    }

    const loanTypeEnum = loanType === 'business' ? LoanType.business :
                         loanType === 'mortgage' ? LoanType.mortgage :
                         LoanType.startup;

    const disbursementEnum = disbursementMethod === 'full' ? DisbursementMethod.full :
                             disbursementMethod === 'staged' ? DisbursementMethod.staged :
                             DisbursementMethod.groupVoting;

    const finalInterestRate = isInterestDisabled ? BigInt(0) : BigInt(interestRate);
    const durationNs = convertDurationToNanoseconds(durationValue, durationUnit);

    const loanConfig = {
      loanType: loanTypeEnum,
      amount: BigInt(amount),
      interestRate: finalInterestRate,
      duration: durationNs,
      repaymentSchedule: BigInt(30),
      disbursementMethod: disbursementEnum,
    };

    try {
      // Create the loan first
      const loanId = await createLoan.mutateAsync(loanConfig);

      // Create reward config if applicable
      if (showRewardOptions) {
        const rewardTypeEnum = rewardType === 'assets' ? RewardType.assets :
                               rewardType === 'interestOnly' ? RewardType.interestOnly :
                               RewardType.both;

        await createReward.mutateAsync({
          rewardType: rewardTypeEnum,
          assets: rewardType === 'assets' || rewardType === 'both' ? rewardAssets : null,
          interestRate: rewardType === 'interestOnly' || rewardType === 'both' ? finalInterestRate : null,
          loanType: loanTypeEnum,
        });
      }

      // If private offer, create the private loan offer with email strings
      if (offerType === 'private') {
        await createPrivateOffer.mutateAsync({
          loanId,
          recipients: selectedRecipients,
          offerDetails: loanConfig as any, // Backend will set creator from caller
        });
      }

      // Reset form
      setOpen(false);
      setLoanType('');
      setAmount('');
      setInterestRate('');
      setDurationValue('');
      setDurationUnit('months');
      setDisbursementMethod('');
      setOfferType('group');
      setRewardType('interestOnly');
      setRewardAssets('');
      setSelectedRecipients([]);

      // Open discussion for the newly created loan
      setSelectedLoanId(loanId);
      setDiscussionOpen(true);
    } catch (error) {
      // Error handling is done in the mutation hooks
      console.error('Error creating loan:', error);
    }
  };

  const handleOpenDiscussion = (loanId: bigint) => {
    setSelectedLoanId(loanId);
    setDiscussionOpen(true);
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

  const getDisbursementLabel = (method: DisbursementMethod): string => {
    switch (method) {
      case DisbursementMethod.full: return 'Full';
      case DisbursementMethod.staged: return 'Staged';
      case DisbursementMethod.groupVoting: return 'Group Voting';
      default: return 'Unknown';
    }
  };

  const formatDuration = (durationNs: bigint): string => {
    const hours = Number(durationNs) / (60 * 60 * 1_000_000_000);
    if (hours < 48) return `${hours.toFixed(0)} hours`;
    const days = hours / 24;
    if (days < 60) return `${days.toFixed(0)} days`;
    const months = days / 30;
    if (months < 24) return `${months.toFixed(0)} months`;
    const years = days / 365;
    return `${years.toFixed(1)} years`;
  };

  const durationError = getDurationError();

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-3xl font-bold tracking-tight">Loans</h2>
          <p className="text-muted-foreground">Browse and manage loan opportunities with group discussions</p>
        </div>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button>
              <Plus className="mr-2 h-4 w-4" />
              Create Loan Request
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-[600px] max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Create Loan Request</DialogTitle>
              <DialogDescription>
                Fill in the details for your loan request and choose how to offer it to lenders
              </DialogDescription>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-2">
                <Label>Offer Type</Label>
                <RadioGroup value={offerType} onValueChange={setOfferType}>
                  <div className="flex items-center space-x-2 p-3 rounded-lg border hover:bg-accent/50 transition-colors">
                    <RadioGroupItem value="group" id="group" />
                    <Label htmlFor="group" className="flex items-center gap-2 cursor-pointer flex-1">
                      <img src="/assets/generated/group-offer-icon-transparent.dim_48x48.png" alt="Group" className="h-6 w-6" />
                      <div>
                        <p className="font-medium">Group Offer</p>
                        <p className="text-xs text-muted-foreground">Visible to all lenders</p>
                      </div>
                    </Label>
                  </div>
                  <div className="flex items-center space-x-2 p-3 rounded-lg border hover:bg-accent/50 transition-colors">
                    <RadioGroupItem value="private" id="private" />
                    <Label htmlFor="private" className="flex items-center gap-2 cursor-pointer flex-1">
                      <img src="/assets/generated/private-offer-icon-transparent.dim_48x48.png" alt="Private" className="h-6 w-6" />
                      <div>
                        <p className="font-medium">Private Offer</p>
                        <p className="text-xs text-muted-foreground">Send to specific lenders</p>
                      </div>
                    </Label>
                  </div>
                </RadioGroup>
              </div>

              {offerType === 'private' && (
                <div className="space-y-2">
                  <Label>Select Recipients</Label>
                  <SimpleRecipientSelector
                    selectedRecipients={selectedRecipients}
                    onRecipientsChange={setSelectedRecipients}
                  />
                </div>
              )}

              <div className="space-y-2">
                <Label htmlFor="loanType">Loan Type</Label>
                <Select value={loanType} onValueChange={setLoanType}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select loan type" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="business">Business Loan</SelectItem>
                    <SelectItem value="mortgage">Mortgage Loan</SelectItem>
                    <SelectItem value="startup">Startup Loan</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {showRewardOptions && (
                <div className="space-y-2">
                  <Label className="flex items-center gap-2">
                    <img src="/assets/generated/reward-assets-icon-transparent.dim_48x48.png" alt="Rewards" className="h-5 w-5" />
                    Reward Type
                  </Label>
                  <RadioGroup value={rewardType} onValueChange={setRewardType}>
                    <div className="flex items-center space-x-2 p-2 rounded-lg border hover:bg-accent/50 transition-colors">
                      <RadioGroupItem value="interestOnly" id="interestOnly" />
                      <Label htmlFor="interestOnly" className="cursor-pointer flex-1">
                        <p className="font-medium">Interest Only</p>
                        <p className="text-xs text-muted-foreground">Standard interest-based returns</p>
                      </Label>
                    </div>
                    <div className="flex items-center space-x-2 p-2 rounded-lg border hover:bg-accent/50 transition-colors">
                      <RadioGroupItem value="assets" id="assets" />
                      <Label htmlFor="assets" className="cursor-pointer flex-1">
                        <p className="font-medium">Assets</p>
                        <p className="text-xs text-muted-foreground">Reward with shares, tokens, or other assets</p>
                      </Label>
                    </div>
                    <div className="flex items-center space-x-2 p-2 rounded-lg border hover:bg-accent/50 transition-colors">
                      <RadioGroupItem value="both" id="both" />
                      <Label htmlFor="both" className="cursor-pointer flex-1">
                        <p className="font-medium">Both</p>
                        <p className="text-xs text-muted-foreground">Combine interest and asset rewards</p>
                      </Label>
                    </div>
                  </RadioGroup>
                </div>
              )}

              {showRewardOptions && (rewardType === 'assets' || rewardType === 'both') && (
                <div className="space-y-2">
                  <Label htmlFor="rewardAssets">Reward Assets</Label>
                  <Textarea
                    id="rewardAssets"
                    placeholder="Describe the assets (shares, tokens, returns on primary asset, etc.)"
                    value={rewardAssets}
                    onChange={(e) => setRewardAssets(e.target.value)}
                    rows={3}
                  />
                </div>
              )}

              <div className="space-y-2">
                <Label htmlFor="amount">Loan Amount ($)</Label>
                <Input
                  id="amount"
                  type="number"
                  placeholder="Enter amount"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  min="1"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="interestRate">
                  Interest Rate (%)
                  {isInterestDisabled && (
                    <span className="text-xs text-muted-foreground ml-2">(Disabled for asset-only rewards)</span>
                  )}
                </Label>
                <Input
                  id="interestRate"
                  type="number"
                  placeholder={isInterestDisabled ? "N/A" : "Enter interest rate"}
                  value={interestRate}
                  onChange={(e) => setInterestRate(e.target.value)}
                  min="0"
                  step="0.1"
                  disabled={isInterestDisabled}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="duration">
                  Duration (min: 24 hours, max: 20 years)
                </Label>
                <div className="flex gap-2">
                  <Input
                    id="duration"
                    type="number"
                    placeholder="Enter duration"
                    value={durationValue}
                    onChange={(e) => setDurationValue(e.target.value)}
                    min="1"
                    step="0.1"
                    className={durationError ? 'border-destructive' : ''}
                  />
                  <Select value={durationUnit} onValueChange={(val) => setDurationUnit(val as any)}>
                    <SelectTrigger className="w-[120px]">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="hours">Hours</SelectItem>
                      <SelectItem value="days">Days</SelectItem>
                      <SelectItem value="months">Months</SelectItem>
                      <SelectItem value="years">Years</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                {durationError && (
                  <p className="text-xs text-destructive">{durationError}</p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="disbursement">Disbursement Method</Label>
                <Select value={disbursementMethod} onValueChange={setDisbursementMethod}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select method" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="full">Full Disbursement</SelectItem>
                    <SelectItem value="staged">Staged Disbursement</SelectItem>
                    <SelectItem value="groupVoting">Group Voting</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <Button 
                type="submit" 
                className="w-full" 
                disabled={createLoan.isPending || createPrivateOffer.isPending || createReward.isPending || !!durationError}
              >
                {createLoan.isPending || createPrivateOffer.isPending || createReward.isPending 
                  ? 'Creating...' 
                  : 'Create Loan Request'}
              </Button>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardHeader>
            <div className="flex items-center gap-3">
              <img src="/assets/generated/business-loan-icon-transparent.dim_64x64.png" alt="Business" className="h-12 w-12" />
              <div>
                <CardTitle>Business Loans</CardTitle>
                <CardDescription>Fund your business growth</CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Interest Rate</span>
                <span className="font-medium">5-12%</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Duration</span>
                <span className="font-medium">24h - 20 years</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Available</span>
                <span className="font-medium">
                  {allLoans.filter(l => l.config.loanType === LoanType.business).length} loans
                </span>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div className="flex items-center gap-3">
              <img src="/assets/generated/mortgage-loan-icon-transparent.dim_64x64.png" alt="Mortgage" className="h-12 w-12" />
              <div>
                <CardTitle>Mortgage Loans</CardTitle>
                <CardDescription>Finance your property</CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Interest Rate</span>
                <span className="font-medium">3-8%</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Duration</span>
                <span className="font-medium">24h - 20 years</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Available</span>
                <span className="font-medium">
                  {allLoans.filter(l => l.config.loanType === LoanType.mortgage).length} loans
                </span>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div className="flex items-center gap-3">
              <img src="/assets/generated/startup-loan-icon-transparent.dim_64x64.png" alt="Startup" className="h-12 w-12" />
              <div>
                <CardTitle>Startup Loans</CardTitle>
                <CardDescription>Launch your venture</CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Interest Rate</span>
                <span className="font-medium">8-15%</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Duration</span>
                <span className="font-medium">24h - 20 years</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Available</span>
                <span className="font-medium">
                  {allLoans.filter(l => l.config.loanType === LoanType.startup).length} loans
                </span>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Active Loan Requests</CardTitle>
          <CardDescription>Browse available lending opportunities and participate in discussions</CardDescription>
        </CardHeader>
        <CardContent>
          {loansLoading ? (
            <div className="text-center py-12 text-muted-foreground">
              <p>Loading loans...</p>
            </div>
          ) : allLoans.length === 0 ? (
            <div className="text-center py-12 text-muted-foreground">
              <p>No active loan requests at the moment</p>
              <p className="text-sm mt-2">Check back later or create your own loan request</p>
            </div>
          ) : (
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {allLoans.map((loan) => (
                <Card 
                  key={loan.id.toString()} 
                  className="hover:shadow-lg transition-all cursor-pointer border-2 hover:border-primary/50"
                  onClick={() => handleOpenDiscussion(loan.id)}
                >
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
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <div className="space-y-2">
                      <div className="flex justify-between text-sm">
                        <span className="text-muted-foreground">Amount</span>
                        <span className="font-bold text-primary">
                          ${Number(loan.config.amount).toLocaleString()}
                        </span>
                      </div>
                      <div className="flex justify-between text-sm">
                        <span className="text-muted-foreground">Interest Rate</span>
                        <span className="font-medium">{Number(loan.config.interestRate)}%</span>
                      </div>
                      <div className="flex justify-between text-sm">
                        <span className="text-muted-foreground">Duration</span>
                        <span className="font-medium">{formatDuration(loan.config.duration)}</span>
                      </div>
                    </div>
                    <div className="flex items-center justify-between pt-2 border-t">
                      <Badge variant="secondary" className="text-xs">
                        {getDisbursementLabel(loan.config.disbursementMethod)}
                      </Badge>
                      <Button 
                        size="sm" 
                        variant="ghost"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleOpenDiscussion(loan.id);
                        }}
                      >
                        <MessageSquare className="h-4 w-4 mr-1" />
                        Discuss
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {selectedLoanId !== null && (
        <LoanDiscussion
          loanId={selectedLoanId}
          open={discussionOpen}
          onOpenChange={setDiscussionOpen}
        />
      )}
    </div>
  );
}
