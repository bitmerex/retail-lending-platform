import { useState } from 'react';
import Header from '../components/Header';
import OverviewTab from '../components/tabs/OverviewTab';
import LoansTab from '../components/tabs/LoansTab';
import StakingTab from '../components/tabs/StakingTab';
import TransactionsTab from '../components/tabs/TransactionsTab';
import CustodiaTab from '../components/tabs/CustodiaTab';
import AdminTab from '../components/tabs/AdminTab';
import CryptoPriceWidget from '../components/CryptoPriceWidget';
import DemoDataInitializer from '../components/DemoDataInitializer';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { LayoutDashboard, Wallet, TrendingUp, Receipt, Shield, Settings } from 'lucide-react';
import { useIsUserAdmin } from '../hooks/useQueries';

export default function Dashboard() {
  const [activeTab, setActiveTab] = useState('overview');
  const { data: isAdmin } = useIsUserAdmin();

  return (
    <div className="min-h-screen bg-background">
      <Header />
      
      <main className="container mx-auto px-4 py-8">
        {isAdmin && (
          <div className="mb-6">
            <DemoDataInitializer />
          </div>
        )}

        <div className="grid gap-6 lg:grid-cols-[1fr_350px]">
          <div>
            <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
              <TabsList className="grid w-full grid-cols-6 lg:w-auto lg:inline-grid">
                <TabsTrigger value="overview" className="gap-2">
                  <LayoutDashboard className="h-4 w-4" />
                  <span className="hidden sm:inline">Overview</span>
                </TabsTrigger>
                <TabsTrigger value="loans" className="gap-2">
                  <Wallet className="h-4 w-4" />
                  <span className="hidden sm:inline">Loans</span>
                </TabsTrigger>
                <TabsTrigger value="staking" className="gap-2">
                  <TrendingUp className="h-4 w-4" />
                  <span className="hidden sm:inline">Staking</span>
                </TabsTrigger>
                <TabsTrigger value="transactions" className="gap-2">
                  <Receipt className="h-4 w-4" />
                  <span className="hidden sm:inline">Transactions</span>
                </TabsTrigger>
                <TabsTrigger value="custodia" className="gap-2">
                  <Shield className="h-4 w-4" />
                  <span className="hidden sm:inline">Custodia</span>
                </TabsTrigger>
                <TabsTrigger value="admin" className="gap-2">
                  <Settings className="h-4 w-4" />
                  <span className="hidden sm:inline">Admin</span>
                </TabsTrigger>
              </TabsList>

              <TabsContent value="overview" className="space-y-6">
                <OverviewTab onNavigate={setActiveTab} />
              </TabsContent>

              <TabsContent value="loans" className="space-y-6">
                <LoansTab />
              </TabsContent>

              <TabsContent value="staking" className="space-y-6">
                <StakingTab />
              </TabsContent>

              <TabsContent value="transactions" className="space-y-6">
                <TransactionsTab />
              </TabsContent>

              <TabsContent value="custodia" className="space-y-6">
                <CustodiaTab />
              </TabsContent>

              <TabsContent value="admin" className="space-y-6">
                <AdminTab />
              </TabsContent>
            </Tabs>
          </div>

          <aside className="hidden lg:block space-y-6">
            <CryptoPriceWidget />
          </aside>
        </div>
      </main>

      <footer className="container mx-auto px-4 py-8 mt-16 border-t">
        <div className="text-center text-sm text-muted-foreground">
          © 2025. Built with <span className="text-destructive">♥</span> using{' '}
          <a href="https://caffeine.ai" target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">
            caffeine.ai
          </a>
        </div>
      </footer>
    </div>
  );
}
