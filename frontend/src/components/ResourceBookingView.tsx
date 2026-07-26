import {
  AlertTriangle,
  CalendarCheck,
  CheckCircle2,
  Clock,
  Plus,
  RefreshCw,
  ShieldAlert,
  User,
  X,
  XCircle
} from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';
import { Booking, Resource, ResourceType } from '../types';

interface ResourceBookingViewProps {
  isBookModalOpen: boolean;
  setIsBookModalOpen: (open: boolean) => void;
}

export const ResourceBookingView: React.FC<ResourceBookingViewProps> = ({
  isBookModalOpen,
  setIsBookModalOpen
}) => {
  const { currentUser, hasRole } = useAuth();

  const [resources, setResources] = useState<Resource[]>([]);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [selectedResourceType, setSelectedResourceType] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(true);

  // Form State
  const [selectedResourceId, setSelectedResourceId] = useState<string>('');
  const [bookingDate, setBookingDate] = useState<string>(new Date().toISOString().split('T')[0]);
  const [startTimeStr, setStartTimeStr] = useState<string>('09:00');
  const [endTimeStr, setEndTimeStr] = useState<string>('10:30');
  const [purpose, setPurpose] = useState<string>('');
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [overlapError, setOverlapError] = useState<{ message: string; conflictingBooking?: Booking } | null>(null);

  // New Resource Modal
  const [isNewResourceOpen, setIsNewResourceOpen] = useState(false);
  const [resName, setResName] = useState('');
  const [resType, setResType] = useState<ResourceType>('room');
  const [resLocation, setResLocation] = useState('Building A, Floor 1');
  const [resCapacity, setResCapacity] = useState('10');

  const fetchData = async () => {
    try {
      setLoading(true);
      const [resList, bkList] = await Promise.all([
        api.getResources(),
        api.getBookings()
      ]);
      setResources(resList);
      setBookings(bkList);
      if (resList.length > 0 && !selectedResourceId) {
        setSelectedResourceId(resList[0].id);
      }
    } catch (err) {
      console.error('Failed to load bookings data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleBookingSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser) return;
    setOverlapError(null);

    const startIso = `${bookingDate}T${startTimeStr}:00`;
    const endIso = `${bookingDate}T${endTimeStr}:00`;

    try {
      setSubmitting(true);
      await api.createBooking({
        resourceId: selectedResourceId,
        bookedByUserId: currentUser.id,
        bookedByUserName: currentUser.name,
        startTime: startIso,
        endTime: endIso,
        purpose
      });

      setIsBookModalOpen(false);
      setPurpose('');
      fetchData();
    } catch (err: any) {
      if (err.data && err.data.overlap) {
        setOverlapError({
          message: err.data.message || err.message,
          conflictingBooking: err.data.conflictingBooking
        });
      } else {
        alert('Booking Error: ' + err.message);
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleCancelBooking = async (bookingId: string) => {
    if (!confirm('Are you sure you want to cancel this booking slot?')) return;
    try {
      await api.cancelBooking(bookingId);
      fetchData();
    } catch (err) {
      alert('Cancel failed: ' + (err as Error).message);
    }
  };

  const handleCreateResource = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setSubmitting(true);
      await api.createResource({
        name: resName,
        type: resType,
        location: resLocation,
        capacity: Number(resCapacity)
      });
      setIsNewResourceOpen(false);
      setResName('');
      fetchData();
    } catch (err) {
      alert('Failed to create resource: ' + (err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  const filteredResources = selectedResourceType
    ? resources.filter(r => r.type === selectedResourceType)
    : resources;

  const getResourceTypeBadge = (type: ResourceType) => {
    switch (type) {
      case 'room':
        return <span className="px-2 py-0.5 rounded bg-indigo-100 text-indigo-800 text-[11px] font-bold">Meeting Room</span>;
      case 'vehicle':
        return <span className="px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 text-[11px] font-bold">Fleet Vehicle</span>;
      case 'equipment':
        return <span className="px-2 py-0.5 rounded bg-amber-100 text-amber-800 text-[11px] font-bold">Lab Equipment</span>;
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight flex items-center gap-2">
            <CalendarCheck className="w-7 h-7 text-slate-800" /> Shared Resource Booking
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Reserve meeting rooms, vehicles, and equipment with mathematical overlap validation.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {hasRole(['admin', 'asset_manager']) && (
            <button
              id="btn-add-resource-modal"
              onClick={() => setIsNewResourceOpen(true)}
              className="px-3.5 py-2 bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 text-xs font-bold rounded-xl transition-colors flex items-center gap-1.5"
            >
              <Plus className="w-4 h-4" /> Add Resource
            </button>
          )}

          <button
            id="btn-open-book-modal"
            onClick={() => {
              setOverlapError(null);
              setIsBookModalOpen(true);
            }}
            className="px-4 py-2 bg-indigo-600 text-white text-xs font-bold rounded-xl hover:bg-indigo-700 transition-colors flex items-center gap-2 shadow-xs"
          >
            <CalendarCheck className="w-4 h-4" /> Book Time Slot
          </button>
        </div>
      </div>

      {/* Resource Type Filter Tabs */}
      <div className="flex items-center gap-2 border-b border-slate-200 pb-2 text-xs font-semibold">
        <button
          onClick={() => setSelectedResourceType('')}
          className={`px-3 py-1.5 rounded-lg transition-colors ${
            selectedResourceType === '' ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          All Resources ({resources.length})
        </button>
        <button
          onClick={() => setSelectedResourceType('room')}
          className={`px-3 py-1.5 rounded-lg transition-colors ${
            selectedResourceType === 'room' ? 'bg-indigo-600 text-white' : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          Meeting Rooms
        </button>
        <button
          onClick={() => setSelectedResourceType('vehicle')}
          className={`px-3 py-1.5 rounded-lg transition-colors ${
            selectedResourceType === 'vehicle' ? 'bg-emerald-600 text-white' : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          Fleet Vehicles
        </button>
        <button
          onClick={() => setSelectedResourceType('equipment')}
          className={`px-3 py-1.5 rounded-lg transition-colors ${
            selectedResourceType === 'equipment' ? 'bg-amber-600 text-white' : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          Lab Equipment
        </button>
      </div>

      {/* Grid of Shared Resources & Bookings Timeline */}
      {loading ? (
        <div className="p-12 text-center bg-white rounded-xl border border-slate-200">
          <RefreshCw className="w-8 h-8 text-slate-400 animate-spin mx-auto mb-2" />
          <p className="text-sm font-medium text-slate-600">Loading resources and schedules...</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left Column: Resources List */}
          <div className="space-y-3">
            <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wider">Bookable Inventory</h2>
            {filteredResources.map(res => {
              const resBookings = bookings.filter(b => b.resourceId === res.id && b.status !== 'cancelled');
              return (
                <div
                  key={res.id}
                  onClick={() => setSelectedResourceId(res.id)}
                  className={`p-4 rounded-xl border cursor-pointer transition-all ${
                    selectedResourceId === res.id
                      ? 'border-indigo-600 bg-indigo-50/40 ring-2 ring-indigo-600/20 shadow-xs'
                      : 'border-slate-200 bg-white hover:border-slate-300'
                  }`}
                >
                  <div className="flex items-start justify-between">
                    <div>
                      <h3 className="text-sm font-bold text-slate-900">{res.name}</h3>
                      <p className="text-xs text-slate-500 mt-0.5">{res.location} {res.capacity ? `• Cap: ${res.capacity}` : ''}</p>
                    </div>
                    {getResourceTypeBadge(res.type)}
                  </div>

                  <div className="mt-3 pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-600">
                    <span className="flex items-center gap-1 font-medium">
                      <Clock className="w-3.5 h-3.5 text-slate-400" /> {resBookings.length} Active Bookings
                    </span>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedResourceId(res.id);
                        setOverlapError(null);
                        setIsBookModalOpen(true);
                      }}
                      className="text-indigo-600 font-bold hover:underline"
                    >
                      Book This
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Right Column: Schedule Timeline for Selected Resource */}
          <div className="lg:col-span-2 space-y-4">
            <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <div>
                  <h2 className="text-base font-bold text-slate-900">
                    Schedule Calendar: {resources.find(r => r.id === selectedResourceId)?.name || 'Select Resource'}
                  </h2>
                  <p className="text-xs text-slate-500">Confirmed non-overlapping reservations</p>
                </div>

                <button
                  id="btn-book-slot-selected"
                  onClick={() => {
                    setOverlapError(null);
                    setIsBookModalOpen(true);
                  }}
                  className="px-3.5 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-lg transition-colors flex items-center gap-1"
                >
                  <Plus className="w-3.5 h-3.5" /> New Reservation
                </button>
              </div>

              {/* Booking List */}
              <div className="mt-4 space-y-3">
                {bookings.filter(b => b.resourceId === selectedResourceId).length === 0 ? (
                  <div className="p-8 text-center bg-slate-50 rounded-xl border border-dashed border-slate-200">
                    <CalendarCheck className="w-8 h-8 text-slate-400 mx-auto mb-2" />
                    <p className="text-sm font-semibold text-slate-700">No bookings for this resource</p>
                    <p className="text-xs text-slate-500 mt-1">Select a date and time slot to create the first reservation.</p>
                  </div>
                ) : (
                  bookings
                    .filter(b => b.resourceId === selectedResourceId)
                    .map(b => {
                      const start = new Date(b.startTime);
                      const end = new Date(b.endTime);
                      const isCancelled = b.status === 'cancelled';

                      return (
                        <div
                          key={b.id}
                          className={`p-4 rounded-xl border transition-all ${
                            isCancelled
                              ? 'bg-slate-50 border-slate-200 opacity-60'
                              : 'bg-white border-indigo-100 hover:border-indigo-300 shadow-xs'
                          }`}
                        >
                          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                            <div>
                              <div className="flex items-center gap-2">
                                <span className="px-2 py-0.5 rounded bg-indigo-100 text-indigo-900 font-mono text-xs font-bold">
                                  {start.toLocaleDateString()}
                                </span>
                                <span className="text-xs font-bold text-slate-900">
                                  {start.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} – {end.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                </span>
                                {isCancelled && (
                                  <span className="px-2 py-0.5 rounded bg-rose-100 text-rose-800 text-[10px] font-bold">
                                    Cancelled
                                  </span>
                                )}
                              </div>

                              <p className="text-xs font-bold text-slate-800 mt-2">{b.purpose}</p>
                              <p className="text-[11px] text-slate-500 flex items-center gap-1 mt-0.5">
                                <User className="w-3 h-3" /> Booked by <strong>{b.bookedByUserName}</strong>
                              </p>
                            </div>

                            {!isCancelled && (currentUser?.id === b.bookedByUserId || hasRole(['admin', 'asset_manager'])) && (
                              <button
                                id={`btn-cancel-booking-${b.id}`}
                                onClick={() => handleCancelBooking(b.id)}
                                className="px-2.5 py-1 text-xs text-rose-600 hover:bg-rose-50 border border-rose-200 rounded-lg font-semibold transition-colors flex items-center gap-1 self-start sm:self-center"
                              >
                                <XCircle className="w-3.5 h-3.5" /> Cancel
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* --- MODAL 1: BOOK TIME SLOT (STRICT OVERLAP VALIDATION) --- */}
      {isBookModalOpen && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-fade-in">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                  <CalendarCheck className="w-5 h-5 text-indigo-600" /> Book Shared Resource
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">Overlap validation checks time conflicts in real time</p>
              </div>
              <button onClick={() => setIsBookModalOpen(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* OVERLAP CONFLICT ERROR ALERT */}
            {overlapError && (
              <div className="p-4 bg-rose-50 border border-rose-200 rounded-xl space-y-2">
                <div className="flex items-start gap-2.5">
                  <ShieldAlert className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
                  <div>
                    <h3 className="text-xs font-bold text-rose-900 uppercase tracking-wider">Booking Rejected (Overlap Conflict)</h3>
                    <p className="text-xs text-rose-700 mt-1">{overlapError.message}</p>
                  </div>
                </div>
              </div>
            )}

            <form onSubmit={handleBookingSubmit} className="space-y-4 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Select Resource *</label>
                <select
                  id="book-select-resource"
                  required
                  value={selectedResourceId}
                  onChange={e => {
                    setSelectedResourceId(e.target.value);
                    setOverlapError(null);
                  }}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm"
                >
                  {resources.map(r => (
                    <option key={r.id} value={r.id}>{r.name} ({r.type.toUpperCase()}) — {r.location}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Booking Date *</label>
                <input
                  id="book-input-date"
                  type="date"
                  required
                  value={bookingDate}
                  onChange={e => {
                    setBookingDate(e.target.value);
                    setOverlapError(null);
                  }}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Start Time *</label>
                  <input
                    id="book-input-start-time"
                    type="time"
                    required
                    value={startTimeStr}
                    onChange={e => {
                      setStartTimeStr(e.target.value);
                      setOverlapError(null);
                    }}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">End Time *</label>
                  <input
                    id="book-input-end-time"
                    type="time"
                    required
                    value={endTimeStr}
                    onChange={e => {
                      setEndTimeStr(e.target.value);
                      setOverlapError(null);
                    }}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Purpose / Meeting Title *</label>
                <input
                  id="book-input-purpose"
                  type="text"
                  required
                  placeholder="e.g. Sprint Planning Session, Client Onsite..."
                  value={purpose}
                  onChange={e => setPurpose(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm"
                />
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsBookModalOpen(false)}
                  className="px-4 py-2 text-slate-600 hover:bg-slate-100 rounded-lg font-semibold"
                >
                  Cancel
                </button>
                <button
                  id="btn-submit-booking"
                  type="submit"
                  disabled={submitting}
                  className="px-5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg font-semibold shadow-xs"
                >
                  {submitting ? 'Checking Overlap...' : 'Reserve Time Slot'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* --- MODAL 2: ADD NEW SHARED RESOURCE --- */}
      {isNewResourceOpen && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-fade-in">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h2 className="text-lg font-bold text-slate-900">Add New Bookable Resource</h2>
              <button onClick={() => setIsNewResourceOpen(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateResource} className="space-y-4 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Resource Name *</label>
                <input
                  id="res-input-name"
                  type="text"
                  required
                  placeholder="e.g. Conference Room B3, EV Van 2..."
                  value={resName}
                  onChange={e => setResName(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Type *</label>
                  <select
                    id="res-select-type"
                    value={resType}
                    onChange={e => setResType(e.target.value as ResourceType)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm"
                  >
                    <option value="room">Meeting Room</option>
                    <option value="vehicle">Fleet Vehicle</option>
                    <option value="equipment">Lab Equipment</option>
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">Capacity</label>
                  <input
                    id="res-input-capacity"
                    type="number"
                    value={resCapacity}
                    onChange={e => setResCapacity(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Location / Garage Bay</label>
                <input
                  id="res-input-location"
                  type="text"
                  value={resLocation}
                  onChange={e => setResLocation(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm"
                />
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsNewResourceOpen(false)}
                  className="px-4 py-2 text-slate-600 hover:bg-slate-100 rounded-lg font-semibold"
                >
                  Cancel
                </button>
                <button
                  id="btn-submit-new-resource"
                  type="submit"
                  disabled={submitting}
                  className="px-5 py-2 bg-slate-900 text-white rounded-lg font-semibold hover:bg-slate-800 shadow-xs"
                >
                  Save Resource
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
