import React, { useState, useEffect, useContext } from 'react';
import { ThemeProvider, ThemeContext, THEME_COLORS } from './context/ThemeContext';
import { User, StoreProfile, AppModuleKey } from './types';
import { db } from './services/db';
import { useConnectionStatus } from './hooks/useConnectionStatus';
import { 
  usePlatformSettings, 
  canUserAccessModule, 
  checkModuleMaintenance, 
  isStoreServiceFrozen 
} from './services/platformSettings';
import { LandingPage } from './views/LandingPage';
import { Sidebar, ViewKey } from './components/layout/Sidebar';
import { ConnectionBanner } from './components/ui/ConnectionBanner';
import { DashboardView } from './views/DashboardView';
import { ProfileView } from './views/ProfileView';
import { InventoryView } from './views/InventoryView';
import { PosView } from './views/PosView';
import { TransactionHistoryView } from './views/TransactionHistoryView';
import { UtangView } from './views/UtangView';
import { StaffView } from './views/StaffView';
import { SettingsView } from './views/SettingsView';
import { CashoutPage } from './views/CashoutPage';
import { SuperAdminUsers } from './views/superadmin/SuperAdminUsers';
import { SuperAdminStores } from './views/superadmin/SuperAdminStores';
import { SuperAdminApplications } from './views/superadmin/SuperAdminApplications';
import { SuperAdminModuleControl } from './views/superadmin/SuperAdminModuleControl';
import { FeedbackManager } from './components/shared/FeedbackManager';
import { 
  ModuleMaintenanceBlocker, 
  AdminMaintenanceBanner, 
  StoreFrozenBlocker, 
  ModuleAccessDenied 
} from './components/admin/ModuleControlOverlays';

