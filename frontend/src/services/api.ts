import { Asset, AssetCategory, Booking, DashboardStats, Department, HistoryEvent, Resource, TransferRequest, User } from '../types';

async function handleResponse<T>(res: Response): Promise<T> {
  const data = await res.json();
  if (!res.ok) {
    const errorMsg = data.message || data.error || `HTTP ${res.status}: ${res.statusText}`;
    const err = new Error(errorMsg);
    (err as any).data = data;
    (err as any).status = res.status;
    throw err;
  }
  return data as T;
}

export const api = {
  // Auth
  async login(email: string): Promise<User> {
    const res = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email })
    });
    return handleResponse<User>(res);
  },

  async signup(name: string, email: string, departmentId?: string): Promise<User> {
    const res = await fetch('/api/auth/signup', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, email, departmentId })
    });
    return handleResponse<User>(res);
  },

  // Users & Role Promotion
  async getUsers(): Promise<User[]> {
    const res = await fetch('/api/users');
    return handleResponse<User[]>(res);
  },

  async promoteUser(userId: string, newRole: string, departmentId?: string): Promise<User> {
    const res = await fetch(`/api/users/${userId}/promote`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ newRole, departmentId })
    });
    return handleResponse<User>(res);
  },

  // Departments
  async getDepartments(): Promise<Department[]> {
    const res = await fetch('/api/departments');
    return handleResponse<Department[]>(res);
  },

  async createDepartment(data: { name: string; headUserId?: string; parentDepartmentId?: string }): Promise<Department> {
    const res = await fetch('/api/departments', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    });
    return handleResponse<Department>(res);
  },

  // Categories
  async getCategories(): Promise<AssetCategory[]> {
    const res = await fetch('/api/categories');
    return handleResponse<AssetCategory[]>(res);
  },

  async createCategory(data: { name: string; code: string; customFields?: string[] }): Promise<AssetCategory> {
    const res = await fetch('/api/categories', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    });
    return handleResponse<AssetCategory>(res);
  },

  // Assets
  async getAssets(params?: { search?: string; categoryId?: string; status?: string; departmentId?: string; location?: string; bookableOnly?: boolean }): Promise<Asset[]> {
    const query = new URLSearchParams();
    if (params?.search) query.append('search', params.search);
    if (params?.categoryId) query.append('categoryId', params.categoryId);
    if (params?.status) query.append('status', params.status);
    if (params?.departmentId) query.append('departmentId', params.departmentId);
    if (params?.location) query.append('location', params.location);
    if (params?.bookableOnly) query.append('bookableOnly', 'true');

    const res = await fetch(`/api/assets?${query.toString()}`);
    return handleResponse<Asset[]>(res);
  },

  async registerAsset(data: {
    name: string;
    categoryId: string;
    serialNumber: string;
    acquisitionDate?: string;
    acquisitionCost?: number;
    condition?: string;
    location?: string;
    isBookable?: boolean;
    departmentId?: string;
    notes?: string;
    registeredByUserId: string;
    registeredByUserName: string;
  }): Promise<Asset> {
    const res = await fetch('/api/assets', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    });
    return handleResponse<Asset>(res);
  },

  async getAssetHistory(assetId: string): Promise<HistoryEvent[]> {
    const res = await fetch(`/api/assets/${assetId}/history`);
    return handleResponse<HistoryEvent[]>(res);
  },

  async allocateAsset(assetId: string, data: {
    targetUserId: string;
    expectedReturnDate?: string;
    allocatedByUserId: string;
    allocatedByUserName: string;
    notes?: string;
  }): Promise<Asset> {
    const res = await fetch(`/api/assets/${assetId}/allocate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    });
    return handleResponse<Asset>(res);
  },

  async returnAsset(assetId: string, data: {
    condition?: string;
    returnNotes?: string;
    returnedByUserId: string;
    returnedByUserName: string;
  }): Promise<Asset> {
    const res = await fetch(`/api/assets/${assetId}/return`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    });
    return handleResponse<Asset>(res);
  },

  async updateAssetStatus(assetId: string, data: {
    status: string;
    notes?: string;
    updatedByUserId: string;
    updatedByUserName: string;
  }): Promise<Asset> {
    const res = await fetch(`/api/assets/${assetId}/status`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    });
    return handleResponse<Asset>(res);
  },

  // Transfers
  async getTransfers(): Promise<TransferRequest[]> {
    const res = await fetch('/api/transfers');
    return handleResponse<TransferRequest[]>(res);
  },

  async requestTransfer(data: {
    assetId: string;
    requestedByUserId: string;
    requestedByUserName: string;
    reason?: string;
  }): Promise<TransferRequest> {
    const res = await fetch('/api/transfers', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    });
    return handleResponse<TransferRequest>(res);
  },

  async approveTransfer(transferId: string, decisionByUserId: string, decisionByUserName: string): Promise<{ transfer: TransferRequest; asset: Asset }> {
    const res = await fetch(`/api/transfers/${transferId}/approve`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ decisionByUserId, decisionByUserName })
    });
    return handleResponse<{ transfer: TransferRequest; asset: Asset }>(res);
  },

  async rejectTransfer(transferId: string, decisionByUserId: string, decisionByUserName: string): Promise<TransferRequest> {
    const res = await fetch(`/api/transfers/${transferId}/reject`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ decisionByUserId, decisionByUserName })
    });
    return handleResponse<TransferRequest>(res);
  },

  // Resources & Bookings
  async getResources(): Promise<Resource[]> {
    const res = await fetch('/api/resources');
    return handleResponse<Resource[]>(res);
  },

  async createResource(data: { name: string; type: string; location?: string; capacity?: number }): Promise<Resource> {
    const res = await fetch('/api/resources', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    });
    return handleResponse<Resource>(res);
  },

  async getBookings(resourceId?: string): Promise<Booking[]> {
    const url = resourceId ? `/api/bookings?resourceId=${resourceId}` : '/api/bookings';
    const res = await fetch(url);
    return handleResponse<Booking[]>(res);
  },

  async createBooking(data: {
    resourceId: string;
    bookedByUserId: string;
    bookedByUserName: string;
    startTime: string;
    endTime: string;
    purpose?: string;
  }): Promise<Booking> {
    const res = await fetch('/api/bookings', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    });
    return handleResponse<Booking>(res);
  },

  async cancelBooking(bookingId: string): Promise<Booking> {
    const res = await fetch(`/api/bookings/${bookingId}`, {
      method: 'DELETE'
    });
    return handleResponse<Booking>(res);
  },

  // Dashboard Stats
  async getDashboardStats(): Promise<DashboardStats & { overdueList: Asset[] }> {
    const res = await fetch('/api/dashboard/stats');
    return handleResponse<DashboardStats & { overdueList: Asset[] }>(res);
  }
};
