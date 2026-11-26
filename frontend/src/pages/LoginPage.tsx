import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useAuth } from '../hooks/useAuth';
import { ProfileType } from '../backend';
import { Loader2, Mail, Lock, UserPlus, LogIn, Shield } from 'lucide-react';
import { toast } from 'sonner';

export default function LoginPage() {
  const { login, register } = useAuth();
  const [isLoading, setIsLoading] = useState(false);
  const [activeTab, setActiveTab] = useState<'login' | 'register'>('login');

  // Login form state
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');

  // Register form state
  const [registerName, setRegisterName] = useState('');
  const [registerEmail, setRegisterEmail] = useState('');
  const [registerPassword, setRegisterPassword] = useState('');
  const [profileType, setProfileType] = useState<ProfileType>(ProfileType.lender);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);

    try {
      // Use regular login endpoint with trimmed email
      await login(loginEmail.trim(), loginPassword, false);
      toast.success('Login successful!');
    } catch (error: any) {
      console.error('Login error:', error);
      const errorMessage = error.message || '';
      
      if (errorMessage.includes('Invalid email or password')) {
        toast.error('Invalid email or password. Please check your credentials.');
      } else if (errorMessage.includes('User not found')) {
        toast.error('Account not found. Please register first.');
      } else if (errorMessage.includes('Identity not available')) {
        toast.error('Authentication system not ready. Please wait and try again.');
      } else if (errorMessage.includes('Actor not available')) {
        toast.error('Backend connection not ready. Please wait and try again.');
      } else {
        toast.error(errorMessage || 'Failed to login. Please try again.');
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);

    try {
      // Validate password length
      if (registerPassword.length < 8) {
        toast.error('Password must be at least 8 characters long.');
        setIsLoading(false);
        return;
      }

      // Register with trimmed email
      await register(registerEmail.trim(), registerPassword, registerName, profileType);
      toast.success('Registration successful! You are now logged in.');
    } catch (error: any) {
      console.error('Registration error:', error);
      const errorMessage = error.message || '';
      
      if (errorMessage.includes('already exists')) {
        toast.error('An account with this email already exists. Please login instead.');
      } else if (errorMessage.includes('Invalid email format')) {
        toast.error('Please enter a valid email address.');
      } else if (errorMessage.includes('Password must be at least')) {
        toast.error('Password must be at least 8 characters long.');
      } else if (errorMessage.includes('Identity not available')) {
        toast.error('Authentication system not ready. Please wait and try again.');
      } else if (errorMessage.includes('Actor not available')) {
        toast.error('Backend connection not ready. Please wait and try again.');
      } else {
        toast.error(errorMessage || 'Failed to register. Please try again.');
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary/10 via-background to-accent/10 flex items-center justify-center p-4">
      <Card className="w-full max-w-md">
        <CardHeader className="space-y-1">
          <div className="flex justify-center mb-4">
            <img 
              src="/assets/generated/platform-logo-transparent.dim_200x200.png" 
              alt="Platform Logo" 
              className="h-20 w-20"
            />
          </div>
          <CardTitle className="text-2xl font-bold text-center">Welcome</CardTitle>
          <CardDescription className="text-center">
            Sign in to your account or create a new one
          </CardDescription>
        </CardHeader>
        
        <CardContent>
          <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as 'login' | 'register')}>
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="login">Login</TabsTrigger>
              <TabsTrigger value="register">Register</TabsTrigger>
            </TabsList>

            <TabsContent value="login">
              <form onSubmit={handleLogin} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="login-email">Email</Label>
                  <div className="relative">
                    <Mail className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                    <Input
                      id="login-email"
                      type="email"
                      placeholder="you@example.com"
                      value={loginEmail}
                      onChange={(e) => setLoginEmail(e.target.value)}
                      className="pl-10"
                      required
                      autoComplete="username"
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="login-password">Password</Label>
                  <div className="relative">
                    <Lock className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                    <Input
                      id="login-password"
                      type="password"
                      placeholder="••••••••"
                      value={loginPassword}
                      onChange={(e) => setLoginPassword(e.target.value)}
                      className="pl-10"
                      required
                      autoComplete="current-password"
                    />
                  </div>
                </div>

                <Button 
                  type="submit" 
                  disabled={isLoading}
                  className="w-full h-11"
                >
                  {isLoading ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Signing in...
                    </>
                  ) : (
                    <>
                      <LogIn className="mr-2 h-4 w-4" />
                      Sign In
                    </>
                  )}
                </Button>
              </form>
            </TabsContent>

            <TabsContent value="register">
              <form onSubmit={handleRegister} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="register-name">Full Name</Label>
                  <div className="relative">
                    <UserPlus className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                    <Input
                      id="register-name"
                      type="text"
                      placeholder="John Doe"
                      value={registerName}
                      onChange={(e) => setRegisterName(e.target.value)}
                      className="pl-10"
                      required
                      autoComplete="name"
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="register-email">Email</Label>
                  <div className="relative">
                    <Mail className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                    <Input
                      id="register-email"
                      type="email"
                      placeholder="you@example.com"
                      value={registerEmail}
                      onChange={(e) => setRegisterEmail(e.target.value)}
                      className="pl-10"
                      required
                      autoComplete="username"
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="register-password">Password</Label>
                  <div className="relative">
                    <Lock className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                    <Input
                      id="register-password"
                      type="password"
                      placeholder="Minimum 8 characters"
                      value={registerPassword}
                      onChange={(e) => setRegisterPassword(e.target.value)}
                      className="pl-10"
                      required
                      minLength={8}
                      autoComplete="new-password"
                    />
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Minimum 8 characters
                  </p>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="profile-type">Profile Type</Label>
                  <Select
                    value={profileType}
                    onValueChange={(value) => setProfileType(value as ProfileType)}
                  >
                    <SelectTrigger id="profile-type">
                      <SelectValue placeholder="Select profile type" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value={ProfileType.lender}>Lender</SelectItem>
                      <SelectItem value={ProfileType.borrower}>Borrower</SelectItem>
                      <SelectItem value={ProfileType.repo}>Repo Service</SelectItem>
                      <SelectItem value={ProfileType.auctioneer}>Auctioneer Service</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <Button 
                  type="submit" 
                  disabled={isLoading}
                  className="w-full h-11"
                >
                  {isLoading ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Creating account...
                    </>
                  ) : (
                    <>
                      <UserPlus className="mr-2 h-4 w-4" />
                      Create Account
                    </>
                  )}
                </Button>
              </form>
            </TabsContent>
          </Tabs>

          <div className="text-center text-sm text-muted-foreground pt-4 border-t mt-4">
            <p>
              Administrator?{' '}
              <a 
                href="/admin-login" 
                className="text-primary hover:underline font-medium inline-flex items-center gap-1"
                onClick={(e) => {
                  e.preventDefault();
                  window.location.pathname = '/admin-login';
                }}
              >
                <Shield className="h-3 w-3" />
                Admin login
              </a>
            </p>
          </div>
        </CardContent>
      </Card>

      <footer className="absolute bottom-4 left-0 right-0 text-center text-sm text-muted-foreground">
        © 2025. Built with <span className="text-destructive">♥</span> using{' '}
        <a href="https://caffeine.ai" target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">
          caffeine.ai
        </a>
      </footer>
    </div>
  );
}
