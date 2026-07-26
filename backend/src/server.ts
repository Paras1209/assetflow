import express from 'express';
import rateLimit from 'express-rate-limit';
import fs from 'fs';
import path from 'path';
import cors from 'cors';

// Type definitions
export type Role = 'admin' | 'asset_manager' | 'dept_head' | 'employee';

export interface UserData {
  id: string;
  name: string;
  email: string;
  role: Role;
  departmentId: string | null;
  status: 'active' | 'inactive';
  createdAt: string;
}

export interface DepartmentData {
  id: string;
  name: string;
  headUserId: string | null;
  parentDepartmentId: string | null;
  status: 'active' | 'inactive';
  createdAt: string;
}

export interface CategoryData {
  id: string;
  name: string;
  code: string;
  customFields?: string[];
  createdAt: string;
}

export interface AssetData {
  id: string;
  assetTag: string;
  name: string;
  categoryId: string;
  serialNumber: string;
  acquisitionDate: string;
  acquisitionCost: number;
  condition: 'New' | 'Good' | 'Fair' | 'Poor';
  location: string;
  isBookable: boolean;
  status: 'Available' | 'Allocated' | 'Under Maintenance' | 'Retired';
  currentHolderId: string | null;
  expectedReturnDate: string | null;
  departmentId: string | null;
  notes?: string;
  createdAt: string;
}

export interface HistoryEventData {
  id: string;
  assetId: string;
  type: 'registered' | 'allocated' | 'returned' | 'transferred' | 'maintenance' | 'status_changed';
  byUserId: string;
  byUserName: string;
  toUserId?: string | null;
  toUserName?: string | null;
  timestamp: string;
  notes?: string;
}

export interface TransferRequestData {
  id: string;
  assetId: string;
  assetTag: string;
  assetName: string;
  requestedByUserId: string;
  requestedByUserName: string;
  currentHolderId: string;
  currentHolderName: string;
  status: 'requested' | 'approved' | 'rejected';
  reason?: string;
  timestamp: string;
  decisionByUserId?: string;
  decisionByUserName?: string;
  decisionTimestamp?: string;
}

export interface ResourceData {
  id: string;
  name: string;
  type: 'room' | 'vehicle' | 'equipment';
  location: string;
  capacity?: number;
  isAvailable: boolean;
  createdAt: string;
}

export interface BookingData {
  id: string;
  resourceId: string;
  resourceName: string;
  bookedByUserId: string;
  bookedByUserName: string;
  startTime: string;
  endTime: string;
  purpose: string;
  status: 'upcoming' | 'ongoing' | 'completed' | 'cancelled';
  createdAt: string;
}

interface DatabaseSchema {
  users: UserData[];
  departments: DepartmentData[];
  categories: CategoryData[];
  assets: AssetData[];
  history: HistoryEventData[];
  transfers: TransferRequestData[];
  resources: ResourceData[];
  bookings: BookingData[];
  assetCounter: number;
}

const DATA_DIR = path.join(process.cwd(), '.data');
const DB_FILE = path.join(DATA_DIR, 'db.json');

