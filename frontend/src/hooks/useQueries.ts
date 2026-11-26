import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useActor } from './useActor';
import { useAuth } from './useAuth';
import type {
  UserProfile,
  LoanConfig,
  Message,
  Vote,
  Transaction,
  StakingPosition,
  Notification,
  UserApprovalInfo,
  ApprovalStatus,
  Currency,
  Bid,
  RewardType,
  LoanType,
  WalletHolding,
  AppUsageStats,
  PaymentGateway,
  PaymentGatewaySettings,
  GatewayStatus,
  BlockchainAddress,
  WithdrawalAddress,
  BackendStatus,
} from '../backend';
import { UserRole } from '../backend';
import { toast } from 'sonner';

// Define BidStatus locally since it's not exported from backend
export type BidStatus = { __kind__: 'pending' } | { __kind__: 'accepted' } | { __kind__: 'rejected' };

// Backend Status Query - No authentication required
export function useGetBackendStatus() {
  const { actor } = useActor();

  return useQuery<BackendStatus>({
    queryKey: ['backendStatus'],
    queryFn: async () => {
      if (!actor) throw new Error('Actor not available');
      return actor.getBackendStatus();
    },
    enabled: !!actor,
    retry: 3,
    retryDelay: 1000,
    refetchInterval: false,
    staleTime: Infinity,
  });
}

// Email-based User Profile Queries
export function useGetUserProfileByEmail(email: string) {
  const { actor, isFetching: actorFetching } = useActor();

  const query = useQuery<UserProfile | null>({
    queryKey: ['userProfile', email],
    queryFn: async () => {
      if (!actor || !email) return null;
      return actor.getUserProfileByEmail(email);
    },
    enabled: !!actor && !actorFetching && !!email,
    retry: false,
  });

  return {
    ...query,
    isLoading: actorFetching || query.isLoading,
    isFetched: !!actor && query.isFetched,
  };
}

export function useUpdateUserProfile() {
  const { actor } = useActor();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ email, profile }: { email: string; profile: UserProfile }) => {
      if (!actor) throw new Error('Actor not available');
      await actor.updateUserProfile(email, profile);
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['userProfile', variables.email] });
      queryClient.invalidateQueries({ queryKey: ['allUserProfiles'] });
      toast.success('Profile updated successfully');
    },
    onError: (error: Error) => {
      toast.error(`Failed to update profile: ${error.message}`);
    },
  });
}

// Email-based Approval Queries
export function useIsUserApproved() {
  const { actor, isFetching } = useActor();

  return useQuery<boolean>({
    queryKey: ['isApproved'],
    queryFn: async () => {
      if (!actor) return false;
      return actor.isCallerApproved();
    },
    enabled: !!actor && !isFetching,
  });
}

export function useRequestApproval() {
  const { actor } = useActor();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async () => {
      if (!actor) throw new Error('Actor not available');
      await actor.requestApproval();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['isApproved'] });
      queryClient.invalidateQueries({ queryKey: ['approvals'] });
    },
    onError: (error: Error) => {
      toast.error(`Failed to request approval: ${error.message}`);
    },
  });
}

export function useIsUserAdmin() {
  const { actor, isFetching } = useActor();

  return useQuery<boolean>({
    queryKey: ['isAdmin'],
    queryFn: async () => {
      if (!actor) return false;
      return actor.isCallerAdmin();
    },
    enabled: !!actor && !isFetching,
  });
}

export function useIsPreApprovedAdmin(email: string) {
  const { actor, isFetching } = useActor();

  return useQuery<boolean>({
    queryKey: ['isPreApprovedAdmin', email],
    queryFn: async () => {
      if (!actor || !email) return false;
      return actor.isPreApprovedAdmin(email);
    },
    enabled: !!actor && !isFetching && !!email,
  });
}

export function useGetAllUserProfiles() {
  const { actor, isFetching } = useActor();

  return useQuery<UserProfile[]>({
    queryKey: ['allUserProfiles'],
    queryFn: async () => {
      if (!actor) return [];
      return actor.getAllUserProfiles();
    },
    enabled: !!actor && !isFetching,
  });
}

