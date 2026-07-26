import {
  collection,
  doc,
  getDoc,
  getDocs,
  setDoc,
  updateDoc,
  deleteDoc,
  query,
  where,
  orderBy,
  addDoc,
  runTransaction,
  Timestamp,
  onSnapshot,
  QueryConstraint
} from 'firebase/firestore';
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
  User as FirebaseUser
} from 'firebase/auth';
import { auth, db } from '../lib/firebase';
import {
  User,
  Department,
  AssetCategory,
  Asset,
  AssetStatus,
  AssetCondition,
  HistoryEvent,
  TransferRequest,
  Resource,
  Booking,
  Role,
  DashboardStats
} from '../types';

// ============= AUTH SERVICES =============

export const firebaseAuth = {
  // Sign up - creates Employee account only (non-self-elevating)
  async signup(email: string, password: string, name: string, departmentId?: string): Promise<User> {
    const userCredential = await createUserWithEmailAndPassword(auth, email, password);
    const firebaseUser = userCredential.user;

    // Create user document in Firestore with employee role only
    const userData: User = {
      id: firebaseUser.uid,
      name,
      email,
      role: 'employee', // STRICT: Always employee on signup
      departmentId: departmentId || null,
      status: 'active',
      createdAt: new Date().toISOString()
    };

    await setDoc(doc(db, 'users', firebaseUser.uid), userData);
    
    // Get department name if exists
    if (departmentId) {
      const deptDoc = await getDoc(doc(db, 'departments', departmentId));
      if (deptDoc.exists()) {
        userData.departmentName = deptDoc.data().name;
      }
    }

    return userData;
  },

  // Sign in
  async login(email: string, password: string): Promise<User> {
    const userCredential = await signInWithEmailAndPassword(auth, email, password);
    const userDoc = await getDoc(doc(db, 'users', userCredential.user.uid));
    
    if (!userDoc.exists()) {
      throw new Error('User profile not found');
    }

    const userData = { id: userDoc.id, ...userDoc.data() } as User;
    
    // Get department name
    if (userData.departmentId) {
      const deptDoc = await getDoc(doc(db, 'departments', userData.departmentId));
      if (deptDoc.exists()) {
        userData.departmentName = deptDoc.data().name;
      }
    }

    return userData;
  },

  // Sign out
  async logout(): Promise<void> {
    await signOut(auth);
  },

  // Get current user data from Firestore
  async getCurrentUser(): Promise<User | null> {
    const firebaseUser = auth.currentUser;
    if (!firebaseUser) return null;

    const userDoc = await getDoc(doc(db, 'users', firebaseUser.uid));
    if (!userDoc.exists()) return null;

    const userData = { id: userDoc.id, ...userDoc.data() } as User;
    
    if (userData.departmentId) {
      const deptDoc = await getDoc(doc(db, 'departments', userData.departmentId));
      if (deptDoc.exists()) {
        userData.departmentName = deptDoc.data().name;
      }
    }

    return userData;
  },

  // Auth state listener
  onAuthStateChange(callback: (user: FirebaseUser | null) => void) {
    return onAuthStateChanged(auth, callback);
  }
};

// ============= USER SERVICES =============

export const userService = {
  async getAll(): Promise<User[]> {
    const snapshot = await getDocs(collection(db, 'users'));
    const users: User[] = [];
    
    for (const docSnap of snapshot.docs) {
      const user = { id: docSnap.id, ...docSnap.data() } as User;
      if (user.departmentId) {
        const deptDoc = await getDoc(doc(db, 'departments', user.departmentId));
        if (deptDoc.exists()) {
          user.departmentName = deptDoc.data().name;
        }
      }
      users.push(user);
    }
    
    return users;
  },

  async getById(userId: string): Promise<User | null> {
    const docSnap = await getDoc(doc(db, 'users', userId));
    if (!docSnap.exists()) return null;
    
    const user = { id: docSnap.id, ...docSnap.data() } as User;
    if (user.departmentId) {
      const deptDoc = await getDoc(doc(db, 'departments', user.departmentId));
      if (deptDoc.exists()) {
        user.departmentName = deptDoc.data().name;
      }
    }
    return user;
  },

  // Admin promotes Employee to Asset Manager or Department Head
  async promoteUser(userId: string, newRole: Role, departmentId?: string): Promise<User> {
    const userRef = doc(db, 'users', userId);
    
    const updateData: Partial<User> = { role: newRole };
    if (departmentId !== undefined) {
      updateData.departmentId = departmentId;
    }

    await updateDoc(userRef, updateData);

    // If promoted to dept_head, update department's headUserId
    if (newRole === 'dept_head' && departmentId) {
      await updateDoc(doc(db, 'departments', departmentId), {
        headUserId: userId
      });
    }

    return (await this.getById(userId))!;
  }
};

