import React, { useState, useEffect, useContext } from 'react';
import { 
  Users, UserPlus, Phone, Mail, MapPin, Shield, Edit2, 
  Trash2, UserX, CheckCircle2, AlertCircle, Sparkles, 
  ExternalLink, Lock, Check, Power
} from 'lucide-react';
import { ThemeContext, THEME_COLORS } from '../../context/ThemeContext';
import { User, AppModuleKey, Role } from '../../types';
import { db } from '../../services/db';
import { StaffAccountModal } from './StaffAccountModal';
import { Toast } from '../ui/Toast';
import { Badge } from '../ui/Badge';
import { APP_MODULE_DEFINITIONS } from '../../services/platformSettings';

interface ModuleStaffSectionProps {
  storeId: string;
  moduleKey: AppModuleKey;
  moduleName?: string;
  moduleRoleLabel?: string;
  title?: string;
  description?: string;
  userRole?: Role | string;
  compact?: boolean;
}

export const ModuleStaffSection: React.FC<ModuleStaffSectionProps> = ({
  storeId,
  moduleKey,
  moduleName,
  moduleRoleLabel = 'Staff',
  title,
  description,
  userRole,
  compact = false
}) => {
  const { color } = useContext(ThemeContext)!;
  const theme = THEME_COLORS[color];

  const [staffList, setStaffList] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingStaff, setEditingStaff] = useState<User | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');

  const displayName = moduleName || APP_MODULE_DEFINITIONS.find(m => m.key === moduleKey)?.label || moduleKey;

  const loadStaff = async () => {
    if (!storeId) return;
    setLoading(true);
    try {
      const allStoreUsers = await db.users.where('storeId').equals(storeId).toArray();
      // Filter for non-owners who have access to this module
      const filtered = allStoreUsers.filter(u => {
        if (u.role === 'owner' || u.role === 'superadmin' || u.role === 'co-admin') return false;
        if (u.allowedModules && Array.isArray(u.allowedModules)) {
          return u.allowedModules.includes(moduleKey);
        }
        // Fallback check based on role preset
        if (moduleKey === 'pos' && u.role === 'cashier') return true;
        if (moduleKey === 'water' && u.role === 'water_operator') return true;
        if (moduleKey === 'inventory' && u.role === 'inventory_clerk') return true;
        if (moduleKey === 'utang' && u.role === 'credit_officer') return true;
        if (u.role === 'staff' || u.role === 'manager') return true;
        return false;
      });
      setStaffList(filtered);
    } catch (err) {
      console.error('Error loading module staff:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadStaff();
  }, [storeId, moduleKey]);

  const handleOpenAdd = () => {
    setEditingStaff(null);
    setModalOpen(true);
  };

  const handleOpenEdit = (user: User) => {
    setEditingStaff(user);
    setModalOpen(true);
  };

  const handleToggleStatus = async (user: User) => {
    if (!user.id) return;
    const newStatus = user.status === 'suspended' || user.isActive === false ? 'active' : 'suspended';
    const newIsActive = newStatus === 'active';

    try {
      await db.users.update(user.id, {
        status: newStatus,
        isActive: newIsActive
      });
      setToast(`Account for ${user.name} is now ${newStatus === 'active' ? 'Active' : 'Suspended'}`);
      loadStaff();
    } catch (err) {
      console.error(err);
      setToast('Failed to update account status');
    }
  };

  const handleRemoveFromModule = async (user: User) => {
    if (!user.id) return;
    if (confirm(`Remove ${user.name} from the ${displayName} module?`)) {
      try {
        const currentModules = user.allowedModules || [];
        const updatedModules = currentModules.filter(m => m !== moduleKey);
        await db.users.update(user.id, {
          allowedModules: updatedModules
        });
        setToast(`Removed ${user.name} from ${displayName}`);
        loadStaff();
      } catch (err) {
        console.error(err);
        setToast('Failed to update staff module assignment');
      }
    }
  };

  const handleDeleteUser = async (user: User) => {
    if (!user.id) return;
    if (confirm(`Permanently delete the staff account for ${user.name} (${user.email})? This action cannot be undone.`)) {
      try {
        await db.users.delete(user.id);
        setToast(`Staff account for ${user.name} has been deleted.`);
        loadStaff();
      } catch (err) {
        console.error(err);
        setToast('Failed to delete staff account');
      }
    }
  };

  const filteredStaff = staffList.filter(s => {
    const q = searchQuery.toLowerCase();
    return (
      (s.name || '').toLowerCase().includes(q) ||
      (s.email || '').toLowerCase().includes(q) ||
      (s.contact || s.phone || '').toLowerCase().includes(q) ||
      (s.address || '').toLowerCase().includes(q) ||
      (s.assignedRoleTitle || '').toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-4">
      {/* Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-2xl bg-white dark:bg-gray-800 border border-gray-100 dark:border-gray-700 shadow-xs">
        <div>
          <div className="flex items-center gap-2">
            <div className={`w-8 h-8 rounded-xl ${theme.primary} flex items-center justify-center text-white shadow-xs`}>
              <Users size={16} />
            </div>
            <h3 className="font-black text-gray-900 dark:text-white text-base">
              {title || `Assigned Staff for ${displayName}`}
            </h3>
            <span className="px-2 py-0.5 rounded-full text-xs font-bold bg-indigo-50 text-indigo-700 dark:bg-indigo-900/40 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800">
              {staffList.length} Assigned
            </span>
          </div>
          <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
            {description || `Manage staff credentials, addresses, and assign ${moduleRoleLabel} accounts with access solely restricted to this module.`}
          </p>
        </div>

        <button
          type="button"
          onClick={handleOpenAdd}
          className={`px-4 py-2.5 rounded-xl font-bold text-xs text-white ${theme.primary} ${theme.primaryHover} shadow-md flex items-center justify-center gap-1.5 transition-all cursor-pointer shrink-0`}
        >
          <UserPlus size={16} />
          <span>Assign / Create {moduleRoleLabel}</span>
        </button>
      </div>

      {/* Staff Grid */}
      {loading ? (
        <div className="p-8 text-center bg-white dark:bg-gray-800 rounded-2xl border border-gray-100 dark:border-gray-700">
          <div className="w-6 h-6 border-2 border-indigo-600 border-t-transparent rounded-full animate-spin mx-auto mb-2" />
          <p className="text-xs text-gray-500">Loading assigned staff...</p>
        </div>
      ) : staffList.length === 0 ? (
        <div className="p-8 text-center bg-gray-50 dark:bg-gray-800/40 rounded-2xl border-2 border-dashed border-gray-200 dark:border-gray-700">
          <div className="w-12 h-12 rounded-2xl bg-gray-100 dark:bg-gray-700/60 flex items-center justify-center mx-auto mb-3 text-gray-400">
            <Users size={24} />
          </div>
          <h4 className="font-bold text-gray-900 dark:text-white text-sm">
            No Staff Assigned to {displayName} Yet
          </h4>
          <p className="text-xs text-gray-500 dark:text-gray-400 max-w-md mx-auto mt-1 mb-4">
            Create an account with their Full Name, Email, Phone Number, Residential Address, and Password to grant them access to this module.
          </p>
          <button
            type="button"
            onClick={handleOpenAdd}
            className={`px-4 py-2 rounded-xl text-xs font-bold text-white ${theme.primary} ${theme.primaryHover} inline-flex items-center gap-1.5 shadow-xs transition-all`}
          >
            <UserPlus size={14} /> Add {moduleRoleLabel} Account
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          {filteredStaff.map(staff => {
            const isSuspended = staff.status === 'suspended' || staff.isActive === false;
            const otherModules = (staff.allowedModules || []).filter(m => m !== moduleKey);

            return (
              <div
                key={staff.id}
                className={`p-4 rounded-2xl border transition-all ${
                  isSuspended 
                    ? 'bg-gray-50 dark:bg-gray-900/60 border-red-200 dark:border-red-900/40 opacity-75' 
                    : 'bg-white dark:bg-gray-800 border-gray-100 dark:border-gray-700 shadow-xs hover:border-gray-200 dark:hover:border-gray-600'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3 min-w-0">
                    <div className={`w-10 h-10 rounded-xl flex items-center justify-center font-black text-sm shrink-0 ${
                      isSuspended 
                        ? 'bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300' 
                        : 'bg-indigo-100 text-indigo-700 dark:bg-indigo-900/40 dark:text-indigo-300'
                    }`}>
                      {staff.name.charAt(0).toUpperCase()}
                    </div>

                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <h4 className="font-bold text-gray-900 dark:text-white text-sm truncate">
                          {staff.name}
                        </h4>
                        <span className={`px-2 py-0.5 rounded-md text-[10px] font-bold ${
                          isSuspended 
                            ? 'bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300' 
                            : 'bg-green-100 text-green-700 dark:bg-green-900/40 dark:text-green-300'
                        }`}>
                          {isSuspended ? 'Suspended' : 'Active'}
                        </span>
                      </div>

                      <p className="text-xs text-indigo-600 dark:text-indigo-400 font-semibold mt-0.5">
                        {staff.assignedRoleTitle || staff.role}
                      </p>
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleToggleStatus(staff)}
                      title={isSuspended ? "Activate Account" : "Suspend Account"}
                      className={`p-1.5 rounded-lg transition-colors ${
                        isSuspended 
                          ? 'text-green-600 hover:bg-green-50 dark:hover:bg-green-900/30' 
                          : 'text-gray-400 hover:text-amber-600 hover:bg-amber-50 dark:hover:bg-amber-900/30'
                      }`}
                    >
                      <Power size={15} />
                    </button>

                    <button
                      type="button"
                      onClick={() => handleOpenEdit(staff)}
                      title="Edit Account & Permissions"
                      className="p-1.5 rounded-lg text-gray-400 hover:text-indigo-600 hover:bg-indigo-50 dark:hover:bg-indigo-900/30 transition-colors"
                    >
                      <Edit2 size={15} />
                    </button>

                    <button
                      type="button"
                      onClick={() => handleRemoveFromModule(staff)}
                      title="Unassign from this module"
                      className="p-1.5 rounded-lg text-gray-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-900/30 transition-colors"
                    >
                      <UserX size={15} />
                    </button>

                    <button
                      type="button"
                      onClick={() => handleDeleteUser(staff)}
                      title="Delete staff account"
                      className="p-1.5 rounded-lg text-gray-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-900/30 transition-colors"
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                </div>

                {/* Details Breakdown */}
                <div className="mt-3 pt-2.5 border-t border-gray-100 dark:border-gray-700/60 space-y-1 text-xs text-gray-500 dark:text-gray-400">
                  <div className="flex items-center gap-2">
                    <Mail size={13} className="text-gray-400 shrink-0" />
                    <span className="truncate">{staff.email}</span>
                  </div>

                  {(staff.contact || staff.phone) && (
                    <div className="flex items-center gap-2">
                      <Phone size={13} className="text-gray-400 shrink-0" />
                      <span>{staff.contact || staff.phone}</span>
                    </div>
                  )}

                  {staff.address && (
                    <div className="flex items-start gap-2">
                      <MapPin size={13} className="text-gray-400 shrink-0 mt-0.5" />
                      <span className="line-clamp-1">{staff.address}</span>
                    </div>
                  )}
                </div>

                {/* Other Module Badges */}
                {otherModules.length > 0 && (
                  <div className="mt-2.5 pt-2 border-t border-gray-100 dark:border-gray-700/60 flex flex-wrap items-center gap-1.5">
                    <span className="text-[10px] text-gray-400 font-bold uppercase">Also Assigned:</span>
                    {otherModules.map(mk => {
                      const modDef = APP_MODULE_DEFINITIONS.find(m => m.key === mk);
                      return (
                        <span 
                          key={mk} 
                          className="px-2 py-0.5 rounded-md text-[10px] font-semibold bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300"
                        >
                          {modDef?.label || mk}
                        </span>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Staff Account Modal */}
      <StaffAccountModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        storeId={storeId}
        initialModule={moduleKey}
        editingStaff={editingStaff}
        onStaffSaved={(user) => {
          setToast(`Staff account for ${user.name} saved successfully!`);
          loadStaff();
        }}
      />

      {toast && <Toast message={toast} onClose={() => setToast(null)} />}
    </div>
  );
};