// Approval Queries
export function useListApprovals() {
  const { actor, isFetching } = useActor();

  return useQuery<UserApprovalInfo[]>({
    queryKey: ['approvals'],
    queryFn: async () => {
      if (!actor) return [];
      return actor.listApprovals();
    },
    enabled: !!actor && !isFetching,
  });
}

// Loan Queries
export function useCreateLoanConfig() {
  const { actor } = useActor();
  const { user } = useAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (config: Omit<LoanConfig, 'creator'>) => {
      if (!actor) throw new Error('Actor not available');
      if (!user?.email) throw new Error('User email not available');
      const fullConfig: LoanConfig = { ...config, creator: user.email };
      return actor.createLoanConfig(fullConfig);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['loans'] });
      queryClient.invalidateQueries({ queryKey: ['allLoans'] });
      toast.success('Loan created successfully');
    },
    onError: (error: Error) => {
      toast.error(`Failed to create loan: ${error.message}`);
    },
  });
}

export function useGetLoanConfig(loanId: bigint | null) {
  const { actor, isFetching } = useActor();

  return useQuery<LoanConfig | null>({
    queryKey: ['loan', loanId?.toString()],
    queryFn: async () => {
      if (!actor || loanId === null) return null;
      return actor.getLoanConfig(loanId);
    },
    enabled: !!actor && !isFetching && loanId !== null,
  });
}

export function useGetAllLoans() {
  const { actor, isFetching } = useActor();

  return useQuery<Array<{ id: bigint; config: LoanConfig }>>({
    queryKey: ['allLoans'],
    queryFn: async () => {
      if (!actor) return [];
      
      const loans: Array<{ id: bigint; config: LoanConfig }> = [];
      
      for (let i = 1; i <= 100; i++) {
        try {
          const config = await actor.getLoanConfig(BigInt(i));
          if (config) {
            loans.push({ id: BigInt(i), config });
          }
        } catch (error) {
          break;
        }
      }
      
      return loans;
    },
    enabled: !!actor && !isFetching,
  });
}

// Message Queries
export function useGetMessages(loanId: bigint | null) {
  const { actor, isFetching } = useActor();

  return useQuery<Message[]>({
    queryKey: ['messages', loanId?.toString()],
    queryFn: async () => {
      if (!actor || loanId === null) return [];
      return actor.getMessages(loanId);
    },
    enabled: !!actor && !isFetching && loanId !== null,
  });
}

export function usePostMessage() {
  const { actor } = useActor();
  const { user } = useAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ loanId, content }: { loanId: bigint; content: string }) => {
      if (!actor) throw new Error('Actor not available');
      if (!user?.email) throw new Error('User email not available');
      await actor.postMessage(loanId, user.email, content);
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['messages', variables.loanId.toString()] });
      toast.success('Message posted');
    },
    onError: (error: Error) => {
      toast.error(`Failed to post message: ${error.message}`);
    },
  });
}

// Vote Queries
export function useGetVotes(loanId: bigint | null) {
  const { actor, isFetching } = useActor();

  return useQuery<Vote[]>({
    queryKey: ['votes', loanId?.toString()],
    queryFn: async () => {
      if (!actor || loanId === null) return [];
      return actor.getVotes(loanId);
    },
    enabled: !!actor && !isFetching && loanId !== null,
  });
}

export function useCastVote() {
  const { actor } = useActor();
  const { user } = useAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ loanId, approve }: { loanId: bigint; approve: boolean }) => {
      if (!actor) throw new Error('Actor not available');
      if (!user?.email) throw new Error('User email not available');
      await actor.castVote(loanId, user.email, approve);
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['votes', variables.loanId.toString()] });
      toast.success('Vote cast successfully');
    },
    onError: (error: Error) => {
      toast.error(`Failed to cast vote: ${error.message}`);
    },
  });
}