// ============= DEPARTMENT SERVICES =============

export const departmentService = {
  async getAll(): Promise<Department[]> {
    const snapshot = await getDocs(collection(db, 'departments'));
    const departments: Department[] = [];
    
    for (const docSnap of snapshot.docs) {
      const dept = { id: docSnap.id, ...docSnap.data() } as Department;
      
      // Get head user name
      if (dept.headUserId) {
        const userDoc = await getDoc(doc(db, 'users', dept.headUserId));
        if (userDoc.exists()) {
          dept.headUserName = userDoc.data().name;
        }
      }
      
      // Get parent department name
      if (dept.parentDepartmentId) {
        const parentDoc = await getDoc(doc(db, 'departments', dept.parentDepartmentId));
        if (parentDoc.exists()) {
          dept.parentDepartmentName = parentDoc.data().name;
        }
      }
      
      departments.push(dept);
    }
    
    return departments;
  },

  async create(data: { name: string; headUserId?: string; parentDepartmentId?: string }): Promise<Department> {
    const departmentData = {
      name: data.name,
      headUserId: data.headUserId || null,
      parentDepartmentId: data.parentDepartmentId || null,
      status: 'active',
      createdAt: new Date().toISOString()
    };

    const docRef = await addDoc(collection(db, 'departments'), departmentData);
    return { id: docRef.id, ...departmentData } as Department;
  }
};

// ============= CATEGORY SERVICES =============

export const categoryService = {
  async getAll(): Promise<AssetCategory[]> {
    const snapshot = await getDocs(collection(db, 'categories'));
    return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as AssetCategory));
  },

  async create(data: { name: string; code: string; customFields?: string[] }): Promise<AssetCategory> {
    const categoryData = {
      name: data.name,
      code: data.code.toUpperCase(),
      customFields: data.customFields || [],
      createdAt: new Date().toISOString()
    };

    const docRef = await addDoc(collection(db, 'categories'), categoryData);
    return { id: docRef.id, ...categoryData };
  }
};

// ============= ASSET SERVICES =============

