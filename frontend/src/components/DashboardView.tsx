import {
  AlertTriangle,
  ArrowRight,
  ArrowRightLeft,
  Boxes,
  Calendar,
  CheckCircle2,
  Clock,
  Plus,
  RefreshCw,
  UserCheck,
  Wrench,
  AlertCircle
} from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';
import { Asset, DashboardStats } from '../types';
import { getFriendlyErrorMessage } from '../lib/errorUtils';

interface DashboardViewProps {
  setActiveTab: (tab: string) => void;
  onOpenRegisterModal: () => void;
  onOpenBookResourceModal: () => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  setActiveTab,
  onOpenRegisterModal,
  onOpenBookResourceModal
}) => {
  const { currentUser, hasRole } = useAuth();
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [overdueList, setOverdueList] = useState<Asset[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [returningAssetId, setReturningAssetId] = useState<string | null>(null);

  const fetchStats = async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await api.getDashboardStats();
      setStats(res);
      setOverdueList(res.overdueList || []);
    } catch (err: any) {
      console.error('Failed to fetch dashboard stats:', err);
      setError(getFriendlyErrorMessage(err, 'Failed to fetch dashboard stats from Firestore'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStats();
  }, []);

  const handleQuickReturn = async (assetId: string) => {
    if (!currentUser) return;
    try {
      setReturningAssetId(assetId);
      await api.returnAsset(assetId, {
        condition: 'Good',
        returnNotes: 'Quick return from Dashboard',
        returnedByUserId: currentUser.id,
        returnedByUserName: currentUser.name
      });
      await fetchStats();
    } catch (err) {
      alert('Return failed: ' + (err as Error).message);
    } finally {
      setReturningAssetId(null);
    }
  };

  return (
    <div className="space-y-8 animate-fade-in">
      {/* Welcome Banner */}
      <div className="bg-slate-900 text-white rounded-2xl p-6 sm:p-8 shadow-sm relative overflow-hidden">
        <div className="relative z-10 max-w-2xl">
          <span className="inline-block px-3 py-1 rounded-full bg-slate-800 text-slate-300 text-xs font-semibold uppercase tracking-wider mb-3">
            Operational Dashboard
          </span>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">
            Welcome back, {currentUser?.name || 'User'}
          </h1>
          <p className="text-slate-300 text-sm sm:text-base mt-2">
            Real-time control over physical assets, allocation state machines, transfer approvals, and overlap-validated resource bookings.
          </p>
          
          {/* Quick Actions */}
          <div className="mt-6 flex flex-wrap gap-3">
            {hasRole(['admin', 'asset_manager']) && (
              <button
                id="btn-quick-register-asset"
                onClick={onOpenRegisterModal}
                className="px-4 py-2 bg-white text-slate-900 rounded-lg text-sm font-semibold hover:bg-slate-100 transition-colors flex items-center gap-2 shadow-xs"
              >
                <Plus className="w-4 h-4" /> Register Asset
              </button>
            )}
            <button
              id="btn-quick-book-resource"
              onClick={onOpenBookResourceModal}
              className="px-4 py-2 bg-slate-800 text-white hover:bg-slate-700 border border-slate-700 rounded-lg text-sm font-semibold transition-colors flex items-center gap-2"
            >
              <Calendar className="w-4 h-4" /> Book Shared Resource
            </button>
            <button
              id="btn-quick-view-assets"
              onClick={() => setActiveTab('assets')}
              className="px-4 py-2 bg-slate-800 text-white hover:bg-slate-700 border border-slate-700 rounded-lg text-sm font-semibold transition-colors flex items-center gap-2"
            >
              <Boxes className="w-4 h-4" /> View Asset Catalog
            </button>
          </div>
        </div>
      </div>

      {error && (
        <div className="p-4 bg-rose-50 border border-rose-200 rounded-xl text-rose-900 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-xs">
          <div className="flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
            <div>
              <h4 className="text-sm font-bold">Failed to load Dashboard data</h4>
              <p className="text-xs text-rose-700 mt-0.5">{error}</p>
            </div>
          </div>
          <button
            onClick={fetchStats}
            className="px-3 py-1.5 bg-rose-600 hover:bg-rose-700 text-white rounded-lg text-xs font-semibold shrink-0 transition-colors flex items-center gap-1.5 self-start sm:self-auto"
          >
            <RefreshCw className="w-3.5 h-3.5" /> Retry
          </button>
        </div>
      )}

      {/* KPI Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        {/* Available Assets */}
        <div id="kpi-available-assets" className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs flex items-start justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">Available Assets</p>
            <p className="text-2xl font-bold text-slate-900 mt-1">{loading ? '...' : stats?.availableAssets}</p>
            <p className="text-xs text-emerald-600 mt-1 font-medium flex items-center gap-1">
              <CheckCircle2 className="w-3.5 h-3.5" /> Ready to allocate
            </p>
          </div>
          <div className="p-2.5 rounded-xl bg-emerald-50 text-emerald-600">
            <CheckCircle2 className="w-5 h-5" />
          </div>
        </div>

        {/* Allocated Assets */}
        <div id="kpi-allocated-assets" className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs flex items-start justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">Allocated Assets</p>
            <p className="text-2xl font-bold text-slate-900 mt-1">{loading ? '...' : stats?.allocatedAssets}</p>
            <p className="text-xs text-slate-500 mt-1 font-medium flex items-center gap-1">
              <UserCheck className="w-3.5 h-3.5" /> Held by staff/depts
            </p>
          </div>
          <div className="p-2.5 rounded-xl bg-blue-50 text-blue-600">
            <UserCheck className="w-5 h-5" />
          </div>
        </div>

        {/* Maintenance */}
        <div id="kpi-maintenance" className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs flex items-start justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">Under Maintenance</p>
            <p className="text-2xl font-bold text-slate-900 mt-1">{loading ? '...' : stats?.underMaintenanceAssets}</p>
            <p className="text-xs text-amber-600 mt-1 font-medium flex items-center gap-1">
              <Wrench className="w-3.5 h-3.5" /> Unavailable for use
            </p>
          </div>
          <div className="p-2.5 rounded-xl bg-amber-50 text-amber-600">
            <Wrench className="w-5 h-5" />
          </div>
        </div>

        {/* Active Bookings */}
        <div id="kpi-active-bookings" className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs flex items-start justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">Active Bookings</p>
            <p className="text-2xl font-bold text-slate-900 mt-1">{loading ? '...' : stats?.activeBookings}</p>
            <p className="text-xs text-indigo-600 mt-1 font-medium flex items-center gap-1">
              <Calendar className="w-3.5 h-3.5" /> Rooms & vehicles
            </p>
          </div>
          <div className="p-2.5 rounded-xl bg-indigo-50 text-indigo-600">
            <Calendar className="w-5 h-5" />
          </div>
        </div>

        {/* Overdue Returns */}
        <div id="kpi-overdue-returns" className={`p-5 rounded-xl border shadow-xs flex items-start justify-between ${
          (stats?.overdueReturns || 0) > 0 ? 'bg-rose-50 border-rose-200 text-rose-900' : 'bg-white border-slate-200'
        }`}>
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">Overdue Returns</p>
            <p className={`text-2xl font-bold mt-1 ${(stats?.overdueReturns || 0) > 0 ? 'text-rose-700' : 'text-slate-900'}`}>
              {loading ? '...' : stats?.overdueReturns}
            </p>
            <p className={`text-xs mt-1 font-medium flex items-center gap-1 ${(stats?.overdueReturns || 0) > 0 ? 'text-rose-600' : 'text-slate-500'}`}>
              <AlertTriangle className="w-3.5 h-3.5" /> Action required
            </p>
          </div>
          <div className={`p-2.5 rounded-xl ${(stats?.overdueReturns || 0) > 0 ? 'bg-rose-100 text-rose-600' : 'bg-slate-100 text-slate-500'}`}>
            <AlertTriangle className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* OVERDUE RETURNS SECTION */}
      <div id="section-overdue-returns" className="bg-white rounded-xl border border-rose-200 p-6 shadow-xs">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <div className="p-2 rounded-lg bg-rose-100 text-rose-700">
              <Clock className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-slate-900">Overdue Asset Allocations</h2>
              <p className="text-xs text-slate-500">Assets past their expected return date require check-in</p>
            </div>
          </div>
          <span className="px-3 py-1 bg-rose-100 text-rose-800 text-xs font-bold rounded-full border border-rose-200">
            {overdueList.length} Overdue
          </span>
        </div>

        {overdueList.length === 0 ? (
          <div className="p-8 text-center bg-slate-50 rounded-lg border border-dashed border-slate-200">
            <CheckCircle2 className="w-8 h-8 text-emerald-500 mx-auto mb-2" />
            <p className="text-sm font-semibold text-slate-700">No overdue returns</p>
            <p className="text-xs text-slate-500 mt-1">All allocated assets are within expected return dates!</p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100 border rounded-lg overflow-hidden border-slate-200">
            {overdueList.map(asset => (
              <div key={asset.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-rose-50/30 hover:bg-rose-50/60 transition-colors">
                <div className="flex items-start gap-3">
                  <div className="px-2.5 py-1 rounded bg-slate-900 text-white font-mono text-xs font-bold mt-0.5">
                    {asset.assetTag}
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-slate-900">{asset.name}</h3>
                    <div className="flex flex-wrap items-center gap-3 text-xs text-slate-600 mt-1">
                      <span>Holder: <strong className="text-slate-800">{asset.currentHolderName || 'Unknown'}</strong></span>
                      <span>•</span>
                      <span>Dept: <strong className="text-slate-800">{asset.departmentName || 'General'}</strong></span>
                      <span>•</span>
                      <span className="text-rose-700 font-bold">Expected Return: {asset.expectedReturnDate}</span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  {hasRole(['admin', 'asset_manager']) && (
                    <button
                      id={`btn-overdue-return-${asset.id}`}
                      onClick={() => handleQuickReturn(asset.id)}
                      disabled={returningAssetId === asset.id}
                      className="px-3 py-1.5 bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold rounded-lg transition-colors flex items-center gap-1 shadow-xs disabled:opacity-50"
                    >
                      <RefreshCw className={`w-3.5 h-3.5 ${returningAssetId === asset.id ? 'animate-spin' : ''}`} />
                      Mark Returned
                    </button>
                  )}
                  <button
                    id={`btn-overdue-view-${asset.id}`}
                    onClick={() => setActiveTab('assets')}
                    className="px-3 py-1.5 bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 text-xs font-semibold rounded-lg transition-colors flex items-center gap-1"
                  >
                    View Details <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Feature Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Allocation Conflict Prevention */}
        <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-xs">
          <div className="flex items-center gap-3 mb-3">
            <div className="p-2 rounded-lg bg-blue-100 text-blue-700">
              <ArrowRightLeft className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900">Allocation Conflict Enforcement</h3>
              <p className="text-xs text-slate-500">Atomic validation prevents double allocation</p>
            </div>
          </div>
          <p className="text-xs text-slate-600 leading-relaxed">
            If an asset is already allocated, AssetFlow blocks duplicate allocation requests, identifies the current holder, 
            and routes the request through a <strong>Transfer Request Workflow</strong> for approval.
          </p>
          <div className="mt-4 pt-4 border-t border-slate-100 flex justify-between items-center text-xs">
            <span className="text-slate-500">Pending Transfers: <strong>{stats?.pendingTransfers || 0}</strong></span>
            <button
              onClick={() => setActiveTab('transfers')}
              className="text-blue-600 font-bold hover:underline flex items-center gap-1"
            >
              Manage Transfers <ArrowRight className="w-3 h-3" />
            </button>
          </div>
        </div>

        {/* Resource Booking */}
        <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-xs">
          <div className="flex items-center gap-3 mb-3">
            <div className="p-2 rounded-lg bg-indigo-100 text-indigo-700">
              <Calendar className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900">Overlap-Validated Resource Booking</h3>
              <p className="text-xs text-slate-500">Time-slot reservation engine</p>
            </div>
          </div>
          <p className="text-xs text-slate-600 leading-relaxed">
            Book meeting rooms, company vehicles, and lab equipment with mathematical overlap validation 
            (<code className="bg-slate-100 px-1 py-0.5 rounded text-[11px]">start &lt; end2 AND end &gt; start2</code>), 
            allowing seamless back-to-back bookings.
          </p>
          <div className="mt-4 pt-4 border-t border-slate-100 flex justify-between items-center text-xs">
            <span className="text-slate-500">Active Bookings: <strong>{stats?.activeBookings || 0}</strong></span>
            <button
              onClick={() => setActiveTab('bookings')}
              className="text-indigo-600 font-bold hover:underline flex items-center gap-1"
            >
              Open Booking Calendar <ArrowRight className="w-3 h-3" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