// Transaction Queries
export function useGetTransactions(email: string) {
  const { actor, isFetching } = useActor();

  return useQuery<Transaction[]>({
    queryKey: ['transactions', email],
    queryFn: async () => {
      if (!actor || !email) return [];
      return actor.getTransactions(email);
    },
    enabled: !!actor && !isFetching && !!email,
  });
}

export function useGetTransactionLedger() {
  const { actor, isFetching } = useActor();

  return useQuery<Transaction[]>({
    queryKey: ['transactionLedger'],
    queryFn: async () => {
      if (!actor) return [];
      return actor.getTransactionLedger();
    },
    enabled: !!actor && !isFetching,
  });
}

// Staking Queries
export function useGetStakingPositions(email: string) {
  const { actor, isFetching } = useActor();

  return useQuery<StakingPosition[]>({
    queryKey: ['stakingPositions', email],
    queryFn: async () => {
      if (!actor || !email) return [];
      return actor.getStakingPositions(email);
    },
    enabled: !!actor && !isFetching && !!email,
  });
}

export function useFetchCryptoPrices() {
  const { actor } = useActor();

  return useMutation({
    mutationFn: async () => {
      if (!actor) throw new Error('Actor not available');
      return actor.fetchCryptoPrices();
    },
    onError: (error: Error) => {
      toast.error(`Failed to fetch crypto prices: ${error.message}`);
    },
  });
}

export function useFetchFiatRates() {
  const { actor } = useActor();

  return useMutation({
    mutationFn: async () => {
      if (!actor) throw new Error('Actor not available');
      return actor.fetchFiatRates();
    },
    onError: (error: Error) => {
      toast.error(`Failed to fetch fiat rates: ${error.message}`);
    },
  });
}

// Notification Queries
export function useGetNotifications(email: string) {
  const { actor, isFetching } = useActor();

  return useQuery<Notification[]>({
    queryKey: ['notifications', email],
    queryFn: async () => {
      if (!actor || !email) return [];
      return actor.getNotifications(email);
    },
    enabled: !!actor && !isFetching && !!email,
  });
}

// Bidding Queries
export function useGetBids(loanId: bigint | null) {
  const { actor, isFetching } = useActor();

  return useQuery<Bid[]>({
    queryKey: ['bids', loanId?.toString()],
    queryFn: async () => {
      if (!actor || loanId === null) return [];
      return actor.getBids(loanId);
    },
    enabled: !!actor && !isFetching && loanId !== null,
  });
}

export function usePlaceBid() {
  const { actor } = useActor();
  const { user } = useAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ loanId, amount }: { loanId: bigint; amount: bigint }) => {
      if (!actor) throw new Error('Actor not available');
      if (!user?.email) throw new Error('User email not available');
      await actor.placeBid(user.email, loanId, amount);
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['bids', variables.loanId.toString()] });
      toast.success('Bid placed successfully');
    },
    onError: (error: Error) => {
      toast.error(`Failed to place bid: ${error.message}`);
    },
  });
}

export function useUpdateBidStatus() {
  const { actor } = useActor();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ loanId, bidder, status }: { loanId: bigint; bidder: string; status: BidStatus }) => {
      if (!actor) throw new Error('Actor not available');
      await actor.updateBidStatus(loanId, bidder, status);
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['bids', variables.loanId.toString()] });
      toast.success('Bid status updated');
    },
    onError: (error: Error) => {
      toast.error(`Failed to update bid status: ${error.message}`);
    },
  });
}

// Wallet Holdings Queries
export function useGetWalletHoldings(email: string) {
  const { actor, isFetching } = useActor();

  return useQuery<WalletHolding[]>({
    queryKey: ['walletHoldings', email],
    queryFn: async () => {
      if (!actor || !email) return [];
      return actor.getWalletHoldings(email);
    },
    enabled: !!actor && !isFetching && !!email,
  });
}

