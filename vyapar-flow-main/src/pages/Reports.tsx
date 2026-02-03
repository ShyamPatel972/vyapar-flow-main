import { MainLayout } from '@/components/layout/MainLayout';
import { useApp } from '@/context/AppContext';
import { BarChart3, TrendingUp, Users, Package, FileText, IndianRupee } from 'lucide-react';

export default function Reports() {
  const { getMetrics, bills, clients, stockItems } = useApp();
  const metrics = getMetrics();

  const formatCurrency = (value: number) => {
    return `₹${value.toLocaleString('en-IN', { minimumFractionDigits: 2 })}`;
  };

  return (
    <MainLayout 
      title="Reports" 
      subtitle="Business insights and analytics"
    >
      {/* Summary Cards */}
      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3 mb-8">
        {/* Sales Summary */}
        <div className="metric-card">
          <div className="flex items-center gap-3 mb-4">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10">
              <TrendingUp className="h-5 w-5 text-primary" />
            </div>
            <h3 className="font-semibold">Sales Summary</h3>
          </div>
          <div className="space-y-3">
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">Today's Sales</span>
              <span className="font-mono-numbers font-medium">{formatCurrency(metrics.todaySales)}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">This Month</span>
              <span className="font-mono-numbers font-medium">{formatCurrency(metrics.monthSales)}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">Total Bills</span>
              <span className="font-mono-numbers font-medium">{bills.length}</span>
            </div>
          </div>
        </div>

        {/* Collection Summary */}
        <div className="metric-card">
          <div className="flex items-center gap-3 mb-4">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-success/10">
              <IndianRupee className="h-5 w-5 text-success" />
            </div>
            <h3 className="font-semibold">Collections</h3>
          </div>
          <div className="space-y-3">
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">Today's Collections</span>
              <span className="font-mono-numbers font-medium text-success">{formatCurrency(metrics.todayCollections)}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">This Month</span>
              <span className="font-mono-numbers font-medium text-success">{formatCurrency(metrics.monthCollections)}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">Outstanding</span>
              <span className="font-mono-numbers font-medium text-destructive">{formatCurrency(metrics.totalOutstanding)}</span>
            </div>
          </div>
        </div>

        {/* Inventory Summary */}
        <div className="metric-card">
          <div className="flex items-center gap-3 mb-4">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-accent/10">
              <Package className="h-5 w-5 text-accent" />
            </div>
            <h3 className="font-semibold">Inventory</h3>
          </div>
          <div className="space-y-3">
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">Total Items</span>
              <span className="font-mono-numbers font-medium">{stockItems.length}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">Low Stock Items</span>
              <span className="font-mono-numbers font-medium text-warning">{metrics.lowStockCount}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">Inventory Value</span>
              <span className="font-mono-numbers font-medium">{formatCurrency(metrics.totalInventoryValue)}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Bill Status Distribution */}
      <div className="grid gap-6 md:grid-cols-2 mb-8">
        <div className="metric-card">
          <div className="flex items-center gap-3 mb-4">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-muted">
              <FileText className="h-5 w-5 text-muted-foreground" />
            </div>
            <h3 className="font-semibold">Bills by Status</h3>
          </div>
          <div className="space-y-4">
            {['Paid', 'Partially Paid', 'Unpaid'].map((status) => {
              const count = bills.filter(b => b.status === status).length;
              const percentage = bills.length > 0 ? (count / bills.length) * 100 : 0;
              const color = status === 'Paid' ? 'bg-success' : status === 'Partially Paid' ? 'bg-warning' : 'bg-destructive';
              
              return (
                <div key={status}>
                  <div className="flex justify-between text-sm mb-1">
                    <span>{status}</span>
                    <span className="font-mono-numbers">{count} ({percentage.toFixed(0)}%)</span>
                  </div>
                  <div className="h-2 bg-muted rounded-full overflow-hidden">
                    <div 
                      className={`h-full ${color} rounded-full transition-all duration-300`}
                      style={{ width: `${percentage}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="metric-card">
          <div className="flex items-center gap-3 mb-4">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-muted">
              <Users className="h-5 w-5 text-muted-foreground" />
            </div>
            <h3 className="font-semibold">Clients by Type</h3>
          </div>
          <div className="space-y-4">
            {['Retail', 'Wholesale', 'Other'].map((type) => {
              const count = clients.filter(c => c.clientType === type).length;
              const percentage = clients.length > 0 ? (count / clients.length) * 100 : 0;
              
              return (
                <div key={type}>
                  <div className="flex justify-between text-sm mb-1">
                    <span>{type}</span>
                    <span className="font-mono-numbers">{count} ({percentage.toFixed(0)}%)</span>
                  </div>
                  <div className="h-2 bg-muted rounded-full overflow-hidden">
                    <div 
                      className="h-full bg-primary rounded-full transition-all duration-300"
                      style={{ width: `${percentage}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Quick Stats */}
      <div className="metric-card">
        <div className="flex items-center gap-3 mb-4">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-muted">
            <BarChart3 className="h-5 w-5 text-muted-foreground" />
          </div>
          <h3 className="font-semibold">Quick Statistics</h3>
        </div>
        <div className="grid gap-4 md:grid-cols-4">
          <div className="p-4 bg-muted/50 rounded-lg text-center">
            <p className="text-2xl font-bold font-mono-numbers">{bills.length}</p>
            <p className="text-sm text-muted-foreground">Total Bills</p>
          </div>
          <div className="p-4 bg-muted/50 rounded-lg text-center">
            <p className="text-2xl font-bold font-mono-numbers">{clients.length}</p>
            <p className="text-sm text-muted-foreground">Total Clients</p>
          </div>
          <div className="p-4 bg-muted/50 rounded-lg text-center">
            <p className="text-2xl font-bold font-mono-numbers">{stockItems.length}</p>
            <p className="text-sm text-muted-foreground">Stock Items</p>
          </div>
          <div className="p-4 bg-muted/50 rounded-lg text-center">
            <p className="text-2xl font-bold font-mono-numbers">
              {bills.length > 0 
                ? formatCurrency(bills.reduce((sum, b) => sum + b.totalAmount, 0) / bills.length)
                : '₹0'
              }
            </p>
            <p className="text-sm text-muted-foreground">Avg Bill Value</p>
          </div>
        </div>
      </div>
    </MainLayout>
  );
}
