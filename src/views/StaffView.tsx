import React, { useState, useEffect, useContext } from 'react';
import { 
  Plus, Search, User as UserIcon, Shield, Mail, Phone, Trash2, 
  Check, X, Users, MapPin, Edit2, ShoppingBasket, Droplets, 
  Package, CreditCard, Wallet, LayoutDashboard, Power, Filter,
  Sparkles, CheckCircle2, AlertCircle, Receipt
} from 'lucide-react';
import { ThemeContext, THEME_COLORS } from '../context/ThemeContext';
import { User, AppModuleKey, Role } from '../types';
import { db } from '../services/db';
import { StaffAccountModal } from '../components/staff/StaffAccountModal';
import { Toast } from '../components/ui/Toast';
import { APP_MODULE_DEFINITIONS } from '../services/platformSettings';

interface StaffViewProps {
  storeId?: string;
  user?: User;
}

type ModuleFilter = 'all' | AppModuleKey;

export const StaffView: React.FC<StaffViewProps> = ({ storeId, user }) => {
  const { color } = useContext(ThemeContext)!;
  const theme = THEME_COLORS[color];
  
  const [staff, setStaff] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingStaff, setEditingStaff] = useState<User | null>(null);
  const [initialModuleForModal, setInitialModuleForModal] = useState<AppModuleKey | undefined>(undefined);
  const [toast, setToast] = useState<string | null>(null);
  
  // Filtering & Search
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedModuleFilter, setSelectedModuleFilter] = useState<ModuleFilter>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'suspended'>('all');

  const effectiveStoreId = storeId || user?.storeId || 'default-store';

  useEffect(() => {
    loadData();
  }, [effectiveStoreId]);

  const loadData = async () => {
    if (!effectiveStoreId) return;
    setLoading(true);
    try {
      const users = await db.users.where('storeId').equals(effectiveStoreId).toArray();
      // Filter out owner and superadmins so this only displays store staff
      setStaff(users.filter(u => u.role !== 'owner' && u.role !== 'superadmin' && u.role !== 'co-admin'));
    } catch (err) {
      console.error('Error loading staff:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleOpenAdd = (moduleKey?: AppModuleKey) => {
    setEditingStaff(null);
    setInitialModuleForModal(moduleKey);
    setShowModal(true);
  };

  const handleOpenEdit = (member: User) => {
    setEditingStaff(member);
    setInitialModuleForModal(undefined);
    setShowModal(true);
  };

  const handleToggleStatus = async (member: User) => {
    if (!member.id) return;
    const newStatus = member.status === 'suspended' || member.isActive === false ? 'active' : 'suspended';
    const newIsActive = newStatus === 'active';

    try {
      await db.users.update(member.id, {
        status: newStatus,
        isActive: newIsActive
      });
      setToast(`Account for ${member.name} is now ${newStatus === 'active' ? 'Active' : 'Suspended'}`);
      loadData();
    } catch (err) {
      console.error(err);
      setToast('Failed to update account status');
    }
  };

  const handleDeleteStaff = async (member: User) => {
    if (!member.id) return;
    if (confirm(`Permanently delete the staff account for ${member.name} (${member.email})? They will no longer be able to log in.`)) {
      try {
        await db.users.delete(member.id);
        setToast(`Staff account for ${member.name} deleted.`);
        loadData();
      } catch (err) {
        console.error(err);
        setToast('Failed to remove staff member');
      }
    }
  };

  // Filter staff list
  const filteredStaff = staff.filter(s => {
    // Search query
    const q = searchQuery.toLowerCase();
    const matchesSearch = 
      (s.name || '').toLowerCase().includes(q) ||
      (s.email || '').toLowerCase().includes(q) ||
      (s.contact || s.phone || '').toLowerCase().includes(q) ||
      (s.address || '').toLowerCase().includes(q) ||
      (s.assignedRoleTitle || '').toLowerCase().includes(q);

    if (!matchesSearch) return false;

    // Status filter
    if (statusFilter === 'active' && (s.isActive === false || s.status === 'suspended')) return false;
    if (statusFilter === 'suspended' && s.isActive !== false && s.status !== 'suspended') return false;

    // Module filter
    if (selectedModuleFilter !== 'all') {
      if (s.allowedModules && Array.isArray(s.allowedModules)) {
        return s.allowedModules.includes(selectedModuleFilter);
      }
      // Fallback role check
      if (selectedModuleFilter === 'pos' && s.role === 'cashier') return true;
      if (selectedModuleFilter === 'water' && s.role === 'water_operator') return true;
      if (selectedModuleFilter === 'inventory' && s.role === 'inventory_clerk') return true;
      if (selectedModuleFilter === 'utang' && s.role === 'credit_officer') return true;
      if (selectedModuleFilter === 'cashout' && s.role === 'cashier') return true;
      return false;
    }

    return true;
  });

  // Calculate counts per module
  const countForModule = (key: AppModuleKey) => {
    return staff.filter(s => {
      if (s.allowedModules && Array.isArray(s.allowedModules)) {
        return s.allowedModules.includes(key);
      }
      if (key === 'pos' && s.role === 'cashier') return true;
      if (key === 'water' && s.role === 'water_operator') return true;
      if (key === 'inventory' && s.role === 'inventory_clerk') return true;
      if (key === 'utang' && s.role === 'credit_officer') return true;
      if (key === 'cashout' && s.role === 'cashier') return true;
      return false;
    }).length;
  };

  const totalActive = staff.filter(s => s.isActive !== false && s.status !== 'suspended').length;
  const totalSuspended = staff.filter(s => s.isActive === false || s.status === 'suspended').length;

  const MODULE_FILTER_ITEMS: { key: ModuleFilter; label: string; icon: any; color: string }[] = [
    { key: 'all', label: 'All Staff', icon: Users, color: 'text-gray-700 dark:text-gray-200' },
    { key: 'pos', label: 'POS Cashiers', icon: ShoppingBasket, color: 'text-blue-600' },
    { key: 'water', label: 'Water Station', icon: Droplets, color: 'text-cyan-600' },
    { key: 'inventory', label: 'Inventory Clerks', icon: Package, color: 'text-amber-600' },
    { key: 'utang', label: 'Credit Officers', icon: CreditCard, color: 'text-rose-600' },
    { key: 'cashout', label: 'Cashout Agents', icon: Wallet, color: 'text-emerald-600' },
    { key: 'transactions', label: 'Transactions Auditor', icon: Receipt, color: 'text-indigo-600' },
    { key: 'dashboard', label: 'Dashboard Access', icon: LayoutDashboard, color: 'text-purple-600' },
  ];

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="p-6 rounded-3xl bg-white dark:bg-gray-800 border border-gray-100 dark:border-gray-700 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <div className={`w-10 h-10 rounded-2xl ${theme.primary} flex items-center justify-center text-white shadow-sm`}>
              <Users size={20} />
            </div>
            <div>
              <h2 className="text-2xl font-black text-gray-900 dark:text-white tracking-tight">
                Staff & Module Assignment Suite
              </h2>
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                Create staff accounts with residential address, phone, and assign strict module access boundaries.
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => handleOpenAdd(selectedModuleFilter !== 'all' ? selectedModuleFilter : undefined)}
            className={`px-5 py-2.5 rounded-2xl font-bold text-sm text-white ${theme.primary} ${theme.primaryHover} shadow-md flex items-center gap-2 transition-all cursor-pointer`}
          >
            <Plus size={18} />
            <span>
              {selectedModuleFilter !== 'all' 
                ? `Add ${MODULE_FILTER_ITEMS.find(m => m.key === selectedModuleFilter)?.label.replace('s', '')}` 
                : 'Create Staff Account'}
            </span>
          </button>
        </div>
      </div>

      {/* Quick Stats Overview */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
        <div className="p-4 rounded-2xl bg-white dark:bg-gray-800 border border-gray-100 dark:border-gray-700 shadow-xs">
          <span className="text-xs font-bold text-gray-400 uppercase tracking-wider block mb-1">
            Total Staff Accounts
          </span>
          <div className="flex items-baseline gap-2">
            <span className="text-2xl font-black text-gray-900 dark:text-white">
              {staff.length}
            </span>
            <span className="text-xs text-green-600 font-bold">
              ({totalActive} active)
            </span>
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-white dark:bg-gray-800 border border-gray-100 dark:border-gray-700 shadow-xs">
          <span className="text-xs font-bold text-blue-500 uppercase tracking-wider block mb-1">
            POS Cashiers
          </span>
          <span className="text-2xl font-black text-blue-600 dark:text-blue-400">
            {countForModule('pos')}
          </span>
        </div>

        <div className="p-4 rounded-2xl bg-white dark:bg-gray-800 border border-gray-100 dark:border-gray-700 shadow-xs">
          <span className="text-xs font-bold text-cyan-500 uppercase tracking-wider block mb-1">
            Water Station Team
          </span>
          <span className="text-2xl font-black text-cyan-600 dark:text-cyan-400">
            {countForModule('water')}
          </span>
        </div>

        <div className="p-4 rounded-2xl bg-white dark:bg-gray-800 border border-gray-100 dark:border-gray-700 shadow-xs">
          <span className="text-xs font-bold text-amber-500 uppercase tracking-wider block mb-1">
            Inventory & Utang
          </span>
          <span className="text-2xl font-black text-amber-600 dark:text-amber-400">
            {countForModule('inventory') + countForModule('utang')}
          </span>
        </div>
      </div>

      {/* Module Filter Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1 custom-scrollbar">
        {MODULE_FILTER_ITEMS.map(item => {
          const isSelected = selectedModuleFilter === item.key;
          const count = item.key === 'all' ? staff.length : countForModule(item.key as AppModuleKey);
          const Icon = item.icon;

          return (
            <button
              key={item.key}
              type="button"
              onClick={() => setSelectedModuleFilter(item.key)}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap flex items-center gap-2 transition-all cursor-pointer ${
                isSelected 
                  ? 'bg-gray-900 text-white dark:bg-white dark:text-gray-900 shadow-sm' 
                  : 'bg-white dark:bg-gray-800 text-gray-600 dark:text-gray-300 border border-gray-200 dark:border-gray-700 hover:border-gray-300'
              }`}
            >
              <Icon size={14} className={isSelected ? 'text-white dark:text-gray-900' : item.color} />
              <span>{item.label}</span>
              <span className={`px-1.5 py-0.2 rounded-md text-[10px] font-bold ${
                isSelected 
                  ? 'bg-white/20 dark:bg-black/20 text-white dark:text-gray-900' 
                  : 'bg-gray-100 dark:bg-gray-700 text-gray-500 dark:text-gray-400'
              }`}>
                {count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Search & Status Filters */}
      <div className="flex flex-col sm:flex-row items-center gap-3">
        <div className="relative flex-1 w-full">
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search staff by Name, Email, Phone, Residential Address, or Role..."
            className="w-full pl-10 pr-4 py-2.5 rounded-2xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-white text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500/50 shadow-xs"
          />
          <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              className="absolute right-3.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
            >
              <X size={14} />
            </button>
          )}
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto">
          <select
            value={statusFilter}
            onChange={(e: any) => setStatusFilter(e.target.value)}
            className="px-3.5 py-2.5 rounded-2xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-200 text-xs font-bold focus:outline-none cursor-pointer shadow-xs"
          >
            <option value="all">All Statuses ({staff.length})</option>
            <option value="active">Active Accounts ({totalActive})</option>
            <option value="suspended">Suspended ({totalSuspended})</option>
          </select>
        </div>
      </div>

      {/* Staff Cards Grid */}
      {loading ? (
        <div className="p-12 text-center bg-white dark:bg-gray-800 rounded-3xl border border-gray-100 dark:border-gray-700">
          <div className="w-8 h-8 border-2 border-indigo-600 border-t-transparent rounded-full animate-spin mx-auto mb-3" />
          <p className="text-sm font-bold text-gray-500">Loading store staff accounts...</p>
        </div>
      ) : filteredStaff.length === 0 ? (
        <div className="p-12 text-center bg-gray-50 dark:bg-gray-800/40 rounded-3xl border-2 border-dashed border-gray-200 dark:border-gray-700">
          <div className="w-14 h-14 rounded-2xl bg-gray-100 dark:bg-gray-700/60 flex items-center justify-center mx-auto mb-3 text-gray-400">
            <Users size={28} />
          </div>
          <h3 className="font-bold text-gray-900 dark:text-white text-base">
            No Staff Members Found
          </h3>
          <p className="text-xs text-gray-500 dark:text-gray-400 max-w-md mx-auto mt-1 mb-5">
            {searchQuery 
              ? `No staff matching "${searchQuery}". Try adjusting your search or filters.` 
              : selectedModuleFilter !== 'all' 
                ? `No staff currently assigned to the ${MODULE_FILTER_ITEMS.find(m => m.key === selectedModuleFilter)?.label} module.` 
                : "You haven't created any staff accounts yet. Create accounts for your cashiers, water operators, and clerks to give them dedicated access."}
          </p>
          <button
            type="button"
            onClick={() => handleOpenAdd(selectedModuleFilter !== 'all' ? selectedModuleFilter : undefined)}
            className={`px-5 py-2.5 rounded-2xl text-xs font-bold text-white ${theme.primary} ${theme.primaryHover} inline-flex items-center gap-2 shadow-md transition-all`}
          >
            <Plus size={16} /> Create Staff Account
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredStaff.map(member => {
            const isSuspended = member.status === 'suspended' || member.isActive === false;
            const assignedModules = member.allowedModules || [];

            return (
              <div
                key={member.id}
                className={`p-5 rounded-3xl border transition-all flex flex-col justify-between ${
                  isSuspended 
                    ? 'bg-gray-50/70 dark:bg-gray-900/50 border-red-200 dark:border-red-900/40 opacity-80' 
                    : 'bg-white dark:bg-gray-800 border-gray-100 dark:border-gray-700 shadow-sm hover:shadow-md hover:border-gray-200 dark:hover:border-gray-600'
                }`}
              >
                <div>
                  {/* Top Bar with Avatar & Actions */}
                  <div className="flex items-start justify-between gap-3 mb-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className={`w-12 h-12 rounded-2xl flex items-center justify-center font-black text-base shrink-0 shadow-xs ${
                        isSuspended 
                          ? 'bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300' 
                          : 'bg-indigo-100 text-indigo-700 dark:bg-indigo-900/40 dark:text-indigo-300'
                      }`}>
                        {member.name.charAt(0).toUpperCase()}
                      </div>

                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <h3 className="font-black text-gray-900 dark:text-white text-base truncate">
                            {member.name}
                          </h3>
                        </div>
                        <p className="text-xs font-bold text-indigo-600 dark:text-indigo-400 truncate mt-0.5">
                          {member.assignedRoleTitle || member.role}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleToggleStatus(member)}
                        title={isSuspended ? "Activate Account" : "Suspend Account"}
                        className={`p-1.5 rounded-xl transition-colors ${
                          isSuspended 
                            ? 'text-green-600 hover:bg-green-50 dark:hover:bg-green-900/30' 
                            : 'text-gray-400 hover:text-amber-600 hover:bg-amber-50 dark:hover:bg-amber-900/30'
                        }`}
                      >
                        <Power size={16} />
                      </button>

                      <button
                        type="button"
                        onClick={() => handleOpenEdit(member)}
                        title="Edit Account Details & Modules"
                        className="p-1.5 rounded-xl text-gray-400 hover:text-indigo-600 hover:bg-indigo-50 dark:hover:bg-indigo-900/30 transition-colors"
                      >
                        <Edit2 size={16} />
                      </button>

                      <button
                        type="button"
                        onClick={() => handleDeleteStaff(member)}
                        title="Delete Staff Account"
                        className="p-1.5 rounded-xl text-gray-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-900/30 transition-colors"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </div>

                  {/* Status & User Tag */}
                  <div className="flex items-center gap-2 mb-3">
                    <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-black ${
                      isSuspended 
                        ? 'bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300' 
                        : 'bg-green-100 text-green-700 dark:bg-green-900/40 dark:text-green-300'
                    }`}>
                      {isSuspended ? 'SUSPENDED' : 'ACTIVE ACCOUNT'}
                    </span>
                    {member.oderId && (
                      <span className="text-[10px] text-gray-400 font-mono">
                        {member.oderId}
                      </span>
                    )}
                  </div>

                  {/* Contact & Address Details */}
                  <div className="space-y-1.5 text-xs text-gray-600 dark:text-gray-300 pt-2 border-t border-gray-100 dark:border-gray-700/60">
                    <div className="flex items-center gap-2">
                      <Mail size={13} className="text-gray-400 shrink-0" />
                      <span className="truncate">{member.email}</span>
                    </div>

                    {(member.contact || member.phone) && (
                      <div className="flex items-center gap-2">
                        <Phone size={13} className="text-gray-400 shrink-0" />
                        <span>{member.contact || member.phone}</span>
                      </div>
                    )}

                    {member.address && (
                      <div className="flex items-start gap-2">
                        <MapPin size={13} className="text-gray-400 shrink-0 mt-0.5" />
                        <span className="line-clamp-2">{member.address}</span>
                      </div>
                    )}
                  </div>
                </div>

                {/* Module Permissions Matrix Badges */}
                <div className="mt-4 pt-3 border-t border-gray-100 dark:border-gray-700/60">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-gray-400 block mb-1.5">
                    Permitted Modules ({assignedModules.length}):
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {assignedModules.map(mk => {
                      const modDef = APP_MODULE_DEFINITIONS.find(m => m.key === mk);
                      return (
                        <span
                          key={mk}
                          className="px-2 py-0.5 rounded-lg text-[10px] font-bold bg-indigo-50 dark:bg-indigo-900/30 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800"
                        >
                          {modDef?.label || mk}
                        </span>
                      );
                    })}
                    {assignedModules.length === 0 && (
                      <span className="text-[11px] text-red-500 font-medium">
                        No modules assigned
                      </span>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Staff Account Modal */}
      <StaffAccountModal
        isOpen={showModal}
        onClose={() => setShowModal(false)}
        storeId={effectiveStoreId}
        initialModule={initialModuleForModal}
        editingStaff={editingStaff}
        onStaffSaved={(savedUser) => {
          setToast(`Staff account for ${savedUser.name} saved successfully!`);
          loadData();
        }}
      />

      {toast && <Toast message={toast} onClose={() => setToast(null)} />}
    </div>
  );
};
