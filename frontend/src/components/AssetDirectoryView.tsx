import {
  AlertCircle,
  ArrowRightLeft,
  Boxes,
  CheckCircle2,
  Clock,
  History,
  Plus,
  RefreshCw,
  Search,
  ShieldAlert,
  UserCheck,
  Wrench,
  X
} from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';
import { Asset, AssetCategory, AssetCondition, AssetStatus, Department, HistoryEvent, User } from '../types';
import { getFriendlyErrorMessage } from '../lib/errorUtils';

interface AssetDirectoryViewProps {
  isRegisterModalOpen: boolean;
  setIsRegisterModalOpen: (open: boolean) => void;
  onTransferRequested?: () => void;
}

export const AssetDirectoryView: React.FC<AssetDirectoryViewProps> = ({
  isRegisterModalOpen,
  setIsRegisterModalOpen,
  onTransferRequested
}) => {
  const { currentUser, hasRole } = useAuth();

  // State
  const [assets, setAssets] = useState<Asset[]>([]);
  const [categories, setCategories] = useState<AssetCategory[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  // Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('');
  const [selectedStatus, setSelectedStatus] = useState('');
  const [selectedDept, setSelectedDept] = useState('');
  const [bookableOnly, setBookableOnly] = useState(false);

  // Modals & Active Selections
  const [selectedAsset, setSelectedAsset] = useState<Asset | null>(null);
  const [historyEvents, setHistoryEvents] = useState<HistoryEvent[]>([]);
  const [historyLoading, setHistoryLoading] = useState(false);

  const [allocateAsset, setAllocateAsset] = useState<Asset | null>(null);
  const [allocateTargetUserId, setAllocateTargetUserId] = useState('');
  const [allocateReturnDate, setAllocateReturnDate] = useState('');
  const [allocateNotes, setAllocateNotes] = useState('');
  const [conflictError, setConflictError] = useState<{ message: string; currentHolderName: string } | null>(null);

  const [returnAsset, setReturnAsset] = useState<Asset | null>(null);
  const [returnCondition, setReturnCondition] = useState<AssetCondition>('Good');
  const [returnNotes, setReturnNotes] = useState('');

  const [transferAsset, setTransferAsset] = useState<Asset | null>(null);
  const [transferReason, setTransferReason] = useState('');

  const [statusAsset, setStatusAsset] = useState<Asset | null>(null);
  const [newStatus, setNewStatus] = useState<AssetStatus>('Available');
  const [statusNotes, setStatusNotes] = useState('');

  // Register Form State
  const [regName, setRegName] = useState('');
  const [regCategoryId, setRegCategoryId] = useState('');
  const [regSerial, setRegSerial] = useState('');
  const [regDate, setRegDate] = useState(new Date().toISOString().split('T')[0]);
  const [regCost, setRegCost] = useState('1200');
  const [regCondition, setRegCondition] = useState<AssetCondition>('New');
  const [regLocation, setRegLocation] = useState('Main Office - Floor 2');
  const [regIsBookable, setRegIsBookable] = useState(false);
  const [regDeptId, setRegDeptId] = useState('');
  const [regNotes, setRegNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const loadData = async () => {
    try {
      setLoading(true);
      setError(null);
      const [astList, catList, deptList, usrList] = await Promise.all([
        api.getAssets({
          search: searchQuery,
          categoryId: selectedCategory,
          status: selectedStatus,
          departmentId: selectedDept,
          bookableOnly
        }),
        api.getCategories(),
        api.getDepartments(),
        api.getUsers()
      ]);
      setAssets(astList);
      setCategories(catList);
      setDepartments(deptList);
      setUsers(usrList);
    } catch (err: any) {
      console.error('Failed to load assets:', err);
      setError(getFriendlyErrorMessage(err, 'Failed to fetch assets and options from Firestore'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [searchQuery, selectedCategory, selectedStatus, selectedDept, bookableOnly]);

  const viewHistory = async (asset: Asset) => {
    setSelectedAsset(asset);
    setHistoryLoading(true);
    try {
      const events = await api.getAssetHistory(asset.id);
      setHistoryEvents(events);
    } catch (err) {
      console.error('Failed to load asset history:', err);
    } finally {
      setHistoryLoading(false);
    }
  };

  // Register Submit
  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser) return;
    try {
      setSubmitting(true);
      await api.registerAsset({
        name: regName,
        categoryId: regCategoryId,
        serialNumber: regSerial,
        acquisitionDate: regDate,
        acquisitionCost: Number(regCost),
        condition: regCondition,
        location: regLocation,
        isBookable: regIsBookable,
        departmentId: regDeptId || undefined,
        notes: regNotes,
        registeredByUserId: currentUser.id,
        registeredByUserName: currentUser.name
      });
      setIsRegisterModalOpen(false);
      setRegName('');
      setRegSerial('');
      setRegNotes('');
      loadData();
    } catch (err) {
      alert('Registration failed: ' + (err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  // Allocate Submit with Conflict Handling
  const handleAllocateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!allocateAsset || !currentUser) return;
    setConflictError(null);
    try {
      setSubmitting(true);
      await api.allocateAsset(allocateAsset.id, {
        targetUserId: allocateTargetUserId,
        expectedReturnDate: allocateReturnDate || undefined,
        allocatedByUserId: currentUser.id,
        allocatedByUserName: currentUser.name,
        notes: allocateNotes
      });
      setAllocateAsset(null);
      loadData();
    } catch (err: any) {
      if (err.data && err.data.conflict) {
        setConflictError({
          message: err.data.message || err.message,
          currentHolderName: err.data.currentHolderName
        });
      } else {
        alert('Allocation error: ' + err.message);
      }
    } finally {
      setSubmitting(false);
    }
  };

  // Return Submit
  const handleReturnSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!returnAsset || !currentUser) return;
    try {
      setSubmitting(true);
      await api.returnAsset(returnAsset.id, {
        condition: returnCondition,
        returnNotes,
        returnedByUserId: currentUser.id,
        returnedByUserName: currentUser.name
      });
      setReturnAsset(null);
      loadData();
    } catch (err) {
      alert('Return failed: ' + (err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  // Transfer Submit
  const handleTransferSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!transferAsset || !currentUser) return;
    try {
      setSubmitting(true);
      await api.requestTransfer({
        assetId: transferAsset.id,
        requestedByUserId: currentUser.id,
        requestedByUserName: currentUser.name,
        reason: transferReason
      });
      alert(`Transfer request submitted for ${transferAsset.name}!`);
      setTransferAsset(null);
      if (onTransferRequested) onTransferRequested();
      loadData();
    } catch (err) {
      alert('Transfer request failed: ' + (err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  // Status Submit
  const handleStatusSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!statusAsset || !currentUser) return;
    try {
      setSubmitting(true);
      await api.updateAssetStatus(statusAsset.id, {
        status: newStatus,
        notes: statusNotes,
        updatedByUserId: currentUser.id,
        updatedByUserName: currentUser.name
      });
      setStatusAsset(null);
      loadData();
    } catch (err) {
      alert('Status update failed: ' + (err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  const getStatusBadge = (status: AssetStatus) => {
    switch (status) {
      case 'Available':
        return <span className="px-2.5 py-1 text-xs font-semibold rounded-full bg-emerald-100 text-emerald-800 border border-emerald-200">Available</span>;
      case 'Allocated':
        return <span className="px-2.5 py-1 text-xs font-semibold rounded-full bg-blue-100 text-blue-800 border border-blue-200">Allocated</span>;
      case 'Under Maintenance':
        return <span className="px-2.5 py-1 text-xs font-semibold rounded-full bg-amber-100 text-amber-800 border border-amber-200">Under Maintenance</span>;
      case 'Retired':
        return <span className="px-2.5 py-1 text-xs font-semibold rounded-full bg-slate-100 text-slate-700 border border-slate-200">Retired</span>;
    }
  };

  return (
    <div className="space-y-6">
      {/* Header & Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight flex items-center gap-2">
            <Boxes className="w-7 h-7 text-slate-800" /> Asset Directory & Lifecycle
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Track hardware, furniture, vehicles, and equipment with conflict-prevention rules.
          </p>
        </div>

        {hasRole(['admin', 'asset_manager']) && (
          <button
            id="btn-register-asset-modal"
            onClick={() => {
              if (categories.length > 0) setRegCategoryId(categories[0].id);
              setIsRegisterModalOpen(true);
            }}
            className="px-4 py-2 bg-slate-900 text-white text-sm font-semibold rounded-xl hover:bg-slate-800 transition-colors flex items-center gap-2 shadow-xs self-start sm:self-auto"
          >
            <Plus className="w-4 h-4" /> Register New Asset
          </button>
        )}
      </div>

      {/* Search & Filters */}
      <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs space-y-3">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
          <div className="relative md:col-span-2">
            <Search className="w-4 h-4 absolute left-3 top-3 text-slate-400" />
            <input
              id="input-asset-search"
              type="text"
              placeholder="Search Asset Tag, Name, Serial Number, Location..."
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-4 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900"
            />
          </div>
          <select
            id="filter-asset-category"
            value={selectedCategory}
            onChange={e => setSelectedCategory(e.target.value)}
            className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
          >
            <option value="">All Categories</option>
            {categories.map(cat => (
              <option key={cat.id} value={cat.id}>{cat.name}</option>
            ))}
          </select>
          <select
            id="filter-asset-status"
            value={selectedStatus}
            onChange={e => setSelectedStatus(e.target.value)}
            className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
          >
            <option value="">All States</option>
            <option value="Available">Available</option>
            <option value="Allocated">Allocated</option>
            <option value="Under Maintenance">Under Maintenance</option>
            <option value="Retired">Retired</option>
          </select>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100 text-xs">
          <label className="flex items-center gap-2 cursor-pointer font-medium text-slate-700">
            <input
              type="checkbox"
              checked={bookableOnly}
              onChange={e => setBookableOnly(e.target.checked)}
              className="rounded border-slate-300"
            />
            Shared / Bookable Assets Only
          </label>
          <div className="text-slate-500 font-medium">
            Showing <strong>{assets.length}</strong> assets
          </div>
        </div>
      </div>

      {error && (
        <div className="p-4 bg-rose-50 border border-rose-200 rounded-xl text-rose-900 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-xs">
          <div className="flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
            <div>
              <h4 className="text-sm font-bold">Failed to load Asset directory</h4>
              <p className="text-xs text-rose-700 mt-0.5">{error}</p>
            </div>
          </div>
          <button
            onClick={loadData}
            className="px-3 py-1.5 bg-rose-600 hover:bg-rose-700 text-white rounded-lg text-xs font-semibold shrink-0 transition-colors flex items-center gap-1.5 self-start sm:self-auto"
          >
            <RefreshCw className="w-3.5 h-3.5" /> Retry
          </button>
        </div>
      )}

      {/* Asset Table */}
      {loading ? (
        <div className="p-12 text-center bg-white rounded-xl border border-slate-200">
          <RefreshCw className="w-8 h-8 text-slate-400 animate-spin mx-auto mb-2" />
          <p className="text-sm font-medium text-slate-600">Loading asset directory...</p>
        </div>
      ) : assets.length === 0 ? (
        <div className="p-12 text-center bg-white rounded-xl border border-dashed border-slate-300">
          <Boxes className="w-10 h-10 text-slate-400 mx-auto mb-2" />
          <p className="text-base font-semibold text-slate-800">No assets found</p>
          <p className="text-xs text-slate-500 mt-1">Try adjusting search filters or register a new asset.</p>
        </div>
      ) : (
        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold uppercase tracking-wider">
                  <th className="py-3.5 px-4">Tag / Name</th>
                  <th className="py-3.5 px-4">Category</th>
                  <th className="py-3.5 px-4">State</th>
                  <th className="py-3.5 px-4">Current Holder</th>
                  <th className="py-3.5 px-4">Location</th>
                  <th className="py-3.5 px-4">Condition</th>
                  <th className="py-3.5 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {assets.map(asset => (
                  <tr key={asset.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-2">
                        <span className="px-2 py-0.5 rounded bg-slate-900 text-white font-mono font-bold text-[11px]">
                          {asset.assetTag}
                        </span>
                        <div>
                          <p className="font-bold text-slate-900 text-sm">{asset.name}</p>
                          <p className="text-[11px] text-slate-400 font-mono">S/N: {asset.serialNumber}</p>
                        </div>
                      </div>
                    </td>
                    <td className="py-3.5 px-4 text-slate-700 font-medium">{asset.categoryName || 'General'}</td>
                    <td className="py-3.5 px-4">{getStatusBadge(asset.status)}</td>
                    <td className="py-3.5 px-4">
                      {asset.currentHolderName ? (
                        <div>
                          <p className="font-bold text-slate-900">{asset.currentHolderName}</p>
                          {asset.expectedReturnDate && (
                            <p className={`text-[11px] flex items-center gap-1 ${
                              asset.expectedReturnDate < new Date().toISOString().split('T')[0]
                                ? 'text-rose-600 font-bold' : 'text-slate-500'
                            }`}>
                              <Clock className="w-3 h-3" /> Due: {asset.expectedReturnDate}
                            </p>
                          )}
                        </div>
                      ) : (
                        <span className="text-slate-400 italic">Unallocated</span>
                      )}
                    </td>
                    <td className="py-3.5 px-4 text-slate-600">{asset.location}</td>
                    <td className="py-3.5 px-4">
                      <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 font-medium border border-slate-200">
                        {asset.condition}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <button onClick={() => viewHistory(asset)} title="View History" className="p-1.5 hover:bg-slate-100 rounded-lg text-slate-600">
                          <History className="w-4 h-4" />
                        </button>
                        {hasRole(['admin', 'asset_manager']) && (
                          <button
                            onClick={() => { setAllocateAsset(asset); setConflictError(null); if (users.length > 0) setAllocateTargetUserId(users[0].id); }}
                            className="px-2.5 py-1.5 bg-slate-900 text-white hover:bg-slate-800 text-xs font-semibold rounded-lg flex items-center gap-1"
                          >
                            <UserCheck className="w-3.5 h-3.5" /> Allocate
                          </button>
                        )}
                        {asset.status === 'Allocated' && (
                          <button
                            onClick={() => setReturnAsset(asset)}
                            className="px-2 py-1.5 bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-semibold rounded-lg flex items-center gap-1"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" /> Return
                          </button>
                        )}
                        {asset.status === 'Allocated' && asset.currentHolderId !== currentUser?.id && (
                          <button
                            onClick={() => setTransferAsset(asset)}
                            className="px-2 py-1.5 bg-blue-50 text-blue-700 border border-blue-200 text-xs font-semibold rounded-lg flex items-center gap-1"
                          >
                            <ArrowRightLeft className="w-3.5 h-3.5" /> Request Transfer
                          </button>
                        )}
                        {hasRole(['admin', 'asset_manager']) && (
                          <button
                            onClick={() => { setStatusAsset(asset); setNewStatus(asset.status); }}
                            className="p-1.5 hover:bg-slate-100 rounded-lg text-slate-500"
                            title="Update Status"
                          >
                            <Wrench className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* MODAL: History */}
      {selectedAsset && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 space-y-4 max-h-[80vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h2 className="text-lg font-bold text-slate-900">Asset History</h2>
                <p className="text-xs text-slate-500">{selectedAsset.assetTag} — {selectedAsset.name}</p>
              </div>
              <button onClick={() => setSelectedAsset(null)} className="text-slate-400 hover:text-slate-600"><X className="w-5 h-5" /></button>
            </div>
            {historyLoading ? (
              <div className="py-8 text-center"><RefreshCw className="w-6 h-6 text-slate-400 animate-spin mx-auto" /></div>
            ) : historyEvents.length === 0 ? (
              <p className="text-sm text-slate-500 text-center py-8">No history events recorded.</p>
            ) : (
              <div className="space-y-3">
                {historyEvents.map(evt => (
                  <div key={evt.id} className="p-3 bg-slate-50 rounded-lg border border-slate-100">
                    <div className="flex items-center justify-between">
                      <span className="px-2 py-0.5 rounded bg-slate-200 text-slate-800 text-[10px] font-bold uppercase">{evt.type}</span>
                      <span className="text-[11px] text-slate-500">{new Date(evt.timestamp).toLocaleString()}</span>
                    </div>
                    <p className="text-xs text-slate-700 mt-2">{evt.notes}</p>
                    <p className="text-[11px] text-slate-500 mt-1">By: {evt.byUserName}{evt.toUserName ? ` → ${evt.toUserName}` : ''}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* MODAL: Register Asset */}
      {isRegisterModalOpen && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2"><Plus className="w-5 h-5" /> Register New Asset</h2>
              <button onClick={() => setIsRegisterModalOpen(false)} className="text-slate-400 hover:text-slate-600"><X className="w-5 h-5" /></button>
            </div>
            <form onSubmit={handleRegisterSubmit} className="space-y-4 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Asset Name *</label>
                <input type="text" required placeholder="e.g. MacBook Pro 16 M3" value={regName} onChange={e => setRegName(e.target.value)} className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Category *</label>
                  <select required value={regCategoryId} onChange={e => setRegCategoryId(e.target.value)} className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm">
                    {categories.map(cat => (<option key={cat.id} value={cat.id}>{cat.name}</option>))}
                  </select>
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Serial Number *</label>
                  <input type="text" required placeholder="SN-998231" value={regSerial} onChange={e => setRegSerial(e.target.value)} className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm font-mono" />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Acquisition Date</label>
                  <input type="date" value={regDate} onChange={e => setRegDate(e.target.value)} className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm" />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Cost ($)</label>
                  <input type="number" value={regCost} onChange={e => setRegCost(e.target.value)} className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm" />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Condition</label>
                  <select value={regCondition} onChange={e => setRegCondition(e.target.value as AssetCondition)} className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm">
                    <option value="New">New</option><option value="Good">Good</option><option value="Fair">Fair</option><option value="Poor">Poor</option>
                  </select>
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Department</label>
                  <select value={regDeptId} onChange={e => setRegDeptId(e.target.value)} className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm">
                    <option value="">General</option>
                    {departments.map(d => (<option key={d.id} value={d.id}>{d.name}</option>))}
                  </select>
                </div>
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">Location</label>
                <input type="text" value={regLocation} onChange={e => setRegLocation(e.target.value)} className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm" />
              </div>
              <div className="flex items-center gap-2 p-3 bg-slate-50 border border-slate-200 rounded-lg">
                <input type="checkbox" checked={regIsBookable} onChange={e => setRegIsBookable(e.target.checked)} className="rounded border-slate-300" />
                <label className="font-semibold text-slate-800 cursor-pointer">Mark as Shared Bookable Resource</label>
              </div>
              <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2">
                <button type="button" onClick={() => setIsRegisterModalOpen(false)} className="px-4 py-2 text-slate-600 font-semibold">Cancel</button>
                <button type="submit" disabled={submitting} className="px-5 py-2 bg-slate-900 text-white rounded-lg font-semibold disabled:opacity-50">{submitting ? 'Registering...' : 'Register Asset'}</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: Allocate with Conflict Handling */}
      {allocateAsset && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2"><UserCheck className="w-5 h-5" /> Allocate Asset</h2>
                <p className="text-xs text-slate-500 font-mono mt-0.5">{allocateAsset.assetTag} — {allocateAsset.name}</p>
              </div>
              <button onClick={() => setAllocateAsset(null)} className="text-slate-400 hover:text-slate-600"><X className="w-5 h-5" /></button>
            </div>

            {conflictError ? (
              <div className="p-4 bg-rose-50 border border-rose-200 rounded-xl space-y-3">
                <div className="flex items-start gap-2.5">
                  <ShieldAlert className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
                  <div>
                    <h3 className="text-sm font-bold text-rose-900">Allocation Blocked (Conflict)</h3>
                    <p className="text-xs text-rose-700 mt-1">{conflictError.message}</p>
                  </div>
                </div>
                <div className="pt-2 border-t border-rose-200 flex flex-col gap-2">
                  <p className="text-xs font-medium text-slate-700">Request a transfer from <strong>{conflictError.currentHolderName}</strong>:</p>
                  <button
                    onClick={() => { setAllocateAsset(null); setTransferAsset(allocateAsset); }}
                    className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-lg flex items-center gap-2 justify-center"
                  >
                    <ArrowRightLeft className="w-4 h-4" /> Create Transfer Request
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleAllocateSubmit} className="space-y-4 text-xs">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Assign To *</label>
                  <select required value={allocateTargetUserId} onChange={e => setAllocateTargetUserId(e.target.value)} className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm">
                    {users.map(u => (<option key={u.id} value={u.id}>{u.name} ({u.departmentName || 'General'})</option>))}
                  </select>
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Expected Return Date</label>
                  <input type="date" value={allocateReturnDate} onChange={e => setAllocateReturnDate(e.target.value)} className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm" />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Notes</label>
                  <input type="text" placeholder="Reason for allocation..." value={allocateNotes} onChange={e => setAllocateNotes(e.target.value)} className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm" />
                </div>
                <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2">
                  <button type="button" onClick={() => setAllocateAsset(null)} className="px-4 py-2 text-slate-600 font-semibold">Cancel</button>
                  <button type="submit" disabled={submitting} className="px-5 py-2 bg-slate-900 text-white rounded-lg font-semibold disabled:opacity-50">{submitting ? 'Allocating...' : 'Allocate Asset'}</button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      {/* MODAL: Return Asset */}
      {returnAsset && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h2 className="text-lg font-bold text-slate-900">Return Asset</h2>
              <button onClick={() => setReturnAsset(null)} className="text-slate-400 hover:text-slate-600"><X className="w-5 h-5" /></button>
            </div>
            <p className="text-xs text-slate-600">Returning: <strong>{returnAsset.assetTag}</strong> — {returnAsset.name}</p>
            <form onSubmit={handleReturnSubmit} className="space-y-4 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Condition Upon Return</label>
                <select value={returnCondition} onChange={e => setReturnCondition(e.target.value as AssetCondition)} className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm">
                  <option value="New">New</option><option value="Good">Good</option><option value="Fair">Fair</option><option value="Poor">Poor</option>
                </select>
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">Return Notes</label>
                <input type="text" placeholder="Any issues or comments..." value={returnNotes} onChange={e => setReturnNotes(e.target.value)} className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm" />
              </div>
              <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2">
                <button type="button" onClick={() => setReturnAsset(null)} className="px-4 py-2 text-slate-600 font-semibold">Cancel</button>
                <button type="submit" disabled={submitting} className="px-5 py-2 bg-emerald-600 text-white rounded-lg font-semibold disabled:opacity-50">{submitting ? 'Processing...' : 'Mark Returned'}</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: Transfer Request */}
      {transferAsset && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h2 className="text-lg font-bold text-slate-900">Request Transfer</h2>
              <button onClick={() => setTransferAsset(null)} className="text-slate-400 hover:text-slate-600"><X className="w-5 h-5" /></button>
            </div>
            <p className="text-xs text-slate-600">Requesting: <strong>{transferAsset.assetTag}</strong> — {transferAsset.name}</p>
            <p className="text-xs text-slate-500">Currently held by: <strong>{transferAsset.currentHolderName}</strong></p>
            <form onSubmit={handleTransferSubmit} className="space-y-4 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Reason for Transfer *</label>
                <textarea required placeholder="Why do you need this asset?" value={transferReason} onChange={e => setTransferReason(e.target.value)} className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm h-20" />
              </div>
              <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2">
                <button type="button" onClick={() => setTransferAsset(null)} className="px-4 py-2 text-slate-600 font-semibold">Cancel</button>
                <button type="submit" disabled={submitting} className="px-5 py-2 bg-blue-600 text-white rounded-lg font-semibold disabled:opacity-50">{submitting ? 'Submitting...' : 'Submit Request'}</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: Update Status */}
      {statusAsset && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h2 className="text-lg font-bold text-slate-900">Update Asset Status</h2>
              <button onClick={() => setStatusAsset(null)} className="text-slate-400 hover:text-slate-600"><X className="w-5 h-5" /></button>
            </div>
            <p className="text-xs text-slate-600">Asset: <strong>{statusAsset.assetTag}</strong> — {statusAsset.name}</p>
            <form onSubmit={handleStatusSubmit} className="space-y-4 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">New Status</label>
                <select value={newStatus} onChange={e => setNewStatus(e.target.value as AssetStatus)} className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm">
                  <option value="Available">Available</option>
                  <option value="Allocated">Allocated</option>
                  <option value="Under Maintenance">Under Maintenance</option>
                  <option value="Retired">Retired</option>
                </select>
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">Notes</label>
                <input type="text" placeholder="Reason for status change..." value={statusNotes} onChange={e => setStatusNotes(e.target.value)} className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm" />
              </div>
              <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2">
                <button type="button" onClick={() => setStatusAsset(null)} className="px-4 py-2 text-slate-600 font-semibold">Cancel</button>
                <button type="submit" disabled={submitting} className="px-5 py-2 bg-slate-900 text-white rounded-lg font-semibold disabled:opacity-50">{submitting ? 'Updating...' : 'Update Status'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
