import {
  ArrowRightLeft,
  CheckCircle2,
  Clock,
  RefreshCw,
  XCircle,
  AlertCircle
} from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';
import { TransferRequest } from '../types';
import { getFriendlyErrorMessage } from '../lib/errorUtils';

export const TransferRequestsView: React.FC = () => {
  const { currentUser, hasRole } = useAuth();
  const [transfers, setTransfers] = useState<TransferRequest[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [processingId, setProcessingId] = useState<string | null>(null);

  const fetchTransfers = async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await api.getTransfers();
      setTransfers(data);
    } catch (err: any) {
      console.error('Failed to load transfers:', err);
      setError(getFriendlyErrorMessage(err, 'Failed to fetch transfer requests from Firestore'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTransfers();
  }, []);

  const handleApprove = async (transferId: string) => {
    if (!currentUser) return;
    try {
      setProcessingId(transferId);
      await api.approveTransfer(transferId, currentUser.id, currentUser.name);
      fetchTransfers();
    } catch (err) {
      alert('Approval failed: ' + (err as Error).message);
    } finally {
      setProcessingId(null);
    }
  };

  const handleReject = async (transferId: string) => {
    if (!currentUser) return;
    try {
      setProcessingId(transferId);
      await api.rejectTransfer(transferId, currentUser.id, currentUser.name);
      fetchTransfers();
    } catch (err) {
      alert('Rejection failed: ' + (err as Error).message);
    } finally {
      setProcessingId(null);
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'requested':
        return <span className="px-2.5 py-1 text-xs font-semibold rounded-full bg-amber-100 text-amber-800 border border-amber-200 flex items-center gap-1"><Clock className="w-3 h-3" /> Pending Review</span>;
      case 'approved':
        return <span className="px-2.5 py-1 text-xs font-semibold rounded-full bg-emerald-100 text-emerald-800 border border-emerald-200 flex items-center gap-1"><CheckCircle2 className="w-3 h-3" /> Approved</span>;
      case 'rejected':
        return <span className="px-2.5 py-1 text-xs font-semibold rounded-full bg-rose-100 text-rose-800 border border-rose-200 flex items-center gap-1"><XCircle className="w-3 h-3" /> Rejected</span>;
      default:
        return null;
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight flex items-center gap-2">
            <ArrowRightLeft className="w-7 h-7 text-slate-800" /> Asset Transfer Workflow
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Resolve asset allocation conflicts by transferring assets between staff with Manager approval.
          </p>
        </div>
        <button onClick={fetchTransfers} className="p-2 hover:bg-slate-100 rounded-lg text-slate-600" title="Refresh">
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
        </button>
      </div>

      {error && (
        <div className="p-4 bg-rose-50 border border-rose-200 rounded-xl text-rose-900 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-xs">
          <div className="flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
            <div>
              <h4 className="text-sm font-bold">Failed to load Transfer Requests</h4>
              <p className="text-xs text-rose-700 mt-0.5">{error}</p>
            </div>
          </div>
          <button
            onClick={fetchTransfers}
            className="px-3 py-1.5 bg-rose-600 hover:bg-rose-700 text-white rounded-lg text-xs font-semibold shrink-0 transition-colors flex items-center gap-1.5 self-start sm:self-auto"
          >
            <RefreshCw className="w-3.5 h-3.5" /> Retry
          </button>
        </div>
      )}

      {loading ? (
        <div className="p-12 text-center bg-white rounded-xl border border-slate-200">
          <RefreshCw className="w-8 h-8 text-slate-400 animate-spin mx-auto mb-2" />
          <p className="text-sm font-medium text-slate-600">Loading transfer requests...</p>
        </div>
      ) : transfers.length === 0 ? (
        <div className="p-12 text-center bg-white rounded-xl border border-dashed border-slate-300">
          <ArrowRightLeft className="w-10 h-10 text-slate-400 mx-auto mb-2" />
          <p className="text-base font-semibold text-slate-800">No transfer requests found</p>
          <p className="text-xs text-slate-500 mt-1">When an employee requests an allocated asset, requests appear here.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {transfers.map(trf => (
            <div
              key={trf.id}
              className={`bg-white rounded-xl border p-5 shadow-xs transition-all ${
                trf.status === 'requested' ? 'border-amber-200 bg-amber-50/20' : 'border-slate-200'
              }`}
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="space-y-2">
                  <div className="flex items-center gap-2">
                    <span className="px-2.5 py-0.5 rounded bg-slate-900 text-white font-mono text-xs font-bold">{trf.assetTag}</span>
                    <h3 className="text-base font-bold text-slate-900">{trf.assetName}</h3>
                    {getStatusBadge(trf.status)}
                  </div>
                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-700 bg-slate-50 p-2.5 rounded-lg border border-slate-100">
                    <span>From: <strong className="text-slate-900">{trf.currentHolderName}</strong></span>
                    <ArrowRightLeft className="w-3.5 h-3.5 text-slate-400" />
                    <span>To: <strong className="text-slate-900">{trf.requestedByUserName}</strong></span>
                  </div>
                  {trf.reason && (
                    <p className="text-xs text-slate-600 italic bg-white p-2.5 rounded border border-slate-200">"{trf.reason}"</p>
                  )}
                  <p className="text-[11px] text-slate-400">
                    Requested on {new Date(trf.timestamp).toLocaleString()}
                    {trf.decisionByUserName && (<> • Processed by <strong>{trf.decisionByUserName}</strong></>)}
                  </p>
                </div>

                {trf.status === 'requested' && hasRole(['admin', 'asset_manager', 'dept_head']) && (
                  <div className="flex items-center gap-2 self-end sm:self-center">
                    <button
                      onClick={() => handleApprove(trf.id)}
                      disabled={processingId === trf.id}
                      className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-lg flex items-center gap-1.5 shadow-xs disabled:opacity-50"
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      {processingId === trf.id ? 'Processing...' : 'Approve & Reallocate'}
                    </button>
                    <button
                      onClick={() => handleReject(trf.id)}
                      disabled={processingId === trf.id}
                      className="px-3 py-2 bg-white border border-rose-200 text-rose-700 hover:bg-rose-50 text-xs font-bold rounded-lg flex items-center gap-1.5 disabled:opacity-50"
                    >
                      <XCircle className="w-4 h-4" /> Reject
                    </button>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
