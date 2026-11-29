import { useState, useEffect } from 'react';
import { AppModuleKey, PlatformModuleSettings, RoleModuleAccessConfig, ModuleMaintenanceItem, StoreProfile, User } from '../types';

export type { AppModuleKey, PlatformModuleSettings, RoleModuleAccessConfig, ModuleMaintenanceItem };

export const APP_MODULE_DEFINITIONS: { key: AppModuleKey; label: string; description: string; iconName: string; category: string }[] = [
  { key: 'dashboard', label: 'Dashboard & Analytics', description: 'Store performance metrics, sales summaries, and fund charts', iconName: 'LayoutDashboard', category: 'General' },
  { key: 'pos', label: 'Point of Sale (POS)', description: 'Quick barcode checkout, manual basket, cash & digital transactions', iconName: 'ShoppingBasket', category: 'Operations' },
  { key: 'transactions', label: 'Transaction History', description: 'Complete sales transaction ledger, paginated receipts & records', iconName: 'Receipt', category: 'Financial' },
  { key: 'cashout', label: 'Cashout & Cashflow', description: 'Customer e-wallet cashout, agent fees, float & bank reconciliations', iconName: 'Wallet', category: 'Financial' },
  { key: 'inventory', label: 'Inventory Management', description: 'Stock levels, barcode catalog, low-stock warnings, cost pricing', iconName: 'Package', category: 'Operations' },
  { key: 'utang', label: 'Utang / Credit Ledger', description: 'Customer credit recording, partial payments, debtor tracking', iconName: 'CreditCard', category: 'Financial' },
  { key: 'staff', label: 'Staff & Accounts', description: 'Staff role assignments, shift permissions, audit activity logs', iconName: 'Users', category: 'Administration' },
  { key: 'water', label: 'Water Refilling Station', description: 'Water container orders, bottle delivery scheduling, refill batches', iconName: 'Droplets', category: 'Operations' },
  { key: 'settings', label: 'Settings & Configurations', description: 'Hardware scanners, appearance themes, store branding', iconName: 'Settings', category: 'General' },
  { key: 'profile', label: 'User & Store Profile', description: 'Account credentials, personal details, security settings', iconName: 'User', category: 'General' },
];

export const DEFAULT_ROLE_ACCESS: RoleModuleAccessConfig = {
  owner: ['dashboard', 'pos', 'transactions', 'cashout', 'inventory', 'utang', 'staff', 'water', 'settings', 'profile'],
  cashier: ['pos', 'transactions', 'cashout', 'inventory', 'utang', 'settings', 'profile'],
  customer: ['dashboard', 'transactions', 'utang', 'water', 'settings', 'profile'],
  staff: ['pos', 'transactions', 'cashout', 'inventory', 'utang', 'water', 'settings', 'profile']
};

export const DEFAULT_MAINTENANCE_RECORD: Record<AppModuleKey, ModuleMaintenanceItem> = {
  dashboard: { key: 'dashboard', name: 'Dashboard & Analytics', isMaintenance: false, reason: '', estimatedTime: '' },
  pos: { key: 'pos', name: 'Point of Sale (POS)', isMaintenance: false, reason: '', estimatedTime: '' },
  transactions: { key: 'transactions', name: 'Transaction History', isMaintenance: false, reason: '', estimatedTime: '' },
  cashout: { key: 'cashout', name: 'Cashout & Cashflow', isMaintenance: false, reason: '', estimatedTime: '' },
  inventory: { key: 'inventory', name: 'Inventory Management', isMaintenance: false, reason: '', estimatedTime: '' },
  utang: { key: 'utang', name: 'Utang / Credit Ledger', isMaintenance: false, reason: '', estimatedTime: '' },
  staff: { key: 'staff', name: 'Staff & Accounts', isMaintenance: false, reason: '', estimatedTime: '' },
  water: { key: 'water', name: 'Water Refilling Station', isMaintenance: false, reason: '', estimatedTime: '' },
  settings: { key: 'settings', name: 'Settings & Configurations', isMaintenance: false, reason: '', estimatedTime: '' },
  profile: { key: 'profile', name: 'User & Store Profile', isMaintenance: false, reason: '', estimatedTime: '' }
};

const STORAGE_KEY = 'sari_platform_module_settings_v2';
const EVENT_NAME = 'sari-platform-settings-updated';