// Pre-seeded Initial Database
const initialSeed: DatabaseSchema = {
  assetCounter: 5,
  departments: [
    { id: 'dept-1', name: 'Engineering', headUserId: 'usr-3', parentDepartmentId: null, status: 'active', createdAt: '2026-01-10T08:00:00Z' },
    { id: 'dept-2', name: 'Design & Product', headUserId: null, parentDepartmentId: null, status: 'active', createdAt: '2026-01-10T08:00:00Z' },
    { id: 'dept-3', name: 'Operations & HR', headUserId: null, parentDepartmentId: null, status: 'active', createdAt: '2026-01-10T08:00:00Z' }
  ],
  categories: [
    { id: 'cat-1', name: 'Electronics & Computing', code: 'ELEC', customFields: ['Warranty Expire Date', 'RAM/CPU'], createdAt: '2026-01-10T08:00:00Z' },
    { id: 'cat-2', name: 'Office Furniture', code: 'FURN', customFields: ['Material', 'Weight Capacity'], createdAt: '2026-01-10T08:00:00Z' },
    { id: 'cat-3', name: 'Fleet Vehicles', code: 'VEH', customFields: ['License Plate', 'Mileage'], createdAt: '2026-01-10T08:00:00Z' },
    { id: 'cat-4', name: 'Audio/Visual & Lab Equipment', code: 'EQUIP', customFields: ['Calibration Date'], createdAt: '2026-01-10T08:00:00Z' }
  ],
  users: [
    { id: 'usr-1', name: 'System Admin', email: 'admin@assetflow.com', role: 'admin', departmentId: 'dept-3', status: 'active', createdAt: '2026-01-10T08:00:00Z' },
    { id: 'usr-2', name: 'Sarah Jenkins', email: 'manager@assetflow.com', role: 'asset_manager', departmentId: 'dept-3', status: 'active', createdAt: '2026-01-11T08:00:00Z' },
    { id: 'usr-3', name: 'Michael Chen', email: 'depthead@assetflow.com', role: 'dept_head', departmentId: 'dept-1', status: 'active', createdAt: '2026-01-12T08:00:00Z' },
    { id: 'usr-4', name: 'Priya Sharma', email: 'priya@assetflow.com', role: 'employee', departmentId: 'dept-1', status: 'active', createdAt: '2026-01-15T08:00:00Z' },
    { id: 'usr-5', name: 'Rajesh Kumar', email: 'rajesh@assetflow.com', role: 'employee', departmentId: 'dept-2', status: 'active', createdAt: '2026-01-16T08:00:00Z' }
  ],
  assets: [
    {
      id: 'ast-1',
      assetTag: 'AF-0001',
      name: 'MacBook Pro 16" M3 Max',
      categoryId: 'cat-1',
      serialNumber: 'C02GX991Q16',
      acquisitionDate: '2026-02-01',
      acquisitionCost: 3499,
      condition: 'New',
      location: 'Engineering Hub - Desk 4B',
      isBookable: false,
      status: 'Allocated',
      currentHolderId: 'usr-4',
      expectedReturnDate: '2026-06-30', // Overdue for demo purpose!
      departmentId: 'dept-1',
      notes: 'Assigned for primary software development',
      createdAt: '2026-02-01T09:00:00Z'
    },
    {
      id: 'ast-2',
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
    },
    {
      id: 'ast-3',
      assetTag: 'AF-0003',
      name: 'Ergonomic Mesh Task Chair',
      categoryId: 'cat-2',
      serialNumber: 'HM-AER-9012',
      acquisitionDate: '2026-01-20',
      acquisitionCost: 1200,
      condition: 'Good',
      location: 'Floor 3 East Wing',
      isBookable: false,
      status: 'Allocated',
      currentHolderId: 'usr-5',
      expectedReturnDate: '2026-12-31',
      departmentId: 'dept-2',
      notes: 'Allocated to Rajesh Kumar',
      createdAt: '2026-01-20T11:00:00Z'
    },
    {
      id: 'ast-4',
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
    }
  ],
  history: [
    {
      id: 'hist-1',
      assetId: 'ast-1',
      type: 'registered',
      byUserId: 'usr-2',
      byUserName: 'Sarah Jenkins',
      timestamp: '2026-02-01T09:00:00Z',
      notes: 'Asset registered in system'
    },
    {
      id: 'hist-2',
      assetId: 'ast-1',
      type: 'allocated',
      byUserId: 'usr-2',
      byUserName: 'Sarah Jenkins',
      toUserId: 'usr-4',
      toUserName: 'Priya Sharma',
      timestamp: '2026-02-01T09:30:00Z',
      notes: 'Initial allocation for engineering workload'
    }
  ],
  transfers: [
    {
      id: 'trf-1',
      assetId: 'ast-1',
      assetTag: 'AF-0001',
      assetName: 'MacBook Pro 16" M3 Max',
      requestedByUserId: 'usr-5',
      requestedByUserName: 'Rajesh Kumar',
      currentHolderId: 'usr-4',
      currentHolderName: 'Priya Sharma',
      status: 'requested',
      reason: 'Urgent design render benchmark project required for client demo.',
      timestamp: '2026-07-25T14:00:00Z'
    }
  ],
  resources: [
    {
      id: 'res-1',
      name: 'Executive Boardroom B2',
      type: 'room',
      location: 'Building A, Floor 2',
      capacity: 16,
      isAvailable: true,
      createdAt: '2026-01-10T08:00:00Z'
    },
    {
      id: 'res-2',
      name: 'Engineering Sprint Room 104',
      type: 'room',
      location: 'Building B, Floor 1',
      capacity: 8,
      isAvailable: true,
      createdAt: '2026-01-10T08:00:00Z'
    },
    {
      id: 'res-3',
      name: 'Company EV Shuttle Van (Asset AF-V01)',
      type: 'vehicle',
      location: 'Underground Garage Bay 12',
      capacity: 7,
      isAvailable: true,
      createdAt: '2026-01-10T08:00:00Z'
    },
    {
      id: 'res-4',
      name: 'Portable 3D Laser Scanner',
      type: 'equipment',
      location: 'R&D Equipment Locker',
      capacity: 1,
      isAvailable: true,
      createdAt: '2026-01-10T08:00:00Z'
    }
  ],
  bookings: [
    {
      id: 'bk-1',
      resourceId: 'res-1',
      resourceName: 'Executive Boardroom B2',
      bookedByUserId: 'usr-3',
      bookedByUserName: 'Michael Chen',
      startTime: new Date(Date.now() + 3600000 * 2).toISOString(), // 2 hours from now
      endTime: new Date(Date.now() + 3600000 * 4).toISOString(),   // 4 hours from now
      purpose: 'Q3 Product Strategy & Resource Review',
      status: 'upcoming',
      createdAt: '2026-07-25T10:00:00Z'
    }
  ]
};

