import { cn } from '@/lib/utils';
import { Badge } from '@/components/ui/badge';

type StatusType = 'paid' | 'partial' | 'unpaid' | 'in-stock' | 'low-stock' | 'out-of-stock';

interface StatusBadgeProps {
  status: StatusType;
  label?: string;
  className?: string;
}

const statusConfig: Record<StatusType, { label: string; className: string }> = {
  'paid': { label: 'Paid', className: 'status-paid' },
  'partial': { label: 'Partially Paid', className: 'status-partial' },
  'unpaid': { label: 'Unpaid', className: 'status-unpaid' },
  'in-stock': { label: 'In Stock', className: 'status-in-stock' },
  'low-stock': { label: 'Low Stock', className: 'status-low-stock' },
  'out-of-stock': { label: 'Out of Stock', className: 'status-out-of-stock' },
};

export function StatusBadge({ status, label, className }: StatusBadgeProps) {
  const config = statusConfig[status];
  
  return (
    <Badge 
      variant="outline" 
      className={cn('font-medium border', config.className, className)}
    >
      {label || config.label}
    </Badge>
  );
}

export function getBillStatusType(status: string): StatusType {
  switch (status) {
    case 'Paid': return 'paid';
    case 'Partially Paid': return 'partial';
    case 'Unpaid': return 'unpaid';
    default: return 'unpaid';
  }
}

export function getStockStatusType(quantity: number, minLevel: number): StatusType {
  if (quantity === 0) return 'out-of-stock';
  if (quantity <= minLevel) return 'low-stock';
  return 'in-stock';
}
