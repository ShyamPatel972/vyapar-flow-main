import React, { createContext, useContext, useState, useCallback, useMemo, useEffect } from 'react';
import { Bill, Client, StockItem, Payment, BillLineItem, StockMovement, DashboardMetrics } from '@/types';
import { v4 as uuidv4 } from 'uuid';
import { apiService, ClientResponse } from '@/services/api';

// Generate UUID-like IDs
const generateId = () => {
  return 'xxxx-xxxx-xxxx'.replace(/x/g, () => Math.floor(Math.random() * 16).toString(16));
};

// Convert API response to frontend Client type
const convertApiClientToClient = (apiClient: ClientResponse): Client => ({
  id: apiClient.id || generateId(),
  name: apiClient.name || 'Unknown Client',
  phone: apiClient.phone || '',
  email: apiClient.email,
  address: apiClient.address,
  gstNumber: apiClient.gstNumber,
  clientType: apiClient.clientType || 'Retail',
  creditLimit: apiClient.creditLimit,
  totalOutstanding: Number(apiClient.outstandingAmount) || 0,
  createdAt: apiClient.createdAt ? new Date(apiClient.createdAt) : new Date(),
  updatedAt: apiClient.updatedAt ? new Date(apiClient.updatedAt) : new Date(),
});

// Convert API response to frontend StockItem type
const convertApiStockToStockItem = (apiStock: any): StockItem => ({
  id: apiStock.id || generateId(),
  name: apiStock.name || 'Unknown Item',
  quantity: Number(apiStock.quantity) || 0,
  price: Number(apiStock.price) || 0,
  category: apiStock.category,
  description: apiStock.description,
  createdAt: apiStock.createdAt ? new Date(apiStock.createdAt) : new Date(),
  updatedAt: apiStock.updatedAt ? new Date(apiStock.updatedAt) : new Date(),
});

// Convert API response to frontend Bill type
const convertApiBillToBill = (apiBill: any): Bill => {
  // Ensure all required properties have default values
  const lineItems = Array.isArray(apiBill.lineItems) ? apiBill.lineItems.map((item: any) => ({
    id: item.id || generateId(),
    stockItemId: item.stockItemId || '',
    itemName: item.itemName || item.name || 'Unknown Item',
    quantity: Number(item.quantity) || 0,
    pricePerUnit: Number(item.pricePerUnit) || 0,
    totalPrice: Number(item.totalPrice) || (Number(item.quantity) * Number(item.pricePerUnit)) || 0,
  })) : [];

  const payments = Array.isArray(apiBill.payments) ? apiBill.payments.map((payment: any) => ({
    id: payment.id || generateId(),
    amount: Number(payment.amount) || 0,
    date: payment.date ? new Date(payment.date) : new Date(),
    mode: payment.mode || 'Cash',
    reference: payment.reference,
    notes: payment.notes,
    createdAt: payment.createdAt ? new Date(payment.createdAt) : new Date(),
  })) : [];

  const totalAmount = Number(apiBill.totalAmount) || 0;
  const totalPaid = Number(apiBill.totalPaid) || payments.reduce((sum, p) => sum + p.amount, 0);
  const pendingAmount = Number(apiBill.outstandingAmount) || Number(apiBill.pendingAmount) || (totalAmount - totalPaid);

  return {
    id: apiBill.id || generateId(),
    billNumber: apiBill.billNumber || 'UNKNOWN',
    clientId: apiBill.clientId || '',
    clientName: apiBill.clientName || apiBill.client?.name || 'Unknown Client',
    date: apiBill.date ? new Date(apiBill.date) : new Date(),
    lineItems,
    totalAmount,
    payments,
    totalPaid,
    pendingAmount: Math.max(0, pendingAmount), // Ensure non-negative
    status: apiBill.status || (pendingAmount <= 0 ? 'Paid' : totalPaid > 0 ? 'Partially Paid' : 'Unpaid'),
    createdAt: apiBill.createdAt ? new Date(apiBill.createdAt) : new Date(),
    updatedAt: apiBill.updatedAt ? new Date(apiBill.updatedAt) : new Date(),
  };
};

interface AppContextType {
  // Data
  clients: Client[];
  stockItems: StockItem[];
  bills: Bill[];
  stockMovements: StockMovement[];
  
