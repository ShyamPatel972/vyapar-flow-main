import { Link } from 'react-router-dom';
import { useApp } from '@/context/AppContext';
import { Button } from '@/components/ui/button';
import { ArrowRight, AlertCircle, CheckCircle } from 'lucide-react';
import { differenceInDays } from 'date-fns';
import { cn } from '@/lib/utils';

export function OutstandingList() {
  const { getOutstandingBills } = useApp();
  const outstandingBills = getOutstandingBills().slice(0, 5);

  return (
    <div className="metric-card">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <h3 className="text-sm font-semibold text-foreground">Outstanding Payments</h3>
          {outstandingBills.length > 0 && (
            <span className="flex h-5 w-5 items-center justify-center rounded-full bg-destructive/10 text-destructive text-xs font-medium">
              {outstandingBills.length}
            </span>
          )}
        </div>
        <Button variant="ghost" size="sm" asChild>
          <Link to="/bills?filter=outstanding" className="text-primary">
            View All
            <ArrowRight className="ml-1 h-4 w-4" />
          </Link>
        </Button>
      </div>

      {outstandingBills.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-8 text-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-success/10 mb-3">
            <CheckCircle className="h-6 w-6 text-success" />
          </div>
          <p className="text-sm text-muted-foreground">No outstanding payments</p>
        </div>
      ) : (
        <div className="space-y-3">
          {outstandingBills.map((bill) => {
            const daysOverdue = differenceInDays(new Date(), new Date(bill.date));
            const isOverdue = daysOverdue > 30;
            
            return (
              <Link 
                key={bill.id} 
                to={`/bills/${bill.id}`}
                className="flex items-center gap-3 p-3 rounded-lg bg-muted/50 hover:bg-muted transition-colors"
              >
                <div className={cn(
                  'flex h-8 w-8 items-center justify-center rounded-lg',
                  isOverdue ? 'bg-destructive/10' : 'bg-warning/10'
                )}>
                  <AlertCircle className={cn(
                    'h-4 w-4',
                    isOverdue ? 'text-destructive' : 'text-warning'
                  )} />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="font-medium text-sm text-foreground truncate">
                    {bill.clientName}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Bill: {bill.billNumber}
                  </p>
                </div>
                <div className="text-right">
                  <p className="font-semibold font-mono-numbers text-sm text-destructive">
                    ₹{bill.pendingAmount.toLocaleString('en-IN')}
                  </p>
                  <p className={cn(
                    'text-xs',
                    isOverdue ? 'text-destructive' : 'text-muted-foreground'
                  )}>
                    {daysOverdue} days
                  </p>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
