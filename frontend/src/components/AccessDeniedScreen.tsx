import { useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { useAuth } from '../hooks/useAuth';
import { useIsUserApproved, useRequestApproval } from '../hooks/useQueries';
import { useQueryClient } from '@tanstack/react-query';
import { AlertCircle, Clock, Loader2 } from 'lucide-react';
import { toast } from 'sonner';

export default function AccessDeniedScreen() {
  const { logout } = useAuth();
  const { data: isApproved, refetch } = useIsUserApproved();
  const requestApproval = useRequestApproval();
  const queryClient = useQueryClient();

  // Poll for approval status every 5 seconds
  useEffect(() => {
    const interval = setInterval(() => {
      refetch();
    }, 5000);

    return () => clearInterval(interval);
  }, [refetch]);

  // Automatically redirect when approved
  useEffect(() => {
    if (isApproved) {
      queryClient.invalidateQueries();
      toast.success('Your account has been approved!');
    }
  }, [isApproved, queryClient]);

  const handleRequestApproval = async () => {
    try {
      await requestApproval.mutateAsync();
      toast.success('Approval request submitted successfully');
    } catch (error: any) {
      console.error('Request approval error:', error);
      toast.error(`Failed to request approval: ${error.message}`);
    }
  };

  const handleLogout = () => {
    logout();
    queryClient.clear();
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary/10 via-background to-accent/10 flex items-center justify-center p-4">
      <Card className="w-full max-w-md">
        <CardHeader className="space-y-1">
          <div className="flex justify-center mb-4">
            <div className="h-16 w-16 rounded-full bg-warning/10 flex items-center justify-center">
              <Clock className="h-8 w-8 text-warning" />
            </div>
          </div>
          <CardTitle className="text-2xl font-bold text-center">Pending Approval</CardTitle>
          <CardDescription className="text-center">
            Your account is awaiting admin approval
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-4">
          <div className="bg-muted/50 rounded-lg p-4 space-y-2">
            <div className="flex items-start gap-2">
              <AlertCircle className="h-5 w-5 text-muted-foreground mt-0.5" />
              <div className="space-y-1">
                <p className="text-sm font-medium">What's Next?</p>
                <p className="text-sm text-muted-foreground">
                  An administrator will review your account shortly. You'll be automatically redirected once approved.
                </p>
              </div>
            </div>
          </div>

          <div className="space-y-2">
            <Button 
              onClick={handleRequestApproval}
              disabled={requestApproval.isPending}
              className="w-full"
              variant="outline"
            >
              {requestApproval.isPending ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Requesting...
                </>
              ) : (
                'Request Approval'
              )}
            </Button>

            <Button 
              onClick={handleLogout}
              variant="ghost"
              className="w-full"
            >
              Logout
            </Button>
          </div>

          <div className="text-center text-xs text-muted-foreground">
            <p>Checking approval status automatically...</p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