const AppContent = () => {
  const [user, setUser] = useState<User | null>(null);
  const [view, setView] = useState<ViewKey>('dashboard');
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [currentStore, setCurrentStore] = useState<StoreProfile | null>(null);
  const [isLoadingStore, setIsLoadingStore] = useState(false);
  
  const status = useConnectionStatus();
  const { color } = useContext(ThemeContext)!;
  const theme = THEME_COLORS[color];
  const { settings, toggleModuleMaintenance } = usePlatformSettings();

  // Load user from local storage on mount
  useEffect(() => {
    const saved = localStorage.getItem('tindahub_user');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        setUser(parsed);
      } catch (e) {
        localStorage.removeItem('tindahub_user');
      }
    }
  }, []);

  // Fetch current store profile whenever user changes
  const loadUserStore = async () => {
    if (!user || !user.storeId) {
      setCurrentStore(null);
      return;
    }

    try {
      setIsLoadingStore(true);
      const stores = await db.stores.where('storeId').equals(user.storeId).toArray();
      if (stores.length > 0) {
        setCurrentStore(stores[0]);
      } else {
        // Fallback: check all stores
        const allStores = await db.stores.toArray();
        const found = allStores.find(s => s.storeId === user.storeId);
        setCurrentStore(found || null);
      }
    } catch (err) {
      console.error('Error fetching store:', err);
    } finally {
      setIsLoadingStore(false);
    }
  };

  useEffect(() => {
    loadUserStore();
  }, [user?.storeId]);

  const handleLogin = (u: User) => {
    setUser(u);
    localStorage.setItem('tindahub_user', JSON.stringify(u));
    setView('dashboard');
  };

  const handleLogout = () => {
    setUser(null);
    setCurrentStore(null);
    localStorage.removeItem('tindahub_user');
    setView('dashboard');
  };

  if (!user) {
    return (
      <div className={`min-h-screen bg-gray-50 dark:bg-gray-900 text-gray-900 dark:text-white font-sans transition-colors duration-300`}>
        <LandingPage onLogin={handleLogin} />
        <ConnectionBanner status={status} />
      </div>
    );
  }

  const isAdmin = user.role === 'superadmin' || user.role === 'co-admin';

  // Check if the store is frozen due to non-payment of subscription/services
  const storeFreezeInfo = isStoreServiceFrozen(currentStore);
  if (!isAdmin && storeFreezeInfo.isFrozen && currentStore) {
    return (
      <div className="min-h-screen bg-gray-900">
        <StoreFrozenBlocker 
          store={currentStore} 
          user={user} 
          onRefresh={loadUserStore} 
          onLogout={handleLogout} 
        />
        <ConnectionBanner status={status} />
      </div>
    );
  }

  // Helper to wrap a module view with access control and maintenance freeze checks
  const wrapModuleView = (
    moduleKey: AppModuleKey, 
    moduleName: string, 
    viewComponent: React.ReactNode
  ) => {
    // 1. Role Permission Check
    if (!isAdmin && !canUserAccessModule(user.role, moduleKey, settings)) {
      return (
        <ModuleAccessDenied 
          moduleName={moduleName} 
          userRole={user.role} 
          onNavigateHome={() => setView('dashboard')} 
        />
      );
    }

    // 2. Module Maintenance / Freeze Check
    const maintInfo = checkModuleMaintenance(moduleKey, settings);
    if (maintInfo.isMaintenance) {
      if (!isAdmin) {
        // Block regular user
        return (
          <ModuleMaintenanceBlocker 
            moduleName={moduleName} 
            maintenanceInfo={maintInfo} 
            onNavigateHome={() => setView('dashboard')} 
          />
        );
      }
      // Super admin bypass mode - show banner above content
      return (
        <div>
          <AdminMaintenanceBanner 
            moduleName={moduleName} 
            maintenanceInfo={maintInfo} 
            onDisableMaintenance={() => toggleModuleMaintenance(moduleKey)} 
          />
          {viewComponent}
        </div>
      );
    }

    return viewComponent;
  };

  const renderView = () => {
    switch (view) {
      case 'dashboard': 
        return wrapModuleView('dashboard', 'Dashboard & Analytics', <DashboardView user={user} />);
        
      case 'profile': 
        return wrapModuleView('profile', 'User Profile', (
          <ProfileView 
            user={user} 
            onUserUpdate={(u) => { 
              setUser(u); 
              localStorage.setItem('tindahub_user', JSON.stringify(u)); 
            }} 
          />
        ));

      case 'inventory': 
        return wrapModuleView('inventory', 'Inventory Management', <InventoryView user={user} />);

      case 'pos': 
        return wrapModuleView('pos', 'Point of Sale (POS)', <PosView user={user} />);

      case 'transactions':
        return wrapModuleView('transactions', 'Transaction History', <TransactionHistoryView user={user} />);

      case 'cashout':
        return wrapModuleView('cashout', 'Cashout & Cashflow', (
          <CashoutPage 
            user={user} 
            db={db} 
            onNavigate={(v) => setView(v as ViewKey)} 
          />
        ));

      case 'utang': 
        return wrapModuleView('utang', 'Utang / Credit Ledger', <UtangView storeId={user.storeId} />);

      case 'staff': 
        return wrapModuleView('staff', 'Staff & Account Management', <StaffView storeId={user.storeId} />);

      case 'settings': 
        return wrapModuleView('settings', 'Settings & Preferences', <SettingsView user={user} logout={handleLogout} />);

      // Super Admin Governance Views
      case 'module-control': 
        return <SuperAdminModuleControl />;

      case 'superadmin': 
        return <SuperAdminUsers />;

      case 'stores': 
        return <SuperAdminStores />;

      case 'applications': 
        return <SuperAdminApplications />;

      default: 
        return <DashboardView user={user} />;
    }
  };

  return (
    <div className={`flex h-screen bg-gray-50 dark:bg-gray-900 text-gray-900 dark:text-white font-sans overflow-hidden transition-colors duration-300`}>
      <Sidebar 
        user={user} 
        view={view} 
        setView={setView} 
        isCollapsed={isSidebarCollapsed} 
        setIsCollapsed={setIsSidebarCollapsed}
        logout={handleLogout}
      />
      
      <main className="flex-1 flex flex-col h-full relative overflow-hidden">
        <div className="flex-1 overflow-y-auto custom-scrollbar p-4 sm:p-6 lg:p-8 pb-24 sm:pb-8">
          <div className="max-w-7xl mx-auto h-full">
            {renderView()}
          </div>
        </div>
        
        <ConnectionBanner status={status} />
      </main>
    </div>
  );
};

export const App = () => {
  return (
    <ThemeProvider>
      <AppContent />
    </ThemeProvider>
  );
};

export default App;
