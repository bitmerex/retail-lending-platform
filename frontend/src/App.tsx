import { ThemeProvider } from 'next-themes';
import { Toaster } from '@/components/ui/sonner';
import { useAuth } from './hooks/useAuth';
import { useGetUserProfileByEmail, useIsUserApproved, useIsUserAdmin, useGetBackendStatus } from './hooks/useQueries';
import { useInternetIdentity } from './hooks/useInternetIdentity';
import LoginPage from './pages/LoginPage';
import AdminLoginPage from './pages/AdminLoginPage';
import Dashboard from './pages/Dashboard';
import AccessDeniedScreen from './components/AccessDeniedScreen';

export default function App() {
  const { user, isLoading: authLoading } = useAuth();
  const { isInitializing: identityInitializing } = useInternetIdentity();
  const isAuthenticated = !!user;

  // Check backend readiness before showing any UI
  const { data: backendStatus, isLoading: backendLoading } = useGetBackendStatus();
  const isBackendReady = backendStatus?.ready && backendStatus?.databaseConnected && backendStatus?.authServiceReady;

  const { data: userProfile, isLoading: profileLoading } = useGetUserProfileByEmail(user?.email || '');
  const { data: isApproved, isLoading: approvalLoading } = useIsUserApproved();
  const { data: isAdmin, isLoading: adminLoading } = useIsUserAdmin();

  // Show loading state while backend is initializing or identity is loading
  if (backendLoading || !isBackendReady || identityInitializing) {
    return (
      <ThemeProvider attribute="class" defaultTheme="system" enableSystem>
        <div className="min-h-screen bg-background flex items-center justify-center">
          <div className="text-center space-y-4">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto"></div>
            <p className="text-muted-foreground">Initializing platform...</p>
            <p className="text-xs text-muted-foreground">Connecting to backend services</p>
          </div>
        </div>
        <Toaster />
      </ThemeProvider>
    );
  }

  // Show loading state while checking authentication and profile
  if (authLoading || (isAuthenticated && (profileLoading || approvalLoading || adminLoading))) {
    return (
      <ThemeProvider attribute="class" defaultTheme="system" enableSystem>
        <div className="min-h-screen bg-background flex items-center justify-center">
          <div className="text-center space-y-4">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto"></div>
            <p className="text-muted-foreground">Loading...</p>
          </div>
        </div>
        <Toaster />
      </ThemeProvider>
    );
  }

  // Not authenticated - show login page
  if (!isAuthenticated) {
    // Check if we're on admin login route
    const isAdminRoute = window.location.pathname === '/admin-login';
    return (
      <ThemeProvider attribute="class" defaultTheme="system" enableSystem>
        {isAdminRoute ? <AdminLoginPage /> : <LoginPage />}
        <Toaster />
      </ThemeProvider>
    );
  }

  // Authenticated with profile but not approved (unless admin)
  // Admin users bypass approval requirement
  if (isAuthenticated && userProfile && !isApproved && !isAdmin) {
    return (
      <ThemeProvider attribute="class" defaultTheme="system" enableSystem>
        <AccessDeniedScreen />
        <Toaster />
      </ThemeProvider>
    );
  }

  // Authenticated, has profile, and approved (or is admin) - show dashboard
  return (
    <ThemeProvider attribute="class" defaultTheme="system" enableSystem>
      <Dashboard />
      <Toaster />
    </ThemeProvider>
  );
}
