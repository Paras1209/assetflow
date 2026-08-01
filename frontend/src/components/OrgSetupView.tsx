import {
  Boxes,
  Building2,
  Plus,
  RefreshCw,
  ShieldCheck,
  UserCheck,
  Users,
  X,
  AlertCircle
} from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';
import { AssetCategory, Department, Role, User } from '../types';
import { getFriendlyErrorMessage } from '../lib/errorUtils';

export const OrgSetupView: React.FC = () => {
  const { refreshCurrentUser } = useAuth();
  const [activeTab, setActiveTab] = useState<'depts' | 'categories' | 'directory'>('depts');

  const [departments, setDepartments] = useState<Department[]>([]);
  const [categories, setCategories] = useState<AssetCategory[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  // New Dept Form
  const [isNewDeptOpen, setIsNewDeptOpen] = useState(false);
  const [deptName, setDeptName] = useState('');
  const [deptHeadId, setDeptHeadId] = useState('');
  const [deptSubmitting, setDeptSubmitting] = useState(false);

  // New Category Form
  const [isNewCatOpen, setIsNewCatOpen] = useState(false);
  const [catName, setCatName] = useState('');
  const [catCode, setCatCode] = useState('');
  const [catFields, setCatFields] = useState('');
  const [catSubmitting, setCatSubmitting] = useState(false);

  // Role Promotion State
  const [promotingUserId, setPromotingUserId] = useState<string | null>(null);
  const [selectedNewRole, setSelectedNewRole] = useState<Role>('asset_manager');
  const [promoteSubmitting, setPromoteSubmitting] = useState(false);

  const loadData = async () => {
    try {
      setLoading(true);
      setError(null);
      const [deptList, catList, usrList] = await Promise.all([
        api.getDepartments(),
        api.getCategories(),
        api.getUsers()
      ]);
      setDepartments(deptList);
      setCategories(catList);
      setUsers(usrList);
    } catch (err: any) {
      console.error('Failed to load organization data:', err);
      setError(getFriendlyErrorMessage(err, 'Failed to load organization data from Firestore'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleCreateDept = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setDeptSubmitting(true);
      await api.createDepartment({
        name: deptName,
        headUserId: deptHeadId || undefined
      });
      setIsNewDeptOpen(false);
      setDeptName('');
      setDeptHeadId('');
      loadData();
    } catch (err) {
      alert('Failed to create department: ' + (err as Error).message);
    } finally {
      setDeptSubmitting(false);
    }
  };

  const handleCreateCat = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setCatSubmitting(true);
      await api.createCategory({
        name: catName,
        code: catCode,
        customFields: catFields ? catFields.split(',').map(s => s.trim()) : []
      });
      setIsNewCatOpen(false);
      setCatName('');
      setCatCode('');
      setCatFields('');
      loadData();
    } catch (err) {
      alert('Failed to create category: ' + (err as Error).message);
    } finally {
      setCatSubmitting(false);
    }
  };

  const handlePromoteUser = async (userId: string) => {
    try {
      setPromoteSubmitting(true);
      const user = users.find(u => u.id === userId);
      await api.promoteUser(userId, selectedNewRole, user?.departmentId || undefined);
      setPromotingUserId(null);
      await loadData();
      await refreshCurrentUser();
    } catch (err) {
      alert('Role promotion failed: ' + (err as Error).message);
    } finally {
      setPromoteSubmitting(false);
    }
  };

  const getRoleBadge = (role: Role) => {
    switch (role) {
      case 'admin':
        return <span className="px-2 py-0.5 rounded bg-purple-100 text-purple-800 text-[10px] font-bold">ADMIN</span>;
      case 'asset_manager':
        return <span className="px-2 py-0.5 rounded bg-blue-100 text-blue-800 text-[10px] font-bold">ASSET MANAGER</span>;
      case 'dept_head':
        return <span className="px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 text-[10px] font-bold">DEPT HEAD</span>;
      default:
        return <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 text-[10px] font-bold">EMPLOYEE</span>;
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-slate-900 tracking-tight flex items-center gap-2">
          <ShieldCheck className="w-7 h-7 text-purple-700" /> Organization Master Setup
        </h1>
        <p className="text-xs text-slate-500 mt-0.5">
          Admin portal to manage departments, asset categories, and assign roles from the employee directory.
        </p>
      </div>

      {error && (
        <div className="p-4 bg-rose-50 border border-rose-200 rounded-xl text-rose-900 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-xs">
          <div className="flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
            <div>
              <h4 className="text-sm font-bold">Failed to load Organization data</h4>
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

      {/* Tabs */}
      <div className="flex border-b border-slate-200">
        <button
          id="tab-depts"
          onClick={() => setActiveTab('depts')}
          className={`px-4 py-2.5 font-bold text-xs flex items-center gap-2 border-b-2 transition-colors ${
            activeTab === 'depts'
              ? 'border-purple-600 text-purple-700 bg-purple-50/30'
              : 'border-transparent text-slate-600 hover:text-slate-900'
          }`}
        >
          <Building2 className="w-4 h-4" /> Departments
        </button>

        <button
          id="tab-categories"
          onClick={() => setActiveTab('categories')}
          className={`px-4 py-2.5 font-bold text-xs flex items-center gap-2 border-b-2 transition-colors ${
            activeTab === 'categories'
              ? 'border-purple-600 text-purple-700 bg-purple-50/30'
              : 'border-transparent text-slate-600 hover:text-slate-900'
          }`}
        >
          <Boxes className="w-4 h-4" /> Asset Categories
        </button>

        <button
          id="tab-directory"
          onClick={() => setActiveTab('directory')}
          className={`px-4 py-2.5 font-bold text-xs flex items-center gap-2 border-b-2 transition-colors ${
            activeTab === 'directory'
              ? 'border-purple-600 text-purple-700 bg-purple-50/30'
              : 'border-transparent text-slate-600 hover:text-slate-900'
          }`}
        >
          <Users className="w-4 h-4" /> Employee Directory & Role Promotion
        </button>
      </div>

      {loading ? (
        <div className="p-12 text-center bg-white rounded-xl border border-slate-200">
          <RefreshCw className="w-8 h-8 text-slate-400 animate-spin mx-auto mb-2" />
          <p className="text-sm font-medium text-slate-600">Loading master data...</p>
        </div>
      ) : (
        <>
          {/* TAB A: DEPARTMENTS */}
          {activeTab === 'depts' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wider">Active Departments</h2>
                <button
                  id="btn-add-dept"
                  onClick={() => setIsNewDeptOpen(true)}
                  className="px-3.5 py-2 bg-purple-700 hover:bg-purple-800 text-white text-xs font-bold rounded-lg transition-colors flex items-center gap-1.5"
                >
                  <Plus className="w-4 h-4" /> Create Department
                </button>
              </div>

              <div className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-xs">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold uppercase">
                      <th className="py-3 px-4">Department Name</th>
                      <th className="py-3 px-4">Department Head</th>
                      <th className="py-3 px-4">Status</th>
                      <th className="py-3 px-4">Created Date</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {departments.length === 0 ? (
                      <tr>
                        <td colSpan={4} className="py-8 text-center text-slate-500">
                          No departments created yet. Click "Create Department" to add one.
                        </td>
                      </tr>
                    ) : (
                      departments.map(d => (
                        <tr key={d.id} className="hover:bg-slate-50">
                          <td className="py-3 px-4 font-bold text-slate-900">{d.name}</td>
                          <td className="py-3 px-4 text-slate-700">
                            {d.headUserName ? (
                              <span className="font-semibold text-slate-900">{d.headUserName}</span>
                            ) : (
                              <span className="text-slate-400 italic">Unassigned</span>
                            )}
                          </td>
                          <td className="py-3 px-4">
                            <span className="px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 font-bold text-[10px]">
                              {d.status?.toUpperCase() || 'ACTIVE'}
                            </span>
                          </td>
                          <td className="py-3 px-4 text-slate-500">
                            {d.createdAt ? new Date(d.createdAt).toLocaleDateString() : '-'}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>

              {/* Modal Create Dept */}
              {isNewDeptOpen && (
                <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50">
                  <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-4">
                    <div className="flex items-center justify-between">
                      <h2 className="text-lg font-bold text-slate-900">Create New Department</h2>
                      <button onClick={() => setIsNewDeptOpen(false)} className="text-slate-400 hover:text-slate-600">
                        <X className="w-5 h-5" />
                      </button>
                    </div>
                    <form onSubmit={handleCreateDept} className="space-y-4 text-xs">
                      <div>
                        <label className="block font-bold text-slate-700 mb-1">Department Name *</label>
                        <input
                          type="text"
                          required
                          placeholder="e.g. Finance, Marketing, Quality Assurance..."
                          value={deptName}
                          onChange={e => setDeptName(e.target.value)}
                          className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm"
                        />
                      </div>
                      <div>
                        <label className="block font-bold text-slate-700 mb-1">Department Head (Optional)</label>
                        <select
                          value={deptHeadId}
                          onChange={e => setDeptHeadId(e.target.value)}
                          className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm"
                        >
                          <option value="">Unassigned</option>
                          {users.map(u => (
                            <option key={u.id} value={u.id}>{u.name} ({u.role})</option>
                          ))}
                        </select>
                      </div>
                      <div className="flex justify-end gap-2 pt-2">
                        <button type="button" onClick={() => setIsNewDeptOpen(false)} className="px-4 py-2 text-slate-600 font-bold">Cancel</button>
                        <button type="submit" disabled={deptSubmitting} className="px-5 py-2 bg-purple-700 text-white rounded-lg font-bold disabled:opacity-50">
                          {deptSubmitting ? 'Creating...' : 'Save Department'}
                        </button>
                      </div>
                    </form>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* TAB B: CATEGORIES */}
          {activeTab === 'categories' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wider">Asset Categories & Custom Fields</h2>
                <button
                  id="btn-add-cat"
                  onClick={() => setIsNewCatOpen(true)}
                  className="px-3.5 py-2 bg-purple-700 hover:bg-purple-800 text-white text-xs font-bold rounded-lg transition-colors flex items-center gap-1.5"
                >
                  <Plus className="w-4 h-4" /> Create Category
                </button>
              </div>

              <div className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-xs">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold uppercase">
                      <th className="py-3 px-4">Code</th>
                      <th className="py-3 px-4">Category Name</th>
                      <th className="py-3 px-4">Custom Fields</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {categories.length === 0 ? (
                      <tr>
                        <td colSpan={3} className="py-8 text-center text-slate-500">
                          No categories created yet. Click "Create Category" to add one.
                        </td>
                      </tr>
                    ) : (
                      categories.map(c => (
                        <tr key={c.id} className="hover:bg-slate-50">
                          <td className="py-3 px-4 font-mono font-bold text-purple-800">{c.code}</td>
                          <td className="py-3 px-4 font-bold text-slate-900">{c.name}</td>
                          <td className="py-3 px-4 text-slate-600">
                            {c.customFields && c.customFields.length > 0 ? (
                              <div className="flex flex-wrap gap-1">
                                {c.customFields.map((f, i) => (
                                  <span key={i} className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 text-[10px] font-semibold border border-slate-200">
                                    {f}
                                  </span>
                                ))}
                              </div>
                            ) : (
                              <span className="text-slate-400 italic">None</span>
                            )}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>

              {/* Modal Create Category */}
              {isNewCatOpen && (
                <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50">
                  <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-4">
                    <div className="flex items-center justify-between">
                      <h2 className="text-lg font-bold text-slate-900">Create Asset Category</h2>
                      <button onClick={() => setIsNewCatOpen(false)} className="text-slate-400 hover:text-slate-600">
                        <X className="w-5 h-5" />
                      </button>
                    </div>
                    <form onSubmit={handleCreateCat} className="space-y-4 text-xs">
                      <div>
                        <label className="block font-bold text-slate-700 mb-1">Category Name *</label>
                        <input
                          type="text"
                          required
                          placeholder="e.g. Heavy Machinery, Audio Equipment..."
                          value={catName}
                          onChange={e => setCatName(e.target.value)}
                          className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm"
                        />
                      </div>
                      <div>
                        <label className="block font-bold text-slate-700 mb-1">Category Code *</label>
                        <input
                          type="text"
                          required
                          placeholder="e.g. MACH, AUD"
                          value={catCode}
                          onChange={e => setCatCode(e.target.value)}
                          className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm font-mono"
                        />
                      </div>
                      <div>
                        <label className="block font-bold text-slate-700 mb-1">Custom Fields (comma separated)</label>
                        <input
                          type="text"
                          placeholder="Warranty Period, Inspection Frequency..."
                          value={catFields}
                          onChange={e => setCatFields(e.target.value)}
                          className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm"
                        />
                      </div>
                      <div className="flex justify-end gap-2 pt-2">
                        <button type="button" onClick={() => setIsNewCatOpen(false)} className="px-4 py-2 text-slate-600 font-bold">Cancel</button>
                        <button type="submit" disabled={catSubmitting} className="px-5 py-2 bg-purple-700 text-white rounded-lg font-bold disabled:opacity-50">
                          {catSubmitting ? 'Creating...' : 'Save Category'}
                        </button>
                      </div>
                    </form>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* TAB C: EMPLOYEE DIRECTORY & ROLE PROMOTION */}
          {activeTab === 'directory' && (
            <div className="space-y-4">
              <div className="p-4 bg-purple-50 border border-purple-200 rounded-xl">
                <h3 className="text-xs font-bold uppercase tracking-wider text-purple-900">Non-Self-Elevating Account Rule</h3>
                <p className="text-xs text-purple-800 mt-0.5">
                  Signups create <strong>Employee</strong> accounts only. The Admin promotes Employees to <strong>Asset Manager</strong> or <strong>Department Head</strong> from this directory. This is the <em>only</em> place roles are assigned!
                </p>
              </div>

              <div className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-xs">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold uppercase">
                      <th className="py-3 px-4">Employee Name</th>
                      <th className="py-3 px-4">Email</th>
                      <th className="py-3 px-4">Department</th>
                      <th className="py-3 px-4">Current Role</th>
                      <th className="py-3 px-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {users.length === 0 ? (
                      <tr>
                        <td colSpan={5} className="py-8 text-center text-slate-500">
                          No users found. Users will appear here after signing up.
                        </td>
                      </tr>
                    ) : (
                      users.map(u => (
                        <tr key={u.id} className="hover:bg-slate-50">
                          <td className="py-3 px-4 font-bold text-slate-900">{u.name}</td>
                          <td className="py-3 px-4 text-slate-600">{u.email}</td>
                          <td className="py-3 px-4 font-medium text-slate-800">{u.departmentName || 'General'}</td>
                          <td className="py-3 px-4">{getRoleBadge(u.role)}</td>
                          <td className="py-3 px-4 text-right">
                            {u.role !== 'admin' && (
                              <button
                                id={`btn-promote-${u.id}`}
                                onClick={() => {
                                  setPromotingUserId(u.id);
                                  setSelectedNewRole(u.role === 'employee' ? 'asset_manager' : u.role);
                                }}
                                className="px-3 py-1.5 bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold rounded-lg transition-colors flex items-center gap-1 ml-auto"
                              >
                                <UserCheck className="w-3.5 h-3.5" /> Change Role
                              </button>
                            )}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>

              {/* Promote Role Dialog */}
              {promotingUserId && (
                <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50">
                  <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-4">
                    <div className="flex items-center justify-between">
                      <h2 className="text-lg font-bold text-slate-900">Change Employee Role</h2>
                      <button onClick={() => setPromotingUserId(null)} className="text-slate-400 hover:text-slate-600">
                        <X className="w-5 h-5" />
                      </button>
                    </div>
                    <p className="text-xs text-slate-500">
                      Select new role for <strong>{users.find(u => u.id === promotingUserId)?.name}</strong>:
                    </p>

                    <div className="space-y-2 text-xs">
                      <label className="flex items-center gap-2 p-3 border rounded-xl cursor-pointer hover:bg-slate-50">
                        <input
                          type="radio"
                          name="role"
                          checked={selectedNewRole === 'asset_manager'}
                          onChange={() => setSelectedNewRole('asset_manager')}
                        />
                        <div>
                          <p className="font-bold text-slate-900">Asset Manager</p>
                          <p className="text-[11px] text-slate-500">Register assets, allocate/transfer, approve returns</p>
                        </div>
                      </label>

                      <label className="flex items-center gap-2 p-3 border rounded-xl cursor-pointer hover:bg-slate-50">
                        <input
                          type="radio"
                          name="role"
                          checked={selectedNewRole === 'dept_head'}
                          onChange={() => setSelectedNewRole('dept_head')}
                        />
                        <div>
                          <p className="font-bold text-slate-900">Department Head</p>
                          <p className="text-[11px] text-slate-500">Approve dept transfers, book resources</p>
                        </div>
                      </label>

                      <label className="flex items-center gap-2 p-3 border rounded-xl cursor-pointer hover:bg-slate-50">
                        <input
                          type="radio"
                          name="role"
                          checked={selectedNewRole === 'employee'}
                          onChange={() => setSelectedNewRole('employee')}
                        />
                        <div>
                          <p className="font-bold text-slate-900">Employee</p>
                          <p className="text-[11px] text-slate-500">Standard view and booking permissions</p>
                        </div>
                      </label>
                    </div>

                    <div className="flex justify-end gap-2 pt-2">
                      <button onClick={() => setPromotingUserId(null)} className="px-4 py-2 text-slate-600 font-bold text-xs">Cancel</button>
                      <button
                        id="btn-confirm-promotion"
                        onClick={() => handlePromoteUser(promotingUserId)}
                        disabled={promoteSubmitting}
                        className="px-5 py-2 bg-purple-700 text-white rounded-lg font-bold text-xs disabled:opacity-50"
                      >
                        {promoteSubmitting ? 'Updating...' : 'Confirm Role Change'}
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
};
