// ============= ROLE & USER TYPES =============

export type Role = 'admin' | 'asset_manager' | 'dept_head' | 'employee';

export interface User {
  id: string;
  name: string;
  email: string;
  role: Role;
  departmentId: string | null;
  departmentName?: string; // Derived field
  status: 'active' | 'inactive';
  createdAt: string;
}

// ============= DEPARTMENT TYPES =============

export interface Department {
  id: string;
  name: string;
  headUserId: string | null;
  headUserName?: string; // Derived field
  parentDepartmentId: string | null;
  parentDepartmentName?: string; // Derived field
  status: 'active' | 'inactive';
  createdAt?: string;
}

// ============= ASSET CATEGORY TYPES =============

export interface AssetCategory {
  id: string;
  name: string;
  code: string; // e.g., 'ELEC', 'FURN', 'VEH'
  customFields?: string[];
  createdAt?: string;
}

// ============= ASSET TYPES =============

export type AssetStatus = 'Available' | 'Allocated' | 'Reserved' | 'Under Maintenance' | 'Retired';
export type AssetCondition = 'New' | 'Good' | 'Fair' | 'Poor' | 'Damaged';

export interface Asset {
  id: string;
  assetTag: string; // Auto-generated: AF-0001, AF-0002, etc.
  name: string;
  categoryId: string;
  categoryName?: string; // Derived field
  serialNumber: string;
  acquisitionDate: string;
  acquisitionCost?: number;
  condition: AssetCondition;
  location: string;
  isBookable: boolean; // "shared/bookable" flag
  status: AssetStatus;
  currentHolderId: string | null;
  currentHolderName?: string; // Derived field
  expectedReturnDate: string | null;
  departmentId: string | null;
  departmentName?: string; // Derived field
  notes?: string;
  createdAt: string;
}

// ============= ASSET HISTORY TYPES =============

export type HistoryEventType = 
  | 'registered'
  | 'allocated'
  | 'returned'
  | 'transferred'
  | 'status_changed'
  | 'condition_updated';

export interface HistoryEvent {
  id: string;
  assetId: string;
  type: HistoryEventType;
  byUserId: string;
  byUserName: string;
  toUserId?: string;
  toUserName?: string;
  timestamp: string;
  notes?: string;
}

// ============= TRANSFER REQUEST TYPES =============

export type TransferStatus = 'requested' | 'approved' | 'rejected';

export interface TransferRequest {
  id: string;
  assetId: string;
  assetTag?: string;
  assetName?: string;
  requestedByUserId: string;
  requestedByUserName: string;
  currentHolderId: string;
  currentHolderName?: string;
  status: TransferStatus;
  reason?: string;
  timestamp: string;
  decisionByUserId?: string;
  decisionByUserName?: string;
  decisionTimestamp?: string;
}

// ============= RESOURCE TYPES =============

export type ResourceType = 'room' | 'vehicle' | 'equipment';

export interface Resource {
  id: string;
  name: string;
  type: ResourceType;
  location: string;
  capacity?: number;
  isAvailable: boolean;
  createdAt?: string;
}

// ============= BOOKING TYPES =============

export type BookingStatus = 'upcoming' | 'ongoing' | 'completed' | 'cancelled';

export interface Booking {
  id: string;
  resourceId: string;
  resourceName?: string; // Derived field
  bookedByUserId: string;
  bookedByUserName: string;
  startTime: string;
  endTime: string;
  purpose?: string;
  status: BookingStatus;
  createdAt: string;
}

// ============= DASHBOARD TYPES =============

export interface DashboardStats {
  totalAssets: number;
  availableAssets: number;
  allocatedAssets: number;
  underMaintenanceAssets: number;
  activeBookings: number;
  pendingTransfers: number;
  overdueAllocations: number;
  overdueReturns: number; // Alias for overdueAllocations used in UI
}

// ============= API ERROR TYPES =============

export interface ApiError {
  message: string;
  code?: string;
  conflict?: boolean;
  overlap?: boolean;
  currentHolderId?: string;
  currentHolderName?: string;
  conflictingBooking?: Booking;
}

// ============= FORM/UI HELPER TYPES =============

export interface AssetFilters {
  search?: string;
  categoryId?: string;
  status?: string;
  departmentId?: string;
  bookableOnly?: boolean;
}

export interface AllocationData {
  targetUserId: string;
  expectedReturnDate?: string;
  notes?: string;
}

export interface BookingData {
  resourceId: string;
  startTime: string;
  endTime: string;
  purpose?: string;
}
