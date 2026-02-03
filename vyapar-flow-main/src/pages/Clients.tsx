import { useState, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { MainLayout } from '@/components/layout/MainLayout';
import { useApp } from '@/context/AppContext';
import { apiService } from '@/services/api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { EmptyState } from '@/components/ui/empty-state';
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
import { useToast } from '@/hooks/use-toast';
import { Plus, Search, Users, Phone, Mail, IndianRupee, FileText, Trash2 } from 'lucide-react';
import { cn } from '@/lib/utils';

export default function Clients() {
  const { clients, bills, addClient, deleteClient, isLoading, error } = useApp();
  const { toast } = useToast();
  
  const [search, setSearch] = useState('');
  const [dialogOpen, setDialogOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  
  // Form state
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [address, setAddress] = useState('');
  const [clientType, setClientType] = useState<'Retail' | 'Wholesale' | 'Other'>('Retail');
  const [gstNumber, setGstNumber] = useState('');

  const filteredClients = useMemo(() => {
    if (!search) return clients;
    const query = search.toLowerCase();
    return clients.filter(c => 
      c.name.toLowerCase().includes(query) ||
      c.phone.includes(query)
    );
  }, [clients, search]);

  const getClientBillCount = (clientId: string) => {
    return bills.filter(b => b.clientId === clientId).length;
  };

  const resetForm = () => {
    setName('');
    setPhone('');
    setEmail('');
    setAddress('');
    setClientType('Retail');
    setGstNumber('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!name.trim()) {
      toast({
        title: 'Validation Error',
        description: 'Please enter client name',
        variant: 'destructive',
      });
      return;
    }

    if (!phone.trim() || phone.length !== 10 || !/^\d+$/.test(phone)) {
      toast({
        title: 'Validation Error',
        description: 'Please enter a valid 10-digit phone number',
        variant: 'destructive',
      });
      return;
    }

    // Check phone uniqueness
    const existingClient = clients.find(c => c.phone === phone);
    if (existingClient) {
      toast({
        title: 'Duplicate Phone',
        description: `Phone number already exists for client: ${existingClient.name}`,
        variant: 'destructive',
      });
      return;
    }

    setIsSubmitting(true);

    try {
      const result = await addClient({
        name: name.trim(),
        phone: phone.trim(),
        email: email.trim() || undefined,
        address: address.trim() || undefined,
        gstNumber: gstNumber.trim() || undefined,
        clientType,
        creditLimit: undefined,
      });

      if (result) {
        toast({
          title: 'Client Added',
          description: `${name} has been added successfully`,
        });

        resetForm();
        setDialogOpen(false);
      } else {
        toast({
          title: 'Error',
          description: 'Failed to add client. Please try again.',
          variant: 'destructive',
        });
      }
    } catch (error) {
      toast({
        title: 'Error',
        description: 'Failed to add client',
        variant: 'destructive',
      });
    }

    setIsSubmitting(false);
  };

  const handleDeleteClient = async (clientId: string, clientName: string) => {
    console.log('🗑️ Starting client deletion process for:', clientName, 'ID:', clientId);
    
    if (!clientId) {
      console.error('❌ No client ID provided');
      toast({
        title: 'Error',
        description: 'Invalid client ID',
        variant: 'destructive',
      });
      return;
    }
    
    setIsSubmitting(true);
    
    try {
      console.log('📞 Calling deleteClient from context...');
      await deleteClient(clientId);
      console.log('✅ Client deletion successful');
      
      toast({
        title: 'Client Deleted',
        description: `${clientName} has been deleted successfully`,
      });
    } catch (error) {
      console.error('❌ Client deletion failed:', error);
      const errorMessage = error instanceof Error ? error.message : 'Failed to delete client';
      
      // Show more specific error messages
      let title = 'Error';
      let description = errorMessage;
      
      if (errorMessage.includes('existing bills')) {
        title = 'Cannot Delete Client';
        description = `${clientName} cannot be deleted because they have existing bills. Please delete all bills for this client first.`;
      } else if (errorMessage.includes('not found')) {
        title = 'Client Not Found';
        description = `${clientName} was not found. It may have already been deleted.`;
      } else if (errorMessage.includes('Backend server')) {
        title = 'Connection Error';
        description = 'Cannot connect to the backend server. Please ensure the server is running.';
      }
      
      toast({
        title,
        description,
        variant: 'destructive',
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <MainLayout 
      title="Clients" 
      subtitle={`${clients.length} total clients`}
    >
      {/* Show error if backend connection fails */}
      {error && (
        <div className="mb-4 p-4 bg-destructive/10 border border-destructive/20 rounded-lg">
          <p className="text-destructive text-sm">
            <strong>Connection Error:</strong> {error}
          </p>
          <p className="text-muted-foreground text-xs mt-1">
            Make sure the backend server is running on http://localhost:3003
          </p>
        </div>
      )}

      {/* Actions Bar */}
      <div className="flex flex-col sm:flex-row gap-4 mb-6">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Search by name or phone..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9"
          />
        </div>
        
        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogTrigger asChild>
            <Button className="gradient-primary">
              <Plus className="mr-2 h-4 w-4" />
              Add Client
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-[500px]">
            <form onSubmit={handleSubmit}>
              <DialogHeader>
                <DialogTitle>Add New Client</DialogTitle>
                <DialogDescription>
                  Enter the client details below. Phone number must be unique.
                </DialogDescription>
              </DialogHeader>
              <div className="grid gap-4 py-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="name">Name *</Label>
                    <Input
                      id="name"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Client name"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="phone">Phone *</Label>
                    <Input
                      id="phone"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
                      placeholder="10-digit number"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="email">Email</Label>
                    <Input
                      id="email"
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="client@example.com"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Client Type *</Label>
                    <Select value={clientType} onValueChange={(v: 'Retail' | 'Wholesale' | 'Other') => setClientType(v)}>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="Retail">Retail</SelectItem>
                        <SelectItem value="Wholesale">Wholesale</SelectItem>
                        <SelectItem value="Other">Other</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="gst">GST Number</Label>
                  <Input
                    id="gst"
                    value={gstNumber}
                    onChange={(e) => setGstNumber(e.target.value.toUpperCase())}
                    placeholder="Optional"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="address">Address</Label>
                  <Textarea
                    id="address"
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    placeholder="Full address"
                    rows={2}
                  />
                </div>
              </div>
              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit" disabled={isSubmitting}>
                  {isSubmitting ? 'Adding...' : 'Add Client'}
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {/* Clients Grid */}
      {filteredClients.length === 0 ? (
        <div className="metric-card">
          <EmptyState
            icon={Users}
            title={search ? 'No clients found' : 'No clients yet'}
            description={
              search 
                ? 'Try adjusting your search'
                : 'Add your first client to start creating bills'
            }
            action={
              !search && (
                <Button onClick={() => setDialogOpen(true)}>
                  <Plus className="mr-2 h-4 w-4" />
                  Add First Client
                </Button>
              )
            }
          />
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {filteredClients.map((client) => {
            const billCount = getClientBillCount(client.id);
            
            return (
              <div 
                key={client.id} 
                className="metric-card animate-fade-in hover:shadow-md transition-shadow"
              >
                <div className="flex items-start justify-between mb-4">
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/10">
                      <span className="text-primary font-semibold">
                        {client.name.charAt(0).toUpperCase()}
                      </span>
                    </div>
                    <div>
                      <h3 className="font-semibold text-foreground">{client.name}</h3>
                      <span className="text-xs text-muted-foreground px-2 py-0.5 bg-muted rounded-full">
                        {client.clientType}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="space-y-2 text-sm">
                  <div className="flex items-center gap-2 text-muted-foreground">
                    <Phone className="h-4 w-4" />
                    <span>{client.phone}</span>
                  </div>
                  {client.email && (
                    <div className="flex items-center gap-2 text-muted-foreground">
                      <Mail className="h-4 w-4" />
                      <span className="truncate">{client.email}</span>
                    </div>
                  )}
                </div>

                <div className="mt-4 pt-4 border-t flex items-center justify-between">
                  <div className="flex items-center gap-4 text-sm">
                    <div className="flex items-center gap-1 text-muted-foreground">
                      <FileText className="h-4 w-4" />
                      <span>{billCount} bills</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className={cn(
                      'font-semibold font-mono-numbers text-sm',
                      client.totalOutstanding > 0 ? 'text-destructive' : 'text-success'
                    )}>
                      {client.totalOutstanding > 0 ? (
                        <span className="flex items-center gap-1">
                          <IndianRupee className="h-3 w-3" />
                          {client.totalOutstanding.toLocaleString('en-IN')}
                        </span>
                      ) : (
                        <span className="text-success">No dues</span>
                      )}
                    </div>
                    <AlertDialog>
                      <AlertDialogTrigger asChild>
                        <Button 
                          variant="ghost" 
                          size="sm"
                          className="text-destructive hover:text-destructive h-8 w-8 p-0"
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </AlertDialogTrigger>
                      <AlertDialogContent>
                        <AlertDialogHeader>
                          <AlertDialogTitle>Delete Client</AlertDialogTitle>
                          <AlertDialogDescription>
                            Are you sure you want to delete "{client.name}"? This action cannot be undone.
                            {billCount > 0 && (
                              <div className="mt-2 p-2 bg-destructive/10 rounded text-destructive text-sm">
                                Warning: This client has {billCount} bills associated with them.
                              </div>
                            )}
                            {client.totalOutstanding > 0 && (
                              <div className="mt-2 p-2 bg-destructive/10 rounded text-destructive text-sm">
                                Warning: This client has an outstanding balance of ₹{client.totalOutstanding.toLocaleString('en-IN')}.
                              </div>
                            )}
                          </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                          <AlertDialogCancel>Cancel</AlertDialogCancel>
                          <AlertDialogAction
                            onClick={() => {
                              console.log('🔍 Delete button clicked for client:', client);
                              console.log('🆔 Client ID:', client.id);
                              console.log('📛 Client Name:', client.name);
                              handleDeleteClient(client.id, client.name);
                            }}
                            className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                            disabled={isSubmitting}
                          >
                            {isSubmitting ? 'Deleting...' : 'Delete'}
                          </AlertDialogAction>
                        </AlertDialogFooter>
                      </AlertDialogContent>
                    </AlertDialog>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </MainLayout>
  );
}
