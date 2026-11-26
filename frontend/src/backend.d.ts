import type { Principal } from "@icp-sdk/core/principal";
export interface Some<T> {
    __kind__: "Some";
    value: T;
}
export interface None {
    __kind__: "None";
}
export type Option<T> = Some<T> | None;
export interface TransformationOutput {
    status: bigint;
    body: Uint8Array;
    headers: Array<http_header>;
}
export type Time = bigint;
export interface Bid {
    status: BidStatus;
    loanId: bigint;
    timestamp: Time;
    amount: bigint;
    bidder: string;
}
export interface WithdrawalAddress {
    userId: string;
    currency: Currency;
    address: string;
    timestamp: Time;
}
export interface PrivateLoanOffer {
    status: OfferStatus;
    loanId: bigint;
    sender: string;
    recipients: Array<string>;
    offerDetails: LoanConfig;
    timestamp: Time;
}
export interface PaymentGatewaySettings {
    stripe?: GatewayConfig;
    adyen?: GatewayConfig;
    paypal?: GatewayConfig;
}
export interface AppUsageStats {
    lastUpdated: Time;
    dailyRegistrations: bigint;
    weeklyRegistrations: bigint;
    onlineUsers: bigint;
    totalUsers: bigint;
    totalWithdrawals: bigint;
    totalDeposits: bigint;
}
export interface Transaction {
    transactionType: TransactionType;
    valueInDefaultCurrency: bigint;
    custodyType?: CustodyType;
    user: string;
    paymentGateway?: PaymentGateway;
    custodyProvider?: CustodyProvider;
    currency: Currency;
    timestamp: Time;
    amount: bigint;
}
export interface TransformationInput {
    context: Uint8Array;
    response: http_request_result;
}
export type StripeSessionStatus = {
    __kind__: "completed";
    completed: {
        userPrincipal?: string;
        response: string;
    };
} | {
    __kind__: "failed";
    failed: {
        error: string;
    };
};
export interface StripeConfiguration {
    allowedCountries: Array<string>;
    secretKey: string;
}
export interface Vote {
    voter: string;
    approve: boolean;
}
export interface LoanHistory {
    status: LoanStatus;
    loanId: bigint;
    amount: bigint;
}
export interface BackendStatus {
    authServiceReady: boolean;
    databaseConnected: boolean;
    timestamp: Time;
    ready: boolean;
}
export interface WalletHolding {
    balance: bigint;
    currency: Currency;
}
export interface http_header {
    value: string;
    name: string;
}
export interface http_request_result {
    status: bigint;
    body: Uint8Array;
    headers: Array<http_header>;
}
export interface StakingPosition {
    apy: bigint;
    startTime: Time;
    user: string;
    platform: string;
    amount: bigint;
}
export interface UserApprovalInfo {
    status: ApprovalStatus;
    principal: Principal;
}
export interface RewardConfig {
    creator: string;
    assets?: string;
    loanType: LoanType;
    interestRate?: bigint;
    rewardType: RewardType;
}
export interface ShoppingItem {
    productName: string;
    currency: string;
    quantity: bigint;
    priceInCents: bigint;
    productDescription: string;
}
export interface Notification {
    read: boolean;
    user: string;
    message: string;
    timestamp: Time;
}
export interface GatewayConfig {
    status: GatewayStatus;
    lastUpdated: Time;
    credentials: string;
    settings: string;
}
export interface Message {
    content: string;
    sender: string;
    timestamp: Time;
}
export interface LoanConfig {
    creator: string;
    duration: bigint;
    repaymentSchedule: bigint;
    loanType: LoanType;
    interestRate: bigint;
    disbursementMethod: DisbursementMethod;
    amount: bigint;
}
export interface BlockchainAddress {
    userId: string;
    currency: Currency;
    address: string;
    timestamp: Time;
}
export interface UserProfile {
    name: string;
    role: UserRole;
    email: string;
    isVerified: boolean;
    financialHistory: Array<LoanHistory>;
    defaultCurrency: Currency;
    profileType: ProfileType;
}
export enum ApprovalStatus {
    pending = "pending",
    approved = "approved",
    rejected = "rejected"
}
export enum Currency {
    aud = "aud",
    bnb = "bnb",
    btc = "btc",
    cad = "cad",
    chf = "chf",
    cny = "cny",
    eth = "eth",
    eur = "eur",
    gbp = "gbp",
    icp = "icp",
    inr = "inr",
    jpy = "jpy",
    usd = "usd",
    zar = "zar",
    usdc = "usdc",
    usdt = "usdt",
    bankTransfer = "bankTransfer"
}
export enum CustodyProvider {
    bitcoinSuisse = "bitcoinSuisse",
    trezor = "trezor",
    gemini = "gemini",
    fireblocks = "fireblocks",
    bakkt = "bakkt",
    bitgo = "bitgo"
}
export enum CustodyType {
    coldWallet = "coldWallet",
    hotWallet = "hotWallet"
}
export enum DisbursementMethod {
    staged = "staged",
    full = "full",
    groupVoting = "groupVoting"
}
export enum GatewayStatus {
    active = "active",
    inactive = "inactive",
    error = "error"
}
export enum LoanStatus {
    repaid = "repaid",
    active = "active",
    defaulted = "defaulted"
}
export enum LoanType {
    mortgage = "mortgage",
    startup = "startup",
    business = "business"
}
export enum OfferStatus {
    pending = "pending",
    rejected = "rejected",
    accepted = "accepted"
}
export enum PaymentGateway {
    stripe = "stripe",
    adyen = "adyen",
    paypal = "paypal"
}
export enum ProfileType {
    repo = "repo",
    auctioneer = "auctioneer",
    borrower = "borrower",
    lender = "lender"
}
export enum RewardType {
    both = "both",
    assets = "assets",
    interestOnly = "interestOnly"
}
export enum TransactionType {
    deposit = "deposit",
    repayment = "repayment",
    withdrawal = "withdrawal",
    disbursement = "disbursement"
}
export enum UserRole {
    admin = "admin",
    user = "user",
    guest = "guest"
}
export interface backendInterface {
    addBlockchainAddress(email: string, currency: Currency, address: string): Promise<void>;
    addStakingPosition(email: string, position: StakingPosition): Promise<void>;
    addWithdrawalAddress(email: string, currency: Currency, address: string): Promise<void>;
    assignAdminRole(email: string): Promise<void>;
    assignCallerUserRole(user: Principal, role: UserRole): Promise<void>;
    castVote(loanId: bigint, voter: string, approve: boolean): Promise<void>;
    createCheckoutSession(items: Array<ShoppingItem>, successUrl: string, cancelUrl: string): Promise<string>;
    createLoanConfig(config: LoanConfig): Promise<bigint>;
    createPrivateLoanOffer(loanId: bigint, sender: string, recipients: Array<string>, offerDetails: LoanConfig): Promise<bigint>;
    createRewardConfig(rewardType: RewardType, assets: string | null, interestRate: bigint | null, loanType: LoanType, creator: string): Promise<bigint>;
    deposit(email: string, currency: Currency, amount: bigint, paymentGateway: PaymentGateway | null): Promise<void>;
    fetchCryptoPrices(): Promise<string>;
    fetchFiatRates(): Promise<string>;
    fetchStakingRates(url: string): Promise<string>;
    getAllUserProfiles(): Promise<Array<UserProfile>>;
    getAppUsageStats(): Promise<AppUsageStats | null>;
    getBackendStatus(): Promise<BackendStatus>;
    getBids(loanId: bigint): Promise<Array<Bid>>;
    getBlockchainAddresses(email: string): Promise<Array<BlockchainAddress>>;
    getCallerUserProfile(): Promise<UserProfile | null>;
    getCallerUserRole(): Promise<UserRole>;
    getLoanConfig(loanId: bigint): Promise<LoanConfig | null>;
    getMessages(loanId: bigint): Promise<Array<Message>>;
    getNotifications(email: string): Promise<Array<Notification>>;
    getPaymentGatewaySettings(): Promise<PaymentGatewaySettings | null>;
    getPrivateLoanOffer(offerId: bigint): Promise<PrivateLoanOffer | null>;
    getReceivedPrivateOffers(email: string): Promise<Array<PrivateLoanOffer>>;
    getRewardConfig(rewardId: bigint): Promise<RewardConfig | null>;
    getStakingPositions(email: string): Promise<Array<StakingPosition>>;
    getStripeSessionStatus(sessionId: string): Promise<StripeSessionStatus>;
    getTransactionLedger(): Promise<Array<Transaction>>;
    getTransactions(email: string): Promise<Array<Transaction>>;
    getUserProfile(user: Principal): Promise<UserProfile | null>;
    getUserProfileByEmail(email: string): Promise<UserProfile | null>;
    getVotes(loanId: bigint): Promise<Array<Vote>>;
    getWalletHoldings(email: string): Promise<Array<WalletHolding>>;
    getWithdrawalAddresses(email: string): Promise<Array<WithdrawalAddress>>;
    initializeAccessControl(): Promise<void>;
    isCallerAdmin(): Promise<boolean>;
    isCallerApproved(): Promise<boolean>;
    isPreApprovedAdmin(email: string): Promise<boolean>;
    isStripeConfigured(): Promise<boolean>;
    listApprovals(): Promise<Array<UserApprovalInfo>>;
    loginAdmin(email: string, password: string): Promise<UserProfile>;
    loginUser(email: string, password: string): Promise<UserProfile>;
    placeBid(email: string, loanId: bigint, amount: bigint): Promise<void>;
    postMessage(loanId: bigint, sender: string, content: string): Promise<void>;
    preApproveAdmin(email: string): Promise<void>;
    registerUser(email: string, password: string, name: string, profileType: ProfileType): Promise<void>;
    requestApproval(): Promise<void>;
    saveCallerUserProfile(profile: UserProfile): Promise<void>;
    sendNotification(targetUser: string, message: string): Promise<void>;
    setApproval(user: Principal, status: ApprovalStatus): Promise<void>;
    setStripeConfiguration(config: StripeConfiguration): Promise<void>;
    stake(email: string, currency: Currency, amount: bigint, platform: string, apy: bigint): Promise<void>;
    transform(input: TransformationInput): Promise<TransformationOutput>;
    unstake(email: string, positionIndex: bigint): Promise<void>;
    updateAppUsageStats(): Promise<void>;
    updateBidStatus(loanId: bigint, bidder: string, status: BidStatus): Promise<void>;
    updateGatewayStatus(gateway: PaymentGateway, status: GatewayStatus): Promise<void>;
    updateOfferStatus(offerId: bigint, status: OfferStatus): Promise<void>;
    updateOnlineStatus(email: string): Promise<void>;
    updatePaymentGatewaySettings(settings: PaymentGatewaySettings): Promise<void>;
    updateUserProfile(email: string, profile: UserProfile): Promise<void>;
    verifyUser(email: string): Promise<void>;
    withdraw(email: string, currency: Currency, amount: bigint, paymentGateway: PaymentGateway | null): Promise<void>;
}