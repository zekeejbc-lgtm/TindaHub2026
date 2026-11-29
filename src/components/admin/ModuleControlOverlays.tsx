import React, { useState } from 'react';
import { 
  Wrench, AlertTriangle, ShieldAlert, Clock, RefreshCw, 
  ArrowLeft, LogOut, CheckCircle2, Lock, Store, Sparkles, 
  PhoneCall, ExternalLink, ShieldCheck, PowerOff
} from 'lucide-react';
import { Button } from '../ui/Button';
import { Badge } from '../ui/Badge';
import { ModuleMaintenanceItem, StoreProfile, User } from '../../types';

interface ModuleMaintenanceBlockerProps {
  moduleName: string;
  maintenanceInfo?: ModuleMaintenanceItem;
  onNavigateHome: () => void;
}

export const ModuleMaintenanceBlocker: React.FC<ModuleMaintenanceBlockerProps> = ({
  moduleName,
  maintenanceInfo,
  onNavigateHome
}) => {
  return (
    <div className="min-h-[70vh] flex items-center justify-center p-4 sm:p-6 animate-fadeIn">
      <div className="w-full max-w-lg bg-white dark:bg-gray-800 rounded-3xl border border-amber-200 dark:border-amber-900/60 shadow-xl overflow-hidden text-center p-8 relative">
        <div className="absolute -top-12 -right-12 w-36 h-36 bg-amber-400/10 rounded-full blur-2xl pointer-events-none" />
        <div className="absolute -bottom-12 -left-12 w-36 h-36 bg-orange-400/10 rounded-full blur-2xl pointer-events-none" />

        <div className="w-20 h-20 mx-auto rounded-3xl bg-amber-50 dark:bg-amber-900/30 border border-amber-200 dark:border-amber-700/50 flex items-center justify-center text-amber-600 dark:text-amber-400 shadow-inner mb-6">
          <Wrench size={38} className="animate-pulse" />
        </div>

        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-100 dark:bg-amber-900/50 text-amber-800 dark:text-amber-300 text-xs font-bold uppercase tracking-wider mb-3">
          <Clock size={13} /> Module Under Maintenance
        </div>

        <h2 className="text-2xl font-black text-gray-900 dark:text-white tracking-tight mb-2">
          {moduleName} is Temporarily Frozen
        </h2>

        <p className="text-gray-600 dark:text-gray-300 text-sm leading-relaxed mb-6">
          {maintenanceInfo?.reason || 'The platform administrator has placed this module into scheduled maintenance for database optimizations and system updates.'}
        </p>

        {maintenanceInfo?.estimatedTime && (
          <div className="mb-6 p-3.5 bg-amber-50/80 dark:bg-amber-950/40 rounded-2xl border border-amber-200/60 dark:border-amber-800/40 flex items-center justify-center gap-2 text-xs font-semibold text-amber-900 dark:text-amber-200">
            <Clock size={16} className="text-amber-600 dark:text-amber-400 shrink-0" />
            <span>Estimated Resumption: <strong>{maintenanceInfo.estimatedTime}</strong></span>
          </div>
        )}

        <div className="p-4 bg-gray-50 dark:bg-gray-900/60 rounded-2xl border border-gray-100 dark:border-gray-800 text-xs text-gray-500 dark:text-gray-400 mb-6">
          🛡️ All other active modules and transactions remain safe and secure. Access will automatically resume once the administrator completes maintenance.
        </div>

        <div className="flex flex-col sm:flex-row gap-3 justify-center">
          <Button 
            onClick={onNavigateHome} 
            className="w-full sm:w-auto bg-amber-600 hover:bg-amber-700 text-white font-bold py-2.5 px-6 rounded-xl shadow-md cursor-pointer"
          >
            <ArrowLeft size={16} className="mr-2" /> Back to Dashboard
          </Button>
          <Button 
            variant="secondary" 
            onClick={() => window.location.reload()} 
            className="w-full sm:w-auto font-bold py-2.5 px-6 rounded-xl cursor-pointer"
          >
            <RefreshCw size={16} className="mr-2" /> Check Status
          </Button>
        </div>
      </div>
    </div>
  );
};

interface AdminMaintenanceBannerProps {
  moduleName: string;
  maintenanceInfo?: ModuleMaintenanceItem;
  onDisableMaintenance?: () => void;
}

