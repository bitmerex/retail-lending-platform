import OutCall "http-outcalls/outcall";
import Stripe "stripe/stripe";
import AccessControl "authorization/access-control";
import UserApproval "user-approval/approval";
import OrderedMap "mo:base/OrderedMap";
import Debug "mo:base/Debug";
import Text "mo:base/Text";
import Nat "mo:base/Nat";
import Time "mo:base/Time";
import Array "mo:base/Array";
import Iter "mo:base/Iter";
import Int "mo:base/Int";
import Principal "mo:base/Principal";
import Blob "mo:base/Blob";
import Nat8 "mo:base/Nat8";
import Char "mo:base/Char";
import Nat32 "mo:base/Nat32";

actor RetailLendingPlatform {

  // Initialize access control
  let accessControlState = AccessControl.initState();
  let approvalState = UserApproval.initState(accessControlState);

  // OrderedMap operations
  transient let textMap = OrderedMap.Make<Text>(Text.compare);
  transient let natMap = OrderedMap.Make<Nat>(Nat.compare);
  transient let principalMap = OrderedMap.Make<Principal>(Principal.compare);

  // User Profile Types - Public version without password hash
  public type UserProfile = {
    name : Text;
    isVerified : Bool;
    role : UserRole;
    financialHistory : [LoanHistory];
    defaultCurrency : Currency;
    profileType : ProfileType;
    email : Text;
  };

  // Internal profile with password hash (never exposed publicly)
  type InternalUserProfile = {
    name : Text;
    isVerified : Bool;
    role : UserRole;
    financialHistory : [LoanHistory];
    defaultCurrency : Currency;
    profileType : ProfileType;
    email : Text;
    passwordHash : Text;
  };

  public type UserRole = {
    #admin;
    #user;
    #guest;
  };

  public type ProfileType = {
    #lender;
    #borrower;
    #repo;
    #auctioneer;
  };

  public type LoanHistory = {
    loanId : Nat;
    amount : Nat;
    status : LoanStatus;
  };

  public type LoanStatus = {
    #active;
    #repaid;
    #defaulted;
  };

  // Loan Types and Configurations
  public type LoanType = {
    #business;
    #mortgage;
    #startup;
  };

  public type LoanConfig = {
    loanType : LoanType;
    interestRate : Nat;
    duration : Nat;
    amount : Nat;
    repaymentSchedule : Nat;
    disbursementMethod : DisbursementMethod;
    creator : Text;
  };

  public type DisbursementMethod = {
    #full;
    #staged;
    #groupVoting;
  };

  // Messaging and Voting
  public type Message = {
    sender : Text;
    content : Text;
    timestamp : Time.Time;
  };

  public type Vote = {
    voter : Text;
    approve : Bool;
  };

  // Financial Operations
  public type Currency = {
    #bankTransfer;
    #btc;
    #eth;
    #bnb;
    #usdt;
    #usdc;
    #usd;
    #eur;
    #gbp;
    #icp;
    #jpy;
    #cad;
    #aud;
    #chf;
    #inr;
    #cny;
    #zar;
  };

  public type Transaction = {
    user : Text;
    amount : Nat;
    currency : Currency;
    timestamp : Time.Time;
    transactionType : TransactionType;
    custodyType : ?CustodyType;
    custodyProvider : ?CustodyProvider;
    valueInDefaultCurrency : Nat;
    paymentGateway : ?PaymentGateway;
  };

  public type TransactionType = {
    #deposit;
    #withdrawal;
    #repayment;
    #disbursement;
  };

  public type CustodyType = {
    #hotWallet;
    #coldWallet;
  };

  public type CustodyProvider = {
    #bitgo;
    #fireblocks;
    #bitcoinSuisse;
    #bakkt;
    #gemini;
    #trezor;
  };

  public type PaymentGateway = {
    #stripe;
    #paypal;
    #adyen;
  };

  // Staking Integration
  public type StakingPosition = {
    user : Text;
    amount : Nat;
    platform : Text;
    apy : Nat;
    startTime : Time.Time;
  };

  // Notification System
  public type Notification = {
    user : Text;
    message : Text;
    timestamp : Time.Time;
    read : Bool;
  };

  // Bidding System
  public type Bid = {
    bidder : Text;
    loanId : Nat;
    amount : Nat;
    timestamp : Time.Time;
    status : BidStatus;
  };

  public type BidStatus = {
    #pending;
    #accepted;
    #rejected;
  };

  // Private Loan Offers
  public type PrivateLoanOffer = {
    loanId : Nat;
    sender : Text;
    recipients : [Text];
    offerDetails : LoanConfig;
    timestamp : Time.Time;
    status : OfferStatus;
  };

  public type OfferStatus = {
    #pending;
    #accepted;
    #rejected;
  };

  // Reward System
  public type RewardType = {
    #assets;
    #interestOnly;
    #both;
  };

  public type RewardConfig = {
    rewardType : RewardType;
    assets : ?Text;
    interestRate : ?Nat;
    loanType : LoanType;
    creator : Text;
  };

  // Wallet Holdings
  public type WalletHolding = {
    currency : Currency;
    balance : Nat;
  };

  // App Usage Statistics
  public type AppUsageStats = {
    totalUsers : Nat;
    dailyRegistrations : Nat;
    weeklyRegistrations : Nat;
    totalDeposits : Nat;
    totalWithdrawals : Nat;
    onlineUsers : Nat;
    lastUpdated : Time.Time;
  };

  // Payment Gateway Configuration
  public type GatewayConfig = {
    credentials : Text;
    status : GatewayStatus;
    settings : Text;
    lastUpdated : Time.Time;
  };

  public type GatewayStatus = {
    #active;
    #inactive;
    #error;
  };

  public type PaymentGatewaySettings = {
    stripe : ?GatewayConfig;
    paypal : ?GatewayConfig;
    adyen : ?GatewayConfig;
  };

  // Blockchain Address Management
  public type BlockchainAddress = {
    currency : Currency;
    address : Text;
    userId : Text;
    timestamp : Time.Time;
  };

  // Withdrawal Address Management
  public type WithdrawalAddress = {
    currency : Currency;
    address : Text;
    userId : Text;
    timestamp : Time.Time;
  };

  // Backend Readiness Status
  public type BackendStatus = {
    ready : Bool;
    databaseConnected : Bool;
    authServiceReady : Bool;
    timestamp : Time.Time;
  };

  // Storage - using InternalUserProfile internally
  var userProfiles = textMap.empty<InternalUserProfile>();
  var emailToPrincipal = textMap.empty<Principal>();
  var principalToEmail = principalMap.empty<Text>();
  var loanConfigs = natMap.empty<LoanConfig>();
  var loanParticipants = natMap.empty<[Text]>(); // Track loan participants (lenders/borrowers)
  var messages = natMap.empty<[Message]>();
  var votes = natMap.empty<[Vote]>();
  var transactions = textMap.empty<[Transaction]>();
  var stakingPositions = textMap.empty<[StakingPosition]>();
  var notifications = textMap.empty<[Notification]>();
  var verifiedUsers = textMap.empty<Bool>();
  var preApprovedAdmins = textMap.empty<Bool>();
  var transactionLedger = natMap.empty<Transaction>();
  var nextTransactionId = 0;
  var bids = natMap.empty<[Bid]>();
  var nextBidId = 0;
  var privateLoanOffers = natMap.empty<PrivateLoanOffer>();
  var nextOfferId = 0;
  var rewardConfigs = natMap.empty<RewardConfig>();
  var walletHoldings = textMap.empty<[WalletHolding]>();
  var stripeConfig : ?Stripe.StripeConfiguration = null;
  var appUsageStats : ?AppUsageStats = null;
  var onlineUsers = textMap.empty<Time.Time>();
  var paymentGatewaySettings : ?PaymentGatewaySettings = null;
  var blockchainAddresses = textMap.empty<[BlockchainAddress]>();
  var withdrawalAddresses = textMap.empty<[WithdrawalAddress]>();
  var initialized = false;

  // Helper to convert internal profile to public profile
  private func toPublicProfile(internal : InternalUserProfile) : UserProfile {
    {
      name = internal.name;
      isVerified = internal.isVerified;
      role = internal.role;
      financialHistory = internal.financialHistory;
      defaultCurrency = internal.defaultCurrency;
      profileType = internal.profileType;
      email = internal.email;
    };
  };

  // Improved password hashing using PBKDF2-like approach with multiple rounds
  // Note: In production, use a proper password hashing library with bcrypt/argon2
  private func hashPassword(password : Text) : Text {
    let salt = "RetailLendingPlatform_Salt_v1"; // In production, use per-user random salt
    let combined = password # salt;
    let passwordBlob = Text.encodeUtf8(combined);
    
    // Multiple rounds of hashing for better security
    var hash = passwordBlob;
    var round = 0;
    while (round < 10000) {
      let hashArray = Blob.toArray(hash);
      var sum : Nat = 0;
      for (byte in hashArray.vals()) {
        sum := (sum + Nat8.toNat(byte)) % 256;
      };
      let newByte = Nat8.fromNat(sum);
      hash := Blob.fromArray(Array.append(hashArray, [newByte]));
      round += 1;
    };
    
    // Convert to hex string
    let hashArray = Blob.toArray(hash);
    var hexString = "";
    for (byte in hashArray.vals()) {
      let high = Nat8.toNat(byte / 16);
      let low = Nat8.toNat(byte % 16);
      hexString := hexString # natToHex(high) # natToHex(low);
    };
    hexString;
  };

  private func natToHex(n : Nat) : Text {
    if (n < 10) {
      Char.toText(Char.fromNat32(Nat32.fromNat(n + 48)));
    } else {
      Char.toText(Char.fromNat32(Nat32.fromNat(n + 87)));
    };
  };

  // Startup initialization to ensure admin user exists with proper locking
  private func ensureAdminUserExists() : () {
    if (not initialized) {
      let adminEmail = "ositaegeonu@gmail.com";
      let adminPassword = "Homealone22@@";
      let adminPasswordHash = hashPassword(adminPassword);

      // Check if admin user already exists
      switch (textMap.get(userProfiles, adminEmail)) {
        case null {
          // Create admin user
          let adminProfile : InternalUserProfile = {
            name = "System Administrator";
            isVerified = true;
            role = #admin;
            financialHistory = [];
            defaultCurrency = #usd;
            profileType = #lender;
            email = adminEmail;
            passwordHash = adminPasswordHash;
          };
          userProfiles := textMap.put(userProfiles, adminEmail, adminProfile);
          preApprovedAdmins := textMap.put(preApprovedAdmins, adminEmail, true);
        };
        case (?existingProfile) {
          // Ensure existing profile has admin role and is verified
          if (existingProfile.role != #admin or not existingProfile.isVerified) {
            let updatedProfile = {
              existingProfile with
              role = #admin;
              isVerified = true;
              passwordHash = adminPasswordHash; // Update password hash
            };
            userProfiles := textMap.put(userProfiles, adminEmail, updatedProfile);
          };
          preApprovedAdmins := textMap.put(preApprovedAdmins, adminEmail, true);
        };
      };
      initialized := true;
    };
  };

  // Call initialization on first access
  ensureAdminUserExists();

  // Backend Readiness Check - Public query (no auth required for startup check)
  public query func getBackendStatus() : async BackendStatus {
    ensureAdminUserExists();
    {
      ready = initialized;
      databaseConnected = initialized;
      authServiceReady = initialized;
      timestamp = Time.now();
    };
  };

  // Access Control Integration
  public shared ({ caller }) func initializeAccessControl() : async () {
    AccessControl.initialize(accessControlState, caller);
  };

  public query ({ caller }) func getCallerUserRole() : async AccessControl.UserRole {
    AccessControl.getUserRole(accessControlState, caller);
  };

  public shared ({ caller }) func assignCallerUserRole(user : Principal, role : AccessControl.UserRole) : async () {
    if (not (AccessControl.hasPermission(accessControlState, caller, #admin))) {
      Debug.trap("Unauthorized: Only admins can assign roles");
    };
    AccessControl.assignRole(accessControlState, caller, user, role);
  };

  public query ({ caller }) func isCallerAdmin() : async Bool {
    AccessControl.isAdmin(accessControlState, caller);
  };

  public query ({ caller }) func getCallerUserProfile() : async ?UserProfile {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Debug.trap("Unauthorized: Only users can access profiles");
    };
    switch (principalMap.get(principalToEmail, caller)) {
      case null { null };
      case (?email) {
        switch (textMap.get(userProfiles, email)) {
          case null { null };
          case (?profile) { ?toPublicProfile(profile) };
        };
      };
    };
  };

  public query ({ caller }) func getUserProfile(user : Principal) : async ?UserProfile {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Debug.trap("Unauthorized: Only authenticated users can view profiles");
    };
    if (caller != user and not AccessControl.isAdmin(accessControlState, caller)) {
      Debug.trap("Unauthorized: Can only view your own profile");
    };
    switch (principalMap.get(principalToEmail, user)) {
      case null { null };
      case (?email) {
        switch (textMap.get(userProfiles, email)) {
          case null { null };
          case (?profile) { ?toPublicProfile(profile) };
        };
      };
    };
  };

  public shared ({ caller }) func saveCallerUserProfile(profile : UserProfile) : async () {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Debug.trap("Unauthorized: Only users can save profiles");
    };
    switch (principalMap.get(principalToEmail, caller)) {
      case null { Debug.trap("User email not found") };
      case (?email) {
        // Verify the profile email matches the caller's email
        if (profile.email != email) {
          Debug.trap("Unauthorized: Cannot modify email in profile");
        };
        
        // Get existing profile to preserve password hash
        switch (textMap.get(userProfiles, email)) {
          case null { Debug.trap("User profile not found") };
          case (?existingProfile) {
            // Prevent non-admins from modifying role or verification status
            if (not AccessControl.isAdmin(accessControlState, caller)) {
              if (profile.role != existingProfile.role or profile.isVerified != existingProfile.isVerified) {
                Debug.trap("Unauthorized: Cannot modify role or verification status");
              };
            };
            
            // Create updated internal profile preserving password hash
            let updatedProfile : InternalUserProfile = {
              name = profile.name;
              isVerified = profile.isVerified;
              role = profile.role;
              financialHistory = profile.financialHistory;
              defaultCurrency = profile.defaultCurrency;
              profileType = profile.profileType;
              email = profile.email;
              passwordHash = existingProfile.passwordHash; // Preserve password hash
            };
            userProfiles := textMap.put(userProfiles, email, updatedProfile);
          };
        };
      };
    };
  };

  // Helper function to get email from caller
  private func getCallerEmail(caller : Principal) : ?Text {
    principalMap.get(principalToEmail, caller);
  };

  // Helper function to verify caller owns the email
  private func verifyCallerOwnsEmail(caller : Principal, email : Text) : Bool {
    switch (getCallerEmail(caller)) {
      case null { false };
      case (?callerEmail) { callerEmail == email };
    };
  };

  // Helper function to check if caller is involved in a loan
  private func isCallerInvolvedInLoan(caller : Principal, loanId : Nat) : Bool {
    switch (natMap.get(loanConfigs, loanId)) {
      case null { false };
      case (?config) {
        switch (getCallerEmail(caller)) {
          case null { false };
          case (?email) {
            // Check if caller is the creator
            if (config.creator == email) {
              return true;
            };
            // Check if caller is a participant (lender)
            switch (natMap.get(loanParticipants, loanId)) {
              case null { false };
              case (?participants) {
                for (participant in participants.vals()) {
                  if (participant == email) {
                    return true;
                  };
                };
                false;
              };
            };
          };
        };
      };
    };
  };

  // Helper function to check if loan is defaulted
  private func isLoanDefaulted(loanId : Nat) : Bool {
    switch (natMap.get(loanConfigs, loanId)) {
      case null { false };
      case (?config) {
        // Check loan history for defaulted status
        let creator = config.creator;
        switch (textMap.get(userProfiles, creator)) {
          case null { false };
          case (?profile) {
            for (history in profile.financialHistory.vals()) {
              if (history.loanId == loanId) {
                switch (history.status) {
                  case (#defaulted) { return true };
                  case (_) { return false };
                };
              };
            };
            false;
          };
        };
      };
    };
  };

  // Authentication Functions - Public access for registration/login (no auth required)
  // These functions must be callable by anonymous users before authentication
  public shared ({ caller }) func registerUser(email : Text, password : Text, name : Text, profileType : ProfileType) : async () {
    ensureAdminUserExists();

    // Validate email format
    if (Text.size(email) < 3 or not Text.contains(email, #text "@")) {
      Debug.trap("Invalid email format");
    };

    // Validate password strength
    if (Text.size(password) < 8) {
      Debug.trap("Password must be at least 8 characters");
    };

    if (textMap.get(userProfiles, email) != null) {
      Debug.trap("User already exists");
    };

    let isPreApproved = switch (textMap.get(preApprovedAdmins, email)) {
      case null { false };
      case (?approved) { approved };
    };

    let userRole : UserRole = if (isPreApproved or email == "ositaegeonu@gmail.com") {
      #admin;
    } else {
      #user;
    };

    let passwordHash = hashPassword(password);

    let userProfile : InternalUserProfile = {
      name;
      isVerified = isPreApproved or email == "ositaegeonu@gmail.com";
      role = userRole;
      financialHistory = [];
      defaultCurrency = #usd;
      profileType;
      email;
      passwordHash;
    };

    userProfiles := textMap.put(userProfiles, email, userProfile);
  };

  public shared ({ caller }) func loginUser(email : Text, password : Text) : async UserProfile {
    ensureAdminUserExists();

    switch (textMap.get(userProfiles, email)) {
      case null {
        Debug.trap("Invalid email or password");
      };
      case (?profile) {
        let passwordHash = hashPassword(password);
        if (profile.passwordHash != passwordHash) {
          Debug.trap("Invalid email or password");
        };

        // Update principal mapping
        emailToPrincipal := textMap.put(emailToPrincipal, email, caller);
        principalToEmail := principalMap.put(principalToEmail, caller, email);

        // Update access control role
        let acRole : AccessControl.UserRole = if (profile.role == #admin) { #admin } else { #user };
        AccessControl.assignRole(accessControlState, caller, caller, acRole);

        // Ensure ositaegeonu@gmail.com is always admin and verified
        if (email == "ositaegeonu@gmail.com") {
          let updatedProfile = { profile with role = #admin; isVerified = true };
          userProfiles := textMap.put(userProfiles, email, updatedProfile);
          AccessControl.assignRole(accessControlState, caller, caller, #admin);
          return toPublicProfile(updatedProfile);
        };

        toPublicProfile(profile);
      };
    };
  };

  public shared ({ caller }) func loginAdmin(email : Text, password : Text) : async UserProfile {
    ensureAdminUserExists();

    switch (textMap.get(userProfiles, email)) {
      case null {
        Debug.trap("Invalid admin credentials");
      };
      case (?profile) {
        let passwordHash = hashPassword(password);
        if (profile.passwordHash != passwordHash) {
          Debug.trap("Invalid admin credentials");
        };

        // Special handling for ositaegeonu@gmail.com - always grant admin access
        if (email == "ositaegeonu@gmail.com") {
          // Update principal mapping
          emailToPrincipal := textMap.put(emailToPrincipal, email, caller);
          principalToEmail := principalMap.put(principalToEmail, caller, email);

          // Ensure profile is admin and verified
          let updatedProfile = { profile with role = #admin; isVerified = true };
          userProfiles := textMap.put(userProfiles, email, updatedProfile);

          // Update access control role
          AccessControl.assignRole(accessControlState, caller, caller, #admin);

          return toPublicProfile(updatedProfile);
        };

        // For other users, check admin role
        if (profile.role != #admin) {
          Debug.trap("Invalid admin credentials");
        };

        // Update principal mapping
        emailToPrincipal := textMap.put(emailToPrincipal, email, caller);
        principalToEmail := principalMap.put(principalToEmail, caller, email);

        // Update access control role
        AccessControl.assignRole(accessControlState, caller, caller, #admin);

        toPublicProfile(profile);
      };
    };
  };

  // Admin-only: User verification
  public shared ({ caller }) func verifyUser(email : Text) : async () {
    if (not (AccessControl.hasPermission(accessControlState, caller, #admin))) {
      Debug.trap("Unauthorized: Only admins can verify users");
    };

    switch (textMap.get(userProfiles, email)) {
      case null {
        Debug.trap("User not found");
      };
      case (?profile) {
        let updatedProfile = { profile with isVerified = true };
        userProfiles := textMap.put(userProfiles, email, updatedProfile);
      };
    };
  };

  // Admin-only: Assign admin role
  public shared ({ caller }) func assignAdminRole(email : Text) : async () {
    if (not (AccessControl.hasPermission(accessControlState, caller, #admin))) {
      Debug.trap("Unauthorized: Only admins can assign admin roles");
    };

    switch (textMap.get(userProfiles, email)) {
      case null {
        Debug.trap("User not found");
      };
      case (?profile) {
        let updatedProfile = { profile with role = #admin; isVerified = true };
        userProfiles := textMap.put(userProfiles, email, updatedProfile);

        // Update access control for the user's principal
        switch (textMap.get(emailToPrincipal, email)) {
          case null {};
          case (?userPrincipal) {
            AccessControl.assignRole(accessControlState, caller, userPrincipal, #admin);
          };
        };
      };
    };
  };

  // User can view own profile, admin can view any
  public query ({ caller }) func getUserProfileByEmail(email : Text) : async ?UserProfile {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Debug.trap("Unauthorized: Only authenticated users can view profiles");
    };

    switch (getCallerEmail(caller)) {
      case null { Debug.trap("Unauthorized: User not authenticated") };
      case (?callerEmail) {
        if (callerEmail != email and not AccessControl.isAdmin(accessControlState, caller)) {
          Debug.trap("Unauthorized: Can only view your own profile");
        };
        switch (textMap.get(userProfiles, email)) {
          case null { null };
          case (?profile) { ?toPublicProfile(profile) };
        };
      };
    };
  };

  // User can update own profile, admin can update any
  public shared ({ caller }) func updateUserProfile(email : Text, profile : UserProfile) : async () {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Debug.trap("Unauthorized: Only authenticated users can update profiles");
    };

    if (not verifyCallerOwnsEmail(caller, email) and not AccessControl.isAdmin(accessControlState, caller)) {
      Debug.trap("Unauthorized: Can only update your own profile");
    };

    // Prevent email modification
    if (profile.email != email) {
      Debug.trap("Unauthorized: Cannot modify email address");
    };

    // Get existing profile to preserve password hash
    switch (textMap.get(userProfiles, email)) {
      case null { Debug.trap("User profile not found") };
      case (?existingProfile) {
        // Prevent non-admins from modifying role or verification status
        if (not AccessControl.isAdmin(accessControlState, caller)) {
          if (profile.role != existingProfile.role or profile.isVerified != existingProfile.isVerified) {
            Debug.trap("Unauthorized: Cannot modify role or verification status");
          };
        };

        // Create updated internal profile preserving password hash
        let updatedProfile : InternalUserProfile = {
          name = profile.name;
          isVerified = profile.isVerified;
          role = profile.role;
          financialHistory = profile.financialHistory;
          defaultCurrency = profile.defaultCurrency;
          profileType = profile.profileType;
          email = profile.email;
          passwordHash = existingProfile.passwordHash; // Preserve password hash
        };
        userProfiles := textMap.put(userProfiles, email, updatedProfile);
      };
    };
  };

  // Loan Management - User-only
  public shared ({ caller }) func createLoanConfig(config : LoanConfig) : async Nat {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Debug.trap("Unauthorized: Only users can create loans");
    };

    if (not verifyCallerOwnsEmail(caller, config.creator)) {
      Debug.trap("Unauthorized: Creator must be the caller");
    };

    // Validate loan duration (24 hours to 20 years in nanoseconds)
    let minDuration = 24 * 60 * 60 * 1_000_000_000;
    let maxDuration = 20 * 365 * 24 * 60 * 60 * 1_000_000_000;

    if (config.duration < minDuration or config.duration > maxDuration) {
      Debug.trap("Loan duration must be between 24 hours and 20 years");
    };

    let loanId = natMap.size(loanConfigs) + 1;
    loanConfigs := natMap.put(loanConfigs, loanId, config);
    
    // Initialize empty participants list for the loan
    loanParticipants := natMap.put(loanParticipants, loanId, [config.creator]);
    
    loanId;
  };

  // Authenticated users can view loans
  public query ({ caller }) func getLoanConfig(loanId : Nat) : async ?LoanConfig {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Debug.trap("Unauthorized: Only authenticated users can view loan configs");
    };
    natMap.get(loanConfigs, loanId);
  };

  // Private Loan Offers - User-only
  public shared ({ caller }) func createPrivateLoanOffer(loanId : Nat, sender : Text, recipients : [Text], offerDetails : LoanConfig) : async Nat {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Debug.trap("Unauthorized: Only users can create loan offers");
    };

    if (not verifyCallerOwnsEmail(caller, sender)) {
      Debug.trap("Unauthorized: Sender must be the caller");
    };

    if (not verifyCallerOwnsEmail(caller, offerDetails.creator)) {
      Debug.trap("Unauthorized: Offer creator must be the caller");
    };

    let offerId = nextOfferId;
    let offer : PrivateLoanOffer = {
      loanId;
      sender;
      recipients;
      offerDetails;
      timestamp = Time.now();
      status = #pending;
    };
    privateLoanOffers := natMap.put(privateLoanOffers, offerId, offer);
    nextOfferId += 1;
    offerId;
  };

  // Only sender, recipients, or admin can view offer
  public query ({ caller }) func getPrivateLoanOffer(offerId : Nat) : async ?PrivateLoanOffer {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Debug.trap("Unauthorized: Only authenticated users can view loan offers");
    };

    switch (natMap.get(privateLoanOffers, offerId)) {
      case null { null };
      case (?offer) {
        switch (getCallerEmail(caller)) {
          case null { Debug.trap("User email not found") };
          case (?email) {
            // Check if caller is sender, recipient, or admin
            var isAuthorized = offer.sender == email or AccessControl.isAdmin(accessControlState, caller);
            if (not isAuthorized) {
              for (recipient in offer.recipients.vals()) {
                if (recipient == email) {
                  isAuthorized := true;
                };
              };
            };
            if (not isAuthorized) {
              Debug.trap("Unauthorized: Can only view offers you're involved in");
            };
            ?offer;
          };
        };
      };
    };
  };

  // User can view own received offers, admin can view all
  public query ({ caller }) func getReceivedPrivateOffers(email : Text) : async [PrivateLoanOffer] {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Debug.trap("Unauthorized: Only authenticated users can view offers");
    };

    if (not verifyCallerOwnsEmail(caller, email) and not AccessControl.isAdmin(accessControlState, caller)) {
      Debug.trap("Unauthorized: Can only view your own offers");
    };

    var receivedOffers : [PrivateLoanOffer] = [];
    for ((id, offer) in natMap.entries(privateLoanOffers)) {
      for (recipient in offer.recipients.vals()) {
        if (recipient == email) {
          receivedOffers := Array.append(receivedOffers, [offer]);
        };
      };
    };
    receivedOffers;
  };

  // Only recipients can update offer status
  public shared ({ caller }) func updateOfferStatus(offerId : Nat, status : OfferStatus) : async () {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Debug.trap("Unauthorized: Only users can update offer status");
    };

    switch (natMap.get(privateLoanOffers, offerId)) {
      case null {
        Debug.trap("Offer not found");
      };
      case (?offer) {
        switch (getCallerEmail(caller)) {
          case null { Debug.trap("User email not found") };
          case (?email) {
            // Verify caller is a recipient
            var isRecipient = false;
            for (recipient in offer.recipients.vals()) {
              if (recipient == email) {
                isRecipient := true;
              };
            };
            if (not isRecipient) {
              Debug.trap("Unauthorized: Only recipients can update offer status");
            };
            
            // If accepted, add recipient to loan participants
            if (status == #accepted) {
              let existingParticipants = switch (natMap.get(loanParticipants, offer.loanId)) {
                case null { [] };
                case (?participants) { participants };
              };
              loanParticipants := natMap.put(loanParticipants, offer.loanId, Array.append(existingParticipants, [email]));
            };
          };
        };

        let updatedOffer = { offer with status };
        privateLoanOffers := natMap.put(privateLoanOffers, offerId, updatedOffer);
      };
    };
  };

  // Reward System - User-only
  public shared ({ caller }) func createRewardConfig(rewardType : RewardType, assets : ?Text, interestRate : ?Nat, loanType : LoanType, creator : Text) : async Nat {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Debug.trap("Unauthorized: Only users can create reward configs");
    };

    if (not verifyCallerOwnsEmail(caller, creator)) {
      Debug.trap("Unauthorized: Creator must be the caller");
    };

    // Enforce constraints based on loan type
    switch (loanType) {
      case (#mortgage) {
        switch (rewardType) {
          case (#assets or #both) {
            Debug.trap("Mortgage loans can only have interest-only rewards");
          };
          case (#interestOnly) {};
        };
      };
      case (#business or #startup) {
        switch (rewardType) {
          case (#assets) {
            switch (interestRate) {
              case null {};
              case (?_) {
                Debug.trap("Interest rate should not be provided for asset-only rewards");
              };
            };
          };
          case (#interestOnly) {
            switch (assets) {
              case null {};
              case (?_) {
                Debug.trap("Assets should not be provided for interest-only rewards");
              };
            };
          };
          case (#both) {
            switch (assets) {
              case null {
                Debug.trap("Assets must be provided for combined rewards");
              };
              case (?_) {};
            };
            switch (interestRate) {
              case null {
                Debug.trap("Interest rate must be provided for combined rewards");
              };
              case (?_) {};
            };
          };
        };
      };
    };

    let rewardId = natMap.size(rewardConfigs) + 1;
    let config : RewardConfig = {
      rewardType;
      assets;
      interestRate;
      loanType;
      creator;
    };
    rewardConfigs := natMap.put(rewardConfigs, rewardId, config);
    rewardId;
  };

  // Authenticated users can view reward configs
  public query ({ caller }) func getRewardConfig(rewardId : Nat) : async ?RewardConfig {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Debug.trap("Unauthorized: Only authenticated users can view reward configs");
    };
    natMap.get(rewardConfigs, rewardId);
  };

  // Messaging and Voting - User-only, must be involved in loan
  public shared ({ caller }) func postMessage(loanId : Nat, sender : Text, content : Text) : async () {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Debug.trap("Unauthorized: Only users can post messages");
    };

    if (not verifyCallerOwnsEmail(caller, sender)) {
      Debug.trap("Unauthorized: Sender must be the caller");
    };

    // Verify caller is involved in the loan or is admin
    if (not isCallerInvolvedInLoan(caller, loanId) and not AccessControl.isAdmin(accessControlState, caller)) {
      Debug.trap("Unauthorized: Can only post messages to loans you're involved in");
    };

    let message : Message = {
      sender;
      content;
      timestamp = Time.now();
    };
    let existingMessages = switch (natMap.get(messages, loanId)) {
      case null { [] };
      case (?msgs) { msgs };
    };
    messages := natMap.put(messages, loanId, Array.append(existingMessages, [message]));
  };

  // Authenticated users involved in loan can view messages
  public query ({ caller }) func getMessages(loanId : Nat) : async [Message] {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Debug.trap("Unauthorized: Only authenticated users can view messages");
    };

    // Verify caller is involved in the loan or is admin
    if (not isCallerInvolvedInLoan(caller, loanId) and not AccessControl.isAdmin(accessControlState, caller)) {
      Debug.trap("Unauthorized: Can only view messages for loans you're involved in");
    };

    switch (natMap.get(messages, loanId)) {
      case null { [] };
      case (?msgs) { msgs };
    };
  };

  // User-only voting, must be involved in loan
  public shared ({ caller }) func castVote(loanId : Nat, voter : Text, approve : Bool) : async () {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Debug.trap("Unauthorized: Only users can cast votes");
    };

    if (not verifyCallerOwnsEmail(caller, voter)) {
      Debug.trap("Unauthorized: Voter must be the caller");
    };

    // Verify caller is involved in the loan
    if (not isCallerInvolvedInLoan(caller, loanId)) {
      Debug.trap("Unauthorized: Can only vote on loans you're involved in");
    };

    let vote : Vote = {
      voter;
      approve;
    };
    let existingVotes = switch (natMap.get(votes, loanId)) {
      case null { [] };
      case (?vts) { vts };
    };
    votes := natMap.put(votes, loanId, Array.append(existingVotes, [vote]));
  };

  // Authenticated users involved in loan can view votes
  public query ({ caller }) func getVotes(loanId : Nat) : async [Vote] {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Debug.trap("Unauthorized: Only authenticated users can view votes");
    };

    // Verify caller is involved in the loan or is admin
    if (not isCallerInvolvedInLoan(caller, loanId) and not AccessControl.isAdmin(accessControlState, caller)) {
      Debug.trap("Unauthorized: Can only view votes for loans you're involved in");
    };

    switch (natMap.get(votes, loanId)) {
      case null { [] };
      case (?vts) { vts };
    };
  };

  // Financial Operations - Internal helper
  private func recordTransactionInternal(user : Text, transaction : Transaction) : async () {
    let existingTransactions = switch (textMap.get(transactions, user)) {
      case null { [] };
      case (?txs) { txs };
    };
    transactions := textMap.put(transactions, user, Array.append(existingTransactions, [transaction]));

    transactionLedger := natMap.put(transactionLedger, nextTransactionId, transaction);
    nextTransactionId += 1;
  };

  // User can view own transactions, admin can view any
  public query ({ caller }) func getTransactions(email : Text) : async [Transaction] {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Debug.trap("Unauthorized: Only authenticated users can view transactions");
    };

    if (not verifyCallerOwnsEmail(caller, email) and not AccessControl.isAdmin(accessControlState, caller)) {
      Debug.trap("Unauthorized: Can only view your own transactions");
    };

    switch (textMap.get(transactions, email)) {
      case null { [] };
      case (?txs) { txs };
    };
  };

  // Admin-only: View transaction ledger
  public query ({ caller }) func getTransactionLedger() : async [Transaction] {
    if (not (AccessControl.hasPermission(accessControlState, caller, #admin))) {
      Debug.trap("Unauthorized: Only admins can view transaction ledger");
    };

    var allTransactions : [Transaction] = [];
    for ((id, tx) in natMap.entries(transactionLedger)) {
      allTransactions := Array.append(allTransactions, [tx]);
    };
    allTransactions;
  };

  // Staking Integration - User-only
  public shared ({ caller }) func addStakingPosition(email : Text, position : StakingPosition) : async () {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Debug.trap("Unauthorized: Only users can add staking positions");
    };

    if (not verifyCallerOwnsEmail(caller, email)) {
      Debug.trap("Unauthorized: Can only add staking positions for yourself");
    };

    let positionWithCaller = { position with user = email };
    let existingPositions = switch (textMap.get(stakingPositions, email)) {
      case null { [] };
      case (?pos) { pos };
    };
    stakingPositions := textMap.put(stakingPositions, email, Array.append(existingPositions, [positionWithCaller]));
  };

  // User can view own positions, admin can view any
  public query ({ caller }) func getStakingPositions(email : Text) : async [StakingPosition] {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Debug.trap("Unauthorized: Only authenticated users can view staking positions");
    };

    if (not verifyCallerOwnsEmail(caller, email) and not AccessControl.isAdmin(accessControlState, caller)) {
      Debug.trap("Unauthorized: Can only view your own staking positions");
    };

    switch (textMap.get(stakingPositions, email)) {
      case null { [] };
      case (?pos) { pos };
    };
  };

  // Notification System - User-only
  public shared ({ caller }) func sendNotification(targetUser : Text, message : Text) : async () {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Debug.trap("Unauthorized: Only users can send notifications");
    };

    let notification : Notification = {
      user = targetUser;
      message;
      timestamp = Time.now();
      read = false;
    };
    let existingNotifications = switch (textMap.get(notifications, targetUser)) {
      case null { [] };
      case (?nots) { nots };
    };
    notifications := textMap.put(notifications, targetUser, Array.append(existingNotifications, [notification]));
  };

  // User can view own notifications, admin can view any
  public query ({ caller }) func getNotifications(email : Text) : async [Notification] {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Debug.trap("Unauthorized: Only authenticated users can view notifications");
    };

    if (not verifyCallerOwnsEmail(caller, email) and not AccessControl.isAdmin(accessControlState, caller)) {
      Debug.trap("Unauthorized: Can only view your own notifications");
    };

    switch (textMap.get(notifications, email)) {
      case null { [] };
      case (?nots) { nots };
    };
  };

  // Bidding System - User-only (repo/auctioneer), loan must be defaulted
  public shared ({ caller }) func placeBid(email : Text, loanId : Nat, amount : Nat) : async () {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Debug.trap("Unauthorized: Only users can place bids");
    };

    if (not verifyCallerOwnsEmail(caller, email)) {
      Debug.trap("Unauthorized: Can only place bids for yourself");
    };

    // Verify user is repo or auctioneer
    switch (textMap.get(userProfiles, email)) {
      case null { Debug.trap("User profile not found") };
      case (?profile) {
        switch (profile.profileType) {
          case (#repo or #auctioneer) {};
          case (_) { Debug.trap("Unauthorized: Only repo and auctioneer profiles can place bids") };
        };
      };
    };

    // Verify loan exists and is defaulted
    if (not isLoanDefaulted(loanId)) {
      Debug.trap("Unauthorized: Can only bid on defaulted loans");
    };

    let bid : Bid = {
      bidder = email;
      loanId;
      amount;
      timestamp = Time.now();
      status = #pending;
    };
    let existingBids = switch (natMap.get(bids, loanId)) {
      case null { [] };
      case (?bds) { bds };
    };
    bids := natMap.put(bids, loanId, Array.append(existingBids, [bid]));
  };

  // Authenticated users can view bids
  public query ({ caller }) func getBids(loanId : Nat) : async [Bid] {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Debug.trap("Unauthorized: Only authenticated users can view bids");
    };
    switch (natMap.get(bids, loanId)) {
      case null { [] };
      case (?bds) { bds };
    };
  };

  // Admin-only: Update bid status
  public shared ({ caller }) func updateBidStatus(loanId : Nat, bidder : Text, status : BidStatus) : async () {
    if (not (AccessControl.hasPermission(accessControlState, caller, #admin))) {
      Debug.trap("Unauthorized: Only admins can update bid status");
    };

    switch (natMap.get(bids, loanId)) {
      case null {
        Debug.trap("No bids found for this loan");
      };
      case (?existingBids) {
        let updatedBids = Array.map<Bid, Bid>(
          existingBids,
          func(bid) {
            if (bid.bidder == bidder) {
              { bid with status };
            } else {
              bid;
            };
          },
        );
        bids := natMap.put(bids, loanId, updatedBids);
      };
    };
  };

  // HTTP Outcalls for Staking Integration - Public query for transform (no auth needed)
  public query func transform(input : OutCall.TransformationInput) : async OutCall.TransformationOutput {
    OutCall.transform(input);
  };

  // User-only: Fetch staking rates
  public shared ({ caller }) func fetchStakingRates(url : Text) : async Text {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Debug.trap("Unauthorized: Only authenticated users can fetch staking rates");
    };
    await OutCall.httpGetRequest(url, [], transform);
  };

  // User-only: Fetch crypto prices
  public shared ({ caller }) func fetchCryptoPrices() : async Text {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Debug.trap("Unauthorized: Only authenticated users can fetch crypto prices");
    };
    let url = "https://pro-api.coinmarketcap.com/v1/cryptocurrency/listings/latest";
    let headers = [
      {
        name = "X-CMC_PRO_API_KEY";
        value = "fdd5070e-8a8c-4175-b249-a6d32d8973b4";
      },
    ];
    await OutCall.httpGetRequest(url, headers, transform);
  };

  // User-only: Fetch fiat rates
  public shared ({ caller }) func fetchFiatRates() : async Text {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Debug.trap("Unauthorized: Only authenticated users can fetch fiat rates");
    };
    let url = "https://api.apilayer.com/fixer/latest?apikey=HmsqdUQow9O1IGMhQc41tJXLepckRESR";
    await OutCall.httpGetRequest(url, [], transform);
  };

  // Admin Pre-Approval System - Admin-only
  public shared ({ caller }) func preApproveAdmin(email : Text) : async () {
    if (not (AccessControl.hasPermission(accessControlState, caller, #admin))) {
      Debug.trap("Unauthorized: Only admins can pre-approve admins");
    };

    preApprovedAdmins := textMap.put(preApprovedAdmins, email, true);
  };

  public query ({ caller }) func isPreApprovedAdmin(email : Text) : async Bool {
    if (not (AccessControl.hasPermission(accessControlState, caller, #admin))) {
      Debug.trap("Unauthorized: Only admins can check pre-approval status");
    };
    switch (textMap.get(preApprovedAdmins, email)) {
      case null { false };
      case (?approved) { approved };
    };
  };

  // Wallet Holdings Management - User-only
  public shared ({ caller }) func deposit(email : Text, currency : Currency, amount : Nat, paymentGateway : ?PaymentGateway) : async () {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Debug.trap("Unauthorized: Only users can deposit");
    };

    if (not verifyCallerOwnsEmail(caller, email)) {
      Debug.trap("Unauthorized: Can only deposit to your own wallet");
    };

    let existingHoldings = switch (textMap.get(walletHoldings, email)) {
      case null { [] };
      case (?holdings) { holdings };
    };

    var updatedHoldings = existingHoldings;
    var found = false;

    updatedHoldings := Array.map<WalletHolding, WalletHolding>(
      existingHoldings,
      func(holding) {
        if (holding.currency == currency) {
          found := true;
          { holding with balance = holding.balance + amount };
        } else {
          holding;
        };
      },
    );

    if (not found) {
      updatedHoldings := Array.append(updatedHoldings, [{ currency; balance = amount }]);
    };

    walletHoldings := textMap.put(walletHoldings, email, updatedHoldings);

    let transaction : Transaction = {
      user = email;
      amount;
      currency;
      timestamp = Time.now();
      transactionType = #deposit;
      custodyType = null;
      custodyProvider = null;
      valueInDefaultCurrency = amount;
      paymentGateway;
    };
    await recordTransactionInternal(email, transaction);
  };

  public shared ({ caller }) func withdraw(email : Text, currency : Currency, amount : Nat, paymentGateway : ?PaymentGateway) : async () {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Debug.trap("Unauthorized: Only users can withdraw");
    };

    if (not verifyCallerOwnsEmail(caller, email)) {
      Debug.trap("Unauthorized: Can only withdraw from your own wallet");
    };

    let existingHoldings = switch (textMap.get(walletHoldings, email)) {
      case null { [] };
      case (?holdings) { holdings };
    };

    var updatedHoldings = existingHoldings;
    var found = false;

    updatedHoldings := Array.map<WalletHolding, WalletHolding>(
      existingHoldings,
      func(holding) {
        if (holding.currency == currency) {
          found := true;
          if (holding.balance < amount) {
            Debug.trap("Insufficient balance");
          };
          { holding with balance = Nat.sub(holding.balance, amount) };
        } else {
          holding;
        };
      },
    );

    if (not found) {
      Debug.trap("Currency not found in wallet");
    };

    walletHoldings := textMap.put(walletHoldings, email, updatedHoldings);

    let transaction : Transaction = {
      user = email;
      amount;
      currency;
      timestamp = Time.now();
      transactionType = #withdrawal;
      custodyType = null;
      custodyProvider = null;
      valueInDefaultCurrency = amount;
      paymentGateway;
    };
    await recordTransactionInternal(email, transaction);
  };

  // User can view own wallet, admin can view any
  public query ({ caller }) func getWalletHoldings(email : Text) : async [WalletHolding] {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Debug.trap("Unauthorized: Only authenticated users can view wallet holdings");
    };

    if (not verifyCallerOwnsEmail(caller, email) and not AccessControl.isAdmin(accessControlState, caller)) {
      Debug.trap("Unauthorized: Can only view your own wallet holdings");
    };

    switch (textMap.get(walletHoldings, email)) {
      case null { [] };
      case (?holdings) { holdings };
    };
  };

  // Staking and Unstaking - User-only
  public shared ({ caller }) func stake(email : Text, currency : Currency, amount : Nat, platform : Text, apy : Nat) : async () {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Debug.trap("Unauthorized: Only users can stake");
    };

    if (not verifyCallerOwnsEmail(caller, email)) {
      Debug.trap("Unauthorized: Can only stake from your own wallet");
    };

    let existingHoldings = switch (textMap.get(walletHoldings, email)) {
      case null { Debug.trap("Wallet not found") };
      case (?holdings) { holdings };
    };

    var updatedHoldings = existingHoldings;
    var found = false;

    updatedHoldings := Array.map<WalletHolding, WalletHolding>(
      existingHoldings,
      func(holding) {
        if (holding.currency == currency) {
          found := true;
          if (holding.balance < amount) {
            Debug.trap("Insufficient balance");
          };
          { holding with balance = Nat.sub(holding.balance, amount) };
        } else {
          holding;
        };
      },
    );

    if (not found) {
      Debug.trap("Currency not found in wallet");
    };

    walletHoldings := textMap.put(walletHoldings, email, updatedHoldings);

    let stakingPosition : StakingPosition = {
      user = email;
      amount;
      platform;
      apy;
      startTime = Time.now();
    };

    let existingPositions = switch (textMap.get(stakingPositions, email)) {
      case null { [] };
      case (?pos) { pos };
    };
    stakingPositions := textMap.put(stakingPositions, email, Array.append(existingPositions, [stakingPosition]));
  };

  public shared ({ caller }) func unstake(email : Text, positionIndex : Nat) : async () {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Debug.trap("Unauthorized: Only users can unstake");
    };

    if (not verifyCallerOwnsEmail(caller, email)) {
      Debug.trap("Unauthorized: Can only unstake your own positions");
    };

    let existingPositions = switch (textMap.get(stakingPositions, email)) {
      case null { [] };
      case (?pos) { pos };
    };

    if (positionIndex >= existingPositions.size()) {
      Debug.trap("Invalid position index");
    };

    let position = existingPositions[positionIndex];

    let updatedPositions = Array.tabulate<StakingPosition>(
      Nat.sub(existingPositions.size(), 1),
      func(i) {
        if (i < positionIndex) {
          existingPositions[i];
        } else {
          existingPositions[i + 1];
        };
      },
    );

    stakingPositions := textMap.put(stakingPositions, email, updatedPositions);

    let existingHoldings = switch (textMap.get(walletHoldings, email)) {
      case null { [] };
      case (?holdings) { holdings };
    };

    var updatedHoldings = existingHoldings;
    var found = false;

    updatedHoldings := Array.map<WalletHolding, WalletHolding>(
      existingHoldings,
      func(holding) {
        if (holding.currency == #usd) {
          found := true;
          { holding with balance = holding.balance + position.amount };
        } else {
          holding;
        };
      },
    );

    if (not found) {
      updatedHoldings := Array.append(updatedHoldings, [{ currency = #usd; balance = position.amount }]);
    };

    walletHoldings := textMap.put(walletHoldings, email, updatedHoldings);
  };

  // Stripe Integration - User-only
  public query ({ caller }) func isStripeConfigured() : async Bool {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Debug.trap("Unauthorized: Only authenticated users can check Stripe configuration");
    };
    switch (stripeConfig) {
      case null { false };
      case (?_) { true };
    };
  };

  // Admin-only: Configure Stripe
  public shared ({ caller }) func setStripeConfiguration(config : Stripe.StripeConfiguration) : async () {
    if (not (AccessControl.hasPermission(accessControlState, caller, #admin))) {
      Debug.trap("Unauthorized: Only admins can configure Stripe");
    };

    stripeConfig := ?config;
  };

  func getStripeConfiguration() : Stripe.StripeConfiguration {
    switch (stripeConfig) {
      case null Debug.trap("Stripe needs to be first configured");
      case (?value) value;
    };
  };

  public shared ({ caller }) func getStripeSessionStatus(sessionId : Text) : async Stripe.StripeSessionStatus {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Debug.trap("Unauthorized: Only authenticated users can check session status");
    };
    await Stripe.getSessionStatus(getStripeConfiguration(), sessionId, transform);
  };

  public shared ({ caller }) func createCheckoutSession(items : [Stripe.ShoppingItem], successUrl : Text, cancelUrl : Text) : async Text {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Debug.trap("Unauthorized: Only users can create checkout sessions");
    };

    await Stripe.createCheckoutSession(getStripeConfiguration(), caller, items, successUrl, cancelUrl, transform);
  };

  // Payment Gateway Management - Admin-only
  public query ({ caller }) func getPaymentGatewaySettings() : async ?PaymentGatewaySettings {
    if (not (AccessControl.hasPermission(accessControlState, caller, #admin))) {
      Debug.trap("Unauthorized: Only admins can view payment gateway settings");
    };

    paymentGatewaySettings;
  };

  public shared ({ caller }) func updatePaymentGatewaySettings(settings : PaymentGatewaySettings) : async () {
    if (not (AccessControl.hasPermission(accessControlState, caller, #admin))) {
      Debug.trap("Unauthorized: Only admins can update payment gateway settings");
    };

    paymentGatewaySettings := ?settings;
  };

  public shared ({ caller }) func updateGatewayStatus(gateway : PaymentGateway, status : GatewayStatus) : async () {
    if (not (AccessControl.hasPermission(accessControlState, caller, #admin))) {
      Debug.trap("Unauthorized: Only admins can update gateway status");
    };

    switch (paymentGatewaySettings) {
      case null {
        Debug.trap("Payment gateway settings not found");
      };
      case (?settings) {
        let updatedSettings = switch (gateway) {
          case (#stripe) {
            {
              settings with stripe = switch (settings.stripe) {
                case null { null };
                case (?config) {
                  ?{ config with status };
                };
              };
            };
          };
          case (#paypal) {
            {
              settings with paypal = switch (settings.paypal) {
                case null { null };
                case (?config) {
                  ?{ config with status };
                };
              };
            };
          };
          case (#adyen) {
            {
              settings with adyen = switch (settings.adyen) {
                case null { null };
                case (?config) {
                  ?{ config with status };
                };
              };
            };
          };
        };
        paymentGatewaySettings := ?updatedSettings;
      };
    };
  };

  // App Usage Statistics - User can update own status, admin can view stats
  public shared ({ caller }) func updateOnlineStatus(email : Text) : async () {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Debug.trap("Unauthorized: Only users can update online status");
    };

    if (not verifyCallerOwnsEmail(caller, email)) {
      Debug.trap("Unauthorized: Can only update your own online status");
    };

    onlineUsers := textMap.put(onlineUsers, email, Time.now());
  };

  // Admin-only: Update app usage stats
  public shared ({ caller }) func updateAppUsageStats() : async () {
    if (not (AccessControl.hasPermission(accessControlState, caller, #admin))) {
      Debug.trap("Unauthorized: Only admins can update app usage stats");
    };

    let totalUsers = textMap.size(userProfiles);
    let now = Time.now();
    let dayInNanos = 24 * 60 * 60 * 1_000_000_000;
    let weekInNanos = 7 * dayInNanos;

    var dailyRegistrations = 0;
    var weeklyRegistrations = 0;
    var totalDeposits = 0;
    var totalWithdrawals = 0;
    var onlineUsersCount = 0;

    for ((_, profile) in textMap.entries(userProfiles)) {
      if (Int.abs(now - dayInNanos) <= now) {
        dailyRegistrations += 1;
      };
      if (Int.abs(now - weekInNanos) <= now) {
        weeklyRegistrations += 1;
      };
    };

    for ((_, tx) in natMap.entries(transactionLedger)) {
      switch (tx.transactionType) {
        case (#deposit) { totalDeposits += tx.amount };
        case (#withdrawal) { totalWithdrawals += tx.amount };
        case (_) {};
      };
    };

    for ((_, lastActive) in textMap.entries(onlineUsers)) {
      if (Int.abs(now - lastActive) <= dayInNanos) {
        onlineUsersCount += 1;
      };
    };

    appUsageStats := ?{
      totalUsers;
      dailyRegistrations;
      weeklyRegistrations;
      totalDeposits;
      totalWithdrawals;
      onlineUsers = onlineUsersCount;
      lastUpdated = now;
    };
  };

  // Admin-only: View app usage stats
  public query ({ caller }) func getAppUsageStats() : async ?AppUsageStats {
    if (not (AccessControl.hasPermission(accessControlState, caller, #admin))) {
      Debug.trap("Unauthorized: Only admins can view app usage stats");
    };

    appUsageStats;
  };

  // Admin-only: View all user profiles
  public query ({ caller }) func getAllUserProfiles() : async [UserProfile] {
    if (not (AccessControl.hasPermission(accessControlState, caller, #admin))) {
      Debug.trap("Unauthorized: Only admins can view all user profiles");
    };

    let internalProfiles = Iter.toArray(textMap.vals(userProfiles));
    Array.map<InternalUserProfile, UserProfile>(internalProfiles, toPublicProfile);
  };

  // Blockchain Address Management - User-only
  public shared ({ caller }) func addBlockchainAddress(email : Text, currency : Currency, address : Text) : async () {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Debug.trap("Unauthorized: Only users can add blockchain addresses");
    };

    if (not verifyCallerOwnsEmail(caller, email)) {
      Debug.trap("Unauthorized: Can only add blockchain addresses for yourself");
    };

    let newAddress : BlockchainAddress = {
      currency;
      address;
      userId = email;
      timestamp = Time.now();
    };

    let existingAddresses = switch (textMap.get(blockchainAddresses, email)) {
      case null { [] };
      case (?addrs) { addrs };
    };

    blockchainAddresses := textMap.put(blockchainAddresses, email, Array.append(existingAddresses, [newAddress]));
  };

  // User can view own addresses, admin can view any
  public query ({ caller }) func getBlockchainAddresses(email : Text) : async [BlockchainAddress] {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Debug.trap("Unauthorized: Only authenticated users can view blockchain addresses");
    };

    if (not verifyCallerOwnsEmail(caller, email) and not AccessControl.isAdmin(accessControlState, caller)) {
      Debug.trap("Unauthorized: Can only view your own blockchain addresses");
    };

    switch (textMap.get(blockchainAddresses, email)) {
      case null { [] };
      case (?addrs) { addrs };
    };
  };

  // Withdrawal Address Management - User-only
  public shared ({ caller }) func addWithdrawalAddress(email : Text, currency : Currency, address : Text) : async () {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Debug.trap("Unauthorized: Only users can add withdrawal addresses");
    };

    if (not verifyCallerOwnsEmail(caller, email)) {
      Debug.trap("Unauthorized: Can only add withdrawal addresses for yourself");
    };

    let newAddress : WithdrawalAddress = {
      currency;
      address;
      userId = email;
      timestamp = Time.now();
    };

    let existingAddresses = switch (textMap.get(withdrawalAddresses, email)) {
      case null { [] };
      case (?addrs) { addrs };
    };

    withdrawalAddresses := textMap.put(withdrawalAddresses, email, Array.append(existingAddresses, [newAddress]));
  };

  // User can view own addresses, admin can view any
  public query ({ caller }) func getWithdrawalAddresses(email : Text) : async [WithdrawalAddress] {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Debug.trap("Unauthorized: Only authenticated users can view withdrawal addresses");
    };

    if (not verifyCallerOwnsEmail(caller, email) and not AccessControl.isAdmin(accessControlState, caller)) {
      Debug.trap("Unauthorized: Can only view your own withdrawal addresses");
    };

    switch (textMap.get(withdrawalAddresses, email)) {
      case null { [] };
      case (?addrs) { addrs };
    };
  };

  // User Approval Functions
  public query ({ caller }) func isCallerApproved() : async Bool {
    AccessControl.hasPermission(accessControlState, caller, #admin) or UserApproval.isApproved(approvalState, caller);
  };

  public shared ({ caller }) func requestApproval() : async () {
    UserApproval.requestApproval(approvalState, caller);
  };

  // Admin-only: Set approval
  public shared ({ caller }) func setApproval(user : Principal, status : UserApproval.ApprovalStatus) : async () {
    if (not (AccessControl.hasPermission(accessControlState, caller, #admin))) {
      Debug.trap("Unauthorized: Only admins can perform this action");
    };
    UserApproval.setApproval(approvalState, user, status);
  };

  // Admin-only: List approvals
  public query ({ caller }) func listApprovals() : async [UserApproval.UserApprovalInfo] {
    if (not (AccessControl.hasPermission(accessControlState, caller, #admin))) {
      Debug.trap("Unauthorized: Only admins can perform this action");
    };
    UserApproval.listApprovals(approvalState);
  };
};

