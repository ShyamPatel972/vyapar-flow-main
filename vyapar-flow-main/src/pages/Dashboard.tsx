import { MainLayout } from '@/components/layout/MainLayout';
import { MetricCard } from '@/components/dashboard/MetricCard';
import { QuickActions } from '@/components/dashboard/QuickActions';
import { RecentBills } from '@/components/dashboard/RecentBills';
import { LowStockAlert } from '@/components/dashboard/LowStockAlert';
import { OutstandingList } from '@/components/dashboard/OutstandingList';
import { SalesChart } from '@/components/dashboard/SalesChart';
import { useApp } from '@/context/AppContext';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { 
  IndianRupee, 
  CreditCard, 
  AlertCircle, 
  Package, 
  TrendingUp,
  Users,
  FileText,
  WifiOff,
  RefreshCw
} from 'lucide-react';

export default function Dashboard() {
  const { getMetrics, isBackendConnected, error, checkBackendConnection, isLoading } = useApp();
  const metrics = getMetrics();

  const formatCurrency = (value: number) => {
    if (value >= 100000) {
      return `₹${(value / 100000).toFixed(1)}L`;
    } else if (value >= 1000) {
      return `₹${(value / 1000).toFixed(1)}K`;
    }
    return `₹${value.toLocaleString('en-IN')}`;
  };

  const handleRetryConnection = async () => {
    await checkBackendConnection();
  };

  return (
    <MainLayout 
      title="Dashboard" 
      subtitle="Overview of your business performance"
    >
      {/* Connection Status Alert */}
      {!isBackendConnected && (
        <Alert className="mb-6 border-destructive/50 text-destructive dark:border-destructive [&>svg]:text-destructive">
          <WifiOff className="h-4 w-4" />
          <AlertDescription className="flex items-center justify-between">
            <span>
              Backend server is not connected. {error || 'Please ensure the backend server is running.'}
            </span>
            <Button 
              variant="outline" 
              size="sm" 
              onClick={handleRetryConnection}
              disabled={isLoading}
              className="ml-4"
            >
              <RefreshCw className={`h-4 w-4 mr-2 ${isLoading ? 'animate-spin' : ''}`} />
              Retry
            </Button>
          </AlertDescription>
        </Alert>
      )}

      {/* Top Metrics */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4 mb-6">
        <MetricCard
          title="Today's Sales"
          value={formatCurrency(metrics.todaySales)}
          icon={IndianRupee}
          iconBgClass="bg-primary/10"
        />
        <MetricCard
          title="Today's Collections"
          value={formatCurrency(metrics.todayCollections)}
          icon={CreditCard}
          iconBgClass="bg-success/10"
        />
        <MetricCard
          title="Total Outstanding"
          value={formatCurrency(metrics.totalOutstanding)}
          icon={AlertCircle}
          iconBgClass="bg-destructive/10"
        />
        <MetricCard
          title="Low Stock Items"
          value={metrics.lowStockCount}
          icon={Package}
          iconBgClass="bg-warning/10"
        />
      </div>

      {/* Secondary Metrics */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4 mb-6">
        <MetricCard
          title="This Month Sales"
          value={formatCurrency(metrics.monthSales)}
          icon={TrendingUp}
          iconBgClass="bg-primary/10"
        />
        <MetricCard
          title="Inventory Value"
          value={formatCurrency(metrics.totalInventoryValue)}
          icon={Package}
          iconBgClass="bg-accent/10"
        />
        <MetricCard
          title="Total Bills"
          value={metrics.totalBills}
          icon={FileText}
          iconBgClass="bg-muted"
        />
        <MetricCard
          title="Total Clients"
          value={metrics.totalClients}
          icon={Users}
          iconBgClass="bg-muted"
        />
      </div>

      {/* Main Content Grid */}
      <div className="grid gap-6 lg:grid-cols-3">
        {/* Left Column */}
        <div className="lg:col-span-2 space-y-6">
          <SalesChart />
          <RecentBills />
          <OutstandingList />
        </div>

        {/* Right Column */}
        <div className="space-y-6">
          <QuickActions />
          <LowStockAlert />
        </div>
      </div>
    </MainLayout>
  );
}