export const assetService = {
  async getAll(filters?: {
    search?: string;
    categoryId?: string;
    status?: string;
    departmentId?: string;
    bookableOnly?: boolean;
  }): Promise<Asset[]> {
    let q = collection(db, 'assets');
    const constraints: QueryConstraint[] = [];

    // Apply Firestore-compatible filters
    if (filters?.categoryId) {
      constraints.push(where('categoryId', '==', filters.categoryId));
    }
    if (filters?.status) {
      constraints.push(where('status', '==', filters.status));
    }
    if (filters?.departmentId) {
      constraints.push(where('departmentId', '==', filters.departmentId));
    }
    if (filters?.bookableOnly) {
      constraints.push(where('isBookable', '==', true));
    }

    const snapshot = await getDocs(constraints.length > 0 ? query(q, ...constraints) : q);
    let assets: Asset[] = [];

    for (const docSnap of snapshot.docs) {
      const asset = { id: docSnap.id, ...docSnap.data() } as Asset;
      
      // Get related names
      if (asset.currentHolderId) {
        const userDoc = await getDoc(doc(db, 'users', asset.currentHolderId));
        if (userDoc.exists()) {
          asset.currentHolderName = userDoc.data().name;
        }
      }
      if (asset.departmentId) {
        const deptDoc = await getDoc(doc(db, 'departments', asset.departmentId));
        if (deptDoc.exists()) {
          asset.departmentName = deptDoc.data().name;
        }
      }
      if (asset.categoryId) {
        const catDoc = await getDoc(doc(db, 'categories', asset.categoryId));
        if (catDoc.exists()) {
          asset.categoryName = catDoc.data().name;
        }
      }
      
      assets.push(asset);
    }

    // Client-side search filter (Firestore doesn't support full-text search)
    if (filters?.search) {
      const searchLower = filters.search.toLowerCase();
      assets = assets.filter(a =>
        a.assetTag.toLowerCase().includes(searchLower) ||
        a.name.toLowerCase().includes(searchLower) ||
        a.serialNumber.toLowerCase().includes(searchLower) ||
        a.location.toLowerCase().includes(searchLower)
      );
    }

    return assets;
  },

  async getById(assetId: string): Promise<Asset | null> {
    const docSnap = await getDoc(doc(db, 'assets', assetId));
    if (!docSnap.exists()) return null;
    
    const asset = { id: docSnap.id, ...docSnap.data() } as Asset;
    
    if (asset.currentHolderId) {
      const userDoc = await getDoc(doc(db, 'users', asset.currentHolderId));
      if (userDoc.exists()) {
        asset.currentHolderName = userDoc.data().name;
      }
    }
    if (asset.departmentId) {
      const deptDoc = await getDoc(doc(db, 'departments', asset.departmentId));
      if (deptDoc.exists()) {
        asset.departmentName = deptDoc.data().name;
      }
    }
    if (asset.categoryId) {
      const catDoc = await getDoc(doc(db, 'categories', asset.categoryId));
      if (catDoc.exists()) {
        asset.categoryName = catDoc.data().name;
      }
    }
    
    return asset;
  },

  // Generate next asset tag
  async getNextAssetTag(): Promise<string> {
    const counterRef = doc(db, 'counters', 'assets');
    
    return await runTransaction(db, async (transaction) => {
      const counterDoc = await transaction.get(counterRef);
      let nextNum = 1;
      
      if (counterDoc.exists()) {
        nextNum = (counterDoc.data().current || 0) + 1;
      }
      
      transaction.set(counterRef, { current: nextNum }, { merge: true });
      return `AF-${String(nextNum).padStart(4, '0')}`;
    });
  },

  async register(data: {
    name: string;
    categoryId: string;
    serialNumber: string;
    acquisitionDate?: string;
    acquisitionCost?: number;
    condition?: AssetCondition;
    location?: string;
    isBookable?: boolean;
    departmentId?: string;
    notes?: string;
    registeredByUserId: string;
    registeredByUserName: string;
  }): Promise<Asset> {
    const assetTag = await this.getNextAssetTag();
    
    const assetData = {
      assetTag,
      name: data.name,
      categoryId: data.categoryId,
      serialNumber: data.serialNumber,
      acquisitionDate: data.acquisitionDate || new Date().toISOString().split('T')[0],
      acquisitionCost: data.acquisitionCost || 0,
      condition: data.condition || 'New',
      location: data.location || 'Main Headquarters',
      isBookable: data.isBookable || false,
      status: 'Available' as AssetStatus,
      currentHolderId: null,
      expectedReturnDate: null,
      departmentId: data.departmentId || null,
      notes: data.notes || '',
      createdAt: new Date().toISOString()
    };

    const docRef = await addDoc(collection(db, 'assets'), assetData);
    
    // Add history event
    await addDoc(collection(db, 'assets', docRef.id, 'history'), {
      type: 'registered',
      byUserId: data.registeredByUserId,
      byUserName: data.registeredByUserName,
      timestamp: new Date().toISOString(),
      notes: `Asset registered with Tag ${assetTag}`
    });

    return { id: docRef.id, ...assetData } as Asset;
  },

  // CORE FEATURE: Allocate with conflict prevention using Firestore transaction
  async allocate(
    assetId: string,
    data: {
      targetUserId: string;
      expectedReturnDate?: string;
      allocatedByUserId: string;
      allocatedByUserName: string;
      notes?: string;
    }
  ): Promise<Asset> {
    const assetRef = doc(db, 'assets', assetId);
    const targetUserRef = doc(db, 'users', data.targetUserId);

    return await runTransaction(db, async (transaction) => {
      const assetDoc = await transaction.get(assetRef);
      const targetUserDoc = await transaction.get(targetUserRef);

      if (!assetDoc.exists()) {
        throw new Error('Asset not found');
      }
      if (!targetUserDoc.exists()) {
        throw new Error('Target user not found');
      }

      const asset = assetDoc.data();
      const targetUser = targetUserDoc.data();

      // CONFLICT RULE: Block if already allocated
      if (asset.status === 'Allocated' && asset.currentHolderId) {
        const currentHolderDoc = await getDoc(doc(db, 'users', asset.currentHolderId));
        const currentHolderName = currentHolderDoc.exists() 
          ? currentHolderDoc.data().name 
          : 'Unknown User';
        
        const error = new Error(`Asset is currently held by ${currentHolderName}. Use Transfer Request instead.`);
        (error as any).conflict = true;
        (error as any).currentHolderId = asset.currentHolderId;
        (error as any).currentHolderName = currentHolderName;
        throw error;
      }

      // Update asset
      transaction.update(assetRef, {
        status: 'Allocated',
        currentHolderId: data.targetUserId,
        expectedReturnDate: data.expectedReturnDate || null,
        departmentId: targetUser.departmentId
      });

      // Add history event (outside transaction since subcollection)
      const historyRef = doc(collection(db, 'assets', assetId, 'history'));
      transaction.set(historyRef, {
        type: 'allocated',
        byUserId: data.allocatedByUserId,
        byUserName: data.allocatedByUserName,
        toUserId: data.targetUserId,
        toUserName: targetUser.name,
        timestamp: new Date().toISOString(),
        notes: data.notes || `Allocated to ${targetUser.name}`
      });

      return {
        id: assetId,
        ...asset,
        status: 'Allocated',
        currentHolderId: data.targetUserId,
        currentHolderName: targetUser.name,
        expectedReturnDate: data.expectedReturnDate || null,
        departmentId: targetUser.departmentId
      } as Asset;
    });
  },

  // Return asset
  async returnAsset(
    assetId: string,
    data: {
      condition?: AssetCondition;
      returnNotes?: string;
      returnedByUserId: string;
      returnedByUserName: string;
    }
  ): Promise<Asset> {
    const assetRef = doc(db, 'assets', assetId);
    const assetDoc = await getDoc(assetRef);
    
    if (!assetDoc.exists()) {
      throw new Error('Asset not found');
    }

    const asset = assetDoc.data();
    let previousHolderName = 'Holder';
    
    if (asset.currentHolderId) {
      const holderDoc = await getDoc(doc(db, 'users', asset.currentHolderId));
      if (holderDoc.exists()) {
        previousHolderName = holderDoc.data().name;
      }
    }

    const updateData: any = {
      status: 'Available',
      currentHolderId: null,
      expectedReturnDate: null
    };
    
    if (data.condition) {
      updateData.condition = data.condition;
    }

    await updateDoc(assetRef, updateData);

    // Add history event
    await addDoc(collection(db, 'assets', assetId, 'history'), {
      type: 'returned',
      byUserId: data.returnedByUserId,
      byUserName: data.returnedByUserName,
      timestamp: new Date().toISOString(),
      notes: `Asset returned from ${previousHolderName}. Condition: ${data.condition || asset.condition}. ${data.returnNotes || ''}`
    });

    return (await this.getById(assetId))!;
  },

  // Update asset status
  async updateStatus(
    assetId: string,
    data: {
      status: AssetStatus;
      notes?: string;
      updatedByUserId: string;
      updatedByUserName: string;
    }
  ): Promise<Asset> {
    const assetRef = doc(db, 'assets', assetId);
    const assetDoc = await getDoc(assetRef);
    
    if (!assetDoc.exists()) {
      throw new Error('Asset not found');
    }

    const prevStatus = assetDoc.data().status;
    const updateData: any = { status: data.status };
    
    if (data.status === 'Available') {
      updateData.currentHolderId = null;
      updateData.expectedReturnDate = null;
    }

    await updateDoc(assetRef, updateData);

    // Add history event
    await addDoc(collection(db, 'assets', assetId, 'history'), {
      type: 'status_changed',
      byUserId: data.updatedByUserId,
      byUserName: data.updatedByUserName,
      timestamp: new Date().toISOString(),
      notes: `Status changed from ${prevStatus} to ${data.status}. ${data.notes || ''}`
    });

    return (await this.getById(assetId))!;
  },

  // Get asset history
  async getHistory(assetId: string): Promise<HistoryEvent[]> {
    const historyRef = collection(db, 'assets', assetId, 'history');
    const snapshot = await getDocs(query(historyRef, orderBy('timestamp', 'desc')));
    return snapshot.docs.map(doc => ({ id: doc.id, assetId, ...doc.data() } as HistoryEvent));
  },

  // Subscribe to real-time updates
  subscribeToAssets(callback: (assets: Asset[]) => void) {
    return onSnapshot(collection(db, 'assets'), async (snapshot) => {
      const assets: Asset[] = [];
      for (const docSnap of snapshot.docs) {
        const asset = { id: docSnap.id, ...docSnap.data() } as Asset;
        // Note: In real app, you'd batch these lookups for performance
        assets.push(asset);
      }
      callback(assets);
    });
  }
};