export const AdminMaintenanceBanner: React.FC<AdminMaintenanceBannerProps> = ({
  moduleName,
  maintenanceInfo,
  onDisableMaintenance
}) => {
  return (
    <div className="mb-6 p-4 rounded-2xl bg-amber-500/10 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-700/60 shadow-xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 animate-fadeIn">
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl bg-amber-500 text-white flex items-center justify-center shrink-0 shadow-sm">
          <ShieldCheck size={22} />
        </div>
        <div>
          <div className="flex items-center gap-2">
            <span className="text-xs font-extrabold uppercase px-2 py-0.5 rounded bg-amber-200 dark:bg-amber-900 text-amber-900 dark:text-amber-200">
              Admin Bypass Active
            </span>
            <span className="text-sm font-bold text-gray-900 dark:text-white">
              {moduleName} is Frozen for Regular Users
            </span>
          </div>
          <p className="text-xs text-amber-800 dark:text-amber-300 mt-0.5">
            {maintenanceInfo?.reason ? `Reason: "${maintenanceInfo.reason}"` : 'Regular store owners, cashiers, and customers are currently blocked from accessing this module.'}
            {maintenanceInfo?.estimatedTime && ` (ETA: ${maintenanceInfo.estimatedTime})`}
          </p>
        </div>
      </div>

      {onDisableMaintenance && (
        <Button 
          size="sm" 
          onClick={onDisableMaintenance}
          className="bg-amber-600 hover:bg-amber-700 text-white font-bold whitespace-nowrap shadow-sm text-xs cursor-pointer"
        >
          <PowerOff size={14} className="mr-1.5" /> End Maintenance
        </Button>
      )}
    </div>
  );
};

interface StoreFrozenBlockerProps {
  store: StoreProfile;
  user: User;
  onRefresh: () => void;
  onLogout: () => void;
}

