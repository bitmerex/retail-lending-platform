import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useAuth } from '../hooks/useAuth';
import { Loader2, Mail, Lock, Shield, UserPlus, AlertCircle } from 'lucide-react';
import { toast } from 'sonner';
import { ProfileType } from '../backend';
import { Alert, AlertDescription } from '@/components/ui/alert';

export default function AdminLoginPage() {
  const { login, register } = useAuth();
  const [isLoading, setIsLoading] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [showRegister, setShowRegister] = useState(false);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);

    try {
      // Login using admin-specific endpoint with exact credentials
      await login(email.trim(), password, true);
      toast.success('Admin login successful!');
      // Redirect will happen automatically via App.tsx
    } catch (error: any) {
      console.error('Admin login error:', error);
      
      const errorMessage = error.message || '';
      
      // Handle specific error cases
      if (errorMessage.includes('Invalid admin credentials')) {
        toast.error('Invalid admin credentials. Please verify your email and password.');
      } else if (errorMessage.includes('Invalid email or password')) {
        toast.error('Invalid email or password. Please try again.');
      } else if (errorMessage.includes('not have admin privileges')) {
        toast.error('This account does not have admin privileges.');
      } else if (errorMessage.includes('not verified')) {
        toast.error('Admin account is not verified.');
      } else if (errorMessage.includes('User not found')) {
        toast.error('Admin account not found. Please register first.');
        setShowRegister(true);
      } else if (errorMessage.includes('Identity not available')) {
        toast.error('Authentication system not ready. Please wait and try again.');
      } else if (errorMessage.includes('Actor not available')) {
        toast.error('Backend connection not ready. Please wait and try again.');
      } else {
        toast.error(errorMessage || 'Login failed. Please verify your credentials.');
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);

    try {
      const trimmedEmail = email.trim();
      
      // Validate that this is the admin email
      if (trimmedEmail !== 'ositaegeonu@gmail.com') {
        toast.error('Only ositaegeonu@gmail.com can register as admin.');
        setIsLoading(false);
        return;
      }

      // Validate password strength
      if (password.length < 8) {
        toast.error('Password must be at least 8 characters long.');
        setIsLoading(false);
        return;
      }

      // Register as admin (the backend will automatically assign admin role for ositaegeonu@gmail.com)
      await register(trimmedEmail, password, name || 'System Administrator', ProfileType.lender);
      toast.success('Admin account created successfully! You are now logged in.');
      // Redirect will happen automatically via App.tsx
    } catch (error: any) {
      console.error('Admin registration error:', error);
      
      const errorMessage = error.message || '';
      
      if (errorMessage.includes('already exists')) {
        toast.error('Admin account already exists. Please try logging in.');
        setShowRegister(false);
      } else if (errorMessage.includes('Invalid email format')) {
        toast.error('Invalid email format.');
      } else if (errorMessage.includes('Password must be at least')) {
        toast.error('Password must be at least 8 characters long.');
      } else if (errorMessage.includes('Identity not available')) {
        toast.error('Authentication system not ready. Please wait and try again.');
      } else if (errorMessage.includes('Actor not available')) {
        toast.error('Backend connection not ready. Please wait and try again.');
      } else {
        toast.error(errorMessage || 'Failed to create admin account.');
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
            <div className="h-16 w-16 rounded-full bg-primary/10 flex items-center justify-center">
              <Shield className="h-8 w-8 text-primary" />
            </div>
          </div>
          <CardTitle className="text-2xl font-bold text-center">
            {showRegister ? 'Register Admin Account' : 'Admin Login'}
          </CardTitle>
          <CardDescription className="text-center">
            {showRegister 
              ? 'Create your administrator account to get started'
              : 'Sign in with your administrator credentials'
            }
          </CardDescription>
        </CardHeader>
        
        <CardContent>
          {showRegister && (
            <Alert className="mb-4">
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>
                Only <strong>ositaegeonu@gmail.com</strong> can register as an administrator.
              </AlertDescription>
            </Alert>
          )}

          {!showRegister ? (
            <form onSubmit={handleLogin} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="admin-email">Admin Email</Label>
                <div className="relative">
                  <Mail className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                  <Input
                    id="admin-email"
                    type="email"
                    placeholder="ositaegeonu@gmail.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="pl-10"
                    required
                    autoComplete="username"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="admin-password">Password</Label>
                <div className="relative">
                  <Lock className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                  <Input
                    id="admin-password"
                    type="password"
                    placeholder="••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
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
                    <Shield className="mr-2 h-4 w-4" />
                    Admin Sign In
                  </>
                )}
              </Button>

              <div className="text-center">
                <Button
                  type="button"
                  variant="link"
                  onClick={() => setShowRegister(true)}
                  className="text-sm"
                >
                  Need to create an admin account?
                </Button>
              </div>
            </form>
          ) : (
            <form onSubmit={handleRegister} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="admin-name">Full Name</Label>
                <div className="relative">
                  <UserPlus className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                  <Input
                    id="admin-name"
                    type="text"
                    placeholder="System Administrator"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="pl-10"
                    required
                    autoComplete="name"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="register-email">Admin Email</Label>
                <div className="relative">
                  <Mail className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                  <Input
                    id="register-email"
                    type="email"
                    placeholder="ositaegeonu@gmail.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="pl-10"
                    required
                    autoComplete="username"
                  />
                </div>
                <p className="text-xs text-muted-foreground">
                  Must be <strong>ositaegeonu@gmail.com</strong> for admin privileges
                </p>
              </div>

              <div className="space-y-2">
                <Label htmlFor="register-password">Password</Label>
                <div className="relative">
                  <Lock className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                  <Input
                    id="register-password"
                    type="password"
                    placeholder="Minimum 8 characters"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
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
                    Create Admin Account
                  </>
                )}
              </Button>

              <div className="text-center">
                <Button
                  type="button"
                  variant="link"
                  onClick={() => setShowRegister(false)}
                  className="text-sm"
                >
                  Already have an account? Sign in
                </Button>
              </div>
            </form>
          )}

          <div className="text-center text-sm text-muted-foreground pt-4 border-t mt-4">
            <p>
              Not an admin?{' '}
              <a 
                href="/" 
                className="text-primary hover:underline font-medium"
                onClick={(e) => {
                  e.preventDefault();
                  window.location.pathname = '/';
                }}
              >
                User login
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