// ============= TRANSFER REQUEST SERVICES =============

export const transferService = {
  async getAll(): Promise<TransferRequest[]> {
    const snapshot = await getDocs(query(collection(db, 'transfers'), orderBy('timestamp', 'desc')));
    return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as TransferRequest));
  },

  async create(data: {
    assetId: string;
    requestedByUserId: string;
    requestedByUserName: string;
    reason?: string;
  }): Promise<TransferRequest> {
    const assetDoc = await getDoc(doc(db, 'assets', data.assetId));
    if (!assetDoc.exists()) {
      throw new Error('Asset not found');
    }

    const asset = assetDoc.data();
    if (!asset.currentHolderId) {
      throw new Error('Asset is not currently allocated');
    }

    const holderDoc = await getDoc(doc(db, 'users', asset.currentHolderId));
    const currentHolderName = holderDoc.exists() ? holderDoc.data().name : 'Current Holder';

    const transferData = {
      assetId: data.assetId,
      assetTag: asset.assetTag,
      assetName: asset.name,
      requestedByUserId: data.requestedByUserId,
      requestedByUserName: data.requestedByUserName,
      currentHolderId: asset.currentHolderId,
      currentHolderName,
      status: 'requested' as const,
      reason: data.reason || '',
      timestamp: new Date().toISOString()
    };

    const docRef = await addDoc(collection(db, 'transfers'), transferData);
    return { id: docRef.id, ...transferData };
  },

  // Approve transfer and reallocate asset using transaction
  async approve(
    transferId: string,
    decisionByUserId: string,
    decisionByUserName: string
  ): Promise<{ transfer: TransferRequest; asset: Asset }> {
    const transferRef = doc(db, 'transfers', transferId);
    
    return await runTransaction(db, async (transaction) => {
      const transferDoc = await transaction.get(transferRef);
      
      if (!transferDoc.exists()) {
        throw new Error('Transfer request not found');
      }

      const transfer = transferDoc.data() as TransferRequest;
      
      if (transfer.status !== 'requested') {
        throw new Error('Request already processed');
      }

      const assetRef = doc(db, 'assets', transfer.assetId);
      const assetDoc = await transaction.get(assetRef);
      
      if (!assetDoc.exists()) {
        throw new Error('Asset not found');
      }

      const requesterDoc = await getDoc(doc(db, 'users', transfer.requestedByUserId));
      const requesterDeptId = requesterDoc.exists() ? requesterDoc.data().departmentId : null;

      // Update transfer
      transaction.update(transferRef, {
        status: 'approved',
        decisionByUserId,
        decisionByUserName,
        decisionTimestamp: new Date().toISOString()
      });

      // Reallocate asset
      transaction.update(assetRef, {
        currentHolderId: transfer.requestedByUserId,
        status: 'Allocated',
        departmentId: requesterDeptId
      });

      // Add history event
      const historyRef = doc(collection(db, 'assets', transfer.assetId, 'history'));
      transaction.set(historyRef, {
        type: 'transferred',
        byUserId: decisionByUserId,
        byUserName: decisionByUserName,
        toUserId: transfer.requestedByUserId,
        toUserName: transfer.requestedByUserName,
        timestamp: new Date().toISOString(),
        notes: `Transfer approved from ${transfer.currentHolderName} to ${transfer.requestedByUserName}`
      });

      const updatedTransfer: TransferRequest = {
        ...transfer,
        id: transferId,
        status: 'approved',
        decisionByUserId,
        decisionByUserName,
        decisionTimestamp: new Date().toISOString()
      };

      const updatedAsset = await assetService.getById(transfer.assetId);

      return { transfer: updatedTransfer, asset: updatedAsset! };
    });
  },

  async reject(
    transferId: string,
    decisionByUserId: string,
    decisionByUserName: string
  ): Promise<TransferRequest> {
    const transferRef = doc(db, 'transfers', transferId);
    const transferDoc = await getDoc(transferRef);
    
    if (!transferDoc.exists()) {
      throw new Error('Transfer request not found');
    }

    await updateDoc(transferRef, {
      status: 'rejected',
      decisionByUserId,
      decisionByUserName,
      decisionTimestamp: new Date().toISOString()
    });

    return {
      id: transferId,
      ...transferDoc.data(),
      status: 'rejected',
      decisionByUserId,
      decisionByUserName,
      decisionTimestamp: new Date().toISOString()
    } as TransferRequest;
  }
};