// Database persistence helper
function loadDB(): DatabaseSchema {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    if (fs.existsSync(DB_FILE)) {
      const data = fs.readFileSync(DB_FILE, 'utf-8');
      return JSON.parse(data);
    }
    fs.writeFileSync(DB_FILE, JSON.stringify(initialSeed, null, 2));
    return initialSeed;
  } catch (err) {
    console.error('Failed to load DB, falling back to initial seed:', err);
    return initialSeed;
  }
}

function saveDB(db: DatabaseSchema) {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    fs.writeFileSync(DB_FILE, JSON.stringify(db, null, 2));
  } catch (err) {
    console.error('Failed to save DB:', err);
  }
}

let db = loadDB();

// Express Server Setup
async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());
  app.use(cors());

  // RATE LIMITING MIDDLEWARE as strictly requested by user instructions
  // General Rate Limiter: max 150 requests per 15 minutes window
  const apiLimiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 150,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
      error: 'Too many requests from this IP address. Please try again after 15 minutes.',
      status: 429
    }
  });

  // Strict Rate Limiter for mutations / bookings / allocations
  const strictLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 60,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
      error: 'Rate limit exceeded for state modification requests. Please slow down.',
      status: 429
    }
  });

  // Apply general rate limiting to all /api routes
  app.use('/api', apiLimiter);

  // Helper getters to enhance responses with join names
  const getUser = (id: string | null) => db.users.find(u => u.id === id);
  const getDept = (id: string | null) => db.departments.find(d => d.id === id);
  const getCat = (id: string | null) => db.categories.find(c => c.id === id);

  const formatAsset = (ast: AssetData) => {
    const holder = getUser(ast.currentHolderId);
    const dept = getDept(ast.departmentId);
    const cat = getCat(ast.categoryId);
    return {
      ...ast,
      currentHolderName: holder ? holder.name : undefined,
      departmentName: dept ? dept.name : undefined,
      categoryName: cat ? cat.name : undefined
    };
  };

  // --- AUTH ENDPOINTS ---
  app.post('/api/auth/login', (req, res) => {
    const { email } = req.body;
    const user = db.users.find(u => u.email.toLowerCase() === (email || '').toLowerCase());
    if (!user) {
      return res.status(401).json({ error: 'User not found. Please register or use a demo account.' });
    }
    const dept = getDept(user.departmentId);
    res.json({
      ...user,
      departmentName: dept ? dept.name : undefined
    });
  });

  app.post('/api/auth/signup', strictLimiter, (req, res) => {
    const { name, email, departmentId } = req.body;
    if (!name || !email) {
      return res.status(400).json({ error: 'Name and email are required.' });
    }
    const existing = db.users.find(u => u.email.toLowerCase() === email.toLowerCase());
    if (existing) {
      return res.status(400).json({ error: 'Email already registered.' });
    }

    // MANDATORY REQUIREMENT: Signup creates an Employee account only — no self-assigned roles!
    const newUser: UserData = {
      id: `usr-${Date.now()}`,
      name,
      email,
      role: 'employee', // STRICT RULE: Always employee upon signup
      departmentId: departmentId || null,
      status: 'active',
      createdAt: new Date().toISOString()
    };

    db.users.push(newUser);
    saveDB(db);

    const dept = getDept(newUser.departmentId);
    res.status(201).json({
      ...newUser,
      departmentName: dept ? dept.name : undefined
    });
  });

  // --- USER & ROLE PROMOTION ENDPOINTS ---
  app.get('/api/users', (req, res) => {
    const users = db.users.map(u => ({
      ...u,
      departmentName: getDept(u.departmentId)?.name
    }));
    res.json(users);
  });

  // Admin promotes Employee to Asset Manager or Department Head from Employee Directory
  app.post('/api/users/:id/promote', strictLimiter, (req, res) => {
    const { id } = req.params;
    const { newRole, departmentId } = req.body;
    
    if (!['asset_manager', 'dept_head', 'employee', 'admin'].includes(newRole)) {
      return res.status(400).json({ error: 'Invalid role specified.' });
    }

    const user = db.users.find(u => u.id === id);
    if (!user) {
      return res.status(404).json({ error: 'User not found.' });
    }

    user.role = newRole;
    if (departmentId !== undefined) {
      user.departmentId = departmentId;
    }

    // If promoted to Dept Head, update department headUserId if specified
    if (newRole === 'dept_head' && user.departmentId) {
      const dept = db.departments.find(d => d.id === user.departmentId);
      if (dept) {
        dept.headUserId = user.id;
      }
    }

    saveDB(db);
    res.json({
      ...user,
      departmentName: getDept(user.departmentId)?.name
    });
  });

  // --- DEPARTMENT ENDPOINTS ---
  app.get('/api/departments', (req, res) => {
    const depts = db.departments.map(d => ({
      ...d,
      headUserName: getUser(d.headUserId)?.name,
      parentDepartmentName: getDept(d.parentDepartmentId)?.name
    }));
    res.json(depts);
  });

  app.post('/api/departments', strictLimiter, (req, res) => {
    const { name, headUserId, parentDepartmentId } = req.body;
    if (!name) return res.status(400).json({ error: 'Department name is required.' });

    const newDept: DepartmentData = {
      id: `dept-${Date.now()}`,
      name,
      headUserId: headUserId || null,
      parentDepartmentId: parentDepartmentId || null,
      status: 'active',
      createdAt: new Date().toISOString()
    };

    db.departments.push(newDept);
    saveDB(db);
    res.status(201).json(newDept);
  });

  // --- ASSET CATEGORY ENDPOINTS ---
  app.get('/api/categories', (req, res) => {
    res.json(db.categories);
  });

  app.post('/api/categories', strictLimiter, (req, res) => {
    const { name, code, customFields } = req.body;
    if (!name || !code) return res.status(400).json({ error: 'Name and Code are required.' });

    const newCat: CategoryData = {
      id: `cat-${Date.now()}`,
      name,
      code: code.toUpperCase(),
      customFields: customFields || [],
      createdAt: new Date().toISOString()
    };

    db.categories.push(newCat);
    saveDB(db);
    res.status(201).json(newCat);
  });

  // --- ASSET ENDPOINTS ---
  app.get('/api/assets', (req, res) => {
    const { search, categoryId, status, departmentId, location, bookableOnly } = req.query;
    let list = db.assets.map(formatAsset);

    if (search) {
      const q = String(search).toLowerCase();
      list = list.filter(a =>
        a.assetTag.toLowerCase().includes(q) ||
        a.name.toLowerCase().includes(q) ||
        a.serialNumber.toLowerCase().includes(q) ||
        a.location.toLowerCase().includes(q)
      );
    }
    if (categoryId) list = list.filter(a => a.categoryId === categoryId);
    if (status) list = list.filter(a => a.status === status);
    if (departmentId) list = list.filter(a => a.departmentId === departmentId);
    if (location) list = list.filter(a => a.location.toLowerCase().includes(String(location).toLowerCase()));
    if (bookableOnly === 'true') list = list.filter(a => a.isBookable);

    res.json(list);
  });

  app.post('/api/assets', strictLimiter, (req, res) => {
    const { name, categoryId, serialNumber, acquisitionDate, acquisitionCost, condition, location, isBookable, departmentId, notes, registeredByUserId, registeredByUserName } = req.body;

    if (!name || !categoryId || !serialNumber) {
      return res.status(400).json({ error: 'Name, Category, and Serial Number are required.' });
    }

    // Generate Auto Asset Tag AF-XXXX
    db.assetCounter += 1;
    const tagNum = String(db.assetCounter).padStart(4, '0');
    const assetTag = `AF-${tagNum}`;

    const newAsset: AssetData = {
      id: `ast-${Date.now()}`,
      assetTag,
      name,
      categoryId,
      serialNumber,
      acquisitionDate: acquisitionDate || new Date().toISOString().split('T')[0],
      acquisitionCost: Number(acquisitionCost) || 0,
      condition: condition || 'New',
      location: location || 'Main Headquarters',
      isBookable: Boolean(isBookable),
      status: 'Available',
      currentHolderId: null,
      expectedReturnDate: null,
      departmentId: departmentId || null,
      notes: notes || '',
      createdAt: new Date().toISOString()
    };

    db.assets.push(newAsset);

    // Log history
    db.history.push({
      id: `hist-${Date.now()}`,
      assetId: newAsset.id,
      type: 'registered',
      byUserId: registeredByUserId || 'system',
      byUserName: registeredByUserName || 'Asset Manager',
      timestamp: new Date().toISOString(),
      notes: `Asset registered with Tag ${assetTag}`
    });

    saveDB(db);
    res.status(201).json(formatAsset(newAsset));
  });

  app.get('/api/assets/:id/history', (req, res) => {
    const events = db.history.filter(h => h.assetId === req.params.id);
    res.json(events);
  });

  // ALLOCATION WITH CONFLICT PREVENTING RULE (CORE FEATURE)
  app.post('/api/assets/:id/allocate', strictLimiter, (req, res) => {
    const { targetUserId, expectedReturnDate, allocatedByUserId, allocatedByUserName, notes } = req.body;
    const asset = db.assets.find(a => a.id === req.params.id);

    if (!asset) {
      return res.status(404).json({ error: 'Asset not found.' });
    }

    // CONFLICT RULE: You can't allocate an asset that's already taken!
    if (asset.status === 'Allocated' && asset.currentHolderId) {
      const currentHolder = getUser(asset.currentHolderId);
      return res.status(409).json({
        error: `Conflict: Asset ${asset.assetTag} (${asset.name}) is already allocated!`,
        conflict: true,
        currentHolderId: asset.currentHolderId,
        currentHolderName: currentHolder ? currentHolder.name : 'Unknown User',
        message: `Asset is currently held by ${currentHolder ? currentHolder.name : 'another user'}. Allocation blocked. Would you like to request a Transfer instead?`
      });
    }

    const targetUser = getUser(targetUserId);
    if (!targetUser) {
      return res.status(400).json({ error: 'Target employee not found.' });
    }

    asset.status = 'Allocated';
    asset.currentHolderId = targetUserId;
    asset.expectedReturnDate = expectedReturnDate || null;
    asset.departmentId = targetUser.departmentId;

    // Log history event
    db.history.push({
      id: `hist-${Date.now()}`,
      assetId: asset.id,
      type: 'allocated',
      byUserId: allocatedByUserId || 'system',
      byUserName: allocatedByUserName || 'Asset Manager',
      toUserId: targetUser.id,
      toUserName: targetUser.name,
      timestamp: new Date().toISOString(),
      notes: notes || `Allocated to ${targetUser.name}`
    });

    saveDB(db);
    res.json(formatAsset(asset));
  });

  // RETURN ASSET FLOW
  app.post('/api/assets/:id/return', strictLimiter, (req, res) => {
    const { condition, returnNotes, returnedByUserId, returnedByUserName } = req.body;
    const asset = db.assets.find(a => a.id === req.params.id);

    if (!asset) return res.status(404).json({ error: 'Asset not found.' });

    const previousHolder = getUser(asset.currentHolderId);

    asset.status = 'Available';
    asset.currentHolderId = null;
    asset.expectedReturnDate = null;
    if (condition) asset.condition = condition;

    db.history.push({
      id: `hist-${Date.now()}`,
      assetId: asset.id,
      type: 'returned',
      byUserId: returnedByUserId || 'system',
      byUserName: returnedByUserName || 'User',
      timestamp: new Date().toISOString(),
      notes: `Asset returned from ${previousHolder ? previousHolder.name : 'Holder'}. Condition: ${condition || asset.condition}. ${returnNotes || ''}`
    });

    saveDB(db);
    res.json(formatAsset(asset));
  });

  // UPDATE ASSET STATUS (e.g. Under Maintenance, Retired)
  app.put('/api/assets/:id/status', strictLimiter, (req, res) => {
    const { status, notes, updatedByUserId, updatedByUserName } = req.body;
    const asset = db.assets.find(a => a.id === req.params.id);

    if (!asset) return res.status(404).json({ error: 'Asset not found.' });

    const prevStatus = asset.status;
    asset.status = status;

    if (status === 'Available') {
      asset.currentHolderId = null;
      asset.expectedReturnDate = null;
    }

    db.history.push({
      id: `hist-${Date.now()}`,
      assetId: asset.id,
      type: 'status_changed',
      byUserId: updatedByUserId || 'system',
      byUserName: updatedByUserName || 'User',
      timestamp: new Date().toISOString(),
      notes: `Status changed from ${prevStatus} to ${status}. ${notes || ''}`
    });

    saveDB(db);
    res.json(formatAsset(asset));
  });

  // --- TRANSFER REQUEST ENDPOINTS ---
  app.get('/api/transfers', (req, res) => {
    res.json(db.transfers);
  });

  app.post('/api/transfers', strictLimiter, (req, res) => {
    const { assetId, requestedByUserId, requestedByUserName, reason } = req.body;
    const asset = db.assets.find(a => a.id === assetId);

    if (!asset) return res.status(404).json({ error: 'Asset not found.' });
    if (!asset.currentHolderId) return res.status(400).json({ error: 'Asset is not currently allocated.' });

    const holder = getUser(asset.currentHolderId);

    const transfer: TransferRequestData = {
      id: `trf-${Date.now()}`,
      assetId: asset.id,
      assetTag: asset.assetTag,
      assetName: asset.name,
      requestedByUserId,
      requestedByUserName,
      currentHolderId: asset.currentHolderId,
      currentHolderName: holder ? holder.name : 'Current Holder',
      status: 'requested',
      reason: reason || '',
      timestamp: new Date().toISOString()
    };

    db.transfers.push(transfer);
    saveDB(db);
    res.status(201).json(transfer);
  });

  app.post('/api/transfers/:id/approve', strictLimiter, (req, res) => {
    const { decisionByUserId, decisionByUserName } = req.body;
    const transfer = db.transfers.find(t => t.id === req.params.id);

    if (!transfer) return res.status(404).json({ error: 'Transfer request not found.' });
    if (transfer.status !== 'requested') return res.status(400).json({ error: 'Request already processed.' });

    const asset = db.assets.find(a => a.id === transfer.assetId);
    if (!asset) return res.status(404).json({ error: 'Asset not found.' });

    const requester = getUser(transfer.requestedByUserId);

    // Update Transfer Request
    transfer.status = 'approved';
    transfer.decisionByUserId = decisionByUserId;
    transfer.decisionByUserName = decisionByUserName;
    transfer.decisionTimestamp = new Date().toISOString();

    // Re-allocate asset automatically
    const prevHolderName = transfer.currentHolderName;
    asset.currentHolderId = transfer.requestedByUserId;
    asset.status = 'Allocated';
    if (requester) asset.departmentId = requester.departmentId;

    // Log history
    db.history.push({
      id: `hist-${Date.now()}`,
      assetId: asset.id,
      type: 'transferred',
      byUserId: decisionByUserId || 'system',
      byUserName: decisionByUserName || 'Asset Manager',
      toUserId: transfer.requestedByUserId,
      toUserName: transfer.requestedByUserName,
      timestamp: new Date().toISOString(),
      notes: `Transfer approved from ${prevHolderName} to ${transfer.requestedByUserName}`
    });

    saveDB(db);
    res.json({ transfer, asset: formatAsset(asset) });
  });

  app.post('/api/transfers/:id/reject', strictLimiter, (req, res) => {
    const { decisionByUserId, decisionByUserName } = req.body;
    const transfer = db.transfers.find(t => t.id === req.params.id);

    if (!transfer) return res.status(404).json({ error: 'Transfer request not found.' });

    transfer.status = 'rejected';
    transfer.decisionByUserId = decisionByUserId;
    transfer.decisionByUserName = decisionByUserName;
    transfer.decisionTimestamp = new Date().toISOString();

    saveDB(db);
    res.json(transfer);
  });

  // --- SHARED RESOURCE & BOOKING ENDPOINTS ---
  app.get('/api/resources', (req, res) => {
    res.json(db.resources);
  });

  app.post('/api/resources', strictLimiter, (req, res) => {
    const { name, type, location, capacity } = req.body;
    if (!name || !type) return res.status(400).json({ error: 'Name and Type are required.' });

    const resource: ResourceData = {
      id: `res-${Date.now()}`,
      name,
      type,
      location: location || 'Main Facility',
      capacity: Number(capacity) || 1,
      isAvailable: true,
      createdAt: new Date().toISOString()
    };

    db.resources.push(resource);
    saveDB(db);
    res.status(201).json(resource);
  });

  app.get('/api/bookings', (req, res) => {
    const { resourceId } = req.query;
    let list = db.bookings;
    if (resourceId) list = list.filter(b => b.resourceId === resourceId);
    res.json(list);
  });

  // RESOURCE BOOKING WITH OVERLAP VALIDATION (CORE FEATURE)
  app.post('/api/bookings', strictLimiter, (req, res) => {
    const { resourceId, bookedByUserId, bookedByUserName, startTime, endTime, purpose } = req.body;

    if (!resourceId || !startTime || !endTime) {
      return res.status(400).json({ error: 'Resource, Start Time, and End Time are required.' });
    }

    const reqStart = new Date(startTime).getTime();
    const reqEnd = new Date(endTime).getTime();

    if (isNaN(reqStart) || isNaN(reqEnd) || reqStart >= reqEnd) {
      return res.status(400).json({ error: 'Invalid time slot range. Start time must be before end time.' });
    }

    const resource = db.resources.find(r => r.id === resourceId);
    if (!resource) return res.status(404).json({ error: 'Resource not found.' });

    // STRICT OVERLAP VALIDATION ALGORITHM:
    // Two slots overlap if: existingStart < newEnd AND existingEnd > newStart
    // Back-to-back booking (e.g. 9:00-10:00 and 10:00-11:00) does NOT overlap (10:00 < 10:00 is false)
    const conflictingBooking = db.bookings.find(b => {
      if (b.resourceId !== resourceId) return false;
      if (b.status === 'cancelled') return false;

      const exStart = new Date(b.startTime).getTime();
      const exEnd = new Date(b.endTime).getTime();

      return exStart < reqEnd && exEnd > reqStart;
    });

    if (conflictingBooking) {
      const confStart = new Date(conflictingBooking.startTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      const confEnd = new Date(conflictingBooking.endTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      const confDate = new Date(conflictingBooking.startTime).toLocaleDateString();

      return res.status(409).json({
        error: `Booking Conflict: ${resource.name} is already reserved!`,
        overlap: true,
        conflictingBooking,
        message: `Time slot overlaps with an existing booking by ${conflictingBooking.bookedByUserName} on ${confDate} from ${confStart} to ${confEnd}. Please choose a different time slot.`
      });
    }

    const booking: BookingData = {
      id: `bk-${Date.now()}`,
      resourceId,
      resourceName: resource.name,
      bookedByUserId,
      bookedByUserName,
      startTime: new Date(startTime).toISOString(),
      endTime: new Date(endTime).toISOString(),
      purpose: purpose || 'General Booking',
      status: 'upcoming',
      createdAt: new Date().toISOString()
    };

    db.bookings.push(booking);
    saveDB(db);
    res.status(201).json(booking);
  });

  app.delete('/api/bookings/:id', strictLimiter, (req, res) => {
    const booking = db.bookings.find(b => b.id === req.params.id);
    if (!booking) return res.status(404).json({ error: 'Booking not found.' });

    booking.status = 'cancelled';
    saveDB(db);
    res.json(booking);
  });

  // --- DASHBOARD METRICS ENDPOINT ---
  app.get('/api/dashboard/stats', (req, res) => {
    const now = new Date();
    const todayStr = now.toISOString().split('T')[0];

    const totalAssets = db.assets.length;
    const availableAssets = db.assets.filter(a => a.status === 'Available').length;
    const allocatedAssets = db.assets.filter(a => a.status === 'Allocated').length;
    const underMaintenanceAssets = db.assets.filter(a => a.status === 'Under Maintenance').length;

    const activeBookings = db.bookings.filter(b => b.status === 'upcoming' || b.status === 'ongoing').length;
    const pendingTransfers = db.transfers.filter(t => t.status === 'requested').length;

    // Overdue returns calculation: Allocated AND expectedReturnDate < today
    const overdueAssets = db.assets.filter(a =>
      a.status === 'Allocated' &&
      a.expectedReturnDate &&
      a.expectedReturnDate < todayStr
    ).map(formatAsset);

    res.json({
      totalAssets,
      availableAssets,
      allocatedAssets,
      underMaintenanceAssets,
      activeBookings,
      pendingTransfers,
      overdueReturns: overdueAssets.length,
      overdueList: overdueAssets
    });
  });

  // Vite Integration in Development / Production Static Server
  // In the separated architecture, frontend runs on its own dev server with proxy to this backend
  // In production, you can serve static files from frontend/dist if needed

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`AssetFlow API Server running on http://localhost:${PORT}`);
  });
}

startServer();
