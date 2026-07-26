// API Layer - Wraps Firebase services for backward compatibility with existing components
// This layer provides a clean interface that matches the original API structure

import {
  userService,
  departmentService,
  categoryService,
  assetService,
  transferService,
  resourceService,
  bookingService,
  dashboardService
} from './firebaseService';
import {
  Asset,
  AssetCategory,
  AssetCondition,
  AssetStatus,
  Booking,
  DashboardStats,
  Department,
  HistoryEvent,
  Resource,
  TransferRequest,
  User
} from '../types';

export const api = {
  // ============= Users & Role Promotion =============
  
  async getUsers(): Promise<User[]> {
    return userService.getAll();
  },

  async promoteUser(userId: string, newRole: string, departmentId?: string): Promise<User> {
    return userService.promoteUser(userId, newRole as any, departmentId);
  },

  // ============= Departments =============
  
  async getDepartments(): Promise<Department[]> {
    return departmentService.getAll();
  },

  async createDepartment(data: { name: string; headUserId?: string; parentDepartmentId?: string }): Promise<Department> {
    return departmentService.create(data);
  },

  // ============= Categories =============
  
  async getCategories(): Promise<AssetCategory[]> {
    return categoryService.getAll();
  },

  async createCategory(data: { name: string; code: string; customFields?: string[] }): Promise<AssetCategory> {
    return categoryService.create(data);
  },

  // ============= Assets =============
  
  async getAssets(params?: {
    search?: string;
    categoryId?: string;
    status?: string;
    departmentId?: string;
    location?: string;
    bookableOnly?: boolean;
  }): Promise<Asset[]> {
    return assetService.getAll(params);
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
    return assetService.register({
      ...data,
      condition: data.condition as AssetCondition
    });
  },

  async getAssetHistory(assetId: string): Promise<HistoryEvent[]> {
    return assetService.getHistory(assetId);
  },

  async allocateAsset(
    assetId: string,
    data: {
      targetUserId: string;
      expectedReturnDate?: string;
      allocatedByUserId: string;
      allocatedByUserName: string;
      notes?: string;
    }
  ): Promise<Asset> {
    try {
      return await assetService.allocate(assetId, data);
    } catch (error: any) {
      // Re-throw with conflict info for UI handling
      if (error.conflict) {
        const newError = new Error(error.message);
        (newError as any).data = {
          conflict: true,
          currentHolderId: error.currentHolderId,
          currentHolderName: error.currentHolderName,
          message: error.message
        };
        (newError as any).status = 409;
        throw newError;
      }
      throw error;
    }
  },

  async returnAsset(
    assetId: string,
    data: {
      condition?: string;
      returnNotes?: string;
      returnedByUserId: string;
      returnedByUserName: string;
    }
  ): Promise<Asset> {
    return assetService.returnAsset(assetId, {
      ...data,
      condition: data.condition as AssetCondition
    });
  },

  async updateAssetStatus(
    assetId: string,
    data: {
      status: string;
      notes?: string;
      updatedByUserId: string;
      updatedByUserName: string;
    }
  ): Promise<Asset> {
    return assetService.updateStatus(assetId, {
      ...data,
      status: data.status as AssetStatus
    });
  },

  // ============= Transfers =============
  
  async getTransfers(): Promise<TransferRequest[]> {
    return transferService.getAll();
  },

  async requestTransfer(data: {
    assetId: string;
    requestedByUserId: string;
    requestedByUserName: string;
    reason?: string;
  }): Promise<TransferRequest> {
    return transferService.create(data);
  },

  async approveTransfer(
    transferId: string,
    decisionByUserId: string,
    decisionByUserName: string
  ): Promise<{ transfer: TransferRequest; asset: Asset }> {
    return transferService.approve(transferId, decisionByUserId, decisionByUserName);
  },

  async rejectTransfer(
    transferId: string,
    decisionByUserId: string,
    decisionByUserName: string
  ): Promise<TransferRequest> {
    return transferService.reject(transferId, decisionByUserId, decisionByUserName);
  },

  // ============= Resources & Bookings =============
  
  async getResources(): Promise<Resource[]> {
    return resourceService.getAll();
  },

  async createResource(data: {
    name: string;
    type: string;
    location?: string;
    capacity?: number;
  }): Promise<Resource> {
    return resourceService.create({
      ...data,
      type: data.type as 'room' | 'vehicle' | 'equipment'
    });
  },

  async getBookings(resourceId?: string): Promise<Booking[]> {
    return bookingService.getAll(resourceId);
  },

  async createBooking(data: {
    resourceId: string;
    bookedByUserId: string;
    bookedByUserName: string;
    startTime: string;
    endTime: string;
    purpose?: string;
  }): Promise<Booking> {
    try {
      return await bookingService.create(data);
    } catch (error: any) {
      // Re-throw with overlap info for UI handling
      if (error.overlap) {
        const newError = new Error(error.message);
        (newError as any).data = {
          overlap: true,
          conflictingBooking: error.conflictingBooking,
          message: error.message
        };
        (newError as any).status = 409;
        throw newError;
      }
      throw error;
    }
  },

  async cancelBooking(bookingId: string): Promise<Booking> {
    return bookingService.cancel(bookingId);
  },

  // ============= Dashboard Stats =============
  
  async getDashboardStats(): Promise<DashboardStats & { overdueList: Asset[] }> {
    return dashboardService.getStats();
  }
};
