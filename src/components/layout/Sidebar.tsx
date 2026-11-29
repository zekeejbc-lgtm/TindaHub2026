import React, { useContext } from 'react';
import { 
  LayoutDashboard, Package, ShoppingBasket, CreditCard, Users, 
  Crown, Store, FileText, Shield, User as UserIcon, Settings, 
  LogOut, Menu, X, Wallet, Sliders, Wrench, Lock, Receipt
} from 'lucide-react';
import { ThemeContext, THEME_COLORS } from '../../context/ThemeContext';
import { User } from '../../types';
import { usePlatformSettings, canUserAccessModule, AppModuleKey } from '../../services/platformSettings';

export type ViewKey = 
  | 'dashboard' 
  | 'inventory' 
  | 'pos' 
  | 'transactions'
  | 'cashout'
  | 'utang' 
  | 'staff' 
  | 'settings' 
  | 'profile' 
  | 'superadmin' 
  | 'stores' 
  | 'applications' 
  | 'security'
  | 'module-control';

interface SidebarProps {
  user: User;
  view: ViewKey;
  setView: (view: ViewKey) => void;
  isCollapsed: boolean;
  setIsCollapsed: (collapsed: boolean) => void;
  logout: () => void;
}

const NavButton = ({ 
  icon: Icon, 
  label, 
  active, 
  collapsed, 
  onClick,
  isMaintenance
}: { 
  icon: any; 
  label: string; 
  active: boolean; 
  collapsed: boolean; 
  onClick: () => void;
  isMaintenance?: boolean;
}) => {
  const { color } = useContext(ThemeContext)!;
  const theme = THEME_COLORS[color];
  
  return (
    <button
      onClick={onClick}
      className={`
        w-full flex items-center justify-between px-3 py-2.5 rounded-xl 
        transition-all duration-200 cursor-pointer
        ${active 
          ? `${theme.primary} text-white shadow-lg` 
          : 'text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700/50'}
        ${collapsed ? 'md:justify-center md:px-0' : ''}
      `}
    >
      <div className="flex items-center gap-3 min-w-0">
        <Icon size={20} className="shrink-0" />
        <span className={`font-medium text-sm truncate ${collapsed ? 'md:hidden' : ''}`}>{label}</span>
      </div>

      {isMaintenance && !collapsed && (
        <span className="text-[10px] font-extrabold px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-600 dark:text-amber-300 flex items-center gap-1">
          <Wrench size={10} /> Maint
        </span>
      )}
    </button>
  );
};

