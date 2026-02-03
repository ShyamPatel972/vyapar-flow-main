import { useState, useMemo } from 'react';
import { MainLayout } from '@/components/layout/MainLayout';
import { useApp } from '@/context/AppContext';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { EmptyState } from '@/components/ui/empty-state';
import { StatusBadge } from '@/components/ui/status-badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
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
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { useToast } from '@/hooks/use-toast';
import { Plus, Search, Package, MinusCircle, PlusCircle, WifiOff, RefreshCw, Trash2 } from 'lucide-react';
import { cn } from '@/lib/utils';

export default function Stock() {
  const { stockItems, addStockItem, adjustStock, deleteStockItem, isLoading, error, isBackendConnected, checkBackendConnection } = useApp();
  const { toast } = useToast();
  
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [dialogOpen, setDialogOpen] = useState(false);
  const [adjustDialogOpen, setAdjustDialogOpen] = useState(false);
  const [selectedItem, setSelectedItem] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isDeletingStock, setIsDeletingStock] = useState(false);
  
  // Add form state - simplified
  const [name, setName] = useState('');
  const [quantity, setQuantity] = useState('');
  const [price, setPrice] = useState('');
  const [category, setCategory] = useState('');
  const [description, setDescription] = useState('');

  // Adjust form state
  const [adjustType, setAdjustType] = useState<'add' | 'subtract'>('add');
  const [adjustQty, setAdjustQty] = useState('');
  const [adjustReason, setAdjustReason] = useState('');

  const filteredItems = useMemo(() => {
    let result = [...stockItems];
    
    if (search) {
      const query = search.toLowerCase();
      result = result.filter(item => 
        item.name.toLowerCase().includes(query)
      );
    }
    
    if (statusFilter !== 'all') {
      result = result.filter(item => {
        const isLowStock = item.quantity <= 10;
        if (statusFilter === 'low') return isLowStock || item.quantity === 0;
        if (statusFilter === 'ok') return !isLowStock && item.quantity > 0;
        return true;
      });
    }
    
    return result;
  }, [stockItems, search, statusFilter]);

  const resetForm = () => {
    setName('');
    setQuantity('');
    setPrice('');
    setCategory('');
    setDescription('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!name.trim()) {
      toast({ title: 'Error', description: 'Please enter item name', variant: 'destructive' });
      return;
    }
    
    const priceValue = parseFloat(price) || 0;
    
    if (priceValue <= 0) {
      toast({ title: 'Error', description: 'Price must be greater than 0', variant: 'destructive' });
      return;
    }

    setIsSubmitting(true);

    try {
      const result = await addStockItem({
        name: name.trim(),
        quantity: parseFloat(quantity) || 0,
        price: priceValue,
        category: category.trim() || undefined,
        description: description.trim() || undefined,
      });

      if (result) {
        toast({ title: 'Item Added', description: `${name} has been added to stock` });
        resetForm();
        setDialogOpen(false);
      } else {
        toast({ title: 'Error', description: 'Failed to add item. Please try again.', variant: 'destructive' });
      }
    } catch (error) {
      toast({ title: 'Error', description: 'Failed to add item', variant: 'destructive' });
    }

    setIsSubmitting(false);
  };

  const handleAdjust = async () => {
    if (!selectedItem || !adjustQty) return;

    const qty = parseFloat(adjustQty);
    if (qty <= 0) {
      toast({ title: 'Error', description: 'Quantity must be greater than 0', variant: 'destructive' });
      return;
    }

    const item = stockItems.find(i => i.id === selectedItem);
    if (!item) return;

    if (adjustType === 'subtract' && qty > item.quantity) {
      toast({ 
        title: 'Error', 
        description: `Cannot subtract more than available (${item.quantity} kg)`, 
        variant: 'destructive' 
      });
      return;
    }

    try {
      await adjustStock(selectedItem, qty, adjustType, adjustReason || undefined);
      
      toast({
        title: 'Stock Adjusted',
        description: `${adjustType === 'add' ? 'Added' : 'Subtracted'} ${qty} kg ${adjustType === 'add' ? 'to' : 'from'} ${item.name}`,
      });

      setAdjustDialogOpen(false);
      setSelectedItem(null);
      setAdjustQty('');
      setAdjustReason('');
      setAdjustType('add');
    } catch (error) {
      toast({ title: 'Error', description: 'Failed to adjust stock', variant: 'destructive' });
    }
  };

  const openAdjustDialog = (itemId: string) => {
    setSelectedItem(itemId);
    setAdjustDialogOpen(true);
  };

  const selectedItemData = selectedItem ? stockItems.find(i => i.id === selectedItem) : null;

  const handleRetryConnection = async () => {
    await checkBackendConnection();
  };

  const handleDeleteStock = async (itemId: string, itemName: string) => {
    console.log('🗑️ Starting stock deletion process for:', itemName, 'ID:', itemId);
    
    if (!itemId) {
      console.error('❌ No item ID provided');
      toast({
        title: 'Error',
        description: 'Invalid item ID',
        variant: 'destructive',
      });
      return;
    }
    
    setIsDeletingStock(true);
    try {
      await deleteStockItem(itemId);
      console.log('✅ Stock deletion successful');
      
      toast({
        title: 'Stock Item Deleted',
        description: `${itemName} has been deleted successfully`,
      });
    } catch (error) {
      console.error('❌ Stock deletion failed:', error);
      const errorMessage = error instanceof Error ? error.message : 'Failed to delete stock item';
      
      // Show more specific error messages
      let title = 'Error';
      let description = errorMessage;
      
      if (errorMessage.includes('existing bills') || errorMessage.includes('used in bills')) {
        title = 'Cannot Delete Item';
        description = `${itemName} cannot be deleted because it is used in existing bills.`;
      } else if (errorMessage.includes('not found')) {
        title = 'Item Not Found';
        description = `${itemName} was not found. It may have already been deleted.`;
      } else if (errorMessage.includes('Backend server') || errorMessage.includes('connect')) {
        title = 'Connection Error';
        description = 'Cannot connect to the backend server. Please ensure the server is running.';
      }
      
      toast({
        title,
        description,
        variant: 'destructive',
      });
    } finally {
      setIsDeletingStock(false);
    }
  };

  return (
    <MainLayout 
      title="Stock" 
      subtitle={`${stockItems.length} items in inventory`}
    >
      {/* Connection Status Alert */}
      {!isBackendConnected && (
        <Alert className="mb-6 border-destructive/50 text-destructive dark:border-destructive [&>svg]:text-destructive">
          <WifiOff className="h-4 w-4" />
          <AlertDescription className="flex items-center justify-between">
            <div>
              <strong>Backend server is not connected.</strong>
              <br />
              <span className="text-sm">{error || 'Stock data will not persist without backend connection. Please ensure the backend server is running on http://localhost:3003'}</span>
            </div>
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

      {/* Actions Bar */}
      <div className="flex flex-col sm:flex-row gap-4 mb-6">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Search by name..."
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
            <SelectItem value="all">All Items</SelectItem>
            <SelectItem value="ok">In Stock</SelectItem>
            <SelectItem value="low">Low/Out of Stock</SelectItem>
          </SelectContent>
        </Select>
        
        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogTrigger asChild>
            <Button className="gradient-primary">
              <Plus className="mr-2 h-4 w-4" />
              Add Item
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-[600px]">
            <form onSubmit={handleSubmit}>
              <DialogHeader>
                <DialogTitle>Add Stock Item</DialogTitle>
                <DialogDescription>
                  Enter the item details. All items are measured in kg.
                </DialogDescription>
              </DialogHeader>
              <div className="grid gap-4 py-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="itemName">Item Name *</Label>
                    <Input
                      id="itemName"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Product name"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="qty">Quantity (kg) *</Label>
                    <Input
                      id="qty"
                      type="number"
                      value={quantity}
                      onChange={(e) => setQuantity(e.target.value)}
                      placeholder="0"
                      min="0"
                      step="0.01"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="price">Price per kg (₹) *</Label>
                    <Input
                      id="price"
                      type="number"
                      value={price}
                      onChange={(e) => setPrice(e.target.value)}
                      placeholder="0.00"
                      min="0"
                      step="0.01"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="cat">Category</Label>
                    <Input
                      id="cat"
                      value={category}
                      onChange={(e) => setCategory(e.target.value)}
                      placeholder="Optional"
                    />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="desc">Description</Label>
                  <Textarea
                    id="desc"
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Optional"
                    rows={2}
                  />
                </div>
              </div>
              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit" disabled={isSubmitting}>
                  {isSubmitting ? 'Adding...' : 'Add Item'}
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {/* Adjust Stock Dialog */}
      <Dialog open={adjustDialogOpen} onOpenChange={setAdjustDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Adjust Stock</DialogTitle>
            <DialogDescription>
              {selectedItemData && (
                <>
                  Adjust stock for <strong>{selectedItemData.name}</strong>. 
                  Current: {selectedItemData.quantity} kg
                </>
              )}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="flex gap-4">
              <Button
                type="button"
                variant={adjustType === 'add' ? 'default' : 'outline'}
                onClick={() => setAdjustType('add')}
                className="flex-1"
              >
                <PlusCircle className="mr-2 h-4 w-4" />
                Add Stock
              </Button>
              <Button
                type="button"
                variant={adjustType === 'subtract' ? 'default' : 'outline'}
                onClick={() => setAdjustType('subtract')}
                className="flex-1"
              >
                <MinusCircle className="mr-2 h-4 w-4" />
                Subtract
              </Button>
            </div>
            <div className="space-y-2">
              <Label>Quantity (kg)</Label>
              <Input
                type="number"
                value={adjustQty}
                onChange={(e) => setAdjustQty(e.target.value)}
                placeholder="0"
                min="0"
                step="0.01"
              />
            </div>
            <div className="space-y-2">
              <Label>Reason (Optional)</Label>
              <Input
                value={adjustReason}
                onChange={(e) => setAdjustReason(e.target.value)}
                placeholder="e.g., Damaged, Purchase, etc."
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setAdjustDialogOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleAdjust}>
              Confirm Adjustment
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Stock Table */}
      {filteredItems.length === 0 ? (
        <div className="metric-card">
          <EmptyState
            icon={Package}
            title={search || statusFilter !== 'all' ? 'No items found' : 'No stock items yet'}
            description={
              search || statusFilter !== 'all'
                ? 'Try adjusting your search or filters'
                : 'Add your first stock item to start tracking inventory'
            }
            action={
              !search && statusFilter === 'all' && (
                <Button onClick={() => setDialogOpen(true)}>
                  <Plus className="mr-2 h-4 w-4" />
                  Add First Item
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
                <TableHead>Item</TableHead>
                <TableHead className="text-right">Quantity (kg)</TableHead>
                <TableHead className="text-right">Price per kg</TableHead>
                <TableHead className="text-right">Total Value</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredItems.map((item) => {
                const isLowStock = item.quantity <= 10;
                const status = item.quantity === 0 ? 'out-of-stock' : isLowStock ? 'low-stock' : 'in-stock';
                const value = item.quantity * item.price;
                
                return (
                  <TableRow key={item.id} className="table-row-hover">
                    <TableCell>
                      <div>
                        <p className="font-medium">{item.name}</p>
                        {item.category && (
                          <p className="text-xs text-muted-foreground">{item.category}</p>
                        )}
                      </div>
                    </TableCell>
                    <TableCell className="text-right font-mono-numbers">
                      {item.quantity} kg
                    </TableCell>
                    <TableCell className="text-right font-mono-numbers">
                      ₹{item.price.toLocaleString('en-IN')}
                    </TableCell>
                    <TableCell className="text-right font-mono-numbers font-medium">
                      ₹{value.toLocaleString('en-IN')}
                    </TableCell>
                    <TableCell>
                      <StatusBadge status={status} />
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex items-center justify-end gap-2">
                        <Button 
                          variant="ghost" 
                          size="sm"
                          onClick={() => openAdjustDialog(item.id)}
                        >
                          Adjust
                        </Button>
                        <AlertDialog>
                          <AlertDialogTrigger asChild>
                            <Button 
                              variant="ghost" 
                              size="sm"
                              className="text-destructive hover:text-destructive"
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </AlertDialogTrigger>
                          <AlertDialogContent>
                            <AlertDialogHeader>
                              <AlertDialogTitle>Delete Stock Item</AlertDialogTitle>
                              <AlertDialogDescription>
                                Are you sure you want to delete "{item.name}"? This action cannot be undone.
                                {item.quantity > 0 && (
                                  <div className="mt-2 p-2 bg-destructive/10 rounded text-destructive text-sm">
                                    Warning: This item has {item.quantity} kg in stock.
                                  </div>
                                )}
                              </AlertDialogDescription>
                            </AlertDialogHeader>
                            <AlertDialogFooter>
                              <AlertDialogCancel>Cancel</AlertDialogCancel>
                              <AlertDialogAction
                                onClick={() => handleDeleteStock(item.id, item.name)}
                                disabled={isDeletingStock}
                                className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                              >
                                {isDeletingStock ? 'Deleting...' : 'Delete'}
                              </AlertDialogAction>
                            </AlertDialogFooter>
                          </AlertDialogContent>
                        </AlertDialog>
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>
      )}
    </MainLayout>
  );
}
