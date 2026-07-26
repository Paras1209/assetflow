import { useState, useEffect } from 'react';
import { AssetDirectoryView } from './components/AssetDirectoryView';
import { AuthModal } from './components/AuthModal';
import { DashboardView } from './components/DashboardView';
import { Navbar } from './components/Navbar';
import { OrgSetupView } from './components/OrgSetupView';
import { ResourceBookingView } from './components/ResourceBookingView';
import { TransferRequestsView } from './components/TransferRequestsView';
import { AuthProvider, useAuth } from './context/AuthContext';

function MainApp() {
  const { currentUser, loading } = useAuth();
  const [activeTab, setActiveTab] = useState<string>('dashboard');

  // Modal States
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [isRegisterModalOpen, setIsRegisterModalOpen] = useState(false);
  const [isBookResourceModalOpen, setIsBookResourceModalOpen] = useState(false);

  // Open auth modal if not logged in (after initial load)
  useEffect(() => {
    if (!loading && !currentUser) {
      setIsAuthModalOpen(true);
    }
  }, [loading, currentUser]);

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="text-center space-y-3">
          <div className="w-12 h-12 bg-slate-900 text-white font-extrabold text-2xl rounded-2xl flex items-center justify-center mx-auto animate-bounce shadow-md">
            AF
          </div>
          <p className="text-sm font-semibold text-slate-700">Initializing AssetFlow Platform...</p>
          <p className="text-xs text-slate-500">Connecting to Firebase...</p>
        </div>
      </div>
    );
  }

  // Show landing/login prompt if not authenticated
  if (!currentUser) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col">
        {/* Simple header */}
        <header className="bg-white border-b border-slate-200 py-4">
          <div className="max-w-7xl mx-auto px-4 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-slate-900 text-white flex items-center justify-center font-bold text-xl shadow-md">
                AF
              </div>
              <div>
                <span className="text-xl font-extrabold text-slate-900">AssetFlow</span>
                <p className="text-xs text-slate-500">Enterprise Asset Management</p>
              </div>
            </div>
            <button
              onClick={() => setIsAuthModalOpen(true)}
              className="px-4 py-2 bg-slate-900 text-white rounded-lg text-sm font-medium hover:bg-slate-800"
            >
              Sign In / Sign Up
            </button>
          </div>
        </header>

        {/* Landing content */}
        <main className="flex-1 flex items-center justify-center p-8">
          <div className="max-w-2xl text-center">
            <h1 className="text-4xl font-bold text-slate-900 mb-4">
              Enterprise Asset & Resource Management
            </h1>
            <p className="text-lg text-slate-600 mb-8">
              Track physical assets, manage allocations with conflict prevention, 
              and book shared resources with overlap validation.
            </p>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-8">
              <div className="p-4 bg-white rounded-xl border border-slate-200 text-left">
                <h3 className="font-bold text-slate-900 mb-2">🔐 Role-Based Access</h3>
                <p className="text-sm text-slate-600">
                  4 permission tiers: Admin, Asset Manager, Department Head, Employee
                </p>
              </div>
              <div className="p-4 bg-white rounded-xl border border-slate-200 text-left">
                <h3 className="font-bold text-slate-900 mb-2">🚫 Conflict Prevention</h3>
                <p className="text-sm text-slate-600">
                  Prevents double-allocation with transfer request workflow
                </p>
              </div>
              <div className="p-4 bg-white rounded-xl border border-slate-200 text-left">
                <h3 className="font-bold text-slate-900 mb-2">📅 Resource Booking</h3>
                <p className="text-sm text-slate-600">
                  Time-slot reservations with overlap validation
                </p>
              </div>
              <div className="p-4 bg-white rounded-xl border border-slate-200 text-left">
                <h3 className="font-bold text-slate-900 mb-2">📊 Live Dashboard</h3>
                <p className="text-sm text-slate-600">
                  Real-time KPIs, overdue tracking, and quick actions
                </p>
              </div>
            </div>

            <button
              onClick={() => setIsAuthModalOpen(true)}
              className="px-6 py-3 bg-slate-900 text-white rounded-xl text-base font-semibold hover:bg-slate-800 shadow-lg"
            >
              Get Started →
            </button>
          </div>
        </main>

        {/* Auth Modal */}
        <AuthModal
          isOpen={isAuthModalOpen}
          onClose={() => setIsAuthModalOpen(false)}
        />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50/80 text-slate-900 flex flex-col font-sans antialiased selection:bg-slate-900 selection:text-white">
      {/* Header Navbar */}
      <Navbar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        onOpenAuthModal={() => setIsAuthModalOpen(true)}
      />

      {/* Main Content Viewport */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {activeTab === 'dashboard' && (
          <DashboardView
            setActiveTab={setActiveTab}
            onOpenRegisterModal={() => {
              setActiveTab('assets');
              setIsRegisterModalOpen(true);
            }}
            onOpenBookResourceModal={() => {
              setActiveTab('bookings');
              setIsBookResourceModalOpen(true);
            }}
          />
        )}

        {activeTab === 'assets' && (
          <AssetDirectoryView
            isRegisterModalOpen={isRegisterModalOpen}
            setIsRegisterModalOpen={setIsRegisterModalOpen}
            onTransferRequested={() => setActiveTab('transfers')}
          />
        )}

        {activeTab === 'transfers' && <TransferRequestsView />}

        {activeTab === 'bookings' && (
          <ResourceBookingView
            isBookModalOpen={isBookResourceModalOpen}
            setIsBookModalOpen={setIsBookResourceModalOpen}
          />
        )}

        {activeTab === 'org_setup' && currentUser?.role === 'admin' && <OrgSetupView />}
      </main>

      {/* Footer */}
      <footer className="border-t border-slate-200 bg-white py-6 mt-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
          <div className="flex items-center gap-2">
            <span className="font-bold text-slate-900">AssetFlow ERP</span>
            <span>•</span>
            <span>Enterprise Asset & Shared Resource Management System</span>
          </div>

          <div className="flex items-center gap-3">
            <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 font-mono text-[10px] font-semibold border border-slate-200">
              React 19 + TypeScript
            </span>
            <span className="px-2 py-0.5 rounded bg-orange-100 text-orange-700 font-mono text-[10px] font-semibold border border-orange-200">
              Firebase
            </span>
            <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 font-mono text-[10px] font-semibold border border-slate-200">
              Tailwind CSS
            </span>
          </div>
        </div>
      </footer>

      {/* Auth Modal */}
      <AuthModal
        isOpen={isAuthModalOpen}
        onClose={() => setIsAuthModalOpen(false)}
      />
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <MainApp />
    </AuthProvider>
  );
}
