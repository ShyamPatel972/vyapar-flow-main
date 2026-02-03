import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { MainLayout } from '@/components/layout/MainLayout';
import { useApp } from '@/context/AppContext';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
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
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';
import { ArrowLeft, CreditCard, Printer, User, Calendar, Receipt, Loader2 } from 'lucide-react';
import { format } from 'date-fns';
import { cn } from '@/lib/utils';
import { Bill } from '@/types';

export default function BillDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { toast } = useToast();
  const { getBillById, getClientById, addPaymentToBill, fetchBillDetails } = useApp();
  
  const [bill, setBill] = useState<Bill | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [paymentOpen, setPaymentOpen] = useState(false);
  const [paymentAmount, setPaymentAmount] = useState('');
  const [paymentMode, setPaymentMode] = useState<'Cash' | 'UPI'>('Cash');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Load bill details
  useEffect(() => {
    const loadBillDetails = async () => {
      if (!id) {
        console.log('❌ No bill ID provided');
        setIsLoading(false);
        return;
      }

      console.log('🔍 Loading bill details for ID:', id);
      setIsLoading(true);
      
      try {
        // First try to get from local state
        let billData = getBillById(id);
        console.log('📋 Local bill data:', billData);
        
        // If not found locally, fetch from backend
        if (!billData) {
          console.log('🔄 Bill not found locally, fetching from backend...');
          billData = await fetchBillDetails(id);
          console.log('📡 Fetched bill data:', billData);
        }
        
        if (billData) {
          console.log('✅ Setting bill data:', billData);
          setBill(billData);
        } else {
          console.log('❌ No bill data found');
          setBill(null);
        }
      } catch (error) {
        console.error('❌ Error loading bill details:', error);
        setBill(null);
        toast({
          title: 'Error',
          description: 'Failed to load bill details',
          variant: 'destructive',
        });
      } finally {
        setIsLoading(false);
      }
    };

    loadBillDetails();
  }, [id, getBillById, fetchBillDetails, toast]);

  const client = bill ? getClientById(bill.clientId) : undefined;

  if (isLoading) {
    return (
      <MainLayout title="Loading Bill...">
        <div className="flex items-center justify-center py-12">
          <Loader2 className="h-8 w-8 animate-spin" />
        </div>
      </MainLayout>
    );
  }

  if (!bill) {
    return (
      <MainLayout title="Bill Not Found">
        <div className="text-center py-12">
          <p className="text-muted-foreground mb-4">The bill you're looking for doesn't exist.</p>
          <Button asChild>
            <Link to="/bills">Back to Bills</Link>
          </Button>
        </div>
      </MainLayout>
    );
  }

  const handleAddPayment = async () => {
    const amount = parseFloat(paymentAmount);
    
    console.log('💰 Adding payment:', { amount, paymentMode, billId: bill.id });
    
    if (!amount || amount <= 0) {
      toast({
        title: 'Invalid Amount',
        description: 'Please enter a valid payment amount',
        variant: 'destructive',
      });
      return;
    }

    if (amount > bill.pendingAmount) {
      toast({
        title: 'Amount Too High',
        description: `Maximum payment allowed is ₹${bill.pendingAmount.toFixed(2)}`,
        variant: 'destructive',
      });
      return;
    }

    setIsSubmitting(true);
    
    try {
      console.log('📞 Calling addPaymentToBill...');
      const result = await addPaymentToBill(bill.id, {
        amount,
        date: new Date(),
        mode: paymentMode,
      });

      console.log('📡 Payment result:', result);

      if (result.success) {
        toast({
          title: 'Payment Added',
          description: `Payment of ₹${amount.toFixed(2)} recorded successfully`,
        });
        setPaymentOpen(false);
        setPaymentAmount('');
      } else {
        console.error('❌ Payment failed:', result.error);
        toast({
          title: 'Error',
          description: result.error || 'Failed to add payment',
          variant: 'destructive',
        });
      }
    } catch (error) {
      console.error('❌ Payment error:', error);
      toast({
        title: 'Error',
        description: 'Failed to add payment. Please try again.',
        variant: 'destructive',
      });
    }

    setIsSubmitting(false);
  };

  return (
    <MainLayout 
      title={`Bill ${bill.billNumber}`} 
      subtitle={`Created on ${format(new Date(bill.createdAt), 'PPP')}`}
    >
      {/* Back Button */}
      <Button variant="ghost" onClick={() => navigate('/bills')} className="mb-6">
        <ArrowLeft className="mr-2 h-4 w-4" />
        Back to Bills
      </Button>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Left Column - Main Info */}
        <div className="lg:col-span-2 space-y-6">
          {/* Bill Header */}
          <div className="metric-card">
            <div className="flex items-start justify-between mb-4">
              <div className="flex items-center gap-3">
                <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-primary/10">
                  <Receipt className="h-6 w-6 text-primary" />
                </div>
                <div>
                  <h2 className="text-xl font-bold font-mono-numbers">{bill.billNumber}</h2>
                  <p className="text-sm text-muted-foreground">
                    {format(new Date(bill.date), 'EEEE, MMMM d, yyyy')}
                  </p>
                </div>
              </div>
              <StatusBadge status={getBillStatusType(bill.status)} />
            </div>

            {/* Client Info */}
            <div className="flex items-center gap-3 p-4 bg-muted/50 rounded-lg">
              <User className="h-5 w-5 text-muted-foreground" />
              <div>
                <p className="font-medium">{bill.clientName}</p>
                {client && <p className="text-sm text-muted-foreground">{client.phone}</p>}
              </div>
            </div>
          </div>

          {/* Line Items */}
          <div className="metric-card">
            <h3 className="text-lg font-semibold mb-4">Items</h3>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Item</TableHead>
                  <TableHead className="text-right">Quantity (kg)</TableHead>
                  <TableHead className="text-right">Price/kg</TableHead>
                  <TableHead className="text-right">Total</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {bill.lineItems.map((item) => (
                  <TableRow key={item.id}>
                    <TableCell className="font-medium">{item.itemName}</TableCell>
                    <TableCell className="text-right font-mono-numbers">{item.quantity} kg</TableCell>
                    <TableCell className="text-right font-mono-numbers">
                      ₹{item.pricePerUnit.toLocaleString('en-IN')}/kg
                    </TableCell>
                    <TableCell className="text-right font-mono-numbers font-medium">
                      ₹{item.totalPrice.toLocaleString('en-IN')}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>

          {/* Payment History */}
          <div className="metric-card">
            <h3 className="text-lg font-semibold mb-4">Payment History</h3>
            {bill.payments.length === 0 ? (
              <p className="text-muted-foreground text-center py-4">No payments recorded yet</p>
            ) : (
              <div className="space-y-3">
                {bill.payments.map((payment, index) => (
                  <div 
                    key={payment.id} 
                    className="flex items-center justify-between p-4 bg-muted/50 rounded-lg"
                  >
                    <div className="flex items-center gap-3">
                      <div className="flex h-8 w-8 items-center justify-center rounded-full bg-success/10">
                        <CreditCard className="h-4 w-4 text-success" />
                      </div>
                      <div>
                        <p className="font-medium font-mono-numbers text-success">
                          +₹{payment.amount.toLocaleString('en-IN')}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {format(new Date(payment.date), 'dd MMM yyyy')} • {payment.mode}
                        </p>
                      </div>
                    </div>
                    <span className="text-xs text-muted-foreground">#{index + 1}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right Column - Summary */}
        <div className="space-y-6">
          {/* Amount Summary */}
          <div className="metric-card">
            <h3 className="text-lg font-semibold mb-4">Summary</h3>
            <div className="space-y-4">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Total Amount</span>
                <span className="font-bold font-mono-numbers text-lg">
                  ₹{bill.totalAmount.toLocaleString('en-IN')}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Total Paid</span>
                <span className="font-semibold font-mono-numbers text-success">
                  ₹{bill.totalPaid.toLocaleString('en-IN')}
                </span>
              </div>
              <div className="border-t pt-4">
                <div className="flex justify-between">
                  <span className="font-medium">Pending Amount</span>
                  <span className={cn(
                    'font-bold font-mono-numbers text-lg',
                    bill.pendingAmount > 0 ? 'text-destructive' : 'text-success'
                  )}>
                    ₹{bill.pendingAmount.toLocaleString('en-IN')}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Actions */}
          <div className="metric-card space-y-3">
            <h3 className="text-lg font-semibold mb-4">Actions</h3>
            
            {bill.pendingAmount > 0 && (
              <Dialog open={paymentOpen} onOpenChange={setPaymentOpen}>
                <DialogTrigger asChild>
                  <Button className="w-full gradient-primary">
                    <CreditCard className="mr-2 h-4 w-4" />
                    Add Payment
                  </Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Add Payment</DialogTitle>
                    <DialogDescription>
                      Record a payment for bill {bill.billNumber}. 
                      Pending: ₹{bill.pendingAmount.toLocaleString('en-IN')}
                    </DialogDescription>
                  </DialogHeader>
                  <div className="space-y-4 py-4">
                    <div className="space-y-2">
                      <Label>Amount</Label>
                      <Input
                        type="number"
                        value={paymentAmount}
                        onChange={(e) => setPaymentAmount(e.target.value)}
                        placeholder="0.00"
                        min="0"
                        max={bill.pendingAmount}
                        step="0.01"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>Payment Mode</Label>
                      <Select value={paymentMode} onValueChange={(v: 'Cash' | 'UPI') => setPaymentMode(v)}>
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="Cash">Cash</SelectItem>
                          <SelectItem value="UPI">UPI</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                  <DialogFooter>
                    <Button variant="outline" onClick={() => setPaymentOpen(false)}>
                      Cancel
                    </Button>
                    <Button onClick={handleAddPayment} disabled={isSubmitting}>
                      {isSubmitting ? 'Adding...' : 'Add Payment'}
                    </Button>
                  </DialogFooter>
                </DialogContent>
              </Dialog>
            )}

            <Button variant="outline" className="w-full">
              <Printer className="mr-2 h-4 w-4" />
              Print Invoice
            </Button>
          </div>
        </div>
      </div>
    </MainLayout>
  );
}
