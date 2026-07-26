import {
  AlertCircle,
  ArrowRightLeft,
  Boxes,
  CheckCircle2,
  Clock,
  Filter,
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
    } catch (err) {
      console.error('Failed to load assets:', err);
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
      // Reset form
      setRegName('');
      setRegSerial('');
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
      alert(`Transfer request submitted for ${transferAsset.name}! Asset Manager will review.`);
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
          {/* Search */}
          <div className="relative md:col-span-2">
            <Search className="w-4 h-4 absolute left-3 top-3 text-slate-400" />
            <input
              id="input-asset-search"
              type="text"
              placeholder="Search Asset Tag (AF-0001), Name, Serial Number, Location..."
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-4 py-2 text-sm border border-slate-200 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-slate-900"
            />
          </div>

          {/* Category Filter */}
          <select
            id="filter-asset-category"
            value={selectedCategory}
            onChange={e => setSelectedCategory(e.target.value)}
            className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-slate-900"
          >
            <option value="">All Categories</option>
            {categories.map(cat => (
              <option key={cat.id} value={cat.id}>{cat.name}</option>
            ))}
          </select>

          {/* Status Filter */}
          <select
            id="filter-asset-status"
            value={selectedStatus}
            onChange={e => setSelectedStatus(e.target.value)}
            className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-slate-900"
          >
            <option value="">All Lifecycle States</option>
            <option value="Available">Available</option>
            <option value="Allocated">Allocated</option>
            <option value="Under Maintenance">Under Maintenance</option>
            <option value="Retired">Retired</option>
          </select>
        </div>

        {/* Secondary Filter Row */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100 text-xs">
          <div className="flex items-center gap-4">
            <label className="flex items-center gap-2 cursor-pointer font-medium text-slate-700">
              <input
                id="filter-bookable-only"
                type="checkbox"
                checked={bookableOnly}
                onChange={e => setBookableOnly(e.target.checked)}
                className="rounded border-slate-300 text-slate-900 focus:ring-slate-900"
              />
              Shared / Bookable Assets Only
            </label>
          </div>

          <div className="text-slate-500 font-medium">
            Showing <strong>{assets.length}</strong> matching assets
          </div>
        </div>
      </div>

      {/* Asset Catalog Table / Cards */}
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
                    {/* Tag & Name */}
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

                    {/* Category */}
                    <td className="py-3.5 px-4 text-slate-700 font-medium">
                      {asset.categoryName || 'General'}
                    </td>

                    {/* State */}
                    <td className="py-3.5 px-4">
                      {getStatusBadge(asset.status)}
                    </td>

                    {/* Current Holder */}
                    <td className="py-3.5 px-4">
                      {asset.currentHolderName ? (
                        <div>
                          <p className="font-bold text-slate-900">{asset.currentHolderName}</p>
                          {asset.expectedReturnDate && (
                            <p className={`text-[11px] flex items-center gap-1 ${
                              asset.expectedReturnDate < new Date().toISOString().split('T')[0]
                                ? 'text-rose-600 font-bold'
                                : 'text-slate-500'
                            }`}>
                              <Clock className="w-3 h-3" /> Due: {asset.expectedReturnDate}
                            </p>
                          )}
                        </div>
                      ) : (
                        <span className="text-slate-400 italic">Unallocated</span>
                      )}
                    </td>

                    {/* Location */}
                    <td className="py-3.5 px-4 text-slate-600">
                      {asset.location}
                    </td>

                    {/* Condition */}
                    <td className="py-3.5 px-4">
                      <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 font-medium border border-slate-200">
                        {asset.condition}
                      </span>
                    </td>

                    {/* Actions */}
                    <td className="py-3.5 px-4 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        {/* History */}
                        <button
                          id={`btn-history-${asset.id}`}
                          onClick={() => viewHistory(asset)}
                          title="View Allocation History"
                          className="p-1.5 hover:bg-slate-100 rounded-lg text-slate-600 hover:text-slate-900 transition-colors"
                        >
                          <History className="w-4 h-4" />
                        </button>

                        {/* Allocate */}
                        {hasRole(['admin', 'asset_manager']) && (
                          <button
                            id={`btn-allocate-${asset.id}`}
                            onClick={() => {
                              setAllocateAsset(asset);
                              setConflictError(null);
                              if (users.length > 0) setAllocateTargetUserId(users[0].id);
                            }}
                            className="px-2.5 py-1.5 bg-slate-900 text-white hover:bg-slate-800 text-xs font-semibold rounded-lg transition-colors flex items-center gap-1"
                          >
                            <UserCheck className="w-3.5 h-3.5" /> Allocate
                          </button>
                        )}

                        {/* Return */}
                        {asset.status === 'Allocated' && (
                          <button
                            id={`btn-return-${asset.id}`}
                            onClick={() => setReturnAsset(asset)}
                            className="px-2 py-1.5 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 border border-emerald-200 text-xs font-semibold rounded-lg transition-colors flex items-center gap-1"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" /> Return
                          </button>
                        )}

                        {/* Request Transfer if already allocated */}
                        {asset.status === 'Allocated' && asset.currentHolderId !== currentUser?.id && (
                          <button
                            id={`btn-transfer-${asset.id}`}
                            onClick={() => setTransferAsset(asset)}
                            className="px-2 py-1.5 bg-blue-50 text-blue-700 hover:bg-blue-100 border border-blue-200 text-xs font-semibold rounded-lg transition-colors flex items-center gap-1"
                          >
                            <ArrowRightLeft className="w-3.5 h-3.5" /> Request Transfer
                          </button>
                        )}

                        {/* State change */}
                        {hasRole(['admin', 'asset_manager']) && (
                          <button
                            id={`btn-status-${asset.id}`}
                            onClick={() => {
                              setStatusAsset(asset);
                              setNewStatus(asset.status);
                            }}
                            className="p-1.5 hover:bg-slate-100 rounded-lg text-slate-500 hover:text-slate-800"
                            title="Update Lifecycle State"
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

      {/* --- MODAL 1: REGISTER NEW ASSET --- */}
      {isRegisterModalOpen && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-fade-in">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                <Plus className="w-5 h-5" /> Register New Physical Asset
              </h2>
              <button onClick={() => setIsRegisterModalOpen(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleRegisterSubmit} className="space-y-4 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Asset Name *</label>
                <input
                  id="reg-input-name"
                  type="text"
                  required
                  placeholder="e.g. MacBook Pro 16 M3, Ergonomic Chair..."
                  value={regName}
                  onChange={e => setRegName(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:ring-2 focus:ring-slate-900"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Category *</label>
                  <select
                    id="reg-select-category"
                    required
                    value={regCategoryId}
                    onChange={e => setRegCategoryId(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm"
                  >
                    {categories.map(cat => (
                      <option key={cat.id} value={cat.id}>{cat.name}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">Serial Number *</label>
                  <input
                    id="reg-input-serial"
                    type="text"
                    required
                    placeholder="SN-998231"
                    value={regSerial}
                    onChange={e => setRegSerial(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Acquisition Date</label>
                  <input
                    id="reg-input-date"
                    type="date"
                    value={regDate}
                    onChange={e => setRegDate(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">Acquisition Cost ($)</label>
                  <input
                    id="reg-input-cost"
                    type="number"
                    value={regCost}
                    onChange={e => setRegCost(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Initial Condition</label>
                  <select
                    id="reg-select-condition"
                    value={regCondition}
                    onChange={e => setRegCondition(e.target.value as AssetCondition)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm"
                  >
                    <option value="New">New</option>
                    <option value="Good">Good</option>
                    <option value="Fair">Fair</option>
                    <option value="Poor">Poor</option>
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">Department Owner</label>
                  <select
                    id="reg-select-dept"
                    value={regDeptId}
                    onChange={e => setRegDeptId(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm"
                  >
                    <option value="">General / Unassigned</option>
                    {departments.map(d => (
                      <option key={d.id} value={d.id}>{d.name}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Location / Desk / Bay</label>
                <input
                  id="reg-input-location"
                  type="text"
                  value={regLocation}
                  onChange={e => setRegLocation(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm"
                />
              </div>

              <div className="flex items-center gap-2 p-3 bg-slate-50 border border-slate-200 rounded-lg">
                <input
                  id="reg-input-bookable"
                  type="checkbox"
                  checked={regIsBookable}
                  onChange={e => setRegIsBookable(e.target.checked)}
                  className="rounded border-slate-300 text-slate-900 focus:ring-slate-900"
                />
                <label htmlFor="reg-input-bookable" className="font-semibold text-slate-800 cursor-pointer">
                  Mark as Shared Bookable Resource (e.g. Projector, Shared Vehicle)
                </label>
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsRegisterModalOpen(false)}
                  className="px-4 py-2 text-slate-600 hover:bg-slate-100 rounded-lg font-semibold"
                >
                  Cancel
                </button>
                <button
                  id="btn-submit-register-asset"
                  type="submit"
                  disabled={submitting}
                  className="px-5 py-2 bg-slate-900 text-white rounded-lg font-semibold hover:bg-slate-800 shadow-xs"
                >
                  {submitting ? 'Registering...' : 'Register Asset'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* --- MODAL 2: ALLOCATE ASSET (WITH STRICT CONFLICT ENFORCEMENT) --- */}
      {allocateAsset && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-fade-in">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                  <UserCheck className="w-5 h-5" /> Allocate Asset
                </h2>
                <p className="text-xs text-slate-500 font-mono mt-0.5">{allocateAsset.assetTag} — {allocateAsset.name}</p>
              </div>
              <button onClick={() => setAllocateAsset(null)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* CONFLICT WARNING DISPLAY */}
            {conflictError ? (
              <div className="p-4 bg-rose-50 border border-rose-200 rounded-xl space-y-3">
                <div className="flex items-start gap-2.5">
                  <ShieldAlert className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
                  <div>
                    <h3 className="text-sm font-bold text-rose-900">Allocation Blocked (Conflict Rule)</h3>
                    <p className="text-xs text-rose-700 mt-1">{conflictError.message}</p>
                  </div>
                </div>

                <div className="pt-2 border-t border-rose-200 flex flex-col gap-2">
                  <p className="text-xs font-medium text-slate-700">
                    To acquire this asset from <strong>{conflictError.currentHolderName}</strong>, initiate a formal transfer request:
                  </p>
                  <button
                    id="btn-trigger-transfer-from-conflict"
                    onClick={() => {
                      setTransferAsset(allocateAsset);
                      setAllocateAsset(null);
                      setConflictError(null);
                    }}
                    className="w-full py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-lg transition-colors flex items-center justify-center gap-2 shadow-xs"
                  >
                    <ArrowRightLeft className="w-4 h-4" /> Request Asset Transfer
                  </button>
                  <button
                    onClick={() => setConflictError(null)}
                    className="text-xs text-slate-500 hover:underline text-center mt-1"
                  >
                    Back to Allocation Form
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleAllocateSubmit} className="space-y-4 text-xs">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Target Employee *</label>
                  <select
                    id="alloc-select-user"
                    required
                    value={allocateTargetUserId}
                    onChange={e => setAllocateTargetUserId(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm"
                  >
                    {users.map(u => (
                      <option key={u.id} value={u.id}>
                        {u.name} ({u.email}) — {u.departmentName || 'No Dept'}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">Expected Return Date (Optional)</label>
                  <input
                    id="alloc-input-return-date"
                    type="date"
                    value={allocateReturnDate}
                    onChange={e => setAllocateReturnDate(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm"
                  />
                  <p className="text-[11px] text-slate-400 mt-1">If unreturned past this date, asset will flag as overdue.</p>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">Allocation Notes</label>
                  <textarea
                    id="alloc-input-notes"
                    rows={2}
                    placeholder="Project assignment, desk location notes..."
                    value={allocateNotes}
                    onChange={e => setAllocateNotes(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm"
                  />
                </div>

                <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setAllocateAsset(null)}
                    className="px-4 py-2 text-slate-600 hover:bg-slate-100 rounded-lg font-semibold"
                  >
                    Cancel
                  </button>
                  <button
                    id="btn-submit-allocation"
                    type="submit"
                    disabled={submitting}
                    className="px-5 py-2 bg-slate-900 text-white rounded-lg font-semibold hover:bg-slate-800 shadow-xs"
                  >
                    {submitting ? 'Allocating...' : 'Confirm Allocation'}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      {/* --- MODAL 3: RETURN ASSET --- */}
      {returnAsset && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-fade-in">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                  <CheckCircle2 className="w-5 h-5 text-emerald-600" /> Process Asset Return
                </h2>
                <p className="text-xs text-slate-500 font-mono mt-0.5">{returnAsset.assetTag} — {returnAsset.name}</p>
              </div>
              <button onClick={() => setReturnAsset(null)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleReturnSubmit} className="space-y-4 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Return Condition Check-in *</label>
                <select
                  id="return-select-condition"
                  value={returnCondition}
                  onChange={e => setReturnCondition(e.target.value as AssetCondition)}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm"
                >
                  <option value="New">New / Excellent</option>
                  <option value="Good">Good</option>
                  <option value="Fair">Fair (Minor Wear)</option>
                  <option value="Poor">Poor (Needs Repair)</option>
                </select>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Return Check-in Notes</label>
                <textarea
                  id="return-input-notes"
                  rows={3}
                  placeholder="Note accessories returned, cosmetic defects, or issues..."
                  value={returnNotes}
                  onChange={e => setReturnNotes(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm"
                />
              </div>

              <div className="p-3 bg-emerald-50 text-emerald-800 border border-emerald-200 rounded-lg text-[11px]">
                Confirming return will clear current holder state and set asset state to <strong>Available</strong>.
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setReturnAsset(null)}
                  className="px-4 py-2 text-slate-600 hover:bg-slate-100 rounded-lg font-semibold"
                >
                  Cancel
                </button>
                <button
                  id="btn-submit-return"
                  type="submit"
                  disabled={submitting}
                  className="px-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg font-semibold shadow-xs"
                >
                  {submitting ? 'Processing...' : 'Complete Return'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* --- MODAL 4: REQUEST TRANSFER --- */}
      {transferAsset && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-fade-in">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                  <ArrowRightLeft className="w-5 h-5 text-blue-600" /> Initiate Asset Transfer Request
                </h2>
                <p className="text-xs text-slate-500 font-mono mt-0.5">{transferAsset.assetTag} — {transferAsset.name}</p>
              </div>
              <button onClick={() => setTransferAsset(null)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleTransferSubmit} className="space-y-4 text-xs">
              <div className="p-3 bg-blue-50 border border-blue-200 rounded-lg">
                <p className="text-xs text-blue-900">
                  Currently held by: <strong>{transferAsset.currentHolderName || 'Another Employee'}</strong>
                </p>
                <p className="text-[11px] text-blue-700 mt-0.5">
                  Your request will be routed to the Asset Manager or Dept Head for approval.
                </p>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Reason for Transfer Request *</label>
                <textarea
                  id="transfer-input-reason"
                  required
                  rows={3}
                  placeholder="Explain why you require this asset for your work or project..."
                  value={transferReason}
                  onChange={e => setTransferReason(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm"
                />
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setTransferAsset(null)}
                  className="px-4 py-2 text-slate-600 hover:bg-slate-100 rounded-lg font-semibold"
                >
                  Cancel
                </button>
                <button
                  id="btn-submit-transfer-request"
                  type="submit"
                  disabled={submitting}
                  className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-semibold shadow-xs"
                >
                  {submitting ? 'Submitting...' : 'Submit Transfer Request'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* --- MODAL 5: CHANGE STATE (MAINTENANCE / RETIRED) --- */}
      {statusAsset && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-fade-in">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                  <Wrench className="w-5 h-5 text-amber-600" /> Update Lifecycle State
                </h2>
                <p className="text-xs text-slate-500 font-mono mt-0.5">{statusAsset.assetTag} — {statusAsset.name}</p>
              </div>
              <button onClick={() => setStatusAsset(null)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleStatusSubmit} className="space-y-4 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Target Lifecycle State *</label>
                <select
                  id="status-select-state"
                  value={newStatus}
                  onChange={e => setNewStatus(e.target.value as AssetStatus)}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm"
                >
                  <option value="Available">Available</option>
                  <option value="Under Maintenance">Under Maintenance</option>
                  <option value="Retired">Retired</option>
                </select>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Notes / Reason</label>
                <textarea
                  id="status-input-notes"
                  rows={2}
                  placeholder="e.g., Scheduled maintenance repair, hardware End-of-Life..."
                  value={statusNotes}
                  onChange={e => setStatusNotes(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm"
                />
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setStatusAsset(null)}
                  className="px-4 py-2 text-slate-600 hover:bg-slate-100 rounded-lg font-semibold"
                >
                  Cancel
                </button>
                <button
                  id="btn-submit-status-change"
                  type="submit"
                  disabled={submitting}
                  className="px-5 py-2 bg-slate-900 text-white rounded-lg font-semibold hover:bg-slate-800 shadow-xs"
                >
                  {submitting ? 'Updating...' : 'Update State'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* --- MODAL 6: VIEW ASSET DETAILS & HISTORY TIMELINE --- */}
      {selectedAsset && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-fade-in">
          <div className="bg-white rounded-2xl max-w-2xl w-full p-6 shadow-2xl border border-slate-200 space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <span className="px-2 py-0.5 rounded bg-slate-900 text-white font-mono text-xs font-bold">
                  {selectedAsset.assetTag}
                </span>
                <h2 className="text-lg font-bold text-slate-900 mt-1">{selectedAsset.name}</h2>
              </div>
              <button onClick={() => setSelectedAsset(null)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Asset Metadata Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 p-4 bg-slate-50 rounded-xl text-xs border border-slate-200">
              <div>
                <p className="text-slate-400 uppercase font-bold text-[10px]">Category</p>
                <p className="font-semibold text-slate-800">{selectedAsset.categoryName || 'General'}</p>
              </div>
              <div>
                <p className="text-slate-400 uppercase font-bold text-[10px]">Serial Number</p>
                <p className="font-mono font-semibold text-slate-800">{selectedAsset.serialNumber}</p>
              </div>
              <div>
                <p className="text-slate-400 uppercase font-bold text-[10px]">Current State</p>
                <div className="mt-0.5">{getStatusBadge(selectedAsset.status)}</div>
              </div>
              <div>
                <p className="text-slate-400 uppercase font-bold text-[10px]">Current Holder</p>
                <p className="font-semibold text-slate-800">{selectedAsset.currentHolderName || 'None (Unallocated)'}</p>
              </div>
              <div>
                <p className="text-slate-400 uppercase font-bold text-[10px]">Location</p>
                <p className="font-semibold text-slate-800">{selectedAsset.location}</p>
              </div>
              <div>
                <p className="text-slate-400 uppercase font-bold text-[10px]">Acquisition Cost</p>
                <p className="font-semibold text-slate-800">${selectedAsset.acquisitionCost}</p>
              </div>
            </div>

            {/* Allocation History Audit Log Timeline */}
            <div>
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2 mb-3">
                <History className="w-4 h-4 text-slate-700" /> Lifecycle & Allocation Audit History
              </h3>

              {historyLoading ? (
                <div className="p-6 text-center text-slate-500 text-xs">Loading history events...</div>
              ) : historyEvents.length === 0 ? (
                <div className="p-4 text-center text-slate-400 text-xs bg-slate-50 rounded-lg">No audit events logged yet.</div>
              ) : (
                <div className="relative pl-6 space-y-4 before:absolute before:left-2.5 before:top-2 before:bottom-2 before:w-0.5 before:bg-slate-200">
                  {historyEvents.map(event => (
                    <div key={event.id} className="relative text-xs">
                      <div className="absolute -left-6 top-0.5 w-3 h-3 rounded-full bg-slate-900 border-2 border-white ring-1 ring-slate-300" />
                      <div className="flex items-center justify-between">
                        <span className="font-bold uppercase tracking-wider text-[11px] text-slate-900">
                          {event.type}
                        </span>
                        <span className="text-[11px] text-slate-400">
                          {new Date(event.timestamp).toLocaleString()}
                        </span>
                      </div>
                      <p className="text-slate-700 mt-0.5">
                        Action by <strong>{event.byUserName}</strong>
                        {event.toUserName && <> → Target: <strong>{event.toUserName}</strong></>}
                      </p>
                      {event.notes && (
                        <p className="text-[11px] text-slate-500 italic mt-0.5 bg-slate-50 p-2 rounded border border-slate-100">
                          "{event.notes}"
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="pt-3 border-t border-slate-100 text-right">
              <button
                onClick={() => setSelectedAsset(null)}
                className="px-4 py-2 bg-slate-900 text-white rounded-lg text-xs font-semibold"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