export const StoreFrozenBlocker: React.FC<StoreFrozenBlockerProps> = ({
  store,
  user,
  onRefresh,
  onLogout
}) => {
  const [checking, setChecking] = useState(false);
  const [contactOpen, setContactOpen] = useState(false);

  const handleRefresh = async () => {
    setChecking(true);
    await new Promise(r => setTimeout(r, 600));
    onRefresh();
    setChecking(false);
  };

  const reason = store.freezeReason || 'Unpaid Platform Subscription & Service Fee';
  const notes = store.freezeNotes || 'Your store account services have been temporarily frozen due to pending monthly subscription payment.';

  return (
    <div className="min-h-screen w-full bg-gradient-to-br from-red-50 via-gray-50 to-orange-50 dark:from-gray-950 dark:via-red-950/20 dark:to-gray-900 flex items-center justify-center p-4 sm:p-6 z-50">
      <div className="w-full max-w-xl bg-white dark:bg-gray-800 rounded-3xl border border-red-200 dark:border-red-900/60 shadow-2xl overflow-hidden p-6 sm:p-8 text-center relative">
        <div className="absolute top-0 left-0 right-0 h-2 bg-gradient-to-r from-red-500 via-orange-500 to-red-600" />
        
        <div className="w-20 h-20 mx-auto rounded-3xl bg-red-50 dark:bg-red-900/30 border border-red-200 dark:border-red-700/50 flex items-center justify-center text-red-600 dark:text-red-400 shadow-inner mb-5">
          <ShieldAlert size={42} />
        </div>

        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-red-100 dark:bg-red-900/50 text-red-800 dark:text-red-200 text-xs font-bold uppercase tracking-wider mb-3">
          <Lock size={13} /> Account Frozen: Unpaid Services
        </div>

        <h1 className="text-2xl sm:text-3xl font-black text-gray-900 dark:text-white tracking-tight mb-2">
          {store.name || 'Store Services Suspended'}
        </h1>

        <p className="text-gray-600 dark:text-gray-300 text-sm leading-relaxed mb-6">
          Access to POS, Inventory, Credit Ledger, and Cashflow operations has been frozen by the platform administrator due to unpaid service fees.
        </p>

        <div className="p-5 bg-red-50/80 dark:bg-red-950/40 rounded-2xl border border-red-200/80 dark:border-red-900/40 text-left space-y-2 mb-6">
          <div className="flex justify-between items-center text-xs text-red-900 dark:text-red-200 font-bold border-b border-red-200/60 dark:border-red-800/40 pb-2">
            <span>Freeze Reason</span>
            <span className="font-mono text-red-600 dark:text-red-400">{store.storeId}</span>
          </div>
          <p className="text-sm font-semibold text-gray-900 dark:text-white">
            {reason}
          </p>
          <p className="text-xs text-gray-600 dark:text-gray-300">
            {notes}
          </p>
          {store.frozenAt && (
            <p className="text-[11px] text-gray-400 pt-1">
              Frozen on: {new Date(store.frozenAt).toLocaleDateString()} at {new Date(store.frozenAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
            </p>
          )}
        </div>

        <div className="p-4 bg-gray-50 dark:bg-gray-900/60 rounded-2xl border border-gray-100 dark:border-gray-800 text-left text-xs text-gray-600 dark:text-gray-300 mb-6 space-y-1.5">
          <p className="font-bold text-gray-800 dark:text-gray-200">How to Reactivate:</p>
          <ul className="list-disc pl-4 space-y-1 text-gray-500 dark:text-gray-400">
            <li>Settle your monthly software subscription or outstanding platform fees with the administrator.</li>
            <li>Once payment is verified, the administrator will instantly start and unfreeze your store.</li>
            <li>Click <strong>Check Status / Refresh</strong> below to resume operations immediately.</li>
          </ul>
        </div>

        <div className="flex flex-col sm:flex-row gap-3 justify-center">
          <Button 
            onClick={handleRefresh} 
            disabled={checking}
            className="w-full sm:w-auto bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-3 px-6 rounded-xl shadow-md cursor-pointer flex-1"
          >
            <RefreshCw size={16} className={`mr-2 ${checking ? 'animate-spin' : ''}`} /> 
            {checking ? 'Checking Status...' : 'Check Status / Refresh'}
          </Button>

          <Button 
            variant="secondary"
            onClick={() => setContactOpen(true)}
            className="w-full sm:w-auto font-bold py-3 px-5 rounded-xl cursor-pointer"
          >
            <PhoneCall size={16} className="mr-1.5" /> Contact Admin
          </Button>

          <Button 
            variant="danger"
            onClick={onLogout}
            className="w-full sm:w-auto font-bold py-3 px-5 rounded-xl cursor-pointer"
          >
            <LogOut size={16} className="mr-1.5" /> Sign Out
          </Button>
        </div>

        {contactOpen && (
          <div className="mt-6 p-4 bg-blue-50 dark:bg-blue-950/40 rounded-2xl border border-blue-200 dark:border-blue-800/40 text-left animate-fadeIn">
            <h4 className="font-bold text-sm text-blue-900 dark:text-blue-200 mb-1 flex items-center gap-1.5">
              <PhoneCall size={15} /> Platform Billing & Support Support
            </h4>
            <p className="text-xs text-blue-800 dark:text-blue-300 mb-2">
              Please contact the Super Admin team via email or support hotline to submit payment confirmation receipt.
            </p>
            <div className="text-xs font-mono text-gray-700 dark:text-gray-300 space-y-0.5">
              <div>Email: <strong>billing@tindahub.ph</strong> / <strong>admin@tindahub.ph</strong></div>
              <div>Hotline / GCash: <strong>0917-888-SARI (7274)</strong></div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

interface ModuleAccessDeniedProps {
  moduleName: string;
  userRole: string;
  onNavigateHome: () => void;
}

export const ModuleAccessDenied: React.FC<ModuleAccessDeniedProps> = ({
  moduleName,
  userRole,
  onNavigateHome
}) => {
  return (
    <div className="min-h-[60vh] flex items-center justify-center p-6 text-center animate-fadeIn">
      <div className="max-w-md bg-white dark:bg-gray-800 rounded-3xl p-8 border border-gray-200 dark:border-gray-700 shadow-lg">
        <div className="w-16 h-16 mx-auto rounded-2xl bg-gray-100 dark:bg-gray-700 flex items-center justify-center text-gray-500 mb-4">
          <Lock size={32} />
        </div>
        <Badge color="yellow" className="mb-2">Access Restricted</Badge>
        <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-2">
          {moduleName} is Disabled
        </h2>
        <p className="text-sm text-gray-500 dark:text-gray-400 mb-6">
          Your role (<span className="font-semibold capitalize text-gray-700 dark:text-gray-300">{userRole}</span>) does not currently have permission to access this module as configured by the platform administrator.
        </p>
        <Button onClick={onNavigateHome} className="w-full bg-gray-900 dark:bg-gray-100 dark:text-gray-900 text-white font-bold py-2.5 rounded-xl cursor-pointer">
          <ArrowLeft size={16} className="mr-2" /> Return to Dashboard
        </Button>
      </div>
    </div>
  );
};
