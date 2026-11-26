import { useEffect, useState } from 'react';
import { useActor } from '../hooks/useActor';
import { useAuth } from '../hooks/useAuth';
import { Currency, ProfileType, LoanType, DisbursementMethod, PaymentGateway, GatewayStatus } from '../backend';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Loader2, Database, CheckCircle2 } from 'lucide-react';

export default function DemoDataInitializer() {
  const { actor } = useActor();
  const { user } = useAuth();
  const [isInitializing, setIsInitializing] = useState(false);
  const [isInitialized, setIsInitialized] = useState(false);
  const [progress, setProgress] = useState('');

  useEffect(() => {
    // Check if demo data is already initialized
    const checkInitialization = async () => {
      if (!actor) return;
      try {
        const profiles = await actor.getAllUserProfiles();
        // If we have more than just the admin and current user, assume demo data is loaded
        if (profiles.length > 2) {
          setIsInitialized(true);
        }
      } catch (error) {
        console.error('Error checking initialization:', error);
      }
    };
    checkInitialization();
  }, [actor]);

  const initializeDemoData = async () => {
    if (!actor || !user?.email) {
      toast.error('Actor or user not available');
      return;
    }

    setIsInitializing(true);
    setProgress('Starting demo data initialization...');

    try {
      // 1. Create sample user profiles
      setProgress('Creating sample user profiles...');
      const sampleUsers = [
        { email: 'alice.lender@example.com', password: 'Password123!', name: 'Alice Thompson', profileType: ProfileType.lender },
        { email: 'bob.borrower@example.com', password: 'Password123!', name: 'Bob Martinez', profileType: ProfileType.borrower },
        { email: 'charlie.lender@example.com', password: 'Password123!', name: 'Charlie Davis', profileType: ProfileType.lender },
        { email: 'diana.borrower@example.com', password: 'Password123!', name: 'Diana Wilson', profileType: ProfileType.borrower },
        { email: 'evan.repo@example.com', password: 'Password123!', name: 'Evan Repo Services', profileType: ProfileType.repo },
        { email: 'fiona.auctioneer@example.com', password: 'Password123!', name: 'Fiona Auction House', profileType: ProfileType.auctioneer },
        { email: 'george.lender@example.com', password: 'Password123!', name: 'George Anderson', profileType: ProfileType.lender },
        { email: 'hannah.borrower@example.com', password: 'Password123!', name: 'Hannah Lee', profileType: ProfileType.borrower },
      ];

      for (const sampleUser of sampleUsers) {
        try {
          await actor.registerUser(sampleUser.email, sampleUser.password, sampleUser.name, sampleUser.profileType);
          await actor.verifyUser(sampleUser.email);
        } catch (error: any) {
          if (!error.message.includes('already exists')) {
            console.error(`Error creating user ${sampleUser.email}:`, error);
          }
        }
      }

      // 2. Create wallet holdings for users
      setProgress('Creating wallet holdings...');
      const walletData = [
        { email: 'alice.lender@example.com', currency: Currency.usd, amount: 150000n },
        { email: 'alice.lender@example.com', currency: Currency.btc, amount: 2n },
        { email: 'alice.lender@example.com', currency: Currency.eth, amount: 15n },
        { email: 'bob.borrower@example.com', currency: Currency.usd, amount: 25000n },
        { email: 'bob.borrower@example.com', currency: Currency.usdt, amount: 10000n },
        { email: 'charlie.lender@example.com', currency: Currency.eur, amount: 200000n },
        { email: 'charlie.lender@example.com', currency: Currency.icp, amount: 5000n },
        { email: 'diana.borrower@example.com', currency: Currency.gbp, amount: 35000n },
        { email: 'george.lender@example.com', currency: Currency.usd, amount: 500000n },
        { email: 'george.lender@example.com', currency: Currency.btc, amount: 5n },
        { email: 'hannah.borrower@example.com', currency: Currency.cad, amount: 45000n },
      ];

      for (const wallet of walletData) {
        try {
          await actor.deposit(wallet.email, wallet.currency, wallet.amount, null);
        } catch (error) {
          console.error(`Error creating wallet for ${wallet.email}:`, error);
        }
      }

      // 3. Create blockchain addresses
      setProgress('Creating blockchain addresses...');
      const blockchainAddresses = [
        { email: 'alice.lender@example.com', currency: Currency.btc, address: '1A1zP1eP5QGefi2DMPTfTL5SLmv7DivfNa' },
        { email: 'alice.lender@example.com', currency: Currency.eth, address: '0x742d35Cc6634C0532925a3b844Bc9e7595f0bEb' },
        { email: 'bob.borrower@example.com', currency: Currency.icp, address: 'rrkah-fqaaa-aaaaa-aaaaq-cai' },
        { email: 'charlie.lender@example.com', currency: Currency.btc, address: '3J98t1WpEZ73CNmYviecrnyiWrnqRhWNLy' },
        { email: 'george.lender@example.com', currency: Currency.eth, address: '0x5aAeb6053F3E94C9b9A09f33669435E7Ef1BeAed' },
      ];

      for (const addr of blockchainAddresses) {
        try {
          await actor.addBlockchainAddress(addr.email, addr.currency, addr.address);
        } catch (error) {
          console.error(`Error adding blockchain address for ${addr.email}:`, error);
        }
      }

      // 4. Create sample loan configurations
      setProgress('Creating sample loan configurations...');
      const sampleLoans = [
        {
          loanType: LoanType.business,
          interestRate: 8n,
          duration: BigInt(365 * 24 * 60 * 60 * 1_000_000_000), // 1 year
          amount: 50000n,
          repaymentSchedule: 12n,
          disbursementMethod: DisbursementMethod.full,
          creator: 'bob.borrower@example.com',
        },
        {
          loanType: LoanType.mortgage,
          interestRate: 5n,
          duration: BigInt(15 * 365 * 24 * 60 * 60 * 1_000_000_000), // 15 years
          amount: 350000n,
          repaymentSchedule: 180n,
          disbursementMethod: DisbursementMethod.full,
          creator: 'diana.borrower@example.com',
        },
        {
          loanType: LoanType.startup,
          interestRate: 12n,
          duration: BigInt(2 * 365 * 24 * 60 * 60 * 1_000_000_000), // 2 years
          amount: 100000n,
          repaymentSchedule: 24n,
          disbursementMethod: DisbursementMethod.staged,
          creator: 'hannah.borrower@example.com',
        },
        {
          loanType: LoanType.business,
          interestRate: 10n,
          duration: BigInt(3 * 365 * 24 * 60 * 60 * 1_000_000_000), // 3 years
          amount: 250000n,
          repaymentSchedule: 36n,
          disbursementMethod: DisbursementMethod.groupVoting,
          creator: 'bob.borrower@example.com',
        },
        {
          loanType: LoanType.mortgage,
          interestRate: 4n,
          duration: BigInt(20 * 365 * 24 * 60 * 60 * 1_000_000_000), // 20 years
          amount: 500000n,
          repaymentSchedule: 240n,
          disbursementMethod: DisbursementMethod.full,
          creator: 'diana.borrower@example.com',
        },
      ];

      for (const loan of sampleLoans) {
        try {
          await actor.createLoanConfig(loan);
        } catch (error) {
          console.error('Error creating loan:', error);
        }
      }

      // 5. Create staking positions
      setProgress('Creating staking positions...');
      const stakingPositions = [
        { email: 'alice.lender@example.com', currency: Currency.eth, amount: 5n, platform: 'Binance', apy: 15n },
        { email: 'alice.lender@example.com', currency: Currency.btc, amount: 1n, platform: 'Nexo.io', apy: 12n },
        { email: 'charlie.lender@example.com', currency: Currency.usdt, amount: 50000n, platform: 'Blockchain.com', apy: 18n },
        { email: 'george.lender@example.com', currency: Currency.icp, amount: 2000n, platform: 'Kraken', apy: 20n },
        { email: 'george.lender@example.com', currency: Currency.eth, amount: 3n, platform: 'Binance', apy: 14n },
      ];

      for (const position of stakingPositions) {
        try {
          await actor.stake(position.email, position.currency, position.amount, position.platform, position.apy);
        } catch (error) {
          console.error(`Error creating staking position for ${position.email}:`, error);
        }
      }

      // 6. Create sample notifications
      setProgress('Creating sample notifications...');
      const notifications = [
        { targetUser: 'bob.borrower@example.com', message: 'Your business loan application has been approved!' },
        { targetUser: 'alice.lender@example.com', message: 'New investment opportunity: Startup loan available' },
        { targetUser: 'diana.borrower@example.com', message: 'Repayment due in 7 days for mortgage loan #2' },
        { targetUser: 'charlie.lender@example.com', message: 'Your staking position has earned 150 USDT in yields' },
        { targetUser: 'hannah.borrower@example.com', message: 'Group voting required for loan disbursement' },
      ];

      for (const notification of notifications) {
        try {
          await actor.sendNotification(notification.targetUser, notification.message);
        } catch (error) {
          console.error('Error creating notification:', error);
        }
      }

      // 7. Configure payment gateways
      setProgress('Configuring payment gateways...');
      try {
        await actor.updatePaymentGatewaySettings({
          stripe: {
            credentials: 'sk_test_51ABC123...',
            status: GatewayStatus.active,
            settings: JSON.stringify({ webhookUrl: 'https://example.com/stripe/webhook' }),
            lastUpdated: BigInt(Date.now() * 1_000_000),
          },
          paypal: {
            credentials: 'AYSq3RDGsmBLJE-otTkBtM-jBc...',
            status: GatewayStatus.active,
            settings: JSON.stringify({ mode: 'sandbox' }),
            lastUpdated: BigInt(Date.now() * 1_000_000),
          },
          adyen: {
            credentials: 'AQEyhmfxKo...',
            status: GatewayStatus.inactive,
            settings: JSON.stringify({ merchantAccount: 'TestMerchant' }),
            lastUpdated: BigInt(Date.now() * 1_000_000),
          },
        });
      } catch (error) {
        console.error('Error configuring payment gateways:', error);
      }

      // 8. Update app usage statistics
      setProgress('Updating app usage statistics...');
      try {
        await actor.updateAppUsageStats();
      } catch (error) {
        console.error('Error updating app usage stats:', error);
      }

      setProgress('Demo data initialization complete!');
      setIsInitialized(true);
      toast.success('Demo data loaded successfully! Refresh the page to see all data.');
      
      // Refresh the page after a short delay
      setTimeout(() => {
        window.location.reload();
      }, 2000);
    } catch (error: any) {
      console.error('Error initializing demo data:', error);
      toast.error(`Failed to initialize demo data: ${error.message}`);
      setProgress('Initialization failed');
    } finally {
      setIsInitializing(false);
    }
  };

  if (isInitialized) {
    return (
      <Card className="border-green-500/50 bg-green-500/5">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-green-600">
            <CheckCircle2 className="h-5 w-5" />
            Demo Data Loaded
          </CardTitle>
          <CardDescription>
            The application has been populated with sample data across all modules.
          </CardDescription>
        </CardHeader>
      </Card>
    );
  }

  return (
    <Card className="border-primary/50">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Database className="h-5 w-5" />
          Initialize Demo Data
        </CardTitle>
        <CardDescription>
          Populate the application with representative sample data including users, loans, transactions, staking positions, and more.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {isInitializing && (
          <div className="space-y-2">
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <Loader2 className="h-4 w-4 animate-spin" />
              {progress}
            </div>
          </div>
        )}
        <Button 
          onClick={initializeDemoData} 
          disabled={isInitializing}
          className="w-full"
        >
          {isInitializing ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              Initializing...
            </>
          ) : (
            'Load Demo Data'
          )}
        </Button>
        <p className="text-xs text-muted-foreground">
          This will create sample users, loans, transactions, staking positions, notifications, and payment gateway configurations.
        </p>
      </CardContent>
    </Card>
  );
}
