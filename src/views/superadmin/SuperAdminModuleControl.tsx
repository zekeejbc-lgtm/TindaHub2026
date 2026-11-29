import React, { useState, useEffect } from 'react';
import { 
  Shield, Wrench, Lock, Unlock, Users, Store, Check, X, AlertTriangle, 
  Clock, RefreshCw, Power, RotateCcw, Search, ExternalLink, Sparkles,
  Sliders, Eye, DollarSign, Calendar, CheckCircle2, ShieldAlert,
  ShoppingBasket, Package, CreditCard, Wallet, Droplets, Settings, 
  LayoutDashboard, User as UserIcon, Receipt
} from 'lucide-react';
import { 
  APP_MODULE_DEFINITIONS, 
  usePlatformSettings, 
  DEFAULT_ROLE_ACCESS 
} from '../../services/platformSettings';
import { AppModuleKey, RoleModuleAccessConfig, StoreProfile, ModuleMaintenanceItem } from '../../types';
import { db } from '../../services/db';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { Modal } from '../../components/ui/Modal';
import { Toast } from '../../components/ui/Toast';

const MODULE_ICONS: Record<AppModuleKey, any> = {
  dashboard: LayoutDashboard,
  pos: ShoppingBasket,
  transactions: Receipt,
  cashout: Wallet,
  inventory: Package,
  utang: CreditCard,
  staff: Users,
  water: Droplets,
  settings: Settings,
  profile: UserIcon
};

