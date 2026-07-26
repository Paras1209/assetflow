import {
  Boxes,
  Building2,
  CalendarCheck,
  ChevronDown,
  LayoutDashboard,
  LogOut,
  RefreshCw,
  ShieldCheck,
  UserCheck,
  UserPlus,
  Users
} from 'lucide-react';
import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { Role } from '../types';

interface NavbarProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
  onOpenAuthModal: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({ activeTab, setActiveTab, onOpenAuthModal }) => {
  const { currentUser, logout, loading } = useAuth();
  const [showUserMenu, setShowUserMenu] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  const getRoleBadge = (role?: Role) => {
    switch (role) {
      case 'admin':
        return (
          <span id="role-badge-admin" className="px-2.5 py-1 text-xs font-semibold rounded-full bg-purple-100 text-purple-800 border border-purple-200 flex items-center gap-1">
            <ShieldCheck className="w-3.5 h-3.5" /> Admin
          </span>
        );
      case 'asset_manager':
        return (
          <span id="role-badge-am" className="px-2.5 py-1 text-xs font-semibold rounded-full bg-blue-100 text-blue-800 border border-blue-200 flex items-center gap-1">
            <Boxes className="w-3.5 h-3.5" /> Asset Manager
          </span>
        );
      case 'dept_head':
        return (
          <span id="role-badge-dh" className="px-2.5 py-1 text-xs font-semibold rounded-full bg-emerald-100 text-emerald-800 border border-emerald-200 flex items-center gap-1">
            <Building2 className="w-3.5 h-3.5" /> Dept Head
          </span>
        );
      default:
        return (
          <span id="role-badge-emp" className="px-2.5 py-1 text-xs font-semibold rounded-full bg-slate-100 text-slate-700 border border-slate-200 flex items-center gap-1">
            <UserCheck className="w-3.5 h-3.5" /> Employee
          </span>
        );
    }
  };

  const navItems = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'assets', label: 'Asset Directory', icon: Boxes },
    { id: 'transfers', label: 'Transfers', icon: RefreshCw },
    { id: 'bookings', label: 'Resource Bookings', icon: CalendarCheck },
    ...(currentUser?.role === 'admin'
      ? [{ id: 'org_setup', label: 'Org Setup', icon: Users }]
      : [])
  ];

  const handleLogout = async () => {
    setLoggingOut(true);
    try {
      await logout();
      setShowUserMenu(false);
      onOpenAuthModal();
    } catch (error) {
      console.error('Logout failed:', error);
    } finally {
      setLoggingOut(false);
    }
  };

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur border-b border-slate-200 shadow-xs">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          
          {/* Logo & Brand */}
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-slate-900 text-white flex items-center justify-center font-bold text-xl shadow-md tracking-tight">
              AF
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xl font-extrabold tracking-tight text-slate-900">AssetFlow</span>
                <span className="text-[10px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 border border-slate-200">ERP</span>
              </div>
              <p className="text-xs text-slate-500 hidden sm:block">Asset & Resource Management Platform</p>
            </div>
          </div>

          {/* Nav Items */}
          {currentUser && (
            <nav className="hidden md:flex items-center space-x-1">
              {navItems.map(item => {
                const Icon = item.icon;
                const isActive = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    id={`nav-tab-${item.id}`}
                    onClick={() => setActiveTab(item.id)}
                    className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-sm font-medium transition-colors ${
                      isActive
                        ? 'bg-slate-900 text-white shadow-xs'
                        : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                    {item.label}
                  </button>
                );
              })}
            </nav>
          )}

          {/* User Profile */}
          <div className="flex items-center gap-3">
            {loading ? (
              <div className="flex items-center gap-2 px-3 py-1.5 text-slate-500">
                <RefreshCw className="w-4 h-4 animate-spin" />
                <span className="text-xs">Loading...</span>
              </div>
            ) : currentUser ? (
              <div className="relative">
                <button
                  id="btn-user-menu"
                  onClick={() => setShowUserMenu(!showUserMenu)}
                  className="flex items-center gap-2.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 transition-colors text-left"
                >
                  <div className="flex flex-col text-right hidden sm:block">
                    <span className="text-xs font-bold text-slate-900 leading-tight">{currentUser.name}</span>
                    <span className="text-[11px] text-slate-500">{currentUser.departmentName || 'General'}</span>
                  </div>
                  {getRoleBadge(currentUser.role)}
                  <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
                </button>

                {/* User Menu Dropdown */}
                {showUserMenu && (
                  <div
                    id="user-menu-dropdown"
                    className="absolute right-0 mt-2 w-64 bg-white rounded-xl shadow-xl border border-slate-200 py-2 z-50 text-sm"
                  >
                    <div className="px-3 py-2 border-b border-slate-100">
                      <p className="text-xs font-bold text-slate-900">{currentUser.name}</p>
                      <p className="text-[11px] text-slate-500">{currentUser.email}</p>
                      <div className="mt-2">
                        {getRoleBadge(currentUser.role)}
                      </div>
                    </div>

                    <div className="px-3 py-2 border-b border-slate-100">
                      <p className="text-[11px] text-slate-500">
                        <span className="font-semibold">Department:</span> {currentUser.departmentName || 'General'}
                      </p>
                    </div>
                    
                    <div className="pt-1 px-1">
                      <button
                        id="btn-logout"
                        onClick={handleLogout}
                        disabled={loggingOut}
                        className="w-full text-left px-3 py-1.5 text-xs text-rose-600 hover:bg-rose-50 rounded-lg flex items-center gap-2 font-medium disabled:opacity-50"
                      >
                        <LogOut className="w-3.5 h-3.5" />
                        {loggingOut ? 'Signing out...' : 'Sign Out'}
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <button
                id="btn-signin-modal"
                onClick={onOpenAuthModal}
                className="flex items-center gap-2 px-4 py-2 bg-slate-900 text-white rounded-lg text-sm font-medium hover:bg-slate-800 shadow-xs"
              >
                <UserPlus className="w-4 h-4" /> Sign In / Sign Up
              </button>
            )}
          </div>
        </div>

        {/* Mobile Navigation bar */}
        {currentUser && (
          <div className="flex md:hidden items-center justify-around border-t border-slate-100 py-2">
            {navItems.map(item => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setActiveTab(item.id)}
                  className={`flex flex-col items-center gap-0.5 px-2 py-1 text-[11px] font-medium ${
                    isActive ? 'text-slate-900 font-bold' : 'text-slate-500'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  {item.label}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Click outside to close menu */}
      {showUserMenu && (
        <div 
          className="fixed inset-0 z-30" 
          onClick={() => setShowUserMenu(false)}
        />
      )}
    </header>
  );
};
