// API service to connect frontend to backend
const API_BASE_URL = 'http://localhost:3003/api/v1';

export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
  pagination?: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
    hasNext: boolean;
    hasPrev: boolean;
  };
}

// Client interfaces
export interface CreateClientRequest {
  name: string;
  phone: string;
  email?: string;
  address?: string;
  gstNumber?: string;
  clientType: 'Retail' | 'Wholesale' | 'Other';
  creditLimit?: number;
}

export interface UpdateClientRequest {
  name?: string;
  phone?: string;
  email?: string;
  address?: string;
  gstNumber?: string;
  clientType?: 'Retail' | 'Wholesale' | 'Other';
  creditLimit?: number;
}

export interface ClientResponse {
  id: string;
  name: string;
  phone: string;
  email?: string;
  address?: string;
  gstNumber?: string;
  clientType: 'Retail' | 'Wholesale' | 'Other';
  creditLimit?: number;
  outstandingAmount?: number;
  createdAt: string;
  updatedAt: string;
}

// Stock interfaces
export interface CreateStockItemRequest {
  name: string;
  quantity: number;
  price: number;
  category?: string;
  description?: string;
}

export interface UpdateStockItemRequest {
  name?: string;
  quantity?: number;
  price?: number;
  category?: string;
  description?: string;
}

export interface StockItemResponse {
  id: string;
  name: string;
  quantity: number;
  price: number;
  category?: string;
  description?: string;
  createdAt: string;
  updatedAt: string;
}

// Bill interfaces
export interface CreateBillRequest {
  billNumber: string;
  clientId: string;
  date: string;
  lineItems: {
    stockItemId: string;
    quantity: number;
    pricePerUnit: number;
  }[];
}

export interface BillResponse {
  id: string;
  billNumber: string;
  clientId: string;
  clientName: string;
  date: string;
  totalAmount: number;
  totalPaid: number;
  pendingAmount: number;
  status: 'Paid' | 'Partially Paid' | 'Unpaid';
  lineItems: {
    id: string;
    stockItemId: string;
    itemName: string;
    quantity: number;
    pricePerUnit: number;
    totalPrice: number;
  }[];
  payments: {
    id: string;
    amount: number;
    date: string;
    mode: 'Cash' | 'UPI';
    reference?: string;
    notes?: string;
    createdAt: string;
  }[];
  createdAt: string;
  updatedAt: string;
}

// Payment interfaces
export interface CreatePaymentRequest {
  amount: number;
  date: string;
  mode: 'Cash' | 'UPI';
  reference?: string;
  notes?: string;
}