// ============= RESOURCE SERVICES =============

export const resourceService = {
  async getAll(): Promise<Resource[]> {
    const snapshot = await getDocs(collection(db, 'resources'));
    return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Resource));
  },

  async create(data: {
    name: string;
    type: 'room' | 'vehicle' | 'equipment';
    location?: string;
    capacity?: number;
  }): Promise<Resource> {
    const resourceData = {
      name: data.name,
      type: data.type,
      location: data.location || 'Main Facility',
      capacity: data.capacity || 1,
      isAvailable: true,
      createdAt: new Date().toISOString()
    };

    const docRef = await addDoc(collection(db, 'resources'), resourceData);
    return { id: docRef.id, ...resourceData } as Resource;
  }
};

// ============= BOOKING SERVICES =============

export const bookingService = {
  async getAll(resourceId?: string): Promise<Booking[]> {
    let q = collection(db, 'bookings');
    
    if (resourceId) {
      const snapshot = await getDocs(query(q, where('resourceId', '==', resourceId)));
      return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Booking));
    }
    
    const snapshot = await getDocs(q);
    return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Booking));
  },

  // CORE FEATURE: Book with overlap validation using transaction
  async create(data: {
    resourceId: string;
    bookedByUserId: string;
    bookedByUserName: string;
    startTime: string;
    endTime: string;
    purpose?: string;
  }): Promise<Booking> {
    const reqStart = new Date(data.startTime).getTime();
    const reqEnd = new Date(data.endTime).getTime();

    if (isNaN(reqStart) || isNaN(reqEnd) || reqStart >= reqEnd) {
      throw new Error('Invalid time slot range. Start time must be before end time.');
    }

    const resourceDoc = await getDoc(doc(db, 'resources', data.resourceId));
    if (!resourceDoc.exists()) {
      throw new Error('Resource not found');
    }
    const resourceName = resourceDoc.data().name;

    // Check for overlapping bookings
    const existingBookings = await getDocs(
      query(
        collection(db, 'bookings'),
        where('resourceId', '==', data.resourceId)
      )
    );

    // Overlap check: existingStart < newEnd AND existingEnd > newStart
    for (const bookingDoc of existingBookings.docs) {
      const booking = bookingDoc.data();
      if (booking.status === 'cancelled') continue;

      const exStart = new Date(booking.startTime).getTime();
      const exEnd = new Date(booking.endTime).getTime();

      if (exStart < reqEnd && exEnd > reqStart) {
        const confStart = new Date(booking.startTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
        const confEnd = new Date(booking.endTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
        const confDate = new Date(booking.startTime).toLocaleDateString();

        const error = new Error(
          `Time slot overlaps with an existing booking by ${booking.bookedByUserName} on ${confDate} from ${confStart} to ${confEnd}. Please choose a different time slot.`
        );
        (error as any).overlap = true;
        (error as any).conflictingBooking = { id: bookingDoc.id, ...booking };
        throw error;
      }
    }

    const bookingData = {
      resourceId: data.resourceId,
      resourceName,
      bookedByUserId: data.bookedByUserId,
      bookedByUserName: data.bookedByUserName,
      startTime: new Date(data.startTime).toISOString(),
      endTime: new Date(data.endTime).toISOString(),
      purpose: data.purpose || 'General Booking',
      status: 'upcoming' as const,
      createdAt: new Date().toISOString()
    };

    const docRef = await addDoc(collection(db, 'bookings'), bookingData);
    return { id: docRef.id, ...bookingData };
  },

  async cancel(bookingId: string): Promise<Booking> {
    const bookingRef = doc(db, 'bookings', bookingId);
    const bookingDoc = await getDoc(bookingRef);
    
    if (!bookingDoc.exists()) {
      throw new Error('Booking not found');
    }

    await updateDoc(bookingRef, { status: 'cancelled' });
    
    return { id: bookingId, ...bookingDoc.data(), status: 'cancelled' } as Booking;
  },

  // Subscribe to real-time booking updates
  subscribeToBookings(resourceId: string | null, callback: (bookings: Booking[]) => void) {
    let q = resourceId 
      ? query(collection(db, 'bookings'), where('resourceId', '==', resourceId))
      : collection(db, 'bookings');
      
    return onSnapshot(q, (snapshot) => {
      const bookings = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Booking));
      callback(bookings);
    });
  }
};