export function getPlatformSettings(): PlatformModuleSettings {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      return {
        roleAccess: {
          owner: Array.isArray(parsed.roleAccess?.owner) ? parsed.roleAccess.owner : DEFAULT_ROLE_ACCESS.owner,
          cashier: Array.isArray(parsed.roleAccess?.cashier) ? parsed.roleAccess.cashier : DEFAULT_ROLE_ACCESS.cashier,
          customer: Array.isArray(parsed.roleAccess?.customer) ? parsed.roleAccess.customer : DEFAULT_ROLE_ACCESS.customer,
          staff: Array.isArray(parsed.roleAccess?.staff) ? parsed.roleAccess.staff : DEFAULT_ROLE_ACCESS.staff
        },
        maintenance: {
          ...DEFAULT_MAINTENANCE_RECORD,
          ...(parsed.maintenance || {})
        }
      };
    }
  } catch (e) {
    console.error('Error loading platform settings:', e);
  }
  return {
    roleAccess: { ...DEFAULT_ROLE_ACCESS },
    maintenance: { ...DEFAULT_MAINTENANCE_RECORD }
  };
}

export function savePlatformSettings(settings: PlatformModuleSettings): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
    window.dispatchEvent(new CustomEvent(EVENT_NAME, { detail: settings }));
  } catch (e) {
    console.error('Error saving platform settings:', e);
  }
}

export function canUserAccessModule(
  userOrRole: User | string, 
  moduleKey: AppModuleKey, 
  settings?: PlatformModuleSettings
): boolean {
  let role: string;
  let customAllowed: AppModuleKey[] | undefined;

  if (typeof userOrRole === 'string') {
    role = userOrRole;
  } else if (userOrRole && typeof userOrRole === 'object') {
    role = userOrRole.role;
    customAllowed = userOrRole.allowedModules as AppModuleKey[] | undefined;
  } else {
    return false;
  }

  // Superadmins always have full access
  if (role === 'superadmin' || role === 'co-admin') return true;
  
  // Store owner has access to all configured owner modules
  if (role === 'owner') {
    const currentSettings = settings || getPlatformSettings();
    return currentSettings.roleAccess.owner.includes(moduleKey);
  }

  // Profile is always accessible for every logged-in user
  if (moduleKey === 'profile') return true;

  // If specific allowed modules are defined for this staff member
  if (customAllowed && Array.isArray(customAllowed) && customAllowed.length > 0) {
    return customAllowed.includes(moduleKey);
  }

  // Fallback to role-based access config
  const currentSettings = settings || getPlatformSettings();
  const normalizedRole = (role === 'manager' ? 'owner' : role) as keyof RoleModuleAccessConfig;
  const allowedList = currentSettings.roleAccess[normalizedRole] || currentSettings.roleAccess.staff || [];
  
  return allowedList.includes(moduleKey);
}

export function getUserAllowedModules(
  user: User | null | undefined, 
  settings?: PlatformModuleSettings
): AppModuleKey[] {
  if (!user) return [];
  if (user.role === 'superadmin' || user.role === 'co-admin') {
    return APP_MODULE_DEFINITIONS.map(m => m.key);
  }

  if (user.role === 'owner') {
    const currentSettings = settings || getPlatformSettings();
    return currentSettings.roleAccess.owner;
  }

  if (user.allowedModules && Array.isArray(user.allowedModules) && user.allowedModules.length > 0) {
    const list = [...user.allowedModules];
    if (!list.includes('profile')) list.push('profile');
    return list;
  }

  const currentSettings = settings || getPlatformSettings();
  const normalizedRole = (user.role === 'manager' ? 'owner' : user.role) as keyof RoleModuleAccessConfig;
  const list = currentSettings.roleAccess[normalizedRole] || currentSettings.roleAccess.staff || [];
  return list;
}

export function checkModuleMaintenance(moduleKey: AppModuleKey, settings?: PlatformModuleSettings): ModuleMaintenanceItem {
  const currentSettings = settings || getPlatformSettings();
  return currentSettings.maintenance[moduleKey] || {
    key: moduleKey,
    name: moduleKey,
    isMaintenance: false
  };
}