class ApiService {
  private async request<T>(
    endpoint: string,
    options: RequestInit = {}
  ): Promise<ApiResponse<T>> {
    try {
      const url = `${API_BASE_URL}${endpoint}`;
      console.log('🔗 API Request:', url, options.method || 'GET', options);
      
      // Add timeout to fetch request
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 10000); // 10 second timeout
      
      const response = await fetch(url, {
        headers: {
          'Content-Type': 'application/json',
          ...options.headers,
        },
        signal: controller.signal,
        ...options,
      });

      clearTimeout(timeoutId);
      console.log('📡 API Response Status:', response.status, response.statusText);

      // Always try to parse the response body, even for error status codes
      let responseData: any;
      try {
        responseData = await response.json();
        console.log('📡 API Response Data:', responseData);
      } catch (parseError) {
        console.error('❌ Failed to parse response JSON:', parseError);
        responseData = { error: `HTTP ${response.status}: ${response.statusText}` };
      }

      if (!response.ok) {
        console.error('❌ HTTP Error:', response.status, response.statusText, responseData);
        return {
          success: false,
          error: responseData.error || responseData.message || `HTTP ${response.status}: ${response.statusText}`,
        };
      }

      // For successful responses, return the data
      return responseData.success !== undefined ? responseData : { success: true, data: responseData };
    } catch (error) {
      console.error('❌ API request failed:', error);
      if (error instanceof Error && error.name === 'AbortError') {
        return {
          success: false,
          error: 'Request timed out. Please try again.',
        };
      }
      if (error instanceof TypeError && error.message.includes('fetch')) {
        return {
          success: false,
          error: 'Backend server is not running or not accessible. Please ensure the backend is started.',
        };
      }
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Network error',
      };
    }
  }

  // Client API methods
  async getClients(params?: {
    page?: number;
    limit?: number;
    search?: string;
    clientType?: string;
    hasOutstanding?: boolean;
  }): Promise<ApiResponse<ClientResponse[]>> {
    const searchParams = new URLSearchParams();
    if (params?.page) searchParams.set('page', params.page.toString());
    if (params?.limit) searchParams.set('limit', params.limit.toString());
    if (params?.search) searchParams.set('search', params.search);
    if (params?.clientType) searchParams.set('clientType', params.clientType);
    if (params?.hasOutstanding !== undefined) {
      searchParams.set('hasOutstanding', params.hasOutstanding.toString());
    }

    const query = searchParams.toString();
    const endpoint = `/clients${query ? `?${query}` : ''}`;
    
    return this.request<ClientResponse[]>(endpoint);
  }

  async getClient(id: string): Promise<ApiResponse<ClientResponse>> {
    return this.request<ClientResponse>(`/clients/${id}`);
  }

  async createClient(data: CreateClientRequest): Promise<ApiResponse<ClientResponse>> {
    return this.request<ClientResponse>('/clients', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async updateClient(id: string, data: UpdateClientRequest): Promise<ApiResponse<ClientResponse>> {
    return this.request<ClientResponse>(`/clients/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  }

  // Stock API methods
  async getStockItems(params?: {
    page?: number;
    limit?: number;
    search?: string;
    category?: string;
  }): Promise<ApiResponse<StockItemResponse[]>> {
    const searchParams = new URLSearchParams();
    if (params?.page) searchParams.set('page', params.page.toString());
    if (params?.limit) searchParams.set('limit', params.limit.toString());
    if (params?.search) searchParams.set('search', params.search);
    if (params?.category) searchParams.set('category', params.category);

    const query = searchParams.toString();
    const endpoint = `/stock${query ? `?${query}` : ''}`;
    
    return this.request<StockItemResponse[]>(endpoint);
  }

  async getStockItem(id: string): Promise<ApiResponse<StockItemResponse>> {
    return this.request<StockItemResponse>(`/stock/${id}`);
  }

  async createStockItem(data: CreateStockItemRequest): Promise<ApiResponse<StockItemResponse>> {
    return this.request<StockItemResponse>('/stock', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async updateStockItem(id: string, data: UpdateStockItemRequest): Promise<ApiResponse<StockItemResponse>> {
    return this.request<StockItemResponse>(`/stock/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  }

  async deleteStockItem(id: string): Promise<ApiResponse<void>> {
    return this.request<void>(`/stock/${id}`, {
      method: 'DELETE',
    });
  }

  async deleteClient(id: string): Promise<ApiResponse<void>> {
    return this.request<void>(`/clients/${id}`, {
      method: 'DELETE',
    });
  }

  async adjustStock(id: string, quantity: number, type: 'add' | 'subtract', notes?: string): Promise<ApiResponse<StockItemResponse>> {
    return this.request<StockItemResponse>(`/stock/${id}/adjust`, {
      method: 'POST',
      body: JSON.stringify({ quantity, type, notes }),
    });
  }

  // Bill API methods
  async getBills(params?: {
    page?: number;
    limit?: number;
    clientId?: string;
    status?: string;
    dateFrom?: string;
    dateTo?: string;
  }): Promise<ApiResponse<BillResponse[]>> {
    const searchParams = new URLSearchParams();
    if (params?.page) searchParams.set('page', params.page.toString());
    if (params?.limit) searchParams.set('limit', params.limit.toString());
    if (params?.clientId) searchParams.set('clientId', params.clientId);
    if (params?.status) searchParams.set('status', params.status);
    if (params?.dateFrom) searchParams.set('dateFrom', params.dateFrom);
    if (params?.dateTo) searchParams.set('dateTo', params.dateTo);

    const query = searchParams.toString();
    const endpoint = `/bills${query ? `?${query}` : ''}`;
    
    return this.request<BillResponse[]>(endpoint);
  }

  async getBill(id: string): Promise<ApiResponse<BillResponse>> {
    return this.request<BillResponse>(`/bills/${id}`);
  }

  async createBill(data: CreateBillRequest): Promise<ApiResponse<BillResponse>> {
    return this.request<BillResponse>('/bills', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async getBillsByClient(clientId: string): Promise<ApiResponse<BillResponse[]>> {
    return this.request<BillResponse[]>(`/bills/client/${clientId}`);
  }

  async getOutstandingBills(): Promise<ApiResponse<BillResponse[]>> {
    return this.request<BillResponse[]>('/bills/outstanding');
  }

  async addPaymentToBill(billId: string, data: CreatePaymentRequest): Promise<ApiResponse<any>> {
    return this.request<any>(`/bills/${billId}/payments`, {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  // Health check
  async healthCheck(): Promise<ApiResponse<{ status: string; timestamp: string; service: string }>> {
    try {
      const response = await fetch('http://localhost:3003/health');
      const data = await response.json();
      return { success: true, data };
    } catch (error) {
      return {
        success: false,
        error: 'Backend server is not running',
      };
    }
  }
}

export const apiService = new ApiService();
export default apiService;