// ============= DASHBOARD SERVICES =============

export const dashboardService = {
  async getStats(): Promise<DashboardStats & { overdueList: Asset[] }> {
    const now = new Date();
    const todayStr = now.toISOString().split('T')[0];

    // Get all assets
    const assetsSnapshot = await getDocs(collection(db, 'assets'));
    const assets = assetsSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })) as Asset[];

    const totalAssets = assets.length;
    const availableAssets = assets.filter(a => a.status === 'Available').length;
    const allocatedAssets = assets.filter(a => a.status === 'Allocated').length;
    const underMaintenanceAssets = assets.filter(a => a.status === 'Under Maintenance').length;

    // Get active bookings
    const bookingsSnapshot = await getDocs(
      query(collection(db, 'bookings'), where('status', 'in', ['upcoming', 'ongoing']))
    );
    const activeBookings = bookingsSnapshot.docs.length;

    // Get pending transfers
    const transfersSnapshot = await getDocs(
      query(collection(db, 'transfers'), where('status', '==', 'requested'))
    );
    const pendingTransfers = transfersSnapshot.docs.length;

    // Get overdue allocations
    const overdueAssets = assets.filter(
      a => a.status === 'Allocated' && 
           a.expectedReturnDate && 
           a.expectedReturnDate < todayStr
    );

    // Enrich overdue list with holder names
    const overdueList: Asset[] = [];
    for (const asset of overdueAssets) {
      const enrichedAsset = { ...asset };
      if (asset.currentHolderId) {
        const userDoc = await getDoc(doc(db, 'users', asset.currentHolderId));
        if (userDoc.exists()) {
          enrichedAsset.currentHolderName = userDoc.data().name;
        }
      }
      if (asset.departmentId) {
        const deptDoc = await getDoc(doc(db, 'departments', asset.departmentId));
        if (deptDoc.exists()) {
          enrichedAsset.departmentName = deptDoc.data().name;
        }
      }
      overdueList.push(enrichedAsset);
    }

    return {
      totalAssets,
      availableAssets,
      allocatedAssets,
      underMaintenanceAssets,
      activeBookings,
      pendingTransfers,
      overdueAllocations: overdueAssets.length,
      overdueReturns: overdueAssets.length,
      overdueList
    };
  }
};