export function useDeposit() {
  const { actor } = useActor();
  const { user } = useAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ currency, amount, paymentGateway }: { currency: Currency; amount: bigint; paymentGateway?: PaymentGateway | null }) => {
      if (!actor) throw new Error('Actor not available');
      if (!user?.email) throw new Error('User email not available');
      await actor.deposit(user.email, currency, amount, paymentGateway || null);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['walletHoldings'] });
      queryClient.invalidateQueries({ queryKey: ['transactions'] });
      queryClient.invalidateQueries({ queryKey: ['transactionLedger'] });
      toast.success('Deposit successful');
    },
    onError: (error: Error) => {
      toast.error(`Failed to deposit: ${error.message}`);
    },
  });
}

export function useWithdraw() {
  const { actor } = useActor();
  const { user } = useAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ currency, amount, paymentGateway }: { currency: Currency; amount: bigint; paymentGateway?: PaymentGateway | null }) => {
      if (!actor) throw new Error('Actor not available');
      if (!user?.email) throw new Error('User email not available');
      await actor.withdraw(user.email, currency, amount, paymentGateway || null);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['walletHoldings'] });
      queryClient.invalidateQueries({ queryKey: ['transactions'] });
      queryClient.invalidateQueries({ queryKey: ['transactionLedger'] });
      toast.success('Withdrawal successful');
    },
    onError: (error: Error) => {
      toast.error(`Failed to withdraw: ${error.message}`);
    },
  });
}

// Staking with Wallet Integration
export function useStake() {
  const { actor } = useActor();
  const { user } = useAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ currency, amount, platform, apy }: { 
      currency: Currency; 
      amount: bigint; 
      platform: string; 
      apy: bigint 
    }) => {
      if (!actor) throw new Error('Actor not available');
      if (!user?.email) throw new Error('User email not available');
      await actor.stake(user.email, currency, amount, platform, apy);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['stakingPositions'] });
      queryClient.invalidateQueries({ queryKey: ['walletHoldings'] });
      toast.success('Staking successful');
    },
    onError: (error: Error) => {
      toast.error(`Failed to stake: ${error.message}`);
    },
  });
}

export function useUnstake() {
  const { actor } = useActor();
  const { user } = useAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ positionIndex }: { positionIndex: bigint }) => {
      if (!actor) throw new Error('Actor not available');
      if (!user?.email) throw new Error('User email not available');
      await actor.unstake(user.email, positionIndex);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['stakingPositions'] });
      queryClient.invalidateQueries({ queryKey: ['walletHoldings'] });
      toast.success('Unstaking successful');
    },
    onError: (error: Error) => {
      toast.error(`Failed to unstake: ${error.message}`);
    },
  });
}

// App Usage Statistics Queries
export function useGetAppUsageStats() {
  const { actor, isFetching } = useActor();

  return useQuery<AppUsageStats | null>({
    queryKey: ['appUsageStats'],
    queryFn: async () => {
      if (!actor) return null;
      return actor.getAppUsageStats();
    },
    enabled: !!actor && !isFetching,
    refetchInterval: 30000,
  });
}

export function useUpdateAppUsageStats() {
  const { actor } = useActor();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async () => {
      if (!actor) throw new Error('Actor not available');
      await actor.updateAppUsageStats();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['appUsageStats'] });
      toast.success('Statistics updated');
    },
    onError: (error: Error) => {
      toast.error(`Failed to update statistics: ${error.message}`);
    },
  });
}

export function useUpdateOnlineStatus() {
  const { actor } = useActor();
  const { user } = useAuth();

  return useMutation({
    mutationFn: async () => {
      if (!actor) throw new Error('Actor not available');
      if (!user?.email) throw new Error('User email not available');
      await actor.updateOnlineStatus(user.email);
    },
  });
}

// Payment Gateway Settings Queries
export function useGetPaymentGatewaySettings() {
  const { actor, isFetching } = useActor();

  return useQuery<PaymentGatewaySettings | null>({
    queryKey: ['paymentGatewaySettings'],
    queryFn: async () => {
      if (!actor) return null;
      return actor.getPaymentGatewaySettings();
    },
    enabled: !!actor && !isFetching,
  });
}