export const Sidebar = ({ user, view, setView, isCollapsed, setIsCollapsed, logout }: SidebarProps) => {
  const { color } = useContext(ThemeContext)!;
  const theme = THEME_COLORS[color];
  const { settings } = usePlatformSettings();
  
  // Close sidebar when clicking nav item on mobile
  const handleNavClick = (v: ViewKey) => {
    setView(v);
    if (window.innerWidth < 768) setIsCollapsed(true);
  };

  // Determine if user is admin level
  const isAdmin = user.role === 'superadmin' || user.role === 'co-admin';

  const isModuleActiveForUser = (key: AppModuleKey) => {
    return canUserAccessModule(user.role, key, settings);
  };

  const isModuleMaint = (key: AppModuleKey) => {
    return !!settings.maintenance[key]?.isMaintenance;
  };

  return (
    <>
      <aside 
        className={`
          fixed md:relative top-0 left-0 h-screen z-30 
          bg-white dark:bg-gray-800 border-r border-gray-100 dark:border-gray-700 
          w-72 md:w-auto
          transform transition-all duration-300 ease-in-out
          ${isCollapsed 
            ? '-translate-x-full md:translate-x-0 md:w-20' 
            : 'translate-x-0 md:w-72'}
          flex flex-col
        `}
      >
        {/* Sidebar Header */}
        <div className="p-4 flex items-center gap-3 border-b border-gray-100 dark:border-gray-700 shrink-0">
          <div className={`w-10 h-10 ${theme.primary} rounded-xl flex items-center justify-center text-white shrink-0 shadow-sm`}>
            <Store size={20} />
          </div>
          <div className={`transition-opacity duration-200 ${isCollapsed ? 'md:hidden' : ''}`}>
            <span className="font-black text-lg text-gray-900 dark:text-white tracking-tight">
              TindaHub
            </span>
            <span className="block text-[10px] text-gray-400 font-bold uppercase tracking-wider">
              {isAdmin ? 'Admin Governance' : 'Store POS & Cloud'}
            </span>
          </div>
        </div>

        {/* Navigation */}
        <nav className="flex-1 p-3 space-y-1 overflow-y-auto custom-scrollbar">
          {/* Dashboard */}
          {(isAdmin || isModuleActiveForUser('dashboard')) && (
            <NavButton 
              icon={LayoutDashboard} 
              label="Dashboard" 
              active={view === 'dashboard'} 
              collapsed={isCollapsed} 
              onClick={() => handleNavClick('dashboard')}
              isMaintenance={isModuleMaint('dashboard')}
            />
          )}
          
          {/* Operations for Regular Users */}
          {!isAdmin && (
            <>
              {isModuleActiveForUser('pos') && (
                <NavButton 
                  icon={ShoppingBasket} 
                  label="POS Register" 
                  active={view === 'pos'} 
                  collapsed={isCollapsed} 
                  onClick={() => handleNavClick('pos')} 
                  isMaintenance={isModuleMaint('pos')}
                />
              )}

              {isModuleActiveForUser('transactions') && (
                <NavButton 
                  icon={Receipt} 
                  label="Transaction History" 
                  active={view === 'transactions'} 
                  collapsed={isCollapsed} 
                  onClick={() => handleNavClick('transactions')} 
                  isMaintenance={isModuleMaint('transactions')}
                />
              )}

              {isModuleActiveForUser('cashout') && (
                <NavButton 
                  icon={Wallet} 
                  label="Cashout / Cashflow" 
                  active={view === 'cashout'} 
                  collapsed={isCollapsed} 
                  onClick={() => handleNavClick('cashout')} 
                  isMaintenance={isModuleMaint('cashout')}
                />
              )}

              {isModuleActiveForUser('inventory') && (
                <NavButton 
                  icon={Package} 
                  label="Inventory" 
                  active={view === 'inventory'} 
                  collapsed={isCollapsed} 
                  onClick={() => handleNavClick('inventory')} 
                  isMaintenance={isModuleMaint('inventory')}
                />
              )}

              {isModuleActiveForUser('utang') && (
                <NavButton 
                  icon={CreditCard} 
                  label="Utang / Credit" 
                  active={view === 'utang'} 
                  collapsed={isCollapsed} 
                  onClick={() => handleNavClick('utang')} 
                  isMaintenance={isModuleMaint('utang')}
                />
              )}

              {isModuleActiveForUser('staff') && (
                <NavButton 
                  icon={Users} 
                  label="Staff Management" 
                  active={view === 'staff'} 
                  collapsed={isCollapsed} 
                  onClick={() => handleNavClick('staff')} 
                  isMaintenance={isModuleMaint('staff')}
                />
              )}
            </>
          )}
          
          {/* Admin Navigation Controls */}
          {isAdmin && (
            <>
              <div className="pt-3 pb-1">
                <p className={`text-[10px] font-bold uppercase tracking-wider text-indigo-500 px-3 ${isCollapsed ? 'md:hidden' : ''}`}>Governance</p>
              </div>
              <NavButton 
                icon={Sliders} 
                label="Module & Access Control" 
                active={view === 'module-control'} 
                collapsed={isCollapsed} 
                onClick={() => handleNavClick('module-control')} 
              />
              <NavButton 
                icon={Store} 
                label="Store Billing & Freeze" 
                active={view === 'stores'} 
                collapsed={isCollapsed} 
                onClick={() => handleNavClick('stores')} 
              />
              <NavButton 
                icon={Crown} 
                label="User Accounts" 
                active={view === 'superadmin'} 
                collapsed={isCollapsed} 
                onClick={() => handleNavClick('superadmin')} 
              />
              <NavButton 
                icon={FileText} 
                label="Store Applications" 
                active={view === 'applications'} 
                collapsed={isCollapsed} 
                onClick={() => handleNavClick('applications')} 
              />
              
              <div className="pt-2 pb-1">
                <p className={`text-[10px] font-bold uppercase tracking-wider text-gray-400 px-3 ${isCollapsed ? 'md:hidden' : ''}`}>System Preview</p>
              </div>
              <NavButton 
                icon={ShoppingBasket} 
                label="POS (Preview)" 
                active={view === 'pos'} 
                collapsed={isCollapsed} 
                onClick={() => handleNavClick('pos')} 
                isMaintenance={isModuleMaint('pos')}
              />
              <NavButton 
                icon={Receipt} 
                label="Transactions (Preview)" 
                active={view === 'transactions'} 
                collapsed={isCollapsed} 
                onClick={() => handleNavClick('transactions')} 
                isMaintenance={isModuleMaint('transactions')}
              />
              <NavButton 
                icon={Wallet} 
                label="Cashout (Preview)" 
                active={view === 'cashout'} 
                collapsed={isCollapsed} 
                onClick={() => handleNavClick('cashout')} 
                isMaintenance={isModuleMaint('cashout')}
              />
              <NavButton 
                icon={Package} 
                label="Inventory (Preview)" 
                active={view === 'inventory'} 
                collapsed={isCollapsed} 
                onClick={() => handleNavClick('inventory')} 
                isMaintenance={isModuleMaint('inventory')}
              />
              <NavButton 
                icon={CreditCard} 
                label="Utang (Preview)" 
                active={view === 'utang'} 
                collapsed={isCollapsed} 
                onClick={() => handleNavClick('utang')} 
                isMaintenance={isModuleMaint('utang')}
              />
            </>
          )}
          
          <div className="pt-3 pb-1">
            <p className={`text-[10px] font-bold uppercase tracking-wider text-gray-400 px-3 ${isCollapsed ? 'md:hidden' : ''}`}>Account</p>
          </div>
          <NavButton icon={UserIcon} label="Profile" active={view === 'profile'} collapsed={isCollapsed} onClick={() => handleNavClick('profile')} />
          <NavButton icon={Settings} label="Settings" active={view === 'settings'} collapsed={isCollapsed} onClick={() => handleNavClick('settings')} />
        </nav>

        {/* User Section */}
        <div className="p-3 border-t border-gray-100 dark:border-gray-700 shrink-0">
          <div 
            className="flex items-center gap-3 p-2 rounded-xl hover:bg-gray-100 dark:hover:bg-gray-700/50 cursor-pointer transition-colors"
            onClick={() => handleNavClick('profile')}
          >
            <div className="w-10 h-10 rounded-full overflow-hidden bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center text-sm font-bold text-white shrink-0 shadow-xs">
              {user.avatarUrl ? (
                <img src={user.avatarUrl} className="w-full h-full object-cover" alt={user.name} />
              ) : (
                (user.name || 'U').charAt(0).toUpperCase()
              )}
            </div>
            <div className={`min-w-0 transition-opacity duration-200 ${isCollapsed ? 'md:hidden' : ''}`}>
              <div className="font-bold text-sm text-gray-900 dark:text-white truncate">{user.name}</div>
              <div className="text-xs text-gray-500 truncate capitalize font-medium">{user.role}</div>
            </div>
          </div>
          <button
            onClick={logout}
            className={`mt-2 w-full flex items-center gap-3 p-2 rounded-xl text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors cursor-pointer ${isCollapsed ? 'md:justify-center' : ''}`}
          >
            <LogOut size={18} />
            <span className={`text-sm font-medium ${isCollapsed ? 'md:hidden' : ''}`}>Logout</span>
          </button>
        </div>
      </aside>

      {/* Mobile Overlay with fade transition */}
      <div 
        className={`md:hidden fixed inset-0 bg-black/40 backdrop-blur-sm z-20 transition-opacity duration-300 ${isCollapsed ? 'opacity-0 pointer-events-none' : 'opacity-100'}`} 
        onClick={() => setIsCollapsed(true)} 
      />

      {/* Mobile Hamburger Button - glides with sidebar */}
      <div 
        className={`md:hidden fixed top-4 z-40 transition-all duration-300 ease-in-out ${isCollapsed ? 'left-4' : 'left-[19rem]'}`}
      >
        <button 
          onClick={() => setIsCollapsed(!isCollapsed)} 
          className="p-2.5 bg-white dark:bg-gray-800 rounded-full shadow-lg border border-gray-100 dark:border-gray-700 hover:scale-105 active:scale-95 transition-transform cursor-pointer"
        >
          {isCollapsed ? <Menu size={20}/> : <X size={20}/>}
        </button>
      </div>
    </>
  );
};