export function isStoreServiceFrozen(store: StoreProfile | null | undefined): { isFrozen: boolean; reason?: string; notes?: string; frozenAt?: number } {
  if (!store) return { isFrozen: false };
  
  const isFrozen = store.status === 'suspended' || 
                   store.status === 'frozen' || 
                   store.subscriptionStatus === 'frozen' || 
                   store.isFrozen === true;
                   
  return {
    isFrozen,
    reason: store.freezeReason || 'Unpaid Monthly Service Fee / Delinquent Account',
    notes: store.freezeNotes || 'Please settle your overdue platform service subscription to resume store operations.',
    frozenAt: store.frozenAt
  };
}

export function usePlatformSettings() {
  const [settings, setSettings] = useState<PlatformModuleSettings>(getPlatformSettings);

  useEffect(() => {
    const handleUpdate = (e: CustomEvent<PlatformModuleSettings>) => {
      if (e.detail) {
        setSettings(e.detail);
      } else {
        setSettings(getPlatformSettings());
      }
    };

    window.addEventListener(EVENT_NAME as any, handleUpdate as any);
    window.addEventListener('storage', () => setSettings(getPlatformSettings()));

    return () => {
      window.removeEventListener(EVENT_NAME as any, handleUpdate as any);
    };
  }, []);

  const toggleRoleAccess = (role: 'owner' | 'cashier' | 'customer' | 'staff', moduleKey: AppModuleKey) => {
    const currentRoleList = [...(settings.roleAccess[role] || [])];
    const index = currentRoleList.indexOf(moduleKey);
    let updatedRoleList: AppModuleKey[];
    
    if (index >= 0) {
      updatedRoleList = currentRoleList.filter(k => k !== moduleKey);
    } else {
      updatedRoleList = [...currentRoleList, moduleKey];
    }

    const newSettings: PlatformModuleSettings = {
      ...settings,
      roleAccess: {
        ...settings.roleAccess,
        [role]: updatedRoleList
      }
    };

    setSettings(newSettings);
    savePlatformSettings(newSettings);
  };

  const setRoleModules = (role: 'owner' | 'cashier' | 'customer' | 'staff', modules: AppModuleKey[]) => {
    const newSettings: PlatformModuleSettings = {
      ...settings,
      roleAccess: {
        ...settings.roleAccess,
        [role]: modules
      }
    };
    setSettings(newSettings);
    savePlatformSettings(newSettings);
  };

  const toggleModuleMaintenance = (moduleKey: AppModuleKey, reason?: string, estimatedTime?: string) => {
    const currentItem = settings.maintenance[moduleKey] || { key: moduleKey, name: moduleKey, isMaintenance: false };
    const nextStatus = !currentItem.isMaintenance;

    const newSettings: PlatformModuleSettings = {
      ...settings,
      maintenance: {
        ...settings.maintenance,
        [moduleKey]: {
          ...currentItem,
          isMaintenance: nextStatus,
          reason: nextStatus ? (reason || 'Module undergoing scheduled system maintenance') : '',
          estimatedTime: nextStatus ? (estimatedTime || 'Short maintenance window') : '',
          updatedAt: Date.now(),
          updatedBy: 'Admin'
        }
      }
    };

    setSettings(newSettings);
    savePlatformSettings(newSettings);
  };

  const updateMaintenanceDetails = (moduleKey: AppModuleKey, details: Partial<ModuleMaintenanceItem>) => {
    const currentItem = settings.maintenance[moduleKey] || { key: moduleKey, name: moduleKey, isMaintenance: false };
    
    const newSettings: PlatformModuleSettings = {
      ...settings,
      maintenance: {
        ...settings.maintenance,
        [moduleKey]: {
          ...currentItem,
          ...details,
          updatedAt: Date.now()
        }
      }
    };

    setSettings(newSettings);
    savePlatformSettings(newSettings);
  };

  const resetRoleAccessToDefaults = () => {
    const newSettings: PlatformModuleSettings = {
      ...settings,
      roleAccess: { ...DEFAULT_ROLE_ACCESS }
    };
    setSettings(newSettings);
    savePlatformSettings(newSettings);
  };

  const resetAllMaintenance = () => {
    const newSettings: PlatformModuleSettings = {
      ...settings,
      maintenance: { ...DEFAULT_MAINTENANCE_RECORD }
    };
    setSettings(newSettings);
    savePlatformSettings(newSettings);
  };

  return {
    settings,
    toggleRoleAccess,
    setRoleModules,
    toggleModuleMaintenance,
    updateMaintenanceDetails,
    resetRoleAccessToDefaults,
    resetAllMaintenance
  };
}