  // Loading states
  isLoading: boolean;
  error: string | null;
  isBackendConnected: boolean;
  
  // Client operations
  addClient: (client: Omit<Client, 'id' | 'totalOutstanding' | 'createdAt' | 'updatedAt'>) => Promise<Client | null>;
  updateClient: (id: string, updates: Partial<Client>) => Promise<void>;
  deleteClient: (id: string) => Promise<void>;
  getClientById: (id: string) => Client | undefined;
  refreshClients: () => Promise<void>;
  
  // Stock operations
  addStockItem: (item: Omit<StockItem, 'id' | 'createdAt' | 'updatedAt'>) => Promise<StockItem | null>;
  updateStockItem: (id: string, updates: Partial<StockItem>) => Promise<void>;
  deleteStockItem: (id: string) => Promise<void>;
  adjustStock: (id: string, quantity: number, type: 'add' | 'subtract', reason?: string) => Promise<void>;
  getStockItemById: (id: string) => StockItem | undefined;
  refreshStockItems: () => Promise<void>;
  
  // Bill operations
  refreshBills: () => Promise<void>;
  addBill: (bill: {
    billNumber: string;
    clientId: string;
    date: Date;
    lineItems: Omit<BillLineItem, 'id'>[];
    initialPayment?: { amount: number; mode: 'Cash' | 'UPI'; date: Date };
  }) => Promise<{ success: boolean; error?: string; bill?: Bill }>;
  addPaymentToBill: (billId: string, payment: Omit<Payment, 'id' | 'createdAt'>) => Promise<{ success: boolean; error?: string }>;
  getBillById: (id: string) => Bill | undefined;
  fetchBillDetails: (id: string) => Promise<Bill | null>;
  isBillNumberUnique: (billNumber: string) => boolean;
  
  // Dashboard metrics
  getMetrics: () => DashboardMetrics;
  getMonthlySalesData: () => { month: string; sales: number; billCount: number }[];
  
  // Search/Filter helpers
  searchClients: (query: string) => Client[];
  searchStockItems: (query: string) => StockItem[];
  searchBills: (query: string) => Bill[];
  getLowStockItems: () => StockItem[];
  getOutstandingBills: () => Bill[];
  
  // Connection management
  checkBackendConnection: () => Promise<boolean>;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [clients, setClients] = useState<Client[]>([]);
  const [stockItems, setStockItems] = useState<StockItem[]>([]);
  const [bills, setBills] = useState<Bill[]>([]);
  const [stockMovements, setStockMovements] = useState<StockMovement[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isBackendConnected, setIsBackendConnected] = useState(false);

  // Check backend connection
  const checkBackendConnection = useCallback(async (): Promise<boolean> => {
    try {
      console.log('🔍 Checking backend connection...');
      const response = await apiService.healthCheck();
      const connected = response.success;
      console.log('🔗 Backend connection status:', connected, response);
      setIsBackendConnected(connected);
      if (!connected) {
        setError('Backend server is not running. Please start the backend server.');
      } else {
        setError(null);
      }
      return connected;
    } catch (err) {
      console.error('❌ Backend connection check failed:', err);
      setIsBackendConnected(false);
      setError('Failed to connect to backend server');
      return false;
    }
  }, []);

  // Load clients from backend on component mount
  const refreshClients = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      // First check if backend is connected
      const connected = await checkBackendConnection();
      if (!connected) {
        setIsLoading(false);
        return;
      }