export function useUpdatePaymentGatewaySettings() {
  const { actor } = useActor();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (settings: PaymentGatewaySettings) => {
      if (!actor) throw new Error('Actor not available');
      await actor.updatePaymentGatewaySettings(settings);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['paymentGatewaySettings'] });
      toast.success('Payment gateway settings updated successfully');
    },
    onError: (error: Error) => {
      toast.error(`Failed to update payment gateway settings: ${error.message}`);
    },
  });
}

export function useUpdateGatewayStatus() {
  const { actor } = useActor();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ gateway, status }: { gateway: PaymentGateway; status: GatewayStatus }) => {
      if (!actor) throw new Error('Actor not available');
      await actor.updateGatewayStatus(gateway, status);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['paymentGatewaySettings'] });
      toast.success('Gateway status updated successfully');
    },
    onError: (error: Error) => {
      toast.error(`Failed to update gateway status: ${error.message}`);
    },
  });
}

// Blockchain Address Management Queries
export function useGetBlockchainAddresses(email: string) {
  const { actor, isFetching } = useActor();

  return useQuery<BlockchainAddress[]>({
    queryKey: ['blockchainAddresses', email],
    queryFn: async () => {
      if (!actor || !email) return [];
      return actor.getBlockchainAddresses(email);
    },
    enabled: !!actor && !isFetching && !!email,
  });
}

export function useAddBlockchainAddress() {
  const { actor } = useActor();
  const { user } = useAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ currency, address }: { currency: Currency; address: string }) => {
      if (!actor) throw new Error('Actor not available');
      if (!user?.email) throw new Error('User email not available');
      await actor.addBlockchainAddress(user.email, currency, address);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['blockchainAddresses'] });
      toast.success('Blockchain address added successfully');
    },
    onError: (error: Error) => {
      toast.error(`Failed to add blockchain address: ${error.message}`);
    },
  });
}

// Withdrawal Address Management Queries
export function useGetWithdrawalAddresses(email: string) {
  const { actor, isFetching } = useActor();

  return useQuery<WithdrawalAddress[]>({
    queryKey: ['withdrawalAddresses', email],
    queryFn: async () => {
      if (!actor || !email) return [];
      return actor.getWithdrawalAddresses(email);
    },
    enabled: !!actor && !isFetching && !!email,
  });
}

export function useAddWithdrawalAddress() {
  const { actor } = useActor();
  const { user } = useAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ currency, address }: { currency: Currency; address: string }) => {
      if (!actor) throw new Error('Actor not available');
      if (!user?.email) throw new Error('User email not available');
      await actor.addWithdrawalAddress(user.email, currency, address);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['withdrawalAddresses'] });
      toast.success('Withdrawal address saved successfully');
    },
    onError: (error: Error) => {
      toast.error(`Failed to save withdrawal address: ${error.message}`);
    },
  });
}

// Reward Config
export function useCreateRewardConfig() {
  const { actor } = useActor();
  const { user } = useAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ rewardType, assets, interestRate, loanType }: { 
      rewardType: RewardType; 
      assets: string | null; 
      interestRate: bigint | null;
      loanType: LoanType;
    }) => {
      if (!actor) throw new Error('Actor not available');
      if (!user?.email) throw new Error('User email not available');
      return actor.createRewardConfig(rewardType, assets, interestRate, loanType, user.email);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['rewardConfigs'] });
      toast.success('Reward configuration created');
    },
    onError: (error: Error) => {
      toast.error(`Failed to create reward config: ${error.message}`);
    },
  });
}

// Private Loan Offers
export function useCreatePrivateLoanOffer() {
  const { actor } = useActor();
  const { user } = useAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ loanId, recipients, offerDetails }: { 
      loanId: bigint; 
      recipients: string[]; 
      offerDetails: LoanConfig 
    }) => {
      if (!actor) throw new Error('Actor not available');
      if (!user?.email) throw new Error('User email not available');
      return actor.createPrivateLoanOffer(loanId, user.email, recipients, offerDetails);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['privateOffers'] });
      toast.success('Private offer sent successfully');
    },
    onError: (error: Error) => {
      toast.error(`Failed to send private offer: ${error.message}`);
    },
  });
}
