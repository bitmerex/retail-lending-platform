import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useListApprovals, useGetAllLoans, useGetBids, useUpdateBidStatus, useGetAppUsageStats, useUpdateAppUsageStats, useUpdateOnlineStatus, useGetPaymentGatewaySettings, useUpdatePaymentGatewaySettings, useUpdateGatewayStatus } from '../../hooks/useQueries';
import { LoanType, PaymentGateway, GatewayStatus } from '../../backend';
import { Badge } from '@/components/ui/badge';
import { Clock, Gavel, TrendingDown, Users, TrendingUp, DollarSign, Activity, RefreshCw, Check, X, Settings, Eye, EyeOff, Edit, Plus, Trash2, AlertCircle } from 'lucide-react';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import { Separator } from '@/components/ui/separator';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import { toast } from 'sonner';
import type { BidStatus } from '../../hooks/useQueries';

export default function AdminTab() {
  const { data: approvals = [] } = useListApprovals();
  const { data: allLoans = [] } = useGetAllLoans();
  const { data: appStats } = useGetAppUsageStats();
  const updateStats = useUpdateAppUsageStats();
  const updateOnlineStatus = useUpdateOnlineStatus();

  // Update online status on mount and periodically
  useEffect(() => {
    updateOnlineStatus.mutate();
    const interval = setInterval(() => {
      updateOnlineStatus.mutate();
    }, 60000); // Update every minute

    return () => clearInterval(interval);
  }, []);

  const handleRefreshStats = () => {
    updateStats.mutate();
  };

  // Get defaulted loans (mortgage loans for demo)
  const defaultedLoans = allLoans.filter(loan => loan.config.loanType === LoanType.mortgage);

  const formatCurrency = (amount: bigint) => {
    return `$${Number(amount).toLocaleString()}`;
  };

  const formatLastUpdated = (timestamp: bigint) => {
    const date = new Date(Number(timestamp) / 1000000);
    return date.toLocaleString();
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-3xl font-bold tracking-tight">Admin Dashboard</h2>
        <p className="text-muted-foreground">Manage platform settings and monitor activities</p>
      </div>

      {/* App Usage Statistics Section */}
      <Card className="border-primary/20 bg-gradient-to-br from-primary/5 to-transparent">
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="flex items-center gap-2">
                <Activity className="h-5 w-5" />
                App Usage Statistics
              </CardTitle>
              <CardDescription>
                Real-time platform metrics and user activity
                {appStats && (
                  <span className="ml-2 text-xs">
                    • Last updated: {formatLastUpdated(appStats.lastUpdated)}
                  </span>
                )}
              </CardDescription>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={handleRefreshStats}
              disabled={updateStats.isPending}
            >
              <RefreshCw className={`h-4 w-4 mr-2 ${updateStats.isPending ? 'animate-spin' : ''}`} />
              Refresh
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Total Users</CardTitle>
                <Users className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">
                  {appStats ? Number(appStats.totalUsers) : 0}
                </div>
                <p className="text-xs text-muted-foreground">Registered on platform</p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Daily Registrations</CardTitle>
                <TrendingUp className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">
                  {appStats ? Number(appStats.dailyRegistrations) : 0}
                </div>
                <p className="text-xs text-muted-foreground">New users today</p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Weekly Registrations</CardTitle>
                <TrendingUp className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">
                  {appStats ? Number(appStats.weeklyRegistrations) : 0}
                </div>
                <p className="text-xs text-muted-foreground">New users this week</p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Total Deposits</CardTitle>
                <DollarSign className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">
                  {appStats ? formatCurrency(appStats.totalDeposits) : '$0'}
                </div>
                <p className="text-xs text-muted-foreground">All-time deposits</p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Total Withdrawals</CardTitle>
                <DollarSign className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">
                  {appStats ? formatCurrency(appStats.totalWithdrawals) : '$0'}
                </div>
                <p className="text-xs text-muted-foreground">All-time withdrawals</p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Online Users</CardTitle>
                <Activity className="h-4 w-4 text-green-500" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">
                  {appStats ? Number(appStats.onlineUsers) : 0}
                </div>
                <p className="text-xs text-muted-foreground">Currently active</p>
              </CardContent>
            </Card>
          </div>
        </CardContent>
      </Card>

      <Tabs defaultValue="bidding" className="space-y-6">
        <TabsList>
          <TabsTrigger value="bidding">Bidding Activities</TabsTrigger>
          <TabsTrigger value="payment-gateways">Payment Gateway Settings</TabsTrigger>
        </TabsList>

        <TabsContent value="bidding" className="space-y-6">
          <div className="grid gap-4 md:grid-cols-3">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Defaulted Loans</CardTitle>
                <TrendingDown className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{defaultedLoans.length}</div>
                <p className="text-xs text-muted-foreground">Available for bidding</p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Total Bids</CardTitle>
                <Gavel className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">0</div>
                <p className="text-xs text-muted-foreground">Across all loans</p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Pending Review</CardTitle>
                <Clock className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">0</div>
                <p className="text-xs text-muted-foreground">Awaiting decision</p>
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader>
              <CardTitle>Bidding Activity</CardTitle>
              <CardDescription>Monitor and manage bids on defaulted loans</CardDescription>
            </CardHeader>
            <CardContent>
              {defaultedLoans.length === 0 ? (
                <div className="text-center py-12 text-muted-foreground">
                  <TrendingDown className="h-12 w-12 mx-auto mb-4 opacity-50" />
                  <p>No defaulted loans with bidding activity</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {defaultedLoans.map((loan) => (
                    <LoanBiddingCard key={loan.id.toString()} loan={loan} />
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="payment-gateways" className="space-y-6">
          <PaymentGatewaySettings />
        </TabsContent>
      </Tabs>
    </div>
  );
}

function LoanBiddingCard({ loan }: { loan: { id: bigint; config: any } }) {
  const { data: bids = [] } = useGetBids(loan.id);
  const updateBidStatus = useUpdateBidStatus();

  const handleUpdateBidStatus = (bidder: any, status: BidStatus) => {
    updateBidStatus.mutate({
      loanId: loan.id,
      bidder,
      status,
    });
  };

  const getLoanTypeLabel = (type: LoanType): string => {
    switch (type) {
      case LoanType.business: return 'Business';
      case LoanType.mortgage: return 'Mortgage';
      case LoanType.startup: return 'Startup';
      default: return 'Unknown';
    }
  };

  const getBidStatusVariant = (status: string): 'default' | 'destructive' | 'secondary' => {
    switch (status) {
      case 'accepted': return 'default';
      case 'rejected': return 'destructive';
      default: return 'secondary';
    }
  };

  const getBidStatusLabel = (status: string): string => {
    switch (status) {
      case 'pending': return 'Pending';
      case 'accepted': return 'Accepted';
      case 'rejected': return 'Rejected';
      default: return 'Unknown';
    }
  };

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="text-base">
              {getLoanTypeLabel(loan.config.loanType)} Loan #{loan.id.toString()}
            </CardTitle>
            <CardDescription>
              ${Number(loan.config.amount).toLocaleString()} • {bids.length} bid(s)
            </CardDescription>
          </div>
          <Badge variant="destructive">Defaulted</Badge>
        </div>
      </CardHeader>
      <CardContent>
        {bids.length === 0 ? (
          <p className="text-sm text-muted-foreground">No bids placed yet</p>
        ) : (
          <ScrollArea className="h-[200px]">
            <div className="space-y-3">
              {bids.map((bid, idx) => {
                const bidderStr = bid.bidder.toString();
                return (
                  <div key={idx} className="p-3 rounded-lg border space-y-2">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="font-medium">${Number(bid.amount).toLocaleString()}</p>
                        <p className="text-xs text-muted-foreground font-mono">
                          {bidderStr.substring(0, 20)}...
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {new Date(Number(bid.timestamp) / 1000000).toLocaleString()}
                        </p>
                      </div>
                      <Badge variant={getBidStatusVariant(bid.status.__kind__)}>
                        {getBidStatusLabel(bid.status.__kind__)}
                      </Badge>
                    </div>
                    {bid.status.__kind__ === 'pending' && (
                      <div className="flex gap-2">
                        <Button
                          size="sm"
                          variant="outline"
                          className="flex-1"
                          onClick={() => handleUpdateBidStatus(bid.bidder, { __kind__: 'accepted' })}
                          disabled={updateBidStatus.isPending}
                        >
                          <Check className="mr-1 h-3 w-3" />
                          Accept
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          className="flex-1"
                          onClick={() => handleUpdateBidStatus(bid.bidder, { __kind__: 'rejected' })}
                          disabled={updateBidStatus.isPending}
                        >
                          <X className="mr-1 h-3 w-3" />
                          Reject
                        </Button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </ScrollArea>
        )}
      </CardContent>
    </Card>
  );
}

function PaymentGatewaySettings() {
  const { data: gatewaySettings } = useGetPaymentGatewaySettings();
  const updateSettings = useUpdatePaymentGatewaySettings();
  const updateStatus = useUpdateGatewayStatus();

  const [editingGateway, setEditingGateway] = useState<PaymentGateway | null>(null);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [gatewayToRemove, setGatewayToRemove] = useState<PaymentGateway | null>(null);

  const gateways = [
    { 
      id: PaymentGateway.stripe, 
      name: 'Stripe', 
      logo: '/assets/generated/payment-gateway-icon-transparent.dim_48x48.png',
      description: 'Accept credit and debit card payments worldwide'
    },
    { 
      id: PaymentGateway.paypal, 
      name: 'PayPal', 
      logo: '/assets/generated/paypal-logo-transparent.dim_64x64.png',
      description: 'Accept PayPal and credit card payments globally'
    },
    { 
      id: PaymentGateway.adyen, 
      name: 'Adyen', 
      logo: '/assets/generated/adyen-logo-transparent.dim_64x64.png',
      description: 'Global payment processing platform with local methods'
    },
  ];

  const getGatewayConfig = (gateway: PaymentGateway) => {
    if (!gatewaySettings) return null;
    switch (gateway) {
      case PaymentGateway.stripe:
        return gatewaySettings.stripe;
      case PaymentGateway.paypal:
        return gatewaySettings.paypal;
      case PaymentGateway.adyen:
        return gatewaySettings.adyen;
      default:
        return null;
    }
  };

  const handleToggleStatus = (gateway: PaymentGateway) => {
    const config = getGatewayConfig(gateway);
    if (!config) return;

    const newStatus = config.status === GatewayStatus.active ? GatewayStatus.inactive : GatewayStatus.active;
    updateStatus.mutate({ gateway, status: newStatus });
  };

  const handleEditGateway = (gateway: PaymentGateway) => {
    setEditingGateway(gateway);
    setIsDialogOpen(true);
  };

  const handleRemoveGateway = (gateway: PaymentGateway) => {
    if (!gatewaySettings) return;

    const updatedSettings = { ...gatewaySettings };
    switch (gateway) {
      case PaymentGateway.stripe:
        updatedSettings.stripe = undefined;
        break;
      case PaymentGateway.paypal:
        updatedSettings.paypal = undefined;
        break;
      case PaymentGateway.adyen:
        updatedSettings.adyen = undefined;
        break;
    }

    updateSettings.mutate(updatedSettings);
    setGatewayToRemove(null);
    toast.success('Gateway removed successfully');
  };

  const getStatusBadge = (status: GatewayStatus) => {
    switch (status) {
      case GatewayStatus.active:
        return (
          <Badge className="bg-green-500 hover:bg-green-600">
            <img src="/assets/generated/active-status-icon-transparent.dim_24x24.png" alt="" className="h-3 w-3 mr-1 inline" />
            Active
          </Badge>
        );
      case GatewayStatus.inactive:
        return (
          <Badge variant="secondary">
            <img src="/assets/generated/inactive-status-icon-transparent.dim_24x24.png" alt="" className="h-3 w-3 mr-1 inline" />
            Inactive
          </Badge>
        );
      case GatewayStatus.error:
        return (
          <Badge variant="destructive">
            <AlertCircle className="h-3 w-3 mr-1 inline" />
            Error
          </Badge>
        );
      default:
        return <Badge variant="outline">Unknown</Badge>;
    }
  };

  const maskCredentials = (credentials: string) => {
    if (!credentials || credentials.length < 8) return '••••••••';
    return credentials.slice(0, 4) + '••••••••' + credentials.slice(-4);
  };

  return (
    <div className="space-y-6">
      <Card className="border-primary/20 bg-gradient-to-br from-accent/5 to-transparent">
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="flex items-center gap-2">
                <img src="/assets/generated/payment-gateway-settings-icon-transparent.dim_48x48.png" alt="" className="h-6 w-6" />
                Payment Gateway Management
              </CardTitle>
              <CardDescription>
                Configure and manage payment gateway integrations for fiat transactions
              </CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {gateways.map((gateway) => {
              const config = getGatewayConfig(gateway.id);
              const isConfigured = !!config;

              return (
                <Card key={gateway.id} className="overflow-hidden border-2 hover:border-primary/30 transition-colors">
                  <CardHeader className="pb-3 bg-gradient-to-r from-muted/30 to-transparent">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div className="p-2 rounded-lg bg-background border">
                          <img src={gateway.logo} alt={gateway.name} className="h-8 w-8" />
                        </div>
                        <div>
                          <CardTitle className="text-base flex items-center gap-2">
                            {gateway.name}
                            {isConfigured && getStatusBadge(config.status)}
                          </CardTitle>
                          <CardDescription className="text-xs mt-1">{gateway.description}</CardDescription>
                        </div>
                      </div>
                      {!isConfigured && <Badge variant="outline">Not Configured</Badge>}
                    </div>
                  </CardHeader>
                  <CardContent className="pt-4">
                    {isConfigured ? (
                      <div className="space-y-4">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                          <div className="space-y-1">
                            <p className="text-muted-foreground text-xs font-medium">API Credentials</p>
                            <div className="flex items-center gap-2">
                              <code className="text-xs bg-muted px-2 py-1 rounded font-mono">
                                {maskCredentials(config.credentials)}
                              </code>
                            </div>
                          </div>
                          <div className="space-y-1">
                            <p className="text-muted-foreground text-xs font-medium">Last Updated</p>
                            <p className="text-xs">
                              {new Date(Number(config.lastUpdated) / 1000000).toLocaleString()}
                            </p>
                          </div>
                        </div>

                        <Separator />

                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-3">
                            <Switch
                              checked={config.status === GatewayStatus.active}
                              onCheckedChange={() => handleToggleStatus(gateway.id)}
                              disabled={updateStatus.isPending}
                            />
                            <div>
                              <p className="text-sm font-medium">
                                {config.status === GatewayStatus.active ? 'Gateway Enabled' : 'Gateway Disabled'}
                              </p>
                              <p className="text-xs text-muted-foreground">
                                {config.status === GatewayStatus.active 
                                  ? 'Users can make transactions through this gateway' 
                                  : 'Gateway is currently disabled for transactions'}
                              </p>
                            </div>
                          </div>
                        </div>

                        <Separator />

                        <div className="flex gap-2">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => handleEditGateway(gateway.id)}
                            className="flex-1"
                          >
                            <Edit className="h-4 w-4 mr-2" />
                            Edit Configuration
                          </Button>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => setGatewayToRemove(gateway.id)}
                            className="flex-1 text-destructive hover:text-destructive"
                          >
                            <Trash2 className="h-4 w-4 mr-2" />
                            Remove Gateway
                          </Button>
                        </div>
                      </div>
                    ) : (
                      <div className="text-center py-6">
                        <div className="mb-4">
                          <Settings className="h-12 w-12 mx-auto text-muted-foreground/50" />
                        </div>
                        <p className="text-sm text-muted-foreground mb-4">
                          This gateway has not been configured yet. Add your API credentials to enable {gateway.name} payments.
                        </p>
                        <Button
                          variant="default"
                          size="sm"
                          onClick={() => handleEditGateway(gateway.id)}
                        >
                          <Plus className="h-4 w-4 mr-2" />
                          Configure {gateway.name}
                        </Button>
                      </div>
                    )}
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </CardContent>
      </Card>

      <GatewayConfigDialog
        gateway={editingGateway}
        isOpen={isDialogOpen}
        onClose={() => {
          setIsDialogOpen(false);
          setEditingGateway(null);
        }}
        currentConfig={editingGateway ? getGatewayConfig(editingGateway) : null}
        onSave={(config) => {
          if (!editingGateway) return;

          const updatedSettings = gatewaySettings || { stripe: undefined, paypal: undefined, adyen: undefined };
          switch (editingGateway) {
            case PaymentGateway.stripe:
              updatedSettings.stripe = config;
              break;
            case PaymentGateway.paypal:
              updatedSettings.paypal = config;
              break;
            case PaymentGateway.adyen:
              updatedSettings.adyen = config;
              break;
          }

          updateSettings.mutate(updatedSettings);
          setIsDialogOpen(false);
          setEditingGateway(null);
        }}
      />

      <AlertDialog open={!!gatewayToRemove} onOpenChange={() => setGatewayToRemove(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Remove Payment Gateway</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to remove this payment gateway? This will disable all transactions through this gateway and remove the stored credentials. This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => gatewayToRemove && handleRemoveGateway(gatewayToRemove)}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              Remove Gateway
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

function GatewayConfigDialog({
  gateway,
  isOpen,
  onClose,
  currentConfig,
  onSave,
}: {
  gateway: PaymentGateway | null;
  isOpen: boolean;
  onClose: () => void;
  currentConfig: any;
  onSave: (config: any) => void;
}) {
  const [credentials, setCredentials] = useState('');
  const [settings, setSettings] = useState('');
  const [showCredentials, setShowCredentials] = useState(false);

  useEffect(() => {
    if (currentConfig) {
      setCredentials(currentConfig.credentials || '');
      setSettings(currentConfig.settings || '');
    } else {
      setCredentials('');
      setSettings('');
    }
  }, [currentConfig, isOpen]);

  const handleSave = () => {
    // Validate JSON settings if provided
    if (settings.trim()) {
      try {
        JSON.parse(settings);
      } catch (e) {
        toast.error('Invalid JSON format in configuration settings');
        return;
      }
    }

    const config = {
      credentials,
      settings: settings.trim() || '{}',
      status: currentConfig?.status || GatewayStatus.inactive,
      lastUpdated: BigInt(Date.now() * 1000000),
    };
    onSave(config);
  };

  const getGatewayName = () => {
    if (!gateway) return '';
    switch (gateway) {
      case PaymentGateway.stripe: return 'Stripe';
      case PaymentGateway.paypal: return 'PayPal';
      case PaymentGateway.adyen: return 'Adyen';
      default: return '';
    }
  };

  const getGatewayPlaceholder = () => {
    if (!gateway) return '';
    switch (gateway) {
      case PaymentGateway.stripe: return 'sk_live_...';
      case PaymentGateway.paypal: return 'client_id:secret';
      case PaymentGateway.adyen: return 'api_key_...';
      default: return '';
    }
  };

  const getGatewayInstructions = () => {
    if (!gateway) return '';
    switch (gateway) {
      case PaymentGateway.stripe:
        return 'Enter your Stripe Secret Key (starts with sk_live_ or sk_test_)';
      case PaymentGateway.paypal:
        return 'Enter your PayPal Client ID and Secret in the format: client_id:secret';
      case PaymentGateway.adyen:
        return 'Enter your Adyen API Key from your Adyen dashboard';
      default:
        return '';
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <img src="/assets/generated/gateway-config-icon-transparent.dim_48x48.png" alt="" className="h-6 w-6" />
            {currentConfig ? 'Edit' : 'Configure'} {getGatewayName()}
          </DialogTitle>
          <DialogDescription>
            {currentConfig 
              ? `Update the API credentials and configuration settings for ${getGatewayName()}`
              : `Enter the API credentials and configuration settings to enable ${getGatewayName()} payments`
            }
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6 py-4">
          <div className="space-y-3">
            <Label htmlFor="credentials" className="flex items-center gap-2 text-base">
              <img src="/assets/generated/gateway-credentials-icon-transparent.dim_48x48.png" alt="" className="h-5 w-5" />
              API Credentials *
            </Label>
            <div className="relative">
              <Input
                id="credentials"
                type={showCredentials ? 'text' : 'password'}
                value={credentials}
                onChange={(e) => setCredentials(e.target.value)}
                placeholder={getGatewayPlaceholder()}
                className="pr-10 font-mono"
              />
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="absolute right-0 top-0 h-full px-3 hover:bg-transparent"
                onClick={() => setShowCredentials(!showCredentials)}
              >
                {showCredentials ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </Button>
            </div>
            <p className="text-xs text-muted-foreground">
              {getGatewayInstructions()}
            </p>
          </div>

          <Separator />

          <div className="space-y-3">
            <Label htmlFor="settings" className="text-base">Configuration Settings (JSON)</Label>
            <Textarea
              id="settings"
              value={settings}
              onChange={(e) => setSettings(e.target.value)}
              placeholder='{"webhookUrl": "https://example.com/webhook", "allowedCountries": ["US", "CA", "GB"]}'
              rows={8}
              className="font-mono text-sm"
            />
            <p className="text-xs text-muted-foreground">
              Enter additional configuration settings in JSON format. This is optional but can include webhook URLs, allowed countries, currency settings, etc.
            </p>
          </div>

          {currentConfig && (
            <div className="rounded-lg border bg-muted/50 p-4">
              <div className="flex items-start gap-2">
                <AlertCircle className="h-5 w-5 text-muted-foreground mt-0.5" />
                <div className="space-y-1">
                  <p className="text-sm font-medium">Current Status</p>
                  <p className="text-xs text-muted-foreground">
                    This gateway is currently {currentConfig.status === GatewayStatus.active ? 'active' : 'inactive'}. 
                    You can change the status after saving using the toggle switch.
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button onClick={handleSave} disabled={!credentials.trim()}>
            <Check className="h-4 w-4 mr-2" />
            {currentConfig ? 'Update' : 'Save'} Configuration
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