      const response = await apiService.getClients({ limit: 1000 }); // Get all clients
      if (response.success && response.data) {
        const convertedClients = response.data.map(convertApiClientToClient);
        console.log('✅ Loaded clients from backend:', convertedClients);
        setClients(convertedClients);
        setIsBackendConnected(true);
      } else {
        setError(response.error || 'Failed to load clients');
        setIsBackendConnected(false);
      }
    } catch (err) {
      setError('Failed to connect to backend server');
      setIsBackendConnected(false);
      console.error('Error loading clients:', err);
    } finally {
      setIsLoading(false);
    }
  }, [checkBackendConnection]);

  // Load stock items from backend
  const refreshStockItems = useCallback(async () => {
    console.log('📦 Loading stock items from backend...');
    setIsLoading(true);
    setError(null);
    try {
      // First check if backend is connected
      const connected = await checkBackendConnection();
      if (!connected) {
        console.log('❌ Backend not connected, skipping stock load');
        setIsLoading(false);
        return;
      }

      console.log('🔄 Fetching stock items...');
      const response = await apiService.getStockItems({ limit: 1000 }); // Get all stock items
      console.log('📡 Stock API response:', response);
      
      if (response.success && response.data) {
        const convertedStock = response.data.map(convertApiStockToStockItem);
        console.log('✅ Converted stock items:', convertedStock);
        setStockItems(convertedStock);
        setIsBackendConnected(true);
      } else {
        console.error('❌ Stock API failed:', response.error);
        setError(response.error || 'Failed to load stock items');
        setIsBackendConnected(false);
      }
    } catch (err) {
      console.error('❌ Stock loading error:', err);
      setError('Failed to connect to backend server');
      setIsBackendConnected(false);
    } finally {
      setIsLoading(false);
    }
  }, [checkBackendConnection]);

  // Load bills from backend
  const refreshBills = useCallback(async () => {
    console.log('📄 Loading bills from backend...');
    setIsLoading(true);
    setError(null);
    try {
      // First check if backend is connected
      const connected = await checkBackendConnection();
      if (!connected) {
        console.log('❌ Backend not connected, skipping bills load');
        setIsLoading(false);
        return;
      }

      console.log('🔄 Fetching bills...');
      const response = await apiService.getBills({ limit: 1000 }); // Get all bills
      console.log('📡 Bills API response:', response);
      
      if (response.success && response.data) {
        const convertedBills = response.data.map(convertApiBillToBill);
        console.log('✅ Converted bills:', convertedBills);
        setBills(convertedBills);
        setIsBackendConnected(true);
      } else {
        console.error('❌ Bills API failed:', response.error);
        setError(response.error || 'Failed to load bills');
        setIsBackendConnected(false);
      }
    } catch (err) {
      console.error('❌ Bills loading error:', err);
      setError('Failed to connect to backend server');
      setIsBackendConnected(false);
    } finally {
      setIsLoading(false);
    }
  }, [checkBackendConnection]);

  // Load data on mount
  useEffect(() => {
    console.log('🚀 AppContext: Loading initial data...');
    refreshClients();
    refreshStockItems();
    refreshBills();
  }, [refreshClients, refreshStockItems, refreshBills]);

  // Client operations - now using backend API
  const addClient = useCallback(async (clientData: Omit<Client, 'id' | 'totalOutstanding' | 'createdAt' | 'updatedAt'>): Promise<Client | null> => {
    setIsLoading(true);
    setError(null);
    try {
      const response = await apiService.createClient({
        name: clientData.name,
        phone: clientData.phone,
        email: clientData.email,
        address: clientData.address,
        gstNumber: clientData.gstNumber,
        clientType: clientData.clientType,
        creditLimit: clientData.creditLimit,
      });

      if (response.success && response.data) {
        const newClient = convertApiClientToClient(response.data);
        setClients(prev => [...prev, newClient]);
        return newClient;
      } else {
        setError(response.error || 'Failed to create client');
        return null;
      }
    } catch (err) {
      setError('Failed to connect to backend server');
      console.error('Error creating client:', err);
      return null;
    } finally {
      setIsLoading(false);
    }
  }, []);

  const updateClient = useCallback(async (id: string, updates: Partial<Client>) => {
    setIsLoading(true);
    setError(null);
    try {
      const response = await apiService.updateClient(id, {
        name: updates.name,
        phone: updates.phone,
        email: updates.email,
        address: updates.address,
        gstNumber: updates.gstNumber,
        clientType: updates.clientType,
        creditLimit: updates.creditLimit,
      });

      if (response.success && response.data) {
        const updatedClient = convertApiClientToClient(response.data);
        setClients(prev => prev.map(c => c.id === id ? updatedClient : c));
      } else {
        setError(response.error || 'Failed to update client');
      }
    } catch (err) {
      setError('Failed to connect to backend server');
      console.error('Error updating client:', err);
    } finally {
      setIsLoading(false);
    }
  }, []);

  const deleteClient = useCallback(async (id: string) => {
    console.log('🗑️ Attempting to delete client with ID:', id);
    
    if (!id) {
      throw new Error('Client ID is required');
    }
    
    setIsLoading(true);
    setError(null);
    
    try {
      console.log('📞 Calling API service deleteClient...');
      const response = await apiService.deleteClient(id);
      console.log('📡 Delete client response:', response);
      
      if (response.success) {
        console.log('✅ Client deleted successfully, updating local state');
        setClients(prev => {
          const updated = prev.filter(c => c.id !== id);
          console.log('📝 Updated clients list:', updated);
          return updated;
        });
        return; // Success - no error thrown
      } else {
        console.error('❌ Delete client failed:', response.error);
        const errorMessage = response.error || 'Failed to delete client';
        setError(errorMessage);
        throw new Error(errorMessage);
      }
    } catch (err) {
      console.error('❌ Delete client error:', err);
      const errorMessage = err instanceof Error ? err.message : 'Failed to connect to backend server';
      setError(errorMessage);
      throw new Error(errorMessage);
    } finally {
      setIsLoading(false);
    }
  }, []);

  const getClientById = useCallback((id: string) => {
    return clients.find(c => c.id === id);
  }, [clients]);

  // Stock operations - now using backend API
  const addStockItem = useCallback(async (itemData: Omit<StockItem, 'id' | 'createdAt' | 'updatedAt'>): Promise<StockItem | null> => {
    setIsLoading(true);
    setError(null);
    try {
      const response = await apiService.createStockItem({
        name: itemData.name,
        quantity: itemData.quantity,
        price: itemData.price,
        category: itemData.category,
        description: itemData.description,
      });

      if (response.success && response.data) {
        const newStockItem = convertApiStockToStockItem(response.data);
        setStockItems(prev => [...prev, newStockItem]);
        return newStockItem;
      } else {
        setError(response.error || 'Failed to create stock item');
        return null;
      }
    } catch (err) {
      setError('Failed to connect to backend server');
      console.error('Error creating stock item:', err);
      return null;
    } finally {
      setIsLoading(false);
    }
  }, []);

  const updateStockItem = useCallback(async (id: string, updates: Partial<StockItem>) => {
    setIsLoading(true);
    setError(null);
    try {
      const response = await apiService.updateStockItem(id, {
        name: updates.name,
        quantity: updates.quantity,
        price: updates.price,
        category: updates.category,
        description: updates.description,
      });

      if (response.success && response.data) {
        const updatedStockItem = convertApiStockToStockItem(response.data);
        setStockItems(prev => prev.map(item => item.id === id ? updatedStockItem : item));
      } else {
        setError(response.error || 'Failed to update stock item');
      }
    } catch (err) {
      setError('Failed to connect to backend server');
      console.error('Error updating stock item:', err);
    } finally {
      setIsLoading(false);
    }
  }, []);

  const deleteStockItem = useCallback(async (id: string) => {
    setIsLoading(true);
    setError(null);
    try {
      const response = await apiService.deleteStockItem(id);
      if (response.success) {
        setStockItems(prev => prev.filter(item => item.id !== id));
      } else {
        const errorMessage = response.error || 'Failed to delete stock item';
        setError(errorMessage);
        throw new Error(errorMessage);
      }
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to connect to backend server';
      setError(errorMessage);
      console.error('Error deleting stock item:', err);
      throw err; // Re-throw the error so the UI can handle it
    } finally {
      setIsLoading(false);
    }
  }, []);

  const adjustStock = useCallback(async (id: string, quantity: number, type: 'add' | 'subtract', reason?: string) => {
    setIsLoading(true);
    setError(null);
    try {
      const response = await apiService.adjustStock(id, quantity, type, reason);
      if (response.success && response.data) {
        const updatedStockItem = convertApiStockToStockItem(response.data);
        setStockItems(prev => prev.map(item => item.id === id ? updatedStockItem : item));
      } else {
        setError(response.error || 'Failed to adjust stock');
      }
    } catch (err) {
      setError('Failed to connect to backend server');
      console.error('Error adjusting stock:', err);
    } finally {
      setIsLoading(false);
    }
  }, []);

  const getStockItemById = useCallback((id: string) => {
    return stockItems.find(item => item.id === id);
  }, [stockItems]);

  const isBillNumberUnique = useCallback((billNumber: string): boolean => {
    const normalized = billNumber.trim().toLowerCase();
    return !bills.some(b => b.billNumber.toLowerCase() === normalized);
  }, [bills]);

  // Bill operations - now using backend API
  const addBill = useCallback(async (billData: {
    billNumber: string;
    clientId: string;
    date: Date;
    lineItems: Omit<BillLineItem, 'id'>[];
    initialPayment?: { amount: number; mode: 'Cash' | 'UPI'; date: Date };
  }): Promise<{ success: boolean; error?: string; bill?: Bill }> => {
    // Validate bill number uniqueness (check locally first for quick feedback)
    if (!isBillNumberUnique(billData.billNumber)) {
      return { success: false, error: `Bill Number "${billData.billNumber}" already exists. Please use a different number.` };
    }

    // Validate bill number format
    const billNumberRegex = /^[A-Za-z0-9_-]+$/;
    if (!billNumberRegex.test(billData.billNumber)) {
      return { success: false, error: 'Bill Number can only contain letters, numbers, hyphens, and underscores.' };
    }

    if (billData.billNumber.length > 20) {
      return { success: false, error: 'Bill Number must be 20 characters or less.' };
    }

    // Validate stock availability (check locally first)
    for (const item of billData.lineItems) {
      const stockItem = stockItems.find(s => s.id === item.stockItemId);
      if (!stockItem) {
        return { success: false, error: `Item "${item.itemName}" not found in stock.` };
      }
      if (stockItem.quantity < item.quantity) {
        return { success: false, error: `Insufficient stock for "${item.itemName}". Available: ${stockItem.quantity}, Required: ${item.quantity}` };
      }
    }

    const client = clients.find(c => c.id === billData.clientId);
    if (!client) {
      return { success: false, error: 'Client not found.' };
    }

    setIsLoading(true);
    setError(null);
    try {
      // Create bill via API
      const response = await apiService.createBill({
        billNumber: billData.billNumber.trim(),
        clientId: billData.clientId,
        date: billData.date.toISOString().split('T')[0], // Convert to YYYY-MM-DD format
        lineItems: billData.lineItems.map(item => ({
          stockItemId: item.stockItemId,
          quantity: item.quantity,
          pricePerUnit: item.pricePerUnit,
        })),
      });

      if (response.success && response.data) {
        const newBill = convertApiBillToBill(response.data);
        
        // Refresh data to get updated stock quantities and bill details
        await refreshStockItems();
        await refreshBills();
        await refreshClients(); // To update outstanding amounts
        
        // Add initial payment if provided
        if (billData.initialPayment && billData.initialPayment.amount > 0) {
          console.log('💰 Adding initial payment:', billData.initialPayment);
          
          // Get the fresh bill data from the refreshed state
          const freshBill = await fetchBillDetails(newBill.id);
          if (!freshBill) {
            console.error('❌ Could not fetch fresh bill data for payment');
            return { success: true, bill: newBill }; // Still return success for bill creation
          }
          
          // Check if payment amount is valid against fresh bill data
          if (billData.initialPayment.amount > freshBill.pendingAmount) {
            console.error('❌ Payment amount exceeds pending balance');
            return { success: true, bill: newBill }; // Still return success for bill creation
          }
          
          // Add payment directly via API (bypass local validation)
          try {
            const paymentResponse = await apiService.addPaymentToBill(newBill.id, {
              amount: billData.initialPayment.amount,
              date: billData.initialPayment.date.toISOString().split('T')[0],
              mode: billData.initialPayment.mode,
            });
            
            if (paymentResponse.success) {
              console.log('✅ Payment added successfully');
              // Refresh data again to get updated bill status
              await refreshBills();
              await refreshClients();
            } else {
              console.error('❌ Payment failed:', paymentResponse.error);
            }
          } catch (paymentError) {
            console.error('❌ Payment error:', paymentError);
          }
        }

        return { success: true, bill: newBill };
      } else {
        return { success: false, error: response.error || 'Failed to create bill' };
      }
    } catch (err) {
      console.error('Error creating bill:', err);
      return { success: false, error: 'Failed to connect to backend server' };
    } finally {
      setIsLoading(false);
    }
  }, [bills, stockItems, clients, isBillNumberUnique, refreshStockItems, refreshBills, refreshClients]);

  const addPaymentToBill = useCallback(async (billId: string, paymentData: Omit<Payment, 'id' | 'createdAt'>): Promise<{ success: boolean; error?: string }> => {
    const bill = bills.find(b => b.id === billId);
    if (!bill) {
      return { success: false, error: 'Bill not found.' };
    }

    if (paymentData.amount <= 0) {
      return { success: false, error: 'Payment amount must be greater than 0.' };
    }

    if (paymentData.amount > bill.pendingAmount) {
      return { success: false, error: `Payment amount cannot exceed pending balance of ₹${bill.pendingAmount.toFixed(2)}` };
    }

    setIsLoading(true);
    setError(null);
    try {
      const response = await apiService.addPaymentToBill(billId, {
        amount: paymentData.amount,
        date: paymentData.date.toISOString().split('T')[0], // Convert to YYYY-MM-DD format
        mode: paymentData.mode,
        reference: paymentData.reference,
        notes: paymentData.notes,
      });

      if (response.success) {
        // Refresh bills and clients to get updated data
        await refreshBills();
        await refreshClients();
        return { success: true };
      } else {
        return { success: false, error: response.error || 'Failed to add payment' };
      }
    } catch (err) {
      console.error('Error adding payment:', err);
      return { success: false, error: 'Failed to connect to backend server' };
    } finally {
      setIsLoading(false);
    }
  }, [bills, refreshBills, refreshClients]);

  const getBillById = useCallback((id: string) => {
    return bills.find(b => b.id === id);
  }, [bills]);

  // Fetch individual bill details from backend
  const fetchBillDetails = useCallback(async (id: string): Promise<Bill | null> => {
    try {
      console.log('🔍 Fetching bill details for ID:', id);
      const response = await apiService.getBill(id);
      console.log('📡 Bill details response:', response);
      
      if (response.success && response.data) {
        const bill = convertApiBillToBill(response.data);
        console.log('✅ Converted bill:', bill);
        
        // Update local bills state with the fetched bill
        setBills(prev => {
          const existingIndex = prev.findIndex(b => b.id === id);
          if (existingIndex >= 0) {
            const updated = [...prev];
            updated[existingIndex] = bill;
            return updated;
          } else {
            return [...prev, bill];
          }
        });
        
        return bill;
      } else {
        console.error('❌ Failed to fetch bill details:', response.error);
        return null;
      }
    } catch (error) {
      console.error('❌ Error fetching bill details:', error);
      return null;
    }
  }, []);

  // Monthly sales data for chart
  const getMonthlySalesData = useCallback(() => {
    const currentDate = new Date();
    const currentYear = currentDate.getFullYear();
    const monthsData = [];
    
    // Start from January of current year and include previous year
    for (let year = currentYear - 1; year <= currentYear; year++) {
      for (let month = 0; month < 12; month++) {
        const monthDate = new Date(year, month, 1);
        const nextMonthDate = new Date(year, month + 1, 1);
        
        // Only include months up to current month
        if (monthDate > currentDate) break;
        
        const monthBills = bills.filter(b => {
          const billDate = new Date(b.date);
          return billDate >= monthDate && billDate < nextMonthDate;
        });
        
        const monthSales = monthBills.reduce((sum, b) => sum + b.totalAmount, 0);
        
        monthsData.push({
          month: monthDate.toLocaleDateString('en-US', { month: 'short', year: 'numeric' }),
          sales: monthSales,
          billCount: monthBills.length,
        });
      }
    }
    
    return monthsData;
  }, [bills]);

  // Dashboard metrics
  const getMetrics = useCallback((): DashboardMetrics => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    const thisMonth = new Date(today.getFullYear(), today.getMonth(), 1);
    
    const todayBills = bills.filter(b => {
      const billDate = new Date(b.date);
      billDate.setHours(0, 0, 0, 0);
      return billDate.getTime() === today.getTime();
    });

    const todaySales = todayBills.reduce((sum, b) => sum + b.totalAmount, 0);
    
    const todayPayments = bills.flatMap(b => b.payments).filter(p => {
      const paymentDate = new Date(p.date);
      paymentDate.setHours(0, 0, 0, 0);
      return paymentDate.getTime() === today.getTime();
    });
    const todayCollections = todayPayments.reduce((sum, p) => sum + p.amount, 0);

    const totalOutstanding = clients.reduce((sum, c) => sum + c.totalOutstanding, 0);
    
    const lowStockCount = stockItems.filter(item => item.quantity <= 10).length;
    
    const totalInventoryValue = stockItems.reduce((sum, item) => sum + (item.quantity * item.price), 0);

    const monthBills = bills.filter(b => new Date(b.date) >= thisMonth);
    const monthSales = monthBills.reduce((sum, b) => sum + b.totalAmount, 0);
    
    const monthPayments = bills.flatMap(b => b.payments).filter(p => new Date(p.date) >= thisMonth);
    const monthCollections = monthPayments.reduce((sum, p) => sum + p.amount, 0);

    return {
      todaySales,
      todayCollections,
      totalOutstanding,
      lowStockCount,
      totalInventoryValue,
      monthSales,
      monthCollections,
      totalBills: bills.length,
      totalClients: clients.length,
    };
  }, [bills, clients, stockItems]);

  // Search/Filter helpers
  const searchClients = useCallback((query: string): Client[] => {
    const normalizedQuery = query.toLowerCase().trim();
    if (!normalizedQuery) return clients;
    return clients.filter(c => 
      c.name.toLowerCase().includes(normalizedQuery) ||
      c.phone.includes(normalizedQuery)
    );
  }, [clients]);

  const searchStockItems = useCallback((query: string): StockItem[] => {
    const normalizedQuery = query.toLowerCase().trim();
    if (!normalizedQuery) return stockItems;
    return stockItems.filter(item => 
      item.name.toLowerCase().includes(normalizedQuery)
    );
  }, [stockItems]);

  const searchBills = useCallback((query: string): Bill[] => {
    const normalizedQuery = query.toLowerCase().trim();
    if (!normalizedQuery) return bills;
    return bills.filter(b => 
      b.billNumber.toLowerCase().includes(normalizedQuery) ||
      b.clientName.toLowerCase().includes(normalizedQuery)
    );
  }, [bills]);

  const getLowStockItems = useCallback((): StockItem[] => {
    return stockItems.filter(item => item.quantity <= 10); // Consider items with quantity <= 10 as low stock
  }, [stockItems]);

  const getOutstandingBills = useCallback((): Bill[] => {
    return bills.filter(b => b.pendingAmount > 0).sort((a, b) => b.pendingAmount - a.pendingAmount);
  }, [bills]);

  const value = useMemo(() => ({
    clients,
    stockItems,
    bills,
    stockMovements,
    isLoading,
    error,
    isBackendConnected,
    addClient,
    updateClient,
    deleteClient,
    getClientById,
    refreshClients,
    addStockItem,
    updateStockItem,
    deleteStockItem,
    adjustStock,
    getStockItemById,
    refreshStockItems,
    refreshBills,
    addBill,
    addPaymentToBill,
    getBillById,
    fetchBillDetails,
    isBillNumberUnique,
    getMetrics,
    getMonthlySalesData,
    searchClients,
    searchStockItems,
    searchBills,
    getLowStockItems,
    getOutstandingBills,
    checkBackendConnection,
  }), [
    clients, stockItems, bills, stockMovements, isLoading, error, isBackendConnected,
    addClient, updateClient, deleteClient, getClientById, refreshClients,
    addStockItem, updateStockItem, deleteStockItem, adjustStock, getStockItemById, refreshStockItems,
    refreshBills, addBill, addPaymentToBill, getBillById, fetchBillDetails, isBillNumberUnique,
    getMetrics, getMonthlySalesData, searchClients, searchStockItems, searchBills, getLowStockItems, getOutstandingBills,
    checkBackendConnection
  ]);

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const context = useContext(AppContext);
  if (context === undefined) {
    throw new Error('useApp must be used within an AppProvider');
  }
  return context;
}
