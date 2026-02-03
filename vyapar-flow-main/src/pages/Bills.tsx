import { useState, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { MainLayout } from '@/components/layout/MainLayout';
import { useApp } from '@/context/AppContext';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { EmptyState } from '@/components/ui/empty-state';
import { StatusBadge, getBillStatusType } from '@/components/ui/status-badge';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Plus, Search, FileText, Eye, CreditCard } from 'lucide-react';
import { format } from 'date-fns';

export default function Bills() {
  const { bills } = useApp();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');

  const filteredBills = useMemo(() => {
    let result = [...bills];
    
    // Apply search filter
    if (search) {
      const query = search.toLowerCase();
      result = result.filter(b => 
        b.billNumber.toLowerCase().includes(query) ||
        b.clientName.toLowerCase().includes(query)
      );
    }
    
    // Apply status filter
    if (statusFilter !== 'all') {
      result = result.filter(b => b.status === statusFilter);
    }
    
    // Sort by date (newest first)
    result.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    
    return result;
  }, [bills, search, statusFilter]);

  return (
    <MainLayout 
      title="Bills" 
      subtitle={`${bills.length} total bills`}
    >
      {/* Actions Bar */}
      <div className="flex flex-col sm:flex-row gap-4 mb-6">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Search by bill number or client..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9"
          />
        </div>
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="w-full sm:w-[180px]">
            <SelectValue placeholder="Filter by status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Status</SelectItem>
            <SelectItem value="Paid">Paid</SelectItem>
            <SelectItem value="Partially Paid">Partially Paid</SelectItem>
            <SelectItem value="Unpaid">Unpaid</SelectItem>
          </SelectContent>
        </Select>
        <Button asChild className="gradient-primary">
          <Link to="/bills/new">
            <Plus className="mr-2 h-4 w-4" />
            New Bill
          </Link>
        </Button>
      </div>

      {/* Bills Table */}
      {filteredBills.length === 0 ? (
        <div className="metric-card">
          <EmptyState
            icon={FileText}
            title={search || statusFilter !== 'all' ? 'No bills found' : 'No bills yet'}
            description={
              search || statusFilter !== 'all' 
                ? 'Try adjusting your search or filters'
                : 'Create your first bill to start tracking sales'
            }
            action={
              !search && statusFilter === 'all' && (
                <Button asChild>
                  <Link to="/bills/new">
                    <Plus className="mr-2 h-4 w-4" />
                    Create First Bill
                  </Link>
                </Button>
              )
            }
          />
        </div>
      ) : (
        <div className="metric-card p-0 overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <TableHead>Bill Number</TableHead>
                <TableHead>Client</TableHead>
                <TableHead>Date</TableHead>
                <TableHead className="text-right">Total</TableHead>
                <TableHead className="text-right">Paid</TableHead>
                <TableHead className="text-right">Pending</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredBills.map((bill) => (
                <TableRow key={bill.id} className="table-row-hover">
                  <TableCell className="font-medium font-mono-numbers">
                    {bill.billNumber}
                  </TableCell>
                  <TableCell>{bill.clientName}</TableCell>
                  <TableCell className="text-muted-foreground">
                    {format(new Date(bill.date), 'dd MMM yyyy')}
                  </TableCell>
                  <TableCell className="text-right font-mono-numbers">
                    ₹{bill.totalAmount.toLocaleString('en-IN')}
                  </TableCell>
                  <TableCell className="text-right font-mono-numbers text-success">
                    ₹{bill.totalPaid.toLocaleString('en-IN')}
                  </TableCell>
                  <TableCell className="text-right font-mono-numbers text-destructive">
                    ₹{bill.pendingAmount.toLocaleString('en-IN')}
                  </TableCell>
                  <TableCell>
                    <StatusBadge status={getBillStatusType(bill.status)} />
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex justify-end gap-2">
                      <Button variant="ghost" size="icon" asChild>
                        <Link to={`/bills/${bill.id}`}>
                          <Eye className="h-4 w-4" />
                        </Link>
                      </Button>
                      {bill.pendingAmount > 0 && (
                        <Button variant="ghost" size="icon" asChild>
                          <Link to={`/bills/${bill.id}?action=payment`}>
                            <CreditCard className="h-4 w-4" />
                          </Link>
                        </Button>
                      )}
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
    </MainLayout>
  );
}
