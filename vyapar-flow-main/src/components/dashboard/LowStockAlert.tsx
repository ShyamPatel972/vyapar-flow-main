import { Link } from 'react-router-dom';
import { useApp } from '@/context/AppContext';
import { Button } from '@/components/ui/button';
import { AlertTriangle, ArrowRight, Package } from 'lucide-react';
import { cn } from '@/lib/utils';

export function LowStockAlert() {
  const { getLowStockItems } = useApp();
  const lowStockItems = getLowStockItems().slice(0, 5);

  return (
    <div className="metric-card">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <h3 className="text-sm font-semibold text-foreground">Low Stock Alerts</h3>
          {lowStockItems.length > 0 && (
            <span className="flex h-5 w-5 items-center justify-center rounded-full bg-warning/10 text-warning text-xs font-medium">
              {lowStockItems.length}
            </span>
          )}
        </div>
        <Button variant="ghost" size="sm" asChild>
          <Link to="/stock" className="text-primary">
            View All
            <ArrowRight className="ml-1 h-4 w-4" />
          </Link>
        </Button>
      </div>

      {lowStockItems.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-8 text-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-success/10 mb-3">
            <Package className="h-6 w-6 text-success" />
          </div>
          <p className="text-sm text-muted-foreground">All items are well-stocked</p>
        </div>
      ) : (
        <div className="space-y-3">
          {lowStockItems.map((item) => {
            const isOutOfStock = item.quantity === 0;
            return (
              <Link 
                key={item.id} 
                to={`/stock/${item.id}`}
                className="flex items-center gap-3 p-3 rounded-lg bg-muted/50 hover:bg-muted transition-colors"
              >
                <div className={cn(
                  'flex h-8 w-8 items-center justify-center rounded-lg',
                  isOutOfStock ? 'bg-destructive/10' : 'bg-warning/10'
                )}>
                  <AlertTriangle className={cn(
                    'h-4 w-4',
                    isOutOfStock ? 'text-destructive' : 'text-warning'
                  )} />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="font-medium text-sm text-foreground truncate">
                    {item.name}
                  </p>
                  {item.category && (
                    <p className="text-xs text-muted-foreground">
                      {item.category}
                    </p>
                  )}
                </div>
                <div className="text-right">
                  <p className={cn(
                    'font-semibold font-mono-numbers text-sm',
                    isOutOfStock ? 'text-destructive' : 'text-warning'
                  )}>
                    {item.quantity} kg
                  </p>
                  <p className="text-xs text-muted-foreground">
                    ₹{item.price}/kg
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
