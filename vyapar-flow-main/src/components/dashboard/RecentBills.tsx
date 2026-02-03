import { Link } from 'react-router-dom';
import { useApp } from '@/context/AppContext';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { ArrowRight, FileText } from 'lucide-react';
import { format } from 'date-fns';
import { cn } from '@/lib/utils';

export function RecentBills() {
  const { bills } = useApp();
  
  const recentBills = [...bills]
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    .slice(0, 5);

  const getStatusClass = (status: string) => {
    switch (status) {
      case 'Paid': return 'status-paid';
      case 'Partially Paid': return 'status-partial';
      case 'Unpaid': return 'status-unpaid';
      default: return '';
    }
  };

  return (
    <div className="metric-card">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-sm font-semibold text-foreground">Recent Bills</h3>
        <Button variant="ghost" size="sm" asChild>
          <Link to="/bills" className="text-primary">
            View All
            <ArrowRight className="ml-1 h-4 w-4" />
          </Link>
        </Button>
      </div>

      {recentBills.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-8 text-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-muted mb-3">
            <FileText className="h-6 w-6 text-muted-foreground" />
          </div>
          <p className="text-sm text-muted-foreground">No bills yet</p>
          <Button asChild size="sm" className="mt-3">
            <Link to="/bills/new">Create First Bill</Link>
          </Button>
        </div>
      ) : (
        <div className="space-y-3">
          {recentBills.map((bill) => (
            <Link 
              key={bill.id} 
              to={`/bills/${bill.id}`}
              className="flex items-center justify-between p-3 rounded-lg bg-muted/50 hover:bg-muted transition-colors"
            >
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <span className="font-medium text-sm text-foreground truncate">
                    {bill.billNumber}
                  </span>
                  <Badge variant="outline" className={cn('text-xs', getStatusClass(bill.status))}>
                    {bill.status}
                  </Badge>
                </div>
                <p className="text-xs text-muted-foreground truncate mt-0.5">
                  {bill.clientName} • {format(new Date(bill.date), 'dd MMM yyyy')}
                </p>
              </div>
              <div className="text-right ml-4">
                <p className="font-semibold font-mono-numbers text-sm">
                  ₹{bill.totalAmount.toLocaleString('en-IN')}
                </p>
                {bill.pendingAmount > 0 && (
                  <p className="text-xs text-destructive font-mono-numbers">
                    Due: ₹{bill.pendingAmount.toLocaleString('en-IN')}
                  </p>
                )}
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