export const SuperAdminModuleControl: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'matrix' | 'maintenance' | 'stores'>('matrix');
  const { 
    settings, 
    toggleRoleAccess, 
    toggleModuleMaintenance, 
    updateMaintenanceDetails, 
    resetRoleAccessToDefaults,
    resetAllMaintenance
  } = usePlatformSettings();

  const [toast, setToast] = useState<string | null>(null);
  const [stores, setStores] = useState<StoreProfile[]>([]);
  const [storeSearch, setStoreSearch] = useState('');
  const [storeFilter, setStoreFilter] = useState<'all' | 'active' | 'frozen'>('all');

  // Freeze / Unfreeze Store Modal State
  const [selectedStoreForFreeze, setSelectedStoreForFreeze] = useState<StoreProfile | null>(null);
  const [freezeReason, setFreezeReason] = useState('Unpaid Monthly Subscription / Service Fee');
  const [freezeNotes, setFreezeNotes] = useState('Monthly platform service dues are past due. Please settle with the Super Admin to resume operations.');
  const [isProcessingStore, setIsProcessingStore] = useState(false);

  // Maintenance Edit Modal State
  const [editingMaintenanceModule, setEditingMaintenanceModule] = useState<ModuleMaintenanceItem | null>(null);
  const [customReason, setCustomReason] = useState('');
  const [customEta, setCustomEta] = useState('');

  useEffect(() => {
    loadStores();
  }, []);

  const loadStores = async () => {
    const allStores = await db.stores.toArray();
    setStores(allStores);
  };

  const handleToggleStoreFreeze = async (store: StoreProfile) => {
    const isCurrentlyFrozen = store.status === 'suspended' || store.status === 'frozen' || store.subscriptionStatus === 'frozen' || store.isFrozen === true;
    
    if (isCurrentlyFrozen) {
      // Unfreeze / Start store
      setIsProcessingStore(true);
      try {
        await db.stores.update(store.id!, {
          status: 'active',
          subscriptionStatus: 'active',
          isFrozen: false,
          freezeReason: undefined,
          freezeNotes: undefined,
          lastPaymentDate: Date.now()
        });
        setToast(`✅ Store "${store.name}" has been started & unfrozen successfully!`);
        await loadStores();
      } catch (err) {
        console.error(err);
        setToast('Failed to start store');
      }
      setIsProcessingStore(false);
    } else {
      // Open modal to configure freeze details
      setSelectedStoreForFreeze(store);
      setFreezeReason('Unpaid Monthly Subscription / Service Fee');
      setFreezeNotes('Monthly platform service dues are past due. Please settle with the Super Admin to resume operations.');
    }
  };

  const confirmFreezeStore = async () => {
    if (!selectedStoreForFreeze) return;
    setIsProcessingStore(true);
    try {
      await db.stores.update(selectedStoreForFreeze.id!, {
        status: 'frozen',
        subscriptionStatus: 'frozen',
        isFrozen: true,
        freezeReason: freezeReason.trim() || 'Unpaid Monthly Service Fee',
        freezeNotes: freezeNotes.trim() || 'Store operations suspended due to unpaid dues.',
        frozenAt: Date.now()
      });
      setToast(`🔒 Store "${selectedStoreForFreeze.name}" is now FROZEN due to non-payment.`);
      setSelectedStoreForFreeze(null);
      await loadStores();
    } catch (err) {
      console.error(err);
      setToast('Failed to freeze store');
    }
    setIsProcessingStore(false);
  };

  const openMaintenanceEditor = (item: ModuleMaintenanceItem) => {
    setEditingMaintenanceModule(item);
    setCustomReason(item.reason || 'Module undergoing scheduled system maintenance');
    setCustomEta(item.estimatedTime || '30 mins');
  };

  const saveMaintenanceConfig = () => {
    if (!editingMaintenanceModule) return;
    updateMaintenanceDetails(editingMaintenanceModule.key, {
      reason: customReason,
      estimatedTime: customEta,
      isMaintenance: true
    });
    setToast(`Maintenance settings for ${editingMaintenanceModule.name} updated`);
    setEditingMaintenanceModule(null);
  };

  const filteredStores = stores.filter(s => {
    const isFrozen = s.status === 'suspended' || s.status === 'frozen' || s.subscriptionStatus === 'frozen' || s.isFrozen === true;
    if (storeFilter === 'active' && isFrozen) return false;
    if (storeFilter === 'frozen' && !isFrozen) return false;
    return s.name.toLowerCase().includes(storeSearch.toLowerCase()) || 
           s.storeId.toLowerCase().includes(storeSearch.toLowerCase()) ||
           s.ownerName.toLowerCase().includes(storeSearch.toLowerCase());
  });

  const rolesList: { key: keyof RoleModuleAccessConfig; label: string; desc: string; color: string }[] = [
    { key: 'owner', label: 'Store Owner', desc: 'Full business management, fund withdrawals, staff, analytics, and register', color: 'emerald' },
    { key: 'cashier', label: 'Cashier / POS', desc: 'Front-counter sales, customer checkout, cashout processing, and credit lookups', color: 'blue' },
    { key: 'customer', label: 'Customer / Suki', desc: 'Catalog browsing, water order booking, personal purchase history, and credit balance', color: 'purple' },
    { key: 'staff', label: 'General Staff', desc: 'Inventory handling, water operations, and assisting store floor tasks', color: 'indigo' },
  ];

  const maintenanceCount = (Object.values(settings.maintenance) as ModuleMaintenanceItem[]).filter(m => m.isMaintenance).length;
  const frozenStoreCount = stores.filter(s => s.status === 'suspended' || s.status === 'frozen' || s.subscriptionStatus === 'frozen' || s.isFrozen === true).length;

  return (
    <div className="space-y-6 pb-20 animate-fadeIn">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-2xl bg-indigo-100 dark:bg-indigo-900/40 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shadow-sm">
              <Sliders size={22} />
            </div>
            <div>
              <h1 className="text-2xl font-black text-gray-900 dark:text-white tracking-tight">
                Module & Store Governance
              </h1>
              <p className="text-xs text-gray-500 dark:text-gray-400">
                Admin control center for role access, module maintenance freezes, and non-payment store locks.
              </p>
            </div>
          </div>
        </div>

        {/* Global Action Badges */}
        <div className="flex items-center gap-2">
          {maintenanceCount > 0 && (
            <span className="px-3 py-1 rounded-xl bg-amber-100 dark:bg-amber-900/50 text-amber-800 dark:text-amber-300 text-xs font-bold flex items-center gap-1.5 border border-amber-300 dark:border-amber-700">
              <Wrench size={13} /> {maintenanceCount} Modules in Maintenance
            </span>
          )}
          {frozenStoreCount > 0 && (
            <span className="px-3 py-1 rounded-xl bg-red-100 dark:bg-red-900/50 text-red-800 dark:text-red-300 text-xs font-bold flex items-center gap-1.5 border border-red-300 dark:border-red-700">
              <Lock size={13} /> {frozenStoreCount} Stores Frozen
            </span>
          )}
        </div>
      </div>

      {/* Tabs */}
      <div className="flex bg-gray-100 dark:bg-gray-800/80 p-1.5 rounded-2xl gap-1 border border-gray-200 dark:border-gray-700 shadow-inner">
        <button
          onClick={() => setActiveTab('matrix')}
          className={`flex-1 flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl font-bold text-xs sm:text-sm transition-all cursor-pointer ${
            activeTab === 'matrix'
              ? 'bg-white dark:bg-gray-700 text-indigo-600 dark:text-indigo-300 shadow-sm'
              : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'
          }`}
        >
          <Users size={16} />
          <span>Role Module Access Matrix</span>
        </button>

        <button
          onClick={() => setActiveTab('maintenance')}
          className={`flex-1 flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl font-bold text-xs sm:text-sm transition-all cursor-pointer relative ${
            activeTab === 'maintenance'
              ? 'bg-white dark:bg-gray-700 text-amber-600 dark:text-amber-300 shadow-sm'
              : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'
          }`}
        >
          <Wrench size={16} />
          <span>Module Maintenance & Freeze</span>
          {maintenanceCount > 0 && (
            <span className="w-2 h-2 rounded-full bg-amber-500 animate-ping absolute top-2 right-4" />
          )}
        </button>

        <button
          onClick={() => setActiveTab('stores')}
          className={`flex-1 flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl font-bold text-xs sm:text-sm transition-all cursor-pointer relative ${
            activeTab === 'stores'
              ? 'bg-white dark:bg-gray-700 text-red-600 dark:text-red-300 shadow-sm'
              : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'
          }`}
        >
          <Store size={16} />
          <span>Store Payment & Freeze</span>
          {frozenStoreCount > 0 && (
            <span className="w-2 h-2 rounded-full bg-red-500 absolute top-2 right-4" />
          )}
        </button>
      </div>

      {/* TAB 1: ROLE MODULE ACCESS MATRIX */}
      {activeTab === 'matrix' && (
        <div className="space-y-6 animate-fadeIn">
          <div className="bg-white dark:bg-gray-800 rounded-3xl p-6 border border-gray-200/80 dark:border-gray-700 shadow-xs">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6 pb-4 border-b border-gray-100 dark:border-gray-700">
              <div>
                <h3 className="text-lg font-bold text-gray-900 dark:text-white flex items-center gap-2">
                  <Shield className="text-indigo-600 dark:text-indigo-400" size={20} />
                  Role-Based Module Permissions
                </h3>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                  Toggle which modules are accessible for Store Owners, Cashiers, Customers, and Staff across the entire platform.
                </p>
              </div>

              <Button 
                variant="secondary" 
                size="sm" 
                onClick={() => {
                  if (confirm("Reset all role module access to standard recommended defaults?")) {
                    resetRoleAccessToDefaults();
                    setToast("Role module permissions reset to defaults.");
                  }
                }}
                className="text-xs font-bold"
              >
                <RotateCcw size={14} className="mr-1.5" /> Reset to Recommended Defaults
              </Button>
            </div>

            {/* Matrix Table */}
            <div className="overflow-x-auto custom-scrollbar">
              <table className="w-full text-left border-collapse min-w-[700px]">
                <thead>
                  <tr className="border-b border-gray-200 dark:border-gray-700 text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                    <th className="py-3 px-4 w-72">Application Module</th>
                    {rolesList.map(r => (
                      <th key={r.key} className="py-3 px-4 text-center">
                        <div className="flex flex-col items-center">
                          <span className="text-gray-900 dark:text-white font-bold">{r.label}</span>
                          <span className="text-[10px] text-gray-400 font-normal lowercase">{settings.roleAccess[r.key]?.length || 0} modules active</span>
                        </div>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-gray-700/60">
                  {APP_MODULE_DEFINITIONS.map(mod => {
                    const Icon = MODULE_ICONS[mod.key] || LayoutDashboard;
                    const isMaint = settings.maintenance[mod.key]?.isMaintenance;

                    return (
                      <tr key={mod.key} className="hover:bg-gray-50/60 dark:hover:bg-gray-700/30 transition-colors">
                        <td className="py-4 px-4">
                          <div className="flex items-center gap-3">
                            <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                              isMaint ? 'bg-amber-100 dark:bg-amber-900/40 text-amber-600' : 'bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300'
                            }`}>
                              <Icon size={18} />
                            </div>
                            <div>
                              <div className="flex items-center gap-2">
                                <span className="font-bold text-sm text-gray-900 dark:text-white">{mod.label}</span>
                                {isMaint && (
                                  <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-amber-100 dark:bg-amber-900/60 text-amber-700 dark:text-amber-300">
                                    Frozen / Maint
                                  </span>
                                )}
                              </div>
                              <p className="text-xs text-gray-500 dark:text-gray-400 line-clamp-1">{mod.description}</p>
                            </div>
                          </div>
                        </td>

                        {rolesList.map(r => {
                          const isAllowed = settings.roleAccess[r.key]?.includes(mod.key);
                          return (
                            <td key={r.key} className="py-4 px-4 text-center">
                              <button
                                onClick={() => {
                                  toggleRoleAccess(r.key, mod.key);
                                  setToast(`${mod.label} ${isAllowed ? 'disabled' : 'enabled'} for ${r.label}`);
                                }}
                                className={`w-12 h-6.5 rounded-full relative inline-flex items-center transition-colors cursor-pointer focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 ${
                                  isAllowed ? 'bg-emerald-500 dark:bg-emerald-600' : 'bg-gray-300 dark:bg-gray-600'
                                }`}
                                title={`Click to ${isAllowed ? 'disable' : 'enable'} for ${r.label}`}
                              >
                                <span 
                                  className={`inline-block w-5 h-5 rounded-full bg-white shadow-md transform transition-transform ${
                                    isAllowed ? 'translate-x-6' : 'translate-x-1'
                                  }`} 
                                />
                              </button>
                            </td>
                          );
                        })}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Informational Footer */}
            <div className="mt-6 p-4 rounded-2xl bg-indigo-50/60 dark:bg-indigo-950/30 border border-indigo-100 dark:border-indigo-900/50 flex items-start gap-3 text-xs text-indigo-900 dark:text-indigo-300">
              <Sparkles size={18} className="text-indigo-600 dark:text-indigo-400 shrink-0 mt-0.5" />
              <div>
                <p className="font-bold mb-0.5">Real-time Platform Sync</p>
                <p className="text-indigo-800/80 dark:text-indigo-300/80">
                  Changes take effect immediately across all connected client interfaces. When a module is turned off for a role, its navigation tab disappears from their sidebar and direct URL routing is blocked.
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: MODULE MAINTENANCE & FREEZE */}
      {activeTab === 'maintenance' && (
        <div className="space-y-6 animate-fadeIn">
          <div className="bg-white dark:bg-gray-800 rounded-3xl p-6 border border-gray-200/80 dark:border-gray-700 shadow-xs">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6 pb-4 border-b border-gray-100 dark:border-gray-700">
              <div>
                <h3 className="text-lg font-bold text-gray-900 dark:text-white flex items-center gap-2">
                  <Wrench className="text-amber-600 dark:text-amber-400" size={20} />
                  System Module Maintenance & Emergency Freeze
                </h3>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                  Freeze specific modules for regular users while retaining <strong>Super Admin bypass access</strong> for testing and maintenance.
                </p>
              </div>

              <div className="flex items-center gap-2">
                {maintenanceCount > 0 && (
                  <Button 
                    variant="secondary" 
                    size="sm" 
                    onClick={() => {
                      if (confirm("Restore all modules to normal operation?")) {
                        resetAllMaintenance();
                        setToast("All modules restored to active operation.");
                      }
                    }}
                    className="text-xs font-bold"
                  >
                    <CheckCircle2 size={14} className="mr-1.5 text-emerald-600" /> Restore All to Normal
                  </Button>
                )}
              </div>
            </div>

            {/* Module Cards Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {APP_MODULE_DEFINITIONS.map(mod => {
                const Icon = MODULE_ICONS[mod.key] || LayoutDashboard;
                const maintItem = settings.maintenance[mod.key] || { key: mod.key, name: mod.label, isMaintenance: false };
                const isMaint = maintItem.isMaintenance;

                return (
                  <div 
                    key={mod.key} 
                    className={`p-5 rounded-2xl border transition-all ${
                      isMaint 
                        ? 'bg-amber-50/70 dark:bg-amber-950/30 border-amber-300 dark:border-amber-700/60 shadow-md ring-1 ring-amber-400/30' 
                        : 'bg-gray-50/60 dark:bg-gray-900/40 border-gray-200 dark:border-gray-700'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3 mb-3">
                      <div className="flex items-center gap-3">
                        <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${
                          isMaint ? 'bg-amber-500 text-white shadow-sm' : 'bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-200'
                        }`}>
                          <Icon size={20} />
                        </div>
                        <div>
                          <h4 className="font-bold text-sm text-gray-900 dark:text-white">{mod.label}</h4>
                          <span className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md ${
                            isMaint ? 'bg-amber-200 dark:bg-amber-900 text-amber-900 dark:text-amber-200' : 'bg-emerald-100 dark:bg-emerald-900/40 text-emerald-700 dark:text-emerald-300'
                          }`}>
                            {isMaint ? 'Frozen / Maintenance' : 'Active / Online'}
                          </span>
                        </div>
                      </div>

                      {/* Toggle Switch */}
                      <button
                        onClick={() => {
                          if (!isMaint) {
                            openMaintenanceEditor(maintItem);
                          } else {
                            toggleModuleMaintenance(mod.key);
                            setToast(`✅ ${mod.label} restored to normal operation.`);
                          }
                        }}
                        className={`w-12 h-6.5 rounded-full relative inline-flex items-center transition-colors cursor-pointer ${
                          isMaint ? 'bg-amber-500' : 'bg-emerald-500'
                        }`}
                        title={isMaint ? 'End Maintenance' : 'Put into Maintenance'}
                      >
                        <span 
                          className={`inline-block w-5 h-5 rounded-full bg-white shadow-md transform transition-transform ${
                            isMaint ? 'translate-x-6' : 'translate-x-1'
                          }`} 
                        />
                      </button>
                    </div>

                    <p className="text-xs text-gray-500 dark:text-gray-400 mb-3">{mod.description}</p>

                    {isMaint ? (
                      <div className="p-3 rounded-xl bg-amber-100/60 dark:bg-amber-900/40 border border-amber-200 dark:border-amber-800/40 text-xs space-y-1.5 mb-3">
                        <div className="flex items-center gap-1.5 font-bold text-amber-900 dark:text-amber-200">
                          <AlertTriangle size={13} className="text-amber-600" />
                          <span>Blocked for all regular users</span>
                        </div>
                        <p className="text-amber-800 dark:text-amber-300 font-medium">
                          {maintItem.reason || 'Scheduled maintenance'}
                        </p>
                        {maintItem.estimatedTime && (
                          <p className="text-[11px] text-amber-700 dark:text-amber-400 flex items-center gap-1">
                            <Clock size={11} /> Resumption ETA: <strong>{maintItem.estimatedTime}</strong>
                          </p>
                        )}
                      </div>
                    ) : (
                      <div className="p-2.5 rounded-xl bg-emerald-50/60 dark:bg-emerald-950/30 border border-emerald-100 dark:border-emerald-900/40 text-[11px] text-emerald-800 dark:text-emerald-300 flex items-center gap-1.5 mb-3">
                        <CheckCircle2 size={13} className="text-emerald-600 shrink-0" />
                        <span>Operating normally for all permitted roles</span>
                      </div>
                    )}

                    <div className="flex items-center justify-between pt-2 border-t border-gray-200/60 dark:border-gray-700/60">
                      <span className="text-[11px] text-gray-400">
                        {isMaint ? 'Admin bypass enabled' : 'Full access'}
                      </span>
                      {isMaint && (
                        <button 
                          onClick={() => openMaintenanceEditor(maintItem)}
                          className="text-xs text-amber-700 dark:text-amber-400 font-bold hover:underline cursor-pointer"
                        >
                          Edit Notice & ETA
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: STORE PAYMENT & SUBSCRIPTION FREEZE */}
      {activeTab === 'stores' && (
        <div className="space-y-6 animate-fadeIn">
          <div className="bg-white dark:bg-gray-800 rounded-3xl p-6 border border-gray-200/80 dark:border-gray-700 shadow-xs">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6 pb-4 border-b border-gray-100 dark:border-gray-700">
              <div>
                <h3 className="text-lg font-bold text-gray-900 dark:text-white flex items-center gap-2">
                  <Store className="text-red-600 dark:text-red-400" size={20} />
                  Store Subscription Payment & Freeze Control
                </h3>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                  Freeze store accounts whose owners have not paid for platform services, blocking POS & operational access with an unpaid notice.
                </p>
              </div>

              {/* Filters & Search */}
              <div className="flex flex-wrap items-center gap-3">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={16} />
                  <input 
                    type="text" 
                    placeholder="Search store name, ID, owner..." 
                    className="pl-9 pr-4 py-2 rounded-xl text-xs border border-gray-200 dark:border-gray-700 dark:bg-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-red-500 w-56"
                    value={storeSearch}
                    onChange={(e) => setStoreSearch(e.target.value)}
                  />
                </div>

                <div className="flex bg-gray-100 dark:bg-gray-900 p-1 rounded-xl gap-1">
                  {(['all', 'active', 'frozen'] as const).map(f => (
                    <button
                      key={f}
                      onClick={() => setStoreFilter(f)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold capitalize transition-all cursor-pointer ${
                        storeFilter === f 
                          ? 'bg-white dark:bg-gray-800 text-gray-900 dark:text-white shadow-xs' 
                          : 'text-gray-500 hover:text-gray-900 dark:hover:text-white'
                      }`}
                    >
                      {f}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Stores List */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredStores.map(s => {
                const isFrozen = s.status === 'suspended' || s.status === 'frozen' || s.subscriptionStatus === 'frozen' || s.isFrozen === true;
                const monthlyFee = s.monthlyPlanFee || 499;

                return (
                  <div 
                    key={s.id} 
                    className={`rounded-2xl border overflow-hidden transition-all shadow-sm hover:shadow-md ${
                      isFrozen 
                        ? 'bg-red-50/50 dark:bg-red-950/20 border-red-200 dark:border-red-900/60 ring-1 ring-red-400/20' 
                        : 'bg-white dark:bg-gray-800/90 border-gray-200 dark:border-gray-700'
                    }`}
                  >
                    <div className="h-28 bg-gray-100 dark:bg-gray-700 relative">
                      {s.storeImageUrl ? (
                        <img src={s.storeImageUrl} alt={s.name} className="w-full h-full object-cover" />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-gray-400">
                          <Store size={36} />
                        </div>
                      )}
                      
                      <div className="absolute top-3 right-3 flex items-center gap-1.5">
                        <span className={`px-2.5 py-1 rounded-full text-xs font-extrabold shadow-sm flex items-center gap-1 ${
                          isFrozen ? 'bg-red-600 text-white' : 'bg-emerald-600 text-white'
                        }`}>
                          {isFrozen ? <Lock size={12} /> : <Check size={12} />}
                          {isFrozen ? 'Frozen (Unpaid)' : 'Active (Paid)'}
                        </span>
                      </div>
                    </div>

                    <div className="p-5">
                      <div className="flex items-center gap-3 -mt-10 mb-3">
                        <div className="w-14 h-14 rounded-2xl bg-white dark:bg-gray-800 p-1 shadow-md border border-gray-100 dark:border-gray-700 overflow-hidden shrink-0">
                          {s.logoUrl ? (
                            <img src={s.logoUrl} className="w-full h-full object-cover rounded-xl" />
                          ) : (
                            <div className="w-full h-full bg-gray-100 dark:bg-gray-700 rounded-xl flex items-center justify-center text-gray-400">
                              <Store size={22} />
                            </div>
                          )}
                        </div>
                        <div>
                          <h4 className="font-extrabold text-base text-gray-900 dark:text-white leading-tight">{s.name}</h4>
                          <span className="text-xs font-mono text-gray-500">{s.storeId}</span>
                        </div>
                      </div>

                      <div className="space-y-2 text-xs text-gray-600 dark:text-gray-300 mb-4">
                        <div className="flex justify-between py-1 border-b border-gray-100 dark:border-gray-700/60">
                          <span className="text-gray-400">Owner Name:</span>
                          <span className="font-semibold text-gray-800 dark:text-gray-200">{s.ownerName}</span>
                        </div>
                        <div className="flex justify-between py-1 border-b border-gray-100 dark:border-gray-700/60">
                          <span className="text-gray-400">Service Plan / Fee:</span>
                          <span className="font-bold text-gray-900 dark:text-white">₱{monthlyFee.toLocaleString()}/mo</span>
                        </div>
                        <div className="flex justify-between py-1 border-b border-gray-100 dark:border-gray-700/60">
                          <span className="text-gray-400">Payment Status:</span>
                          <span className={`font-bold ${isFrozen ? 'text-red-600 dark:text-red-400' : 'text-emerald-600 dark:text-emerald-400'}`}>
                            {isFrozen ? '⚠️ Overdue / Unpaid' : '✅ Good Standing (Paid)'}
                          </span>
                        </div>

                        {isFrozen && (
                          <div className="p-3 bg-red-100/70 dark:bg-red-950/50 rounded-xl border border-red-200 dark:border-red-800/40 text-red-900 dark:text-red-200 space-y-1">
                            <p className="font-bold flex items-center gap-1">
                              <ShieldAlert size={13} /> {s.freezeReason || 'Service Non-payment'}
                            </p>
                            <p className="text-[11px] text-red-800/80 dark:text-red-300/80 line-clamp-2">
                              {s.freezeNotes || 'Dues overdue. POS and modules locked.'}
                            </p>
                          </div>
                        )}
                      </div>

                      {/* Action Button: Freeze or Start (Unfreeze) */}
                      <div className="pt-2">
                        {isFrozen ? (
                          <Button 
                            onClick={() => handleToggleStoreFreeze(s)}
                            disabled={isProcessingStore}
                            className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-2.5 rounded-xl shadow-md cursor-pointer text-xs"
                          >
                            <Unlock size={14} className="mr-1.5" /> Start Store (Mark Paid & Unfreeze)
                          </Button>
                        ) : (
                          <Button 
                            variant="danger"
                            onClick={() => handleToggleStoreFreeze(s)}
                            disabled={isProcessingStore}
                            className="w-full font-bold py-2.5 rounded-xl text-xs cursor-pointer"
                          >
                            <Lock size={14} className="mr-1.5" /> Freeze Account (Did Not Pay)
                          </Button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* MODAL: FREEZE STORE REASON & CONFIRMATION */}
      {selectedStoreForFreeze && (
        <Modal 
          isOpen={!!selectedStoreForFreeze} 
          onClose={() => setSelectedStoreForFreeze(null)} 
          title={`Freeze Store: ${selectedStoreForFreeze.name}`}
        >
          <div className="space-y-4">
            <div className="p-4 bg-red-50 dark:bg-red-950/40 rounded-2xl border border-red-200 dark:border-red-900/60 text-xs text-red-900 dark:text-red-200">
              <p className="font-bold mb-1 flex items-center gap-1.5">
                <AlertTriangle size={15} /> Non-Payment Store Freeze Confirmation
              </p>
              <p>
                Freezing this store will immediately block the Store Owner and all Cashiers/Staff from running POS transactions, registering credit, and modifying inventory until you unfreeze them.
              </p>
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-600 dark:text-gray-300 uppercase mb-1">
                Freeze Reason
              </label>
              <select 
                value={freezeReason}
                onChange={(e) => setFreezeReason(e.target.value)}
                className="w-full bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-xl px-3 py-2.5 text-sm font-medium outline-none focus:ring-2 focus:ring-red-500"
              >
                <option value="Unpaid Monthly Subscription / Service Fee">Unpaid Monthly Subscription / Service Fee</option>
                <option value="Overdue Platform Dues (2+ Billing Cycles)">Overdue Platform Dues (2+ Billing Cycles)</option>
                <option value="Non-Payment of Water Refilling Module Add-on">Non-Payment of Water Refilling Module Add-on</option>
                <option value="Temporary Suspension by Platform Admin">Temporary Suspension by Platform Admin</option>
                <option value="Custom Reason">Custom Reason...</option>
              </select>
            </div>

            {freezeReason === 'Custom Reason' && (
              <div>
                <label className="block text-xs font-bold text-gray-600 dark:text-gray-300 uppercase mb-1">
                  Specify Reason
                </label>
                <input 
                  type="text"
                  placeholder="Enter custom freeze reason"
                  className="w-full bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-xl px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-red-500"
                  onChange={(e) => setFreezeReason(e.target.value)}
                />
              </div>
            )}

            <div>
              <label className="block text-xs font-bold text-gray-600 dark:text-gray-300 uppercase mb-1">
                Instructions / Notes for Store Owner
              </label>
              <textarea 
                rows={3}
                value={freezeNotes}
                onChange={(e) => setFreezeNotes(e.target.value)}
                className="w-full bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-xl p-3 text-xs outline-none focus:ring-2 focus:ring-red-500"
                placeholder="Message shown to store owner on the lock screen..."
              />
            </div>

            <div className="pt-2 flex gap-3">
              <Button 
                variant="secondary" 
                className="flex-1"
                onClick={() => setSelectedStoreForFreeze(null)}
              >
                Cancel
              </Button>
              <Button 
                variant="danger"
                className="flex-1 font-bold"
                onClick={confirmFreezeStore}
                disabled={isProcessingStore}
              >
                <Lock size={15} className="mr-1.5" /> Confirm & Freeze Store
              </Button>
            </div>
          </div>
        </Modal>
      )}

      {/* MODAL: EDIT MAINTENANCE REASON & ETA */}
      {editingMaintenanceModule && (
        <Modal
          isOpen={!!editingMaintenanceModule}
          onClose={() => setEditingMaintenanceModule(null)}
          title={`Set Maintenance Mode: ${editingMaintenanceModule.name}`}
        >
          <div className="space-y-4">
            <div className="p-4 bg-amber-50 dark:bg-amber-950/40 rounded-2xl border border-amber-200 dark:border-amber-900/60 text-xs text-amber-900 dark:text-amber-200">
              <p className="font-bold mb-1 flex items-center gap-1.5">
                <Wrench size={15} /> Scheduled Maintenance & Feature Freeze
              </p>
              <p>
                Regular users (Store Owners, Cashiers, Customers) will see a maintenance notice when attempting to access this module. <strong>Super Admins retain full bypass access.</strong>
              </p>
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-600 dark:text-gray-300 uppercase mb-1">
                Maintenance Notice Message
              </label>
              <input 
                type="text"
                value={customReason}
                onChange={(e) => setCustomReason(e.target.value)}
                placeholder="e.g. Database index upgrade and inventory sync in progress"
                className="w-full bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-xl px-3 py-2.5 text-sm font-medium outline-none focus:ring-2 focus:ring-amber-500"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-600 dark:text-gray-300 uppercase mb-1">
                Estimated Resumption Time (ETA)
              </label>
              <input 
                type="text"
                value={customEta}
                onChange={(e) => setCustomEta(e.target.value)}
                placeholder="e.g. 30 mins, 2:00 PM, Tomorrow morning"
                className="w-full bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-xl px-3 py-2.5 text-sm font-medium outline-none focus:ring-2 focus:ring-amber-500"
              />
            </div>

            <div className="pt-2 flex gap-3">
              <Button 
                variant="secondary" 
                className="flex-1"
                onClick={() => setEditingMaintenanceModule(null)}
              >
                Cancel
              </Button>
              <Button 
                className="flex-1 bg-amber-600 hover:bg-amber-700 text-white font-bold"
                onClick={saveMaintenanceConfig}
              >
                <Wrench size={15} className="mr-1.5" /> Enable Maintenance Mode
              </Button>
            </div>
          </div>
        </Modal>
      )}

      {toast && <Toast message={toast} onClose={() => setToast(null)} />}
    </div>
  );
};
