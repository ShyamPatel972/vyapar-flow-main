import { Link } from 'react-router-dom';
import { Plus, CreditCard, Package, FileText } from 'lucide-react';
import { Button } from '@/components/ui/button';

const actions = [
  { label: 'New Bill', icon: Plus, path: '/bills/new', variant: 'default' as const },
  { label: 'Add Payment', icon: CreditCard, path: '/bills?action=payment', variant: 'outline' as const },
  { label: 'Add Stock', icon: Package, path: '/stock/new', variant: 'outline' as const },
  { label: 'View Outstanding', icon: FileText, path: '/bills?filter=outstanding', variant: 'outline' as const },
];

export function QuickActions() {
  return (
    <div className="metric-card">
      <h3 className="text-sm font-semibold text-foreground mb-4">Quick Actions</h3>
      <div className="grid grid-cols-2 gap-3">
        {actions.map((action) => (
          <Button 
            key={action.path} 
            variant={action.variant}
            asChild
            className="justify-start h-auto py-3"
          >
            <Link to={action.path}>
              <action.icon className="mr-2 h-4 w-4" />
              {action.label}
            </Link>
          </Button>
        ))}
      </div>
    </div>
  );
}