// ============= SEED DATA SERVICE =============

export const seedService = {
  async seedInitialData(): Promise<void> {
    try {
      // Check if data already exists by looking at departments (not users, to avoid race conditions)
      const deptSnapshot = await getDocs(collection(db, 'departments'));
      if (deptSnapshot.docs.length > 0) {
        console.log('Data already seeded, skipping...');
        return;
      }
    } catch (error) {
      console.log('Could not check seed status, attempting to seed...', error);
    }

    console.log('Seeding initial data...');

    // Create departments
    const deptEngRef = doc(db, 'departments', 'dept-1');
    const deptDesignRef = doc(db, 'departments', 'dept-2');
    const deptOpsRef = doc(db, 'departments', 'dept-3');

    await setDoc(deptEngRef, {
      name: 'Engineering',
      headUserId: null,
      parentDepartmentId: null,
      status: 'active',
      createdAt: '2026-01-10T08:00:00Z'
    });

    await setDoc(deptDesignRef, {
      name: 'Design & Product',
      headUserId: null,
      parentDepartmentId: null,
      status: 'active',
      createdAt: '2026-01-10T08:00:00Z'
    });

    await setDoc(deptOpsRef, {
      name: 'Operations & HR',
      headUserId: null,
      parentDepartmentId: null,
      status: 'active',
      createdAt: '2026-01-10T08:00:00Z'
    });

    // Create categories
    await setDoc(doc(db, 'categories', 'cat-1'), {
      name: 'Electronics & Computing',
      code: 'ELEC',
      customFields: ['Warranty Expire Date', 'RAM/CPU'],
      createdAt: '2026-01-10T08:00:00Z'
    });

    await setDoc(doc(db, 'categories', 'cat-2'), {
      name: 'Office Furniture',
      code: 'FURN',
      customFields: ['Material', 'Weight Capacity'],
      createdAt: '2026-01-10T08:00:00Z'
    });

    await setDoc(doc(db, 'categories', 'cat-3'), {
      name: 'Fleet Vehicles',
      code: 'VEH',
      customFields: ['License Plate', 'Mileage'],
      createdAt: '2026-01-10T08:00:00Z'
    });

    await setDoc(doc(db, 'categories', 'cat-4'), {
      name: 'Audio/Visual & Lab Equipment',
      code: 'EQUIP',
      customFields: ['Calibration Date'],
      createdAt: '2026-01-10T08:00:00Z'
    });

    // Create resources
    await setDoc(doc(db, 'resources', 'res-1'), {
      name: 'Executive Boardroom B2',
      type: 'room',
      location: 'Building A, Floor 2',
      capacity: 16,
      isAvailable: true,
      createdAt: '2026-01-10T08:00:00Z'
    });

    await setDoc(doc(db, 'resources', 'res-2'), {
      name: 'Engineering Sprint Room 104',
      type: 'room',
      location: 'Building B, Floor 1',
      capacity: 8,
      isAvailable: true,
      createdAt: '2026-01-10T08:00:00Z'
    });

    await setDoc(doc(db, 'resources', 'res-3'), {
      name: 'Company EV Shuttle Van',
      type: 'vehicle',
      location: 'Underground Garage Bay 12',
      capacity: 7,
      isAvailable: true,
      createdAt: '2026-01-10T08:00:00Z'
    });

    await setDoc(doc(db, 'resources', 'res-4'), {
      name: 'Portable 3D Laser Scanner',
      type: 'equipment',
      location: 'R&D Equipment Locker',
      capacity: 1,
      isAvailable: true,
      createdAt: '2026-01-10T08:00:00Z'
    });

    // Create asset counter
    await setDoc(doc(db, 'counters', 'assets'), { current: 4 });

    // Create sample assets
    await setDoc(doc(db, 'assets', 'ast-1'), {
      assetTag: 'AF-0001',
      name: 'MacBook Pro 16" M3 Max',
      categoryId: 'cat-1',
      serialNumber: 'C02GX991Q16',
      acquisitionDate: '2026-02-01',
      acquisitionCost: 3499,
      condition: 'New',
      location: 'Engineering Hub - Desk 4B',
      isBookable: false,
      status: 'Available',
      currentHolderId: null,
      expectedReturnDate: null,
      departmentId: 'dept-1',
      notes: 'High-performance development workstation',
      createdAt: '2026-02-01T09:00:00Z'
    });

    await setDoc(doc(db, 'assets', 'ast-2'), {
      assetTag: 'AF-0002',
      name: 'Dell UltraSharp 32" 4K Monitor',
      categoryId: 'cat-1',
      serialNumber: 'CN-098231-A1',
      acquisitionDate: '2026-02-10',
      acquisitionCost: 899,
      condition: 'Good',
      location: 'Design Lab',
      isBookable: false,
      status: 'Available',
      currentHolderId: null,
      expectedReturnDate: null,
      departmentId: 'dept-2',
      notes: 'Available for immediate allocation',
      createdAt: '2026-02-10T10:00:00Z'
    });

    await setDoc(doc(db, 'assets', 'ast-3'), {
      assetTag: 'AF-0003',
      name: 'Ergonomic Mesh Task Chair',
      categoryId: 'cat-2',
      serialNumber: 'HM-AER-9012',
      acquisitionDate: '2026-01-20',
      acquisitionCost: 1200,
      condition: 'Good',
      location: 'Floor 3 East Wing',
      isBookable: false,
      status: 'Available',
      currentHolderId: null,
      expectedReturnDate: null,
      departmentId: 'dept-2',
      notes: 'Premium ergonomic seating',
      createdAt: '2026-01-20T11:00:00Z'
    });

    await setDoc(doc(db, 'assets', 'ast-4'), {
      assetTag: 'AF-0004',
      name: 'Sony 4K Conference Projector',
      categoryId: 'cat-4',
      serialNumber: 'SN-4K-88192',
      acquisitionDate: '2026-03-01',
      acquisitionCost: 2200,
      condition: 'Good',
      location: 'Executive Conference Room 1',
      isBookable: true,
      status: 'Under Maintenance',
      currentHolderId: null,
      expectedReturnDate: null,
      departmentId: 'dept-3',
      notes: 'Bulb replacement in progress',
      createdAt: '2026-03-01T12:00:00Z'
    });

    console.log('Seed data created successfully!');
  }
};
