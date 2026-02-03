import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { MainLayout } from '@/components/layout/MainLayout';
import { useApp } from '@/context/AppContext';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Calendar } from '@/components/ui/calendar';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import { useToast } from '@/hooks/use-toast';
import { CalendarIcon, Plus, Trash2, AlertCircle, CheckCircle } from 'lucide-react';
import { format } from 'date-fns';
import { cn } from '@/lib/utils';
import { BillLineItem } from '@/types';

interface LineItemInput {
  id: string;
  stockItemId: string;
  itemName: string;
  quantity: string;
  pricePerUnit: number;
  maxQuantity: number;
}

export default function NewBill() {
  const navigate = useNavigate();
  const { toast } = useToast();
  const { clients, stockItems, addBill, isBillNumberUnique } = useApp();

  const [billNumber, setBillNumber] = useState('');
  const [billNumberError, setBillNumberError] = useState('');
  const [billNumberValid, setBillNumberValid] = useState(false);
  const [clientId, setClientId] = useState('');
  const [date, setDate] = useState<Date>(new Date());
  const [lineItems, setLineItems] = useState<LineItemInput[]>([
    { id: '1', stockItemId: '', itemName: '', quantity: '', pricePerUnit: 0, maxQuantity: 0 }
  ]);
  const [paymentMode, setPaymentMode] = useState<'Cash' | 'UPI'>('Cash');
  const [paymentAmount, setPaymentAmount] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Validate bill number
  useEffect(() => {
    if (!billNumber) {
      setBillNumberError('');
      setBillNumberValid(false);
      return;
    }

    const regex = /^[A-Za-z0-9_-]+$/;
    if (!regex.test(billNumber)) {
      setBillNumberError('Only letters, numbers, hyphens, and underscores allowed');
      setBillNumberValid(false);
      return;
    }

    if (billNumber.length > 20) {
      setBillNumberError('Maximum 20 characters allowed');
      setBillNumberValid(false);
      return;
    }

    if (!isBillNumberUnique(billNumber)) {
      setBillNumberError(`Bill Number "${billNumber}" already exists`);
      setBillNumberValid(false);
      return;
    }

    setBillNumberError('');
    setBillNumberValid(true);
  }, [billNumber, isBillNumberUnique]);

  // Calculate totals
  const lineItemTotals = lineItems.map(item => {
    const qty = parseFloat(item.quantity) || 0;
    return qty * item.pricePerUnit;
  });
  const totalAmount = lineItemTotals.reduce((sum, val) => sum + val, 0);
  const payment = parseFloat(paymentAmount) || 0;
  const pendingAmount = totalAmount - payment;

  const addLineItem = () => {
    const newId = String(Date.now());
    setLineItems([...lineItems, {
      id: newId,
      stockItemId: '',
      itemName: '',
      quantity: '',
      pricePerUnit: 0,
      maxQuantity: 0,
    }]);
  };

  const removeLineItem = (id: string) => {
    if (lineItems.length > 1) {
      setLineItems(lineItems.filter(item => item.id !== id));
    }
  };

  const updateLineItem = (id: string, stockItemId: string) => {
    const stockItem = stockItems.find(s => s.id === stockItemId);
    if (!stockItem) return;

    setLineItems(lineItems.map(item => 
      item.id === id 
        ? {
            ...item,
            stockItemId,
            itemName: stockItem.name,
            pricePerUnit: stockItem.price,
            maxQuantity: stockItem.quantity,
          }
        : item
    ));
  };

  const updateQuantity = (id: string, quantity: string) => {
    setLineItems(lineItems.map(item => 
      item.id === id ? { ...item, quantity } : item
    ));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);

    // Validate required fields
    if (!billNumber || !billNumberValid) {
      toast({
        title: 'Validation Error',
        description: 'Please enter a valid bill number',
        variant: 'destructive',
      });
      setIsSubmitting(false);
      return;
    }

    if (!clientId) {
      toast({
        title: 'Validation Error',
        description: 'Please select a client',
        variant: 'destructive',
      });
      setIsSubmitting(false);
      return;
    }

    const validLineItems = lineItems.filter(item => item.stockItemId && parseFloat(item.quantity) > 0);
    if (validLineItems.length === 0) {
      toast({
        title: 'Validation Error',
        description: 'Please add at least one item with quantity',
        variant: 'destructive',
      });
      setIsSubmitting(false);
      return;
    }

    // Check quantities don't exceed stock
    for (const item of validLineItems) {
      const qty = parseFloat(item.quantity);
      if (qty > item.maxQuantity) {
        toast({
          title: 'Insufficient Stock',
          description: `Available quantity for "${item.itemName}" is only ${item.maxQuantity} kg`,
          variant: 'destructive',
        });
        setIsSubmitting(false);
        return;
      }
    }

    // Validate payment
    if (payment > totalAmount) {
      toast({
        title: 'Validation Error',
        description: 'Payment cannot exceed total bill amount',
        variant: 'destructive',
      });
      setIsSubmitting(false);
      return;
    }

    // Create bill
    try {
      const result = await addBill({
        billNumber,
        clientId,
        date,
        lineItems: validLineItems.map(item => ({
          stockItemId: item.stockItemId,
          itemName: item.itemName,
          quantity: parseFloat(item.quantity),
          pricePerUnit: item.pricePerUnit,
          totalPrice: parseFloat(item.quantity) * item.pricePerUnit,
        })),
        initialPayment: payment > 0 ? {
          amount: payment,
          mode: paymentMode,
          date,
        } : undefined,
      });

      if (result.success) {
        toast({
          title: 'Bill Created',
          description: `Bill ${billNumber} created successfully`,
        });
        navigate('/bills');
      } else {
        toast({
          title: 'Error',
          description: result.error,
          variant: 'destructive',
        });
      }
    } catch (error) {
      toast({
        title: 'Error',
        description: 'Failed to create bill. Please try again.',
        variant: 'destructive',
      });
    }

    setIsSubmitting(false);
  };

  return (
    <MainLayout title="New Bill" subtitle="Create a new sales bill">
      <form onSubmit={handleSubmit} className="max-w-4xl">
        <div className="metric-card mb-6">
          <h2 className="text-lg font-semibold mb-4">Bill Information</h2>
          
          <div className="grid gap-4 md:grid-cols-3">
            {/* Bill Number */}
            <div className="space-y-2">
              <Label htmlFor="billNumber">Bill Number *</Label>
              <div className="relative">
                <Input
                  id="billNumber"
                  value={billNumber}
                  onChange={(e) => setBillNumber(e.target.value.toUpperCase())}
                  placeholder="e.g., BILL-001"
                  className={cn(
                    billNumberError && 'border-destructive focus-visible:ring-destructive',
                    billNumberValid && 'border-success focus-visible:ring-success'
                  )}
                />
                {billNumberValid && (
                  <CheckCircle className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-success" />
                )}
              </div>
              {billNumberError && (
                <p className="text-xs text-destructive flex items-center gap-1">
                  <AlertCircle className="h-3 w-3" />
                  {billNumberError}
                </p>
              )}
            </div>

            {/* Client */}
            <div className="space-y-2">
              <Label>Client *</Label>
              <Select value={clientId} onValueChange={setClientId}>
                <SelectTrigger>
                  <SelectValue placeholder="Select client" />
                </SelectTrigger>
                <SelectContent>
                  {clients.length === 0 ? (
                    <div className="p-2 text-sm text-muted-foreground text-center">
                      No clients. Add one first.
                    </div>
                  ) : (
                    clients.map(client => (
                      <SelectItem key={client.id} value={client.id}>
                        {client.name} ({client.phone})
                      </SelectItem>
                    ))
                  )}
                </SelectContent>
              </Select>
            </div>

            {/* Date */}
            <div className="space-y-2">
              <Label>Bill Date *</Label>
              <Popover>
                <PopoverTrigger asChild>
                  <Button
                    variant="outline"
                    className={cn(
                      'w-full justify-start text-left font-normal',
                      !date && 'text-muted-foreground'
                    )}
                  >
                    <CalendarIcon className="mr-2 h-4 w-4" />
                    {date ? format(date, 'PPP') : 'Pick a date'}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0">
                  <Calendar
                    mode="single"
                    selected={date}
                    onSelect={(d) => d && setDate(d)}
                    disabled={(d) => d > new Date()}
                    initialFocus
                  />
                </PopoverContent>
              </Popover>
            </div>
          </div>
        </div>

        {/* Line Items */}
        <div className="metric-card mb-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold">Line Items</h2>
            <Button type="button" variant="outline" size="sm" onClick={addLineItem}>
              <Plus className="mr-1 h-4 w-4" />
              Add Item
            </Button>
          </div>

          <div className="space-y-4">
            {lineItems.map((item, index) => {
              const qty = parseFloat(item.quantity) || 0;
              const lineTotal = qty * item.pricePerUnit;
              const qtyExceedsStock = item.stockItemId && qty > item.maxQuantity;

              return (
                <div key={item.id} className="grid gap-4 md:grid-cols-12 items-end p-4 bg-muted/50 rounded-lg">
                  <div className="md:col-span-4 space-y-2">
                    <Label>Item</Label>
                    <Select 
                      value={item.stockItemId} 
                      onValueChange={(v) => updateLineItem(item.id, v)}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select item" />
                      </SelectTrigger>
                      <SelectContent>
                        {stockItems.length === 0 ? (
                          <div className="p-2 text-sm text-muted-foreground text-center">
                            No stock items. Add one first.
                          </div>
                        ) : (
                          stockItems.map(stock => (
                            <SelectItem key={stock.id} value={stock.id}>
                              {stock.name} (Stock: {stock.quantity} kg)
                            </SelectItem>
                          ))
                        )}
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="md:col-span-2 space-y-2">
                    <Label>Quantity (kg)</Label>
                    <div className="relative">
                      <Input
                        type="number"
                        value={item.quantity}
                        onChange={(e) => updateQuantity(item.id, e.target.value)}
                        placeholder="0"
                        min="0"
                        step="0.01"
                        className={cn(qtyExceedsStock && 'border-destructive')}
                      />
                      <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-muted-foreground">
                        kg
                      </span>
                    </div>
                    {qtyExceedsStock && (
                      <p className="text-xs text-destructive">Max: {item.maxQuantity} kg</p>
                    )}
                  </div>

                  <div className="md:col-span-2 space-y-2">
                    <Label>Price/kg</Label>
                    <Input
                      type="number"
                      value={item.pricePerUnit || ''}
                      readOnly
                      className="bg-muted"
                    />
                  </div>

                  <div className="md:col-span-2 space-y-2">
                    <Label>Total</Label>
                    <div className="h-10 flex items-center px-3 bg-muted rounded-md font-mono-numbers font-medium">
                      ₹{lineTotal.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                    </div>
                  </div>

                  <div className="md:col-span-2 flex justify-end">
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      onClick={() => removeLineItem(item.id)}
                      disabled={lineItems.length === 1}
                      className="text-destructive hover:text-destructive"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Payment Section */}
        <div className="metric-card mb-6">
          <h2 className="text-lg font-semibold mb-4">Payment Details</h2>
          
          <div className="grid gap-4 md:grid-cols-2">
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

            <div className="space-y-2">
              <Label>Payment Amount (Jama)</Label>
              <Input
                type="number"
                value={paymentAmount}
                onChange={(e) => setPaymentAmount(e.target.value)}
                placeholder="0.00"
                min="0"
                max={totalAmount}
                step="0.01"
              />
            </div>
          </div>
        </div>

        {/* Summary */}
        <div className="metric-card mb-6">
          <h2 className="text-lg font-semibold mb-4">Bill Summary</h2>
          
          <div className="space-y-3">
            <div className="flex justify-between py-2 border-b">
              <span className="text-muted-foreground">Total Amount</span>
              <span className="font-semibold font-mono-numbers">
                ₹{totalAmount.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
              </span>
            </div>
            <div className="flex justify-between py-2 border-b">
              <span className="text-muted-foreground">Payment (Jama)</span>
              <span className="font-semibold font-mono-numbers text-success">
                ₹{payment.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
              </span>
            </div>
            <div className="flex justify-between py-2">
              <span className="text-muted-foreground">Pending Amount</span>
              <span className={cn(
                'font-semibold font-mono-numbers',
                pendingAmount > 0 ? 'text-destructive' : 'text-success'
              )}>
                ₹{pendingAmount.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
              </span>
            </div>
          </div>
        </div>

        {/* Actions */}
        <div className="flex gap-4">
          <Button
            type="button"
            variant="outline"
            onClick={() => navigate('/bills')}
          >
            Cancel
          </Button>
          <Button
            type="submit"
            disabled={isSubmitting || !billNumberValid || !clientId}
            className="gradient-primary"
          >
            {isSubmitting ? 'Creating...' : 'Create Bill'}
          </Button>
        </div>
      </form>
    </MainLayout>
  );
}
