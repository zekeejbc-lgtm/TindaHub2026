import React, { useState, useEffect, useContext } from 'react';
import { 
  User as UserIcon, Mail, Phone, MapPin, Lock, CheckCircle2, 
  AlertCircle, Shield, ShoppingBasket, Receipt, Droplets, 
  Package, CreditCard, Wallet, LayoutDashboard, Settings, 
  Users, Eye, EyeOff, Sparkles, X, Check
} from 'lucide-react';
import { ThemeContext, THEME_COLORS } from '../../context/ThemeContext';
import { User, Role, AppModuleKey } from '../../types';
import { db } from '../../services/db';
import { ValidationHelpers } from '../../services/ValidationHelpers';
import { PasswordStrengthIndicator } from '../ui/PasswordStrengthIndicator';
import { upsertUserProfile } from '../../firebase';
import { Modal } from '../ui/Modal';
import { APP_MODULE_DEFINITIONS } from '../../services/platformSettings';

interface StaffAccountModalProps {
  isOpen: boolean;
  onClose: () => void;
  storeId: string;
  initialModule?: AppModuleKey;
  editingStaff?: User | null;
  onStaffSaved: (savedUser: User) => void;
}

const MODULE_CARD_CONFIG: { 
  key: AppModuleKey; 
  label: string; 
  desc: string; 
  icon: any; 
  colorClass: string; 
  bgLight: string;
}[] = [
  { 
    key: 'pos', 
    label: 'Point of Sale (POS)', 
    desc: 'Cashier checkout, barcode scanning, cart & payment acceptance', 
    icon: ShoppingBasket, 
    colorClass: 'text-blue-600 dark:text-blue-400',
    bgLight: 'bg-blue-50 dark:bg-blue-900/20 border-blue-200 dark:border-blue-800'
  },
  { 
    key: 'transactions', 
    label: 'Transaction History', 
    desc: 'Sales ledger, customer receipts, and transaction audit records', 
    icon: Receipt, 
    colorClass: 'text-indigo-600 dark:text-indigo-400',
    bgLight: 'bg-indigo-50 dark:bg-indigo-900/20 border-indigo-200 dark:border-indigo-800'
  },
  { 
    key: 'water', 
    label: 'Water Refilling Station', 
    desc: 'Water orders, refill dispatch, hotline info, riders & container rates', 
    icon: Droplets, 
    colorClass: 'text-cyan-600 dark:text-cyan-400',
    bgLight: 'bg-cyan-50 dark:bg-cyan-900/20 border-cyan-200 dark:border-cyan-800'
  },
  { 
    key: 'inventory', 
    label: 'Inventory Management', 
    desc: 'Stock counts, adding products, barcodes, cost pricing & low stock', 
    icon: Package, 
    colorClass: 'text-amber-600 dark:text-amber-400',
    bgLight: 'bg-amber-50 dark:bg-amber-900/20 border-amber-200 dark:border-amber-800'
  },
  { 
    key: 'utang', 
    label: 'Utang / Credit Ledger', 
    desc: 'Customer credit recording, partial payments, debtor tracking', 
    icon: CreditCard, 
    colorClass: 'text-rose-600 dark:text-rose-400',
    bgLight: 'bg-rose-50 dark:bg-rose-900/20 border-rose-200 dark:border-rose-800'
  },
  { 
    key: 'cashout', 
    label: 'Cashout & Cashflow', 
    desc: 'E-wallet cashouts, agent commission rates, float & drawer cash', 
    icon: Wallet, 
    colorClass: 'text-emerald-600 dark:text-emerald-400',
    bgLight: 'bg-emerald-50 dark:bg-emerald-900/20 border-emerald-200 dark:border-emerald-800'
  },
  { 
    key: 'dashboard', 
    label: 'Dashboard & Analytics', 
    desc: 'Sales performance summaries, charts, and revenue statistics', 
    icon: LayoutDashboard, 
    colorClass: 'text-violet-600 dark:text-violet-400',
    bgLight: 'bg-violet-50 dark:bg-violet-900/20 border-violet-200 dark:border-violet-800'
  },
  { 
    key: 'staff', 
    label: 'Staff Management', 
    desc: 'Managing team members and staff account permissions', 
    icon: Users, 
    colorClass: 'text-teal-600 dark:text-teal-400',
    bgLight: 'bg-teal-50 dark:bg-teal-900/20 border-teal-200 dark:border-teal-800'
  },
  { 
    key: 'settings', 
    label: 'Store Settings', 
    desc: 'Store profile details, thermal receipt printer, and preferences', 
    icon: Settings, 
    colorClass: 'text-gray-600 dark:text-gray-400',
    bgLight: 'bg-gray-50 dark:bg-gray-800 border-gray-200 dark:border-gray-700'
  }
];

export const StaffAccountModal: React.FC<StaffAccountModalProps> = ({
  isOpen,
  onClose,
  storeId,
  initialModule,
  editingStaff,
  onStaffSaved
}) => {
  const { color } = useContext(ThemeContext)!;
  const theme = THEME_COLORS[color];

  // Form Fields
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [roleTitle, setRoleTitle] = useState('');
  const [role, setRole] = useState<Role>('cashier');
  const [selectedModules, setSelectedModules] = useState<AppModuleKey[]>([]);
  const [isActive, setIsActive] = useState(true);

  // UI state
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Initialize or reset form
  useEffect(() => {
    if (isOpen) {
      setError(null);
      if (editingStaff) {
        setName(editingStaff.name || '');
        setEmail(editingStaff.email || '');
        setPhone(editingStaff.contact || editingStaff.phone || '');
        setAddress(editingStaff.address || '');
        setPassword(editingStaff.password || '');
        setConfirmPassword(editingStaff.password || '');
        setRoleTitle(editingStaff.assignedRoleTitle || '');
        setRole(editingStaff.role || 'cashier');
        setSelectedModules(editingStaff.allowedModules || (initialModule ? [initialModule] : ['pos', 'transactions']));
        setIsActive(editingStaff.isActive !== false && editingStaff.status !== 'suspended');
      } else {
        setName('');
        setEmail('');
        setPhone('');
        setAddress('');
        setPassword('');
        setConfirmPassword('');
        setRole('cashier');
        setIsActive(true);
        
        if (initialModule) {
          if (initialModule === 'pos') {
            setSelectedModules(['pos', 'transactions']);
            setRoleTitle('POS Cashier');
            setRole('cashier');
          } else if (initialModule === 'water') {
            setSelectedModules(['water']);
            setRoleTitle('Water Station Operator');
            setRole('water_operator');
          } else if (initialModule === 'inventory') {
            setSelectedModules(['inventory']);
            setRoleTitle('Inventory Clerk');
            setRole('inventory_clerk');
          } else if (initialModule === 'utang') {
            setSelectedModules(['utang']);
            setRoleTitle('Credit & Collection Officer');
            setRole('credit_officer');
          } else if (initialModule === 'cashout') {
            setSelectedModules(['cashout']);
            setRoleTitle('Cashout Agent');
            setRole('cashier');
          } else {
            setSelectedModules([initialModule]);
            setRoleTitle('Store Staff');
            setRole('staff');
          }
        } else {
          setSelectedModules(['pos', 'transactions']);
          setRoleTitle('Store Cashier');
          setRole('cashier');
        }
      }
    }
  }, [isOpen, editingStaff, initialModule]);

  // Preset Handlers
  const applyPreset = (preset: 'cashier' | 'water' | 'inventory' | 'credit' | 'cashout' | 'manager') => {
    switch (preset) {
      case 'cashier':
        setSelectedModules(['pos', 'transactions']);
        setRole('cashier');
        if (!roleTitle || roleTitle === 'Store Staff') setRoleTitle('POS Cashier');
        break;
      case 'water':
        setSelectedModules(['water']);
        setRole('water_operator');
        if (!roleTitle || roleTitle === 'Store Staff') setRoleTitle('Water Refilling Operator');
        break;
      case 'inventory':
        setSelectedModules(['inventory']);
        setRole('inventory_clerk');
        if (!roleTitle || roleTitle === 'Store Staff') setRoleTitle('Stock & Inventory Clerk');
        break;
      case 'credit':
        setSelectedModules(['utang']);
        setRole('credit_officer');
        if (!roleTitle || roleTitle === 'Store Staff') setRoleTitle('Credit & Utang Officer');
        break;
      case 'cashout':
        setSelectedModules(['cashout']);
        setRole('cashier');
        if (!roleTitle || roleTitle === 'Store Staff') setRoleTitle('E-Wallet Cashout Agent');
        break;
      case 'manager':
        setSelectedModules(['dashboard', 'pos', 'transactions', 'water', 'inventory', 'utang', 'cashout', 'staff', 'settings']);
        setRole('manager');
        if (!roleTitle || roleTitle === 'Store Staff') setRoleTitle('Store Assistant Manager');
        break;
    }
  };

  const toggleModule = (key: AppModuleKey) => {
    setSelectedModules(prev => 
      prev.includes(key) ? prev.filter(k => k !== key) : [...prev, key]
    );
  };

  const passwordsMatch = password.length > 0 && password === confirmPassword;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    // Validation
    const cleanName = name.trim();
    const cleanEmail = email.trim().toLowerCase();
    const cleanPhone = phone.trim();
    const cleanAddress = address.trim();

    if (!cleanName) {
      setError('Please enter the staff member\'s Full Name.');
      return;
    }
    if (!cleanEmail || !ValidationHelpers.isValidEmail(cleanEmail)) {
      setError('Please enter a valid Email Address (e.g., name@example.com).');
      return;
    }
    if (!cleanPhone || !ValidationHelpers.isValidPhoneNumber(cleanPhone)) {
      setError('Please enter a valid Philippine Phone Number (e.g., 09171234567 or +639171234567).');
      return;
    }
    if (!cleanAddress || cleanAddress.length < 5) {
      setError('Please provide a complete Residential/Store Address (e.g., House/Unit No., Barangay, City).');
      return;
    }
    if (!editingStaff && (!password || password.length < 6)) {
      setError('Password must be at least 6 characters.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Password and Confirm Password do not match.');
      return;
    }
    if (selectedModules.length === 0) {
      setError('Please assign at least ONE module to this staff member.');
      return;
    }

    setIsSubmitting(true);

    try {
      // Check for duplicate email (if new or email changed)
      const existingUsers = await db.users.where('email').equalsIgnoreCase(cleanEmail).toArray();
      const duplicate = existingUsers.find(u => !editingStaff || u.id !== editingStaff.id);
      if (duplicate) {
        setError(`An account with email "${cleanEmail}" already exists. Please use a unique email address.`);
        setIsSubmitting(false);
        return;
      }

      const effectiveStoreId = storeId || (editingStaff?.storeId) || 'default-store';
      const year = new Date().getFullYear();
      const randomPart = Math.floor(1000 + Math.random() * 9000);
      const generatedOderId = editingStaff?.oderId || `SSTU-${year}-${randomPart}`;

      const updatedUser: User = {
        id: editingStaff?.id || Date.now(),
        oderId: generatedOderId,
        username: cleanEmail.split('@')[0],
        name: cleanName,
        email: cleanEmail,
        contact: cleanPhone,
        phone: cleanPhone,
        address: cleanAddress,
        password: password,
        role: role,
        assignedRoleTitle: roleTitle.trim() || 'Store Staff',
        allowedModules: selectedModules,
        storeId: effectiveStoreId,
        isActive: isActive,
        status: isActive ? 'active' : 'suspended',
        dateCreated: editingStaff?.dateCreated || Date.now()
      };

      if (editingStaff?.id) {
        await db.users.put(updatedUser);
      } else {
        await db.users.add(updatedUser);
      }

      // Sync to Firebase user profiles if online
      try {
        await upsertUserProfile(cleanEmail, {
          username: updatedUser.username,
          name: updatedUser.name,
          email: updatedUser.email,
          contact: updatedUser.contact,
          phone: updatedUser.phone,
          address: updatedUser.address,
          password: updatedUser.password,
          role: updatedUser.role,
          assignedRoleTitle: updatedUser.assignedRoleTitle,
          allowedModules: updatedUser.allowedModules,
          storeId: updatedUser.storeId,
          isActive: updatedUser.isActive,
          status: updatedUser.status,
          dateCreated: updatedUser.dateCreated
        });
      } catch (fbErr) {
        console.warn('Firebase RTDB sync skipped (offline or not ready):', fbErr);
      }

      onStaffSaved(updatedUser);
      onClose();
    } catch (err: any) {
      console.error('Error saving staff account:', err);
      setError(err?.message || 'Failed to save staff account. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={editingStaff ? "Edit Staff Account & Permissions" : "Create & Assign Staff Member"}
      subtitle={
        editingStaff 
          ? `Modify credentials, residential address, and accessible modules for ${editingStaff.name}.`
          : "Create an active login account with custom contact details and restrict access strictly to assigned modules."
      }
      maxWidth="max-w-3xl"
    >
      <form onSubmit={handleSubmit} className="space-y-6">
        {error && (
          <div className="p-3.5 rounded-xl bg-red-50 dark:bg-red-900/30 border border-red-200 dark:border-red-800 flex items-center gap-3 text-red-700 dark:text-red-300 text-sm">
            <AlertCircle size={18} className="shrink-0 text-red-500" />
            <span className="font-medium">{error}</span>
          </div>
        )}

        {/* Section 1: Personal & Contact Information */}
        <div className="space-y-4">
          <div className="flex items-center gap-2 pb-1 border-b border-gray-100 dark:border-gray-800">
            <UserIcon size={18} className="text-gray-500" />
            <h3 className="text-sm font-bold text-gray-900 dark:text-white uppercase tracking-wider">
              1. Personal & Contact Details
            </h3>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Full Name */}
            <div>
              <label className="block text-xs font-bold text-gray-600 dark:text-gray-300 uppercase tracking-wide mb-1.5">
                Full Name <span className="text-red-500">*</span>
              </label>
              <div className="relative">
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Maria Clara Santos"
                  className={`w-full pl-10 pr-4 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800/60 text-gray-900 dark:text-white focus:outline-none focus:ring-2 ${theme.ring} text-sm`}
                />
                <UserIcon size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
              </div>
            </div>

            {/* Email Address */}
            <div>
              <label className="block text-xs font-bold text-gray-600 dark:text-gray-300 uppercase tracking-wide mb-1.5">
                Email Address (Login Username) <span className="text-red-500">*</span>
              </label>
              <div className="relative">
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="e.g. maria.cashier@store.com"
                  className={`w-full pl-10 pr-4 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800/60 text-gray-900 dark:text-white focus:outline-none focus:ring-2 ${theme.ring} text-sm`}
                />
                <Mail size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
              </div>
            </div>

            {/* Contact / Phone Number */}
            <div>
              <label className="block text-xs font-bold text-gray-600 dark:text-gray-300 uppercase tracking-wide mb-1.5">
                Phone / Mobile Number <span className="text-red-500">*</span>
              </label>
              <div className="relative">
                <input
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="e.g. 09171234567 or +639171234567"
                  className={`w-full pl-10 pr-4 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800/60 text-gray-900 dark:text-white focus:outline-none focus:ring-2 ${theme.ring} text-sm`}
                />
                <Phone size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
              </div>
            </div>

            {/* Position Title */}
            <div>
              <label className="block text-xs font-bold text-gray-600 dark:text-gray-300 uppercase tracking-wide mb-1.5">
                Position / Role Title
              </label>
              <input
                type="text"
                value={roleTitle}
                onChange={(e) => setRoleTitle(e.target.value)}
                placeholder="e.g. Morning Shift Cashier, Water Dispatcher"
                className={`w-full px-4 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800/60 text-gray-900 dark:text-white focus:outline-none focus:ring-2 ${theme.ring} text-sm`}
              />
            </div>
          </div>

          {/* Full Residential Address */}
          <div>
            <label className="block text-xs font-bold text-gray-600 dark:text-gray-300 uppercase tracking-wide mb-1.5">
              Full Residential / Home Address <span className="text-red-500">*</span>
            </label>
            <div className="relative">
              <textarea
                required
                rows={2}
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="e.g. Block 12 Lot 4, Purok 3, Barangay San Jose, Pasig City, Metro Manila"
                className={`w-full pl-10 pr-4 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800/60 text-gray-900 dark:text-white focus:outline-none focus:ring-2 ${theme.ring} text-sm resize-none`}
              />
              <MapPin size={16} className="absolute left-3.5 top-3 text-gray-400" />
            </div>
          </div>
        </div>

        {/* Section 2: Security & Password */}
        <div className="space-y-4">
          <div className="flex items-center gap-2 pb-1 border-b border-gray-100 dark:border-gray-800">
            <Lock size={18} className="text-gray-500" />
            <h3 className="text-sm font-bold text-gray-900 dark:text-white uppercase tracking-wider">
              2. Security & Login Password
            </h3>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Password */}
            <div>
              <label className="block text-xs font-bold text-gray-600 dark:text-gray-300 uppercase tracking-wide mb-1.5">
                Password <span className="text-red-500">*</span>
              </label>
              <div className="relative">
                <input
                  type={showPassword ? "text" : "password"}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimum 6 characters"
                  className={`w-full pl-10 pr-10 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800/60 text-gray-900 dark:text-white focus:outline-none focus:ring-2 ${theme.ring} text-sm`}
                />
                <Lock size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 p-1"
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
              <PasswordStrengthIndicator password={password} />
            </div>

            {/* Confirm Password */}
            <div>
              <label className="block text-xs font-bold text-gray-600 dark:text-gray-300 uppercase tracking-wide mb-1.5">
                Confirm Password <span className="text-red-500">*</span>
              </label>
              <div className="relative">
                <input
                  type={showConfirmPassword ? "text" : "password"}
                  required
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Re-type password"
                  className={`w-full pl-10 pr-10 py-2.5 rounded-xl border ${
                    confirmPassword && !passwordsMatch 
                      ? 'border-red-400 dark:border-red-600 focus:ring-red-400' 
                      : passwordsMatch 
                        ? 'border-green-400 dark:border-green-600' 
                        : 'border-gray-200 dark:border-gray-700'
                  } bg-gray-50 dark:bg-gray-800/60 text-gray-900 dark:text-white focus:outline-none focus:ring-2 ${theme.ring} text-sm`}
                />
                <Lock size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 p-1"
                >
                  {showConfirmPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>

              {/* Match Feedback */}
              {confirmPassword.length > 0 && (
                <div className="mt-1.5 flex items-center gap-1.5 text-xs font-medium">
                  {passwordsMatch ? (
                    <span className="text-green-600 dark:text-green-400 flex items-center gap-1">
                      <CheckCircle2 size={13} /> Passwords match perfectly
                    </span>
                  ) : (
                    <span className="text-red-600 dark:text-red-400 flex items-center gap-1">
                      <AlertCircle size={13} /> Passwords do not match
                    </span>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Section 3: Module Assignment & Access Boundaries */}
        <div className="space-y-3">
          <div className="flex items-center justify-between pb-1 border-b border-gray-100 dark:border-gray-800">
            <div className="flex items-center gap-2">
              <Shield size={18} className="text-gray-500" />
              <h3 className="text-sm font-bold text-gray-900 dark:text-white uppercase tracking-wider">
                3. Module Access & Assignment Boundaries
              </h3>
            </div>
            <span className="text-xs text-gray-500 font-medium">
              {selectedModules.length} module{selectedModules.length !== 1 ? 's' : ''} assigned
            </span>
          </div>

          <p className="text-xs text-gray-500 dark:text-gray-400">
            This staff member will <strong>strictly and solely</strong> be able to open and interact with the modules selected below. All other store features will be inaccessible.
          </p>

          {/* Quick Preset Buttons */}
          <div className="flex flex-wrap gap-2 pt-1 pb-2">
            <span className="text-xs font-bold text-gray-400 self-center uppercase tracking-wider mr-1">
              Presets:
            </span>
            <button
              type="button"
              onClick={() => applyPreset('cashier')}
              className="px-2.5 py-1 rounded-lg text-xs font-bold bg-blue-50 hover:bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300 border border-blue-200 dark:border-blue-800 transition-colors"
            >
              🛒 POS Cashier
            </button>
            <button
              type="button"
              onClick={() => applyPreset('water')}
              className="px-2.5 py-1 rounded-lg text-xs font-bold bg-cyan-50 hover:bg-cyan-100 text-cyan-700 dark:bg-cyan-900/30 dark:text-cyan-300 border border-cyan-200 dark:border-cyan-800 transition-colors"
            >
              💧 Water Operator
            </button>
            <button
              type="button"
              onClick={() => applyPreset('inventory')}
              className="px-2.5 py-1 rounded-lg text-xs font-bold bg-amber-50 hover:bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-300 border border-amber-200 dark:border-amber-800 transition-colors"
            >
              📦 Inventory Clerk
            </button>
            <button
              type="button"
              onClick={() => applyPreset('credit')}
              className="px-2.5 py-1 rounded-lg text-xs font-bold bg-rose-50 hover:bg-rose-100 text-rose-700 dark:bg-rose-900/30 dark:text-rose-300 border border-rose-200 dark:border-rose-800 transition-colors"
            >
              💳 Credit Officer
            </button>
            <button
              type="button"
              onClick={() => applyPreset('cashout')}
              className="px-2.5 py-1 rounded-lg text-xs font-bold bg-emerald-50 hover:bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 transition-colors"
            >
              💵 Cashout Agent
            </button>
            <button
              type="button"
              onClick={() => applyPreset('manager')}
              className="px-2.5 py-1 rounded-lg text-xs font-bold bg-purple-50 hover:bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-300 border border-purple-200 dark:border-purple-800 transition-colors"
            >
              👑 Store Manager (All)
            </button>
          </div>

          {/* Module Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
            {MODULE_CARD_CONFIG.map(m => {
              const isSelected = selectedModules.includes(m.key);
              const Icon = m.icon;
              return (
                <button
                  key={m.key}
                  type="button"
                  onClick={() => toggleModule(m.key)}
                  className={`p-3 rounded-2xl border text-left transition-all relative flex flex-col justify-between ${
                    isSelected 
                      ? `${m.bgLight} ring-2 ring-indigo-500/50 shadow-xs` 
                      : 'bg-white dark:bg-gray-800/60 border-gray-200 dark:border-gray-700 hover:border-gray-300 dark:hover:border-gray-600 opacity-75'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2 mb-1.5">
                    <div className={`p-1.5 rounded-lg ${isSelected ? 'bg-white dark:bg-gray-800 shadow-xs' : 'bg-gray-100 dark:bg-gray-700'}`}>
                      <Icon size={16} className={m.colorClass} />
                    </div>
                    <div className={`w-5 h-5 rounded-md flex items-center justify-center transition-colors ${
                      isSelected ? 'bg-indigo-600 text-white' : 'border border-gray-300 dark:border-gray-600'
                    }`}>
                      {isSelected && <Check size={13} className="stroke-[3]" />}
                    </div>
                  </div>
                  <div>
                    <h4 className="text-xs font-bold text-gray-900 dark:text-white leading-tight">
                      {m.label}
                    </h4>
                    <p className="text-[11px] text-gray-500 dark:text-gray-400 mt-1 line-clamp-2">
                      {m.desc}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Section 4: Account Status Toggle */}
        <div className="p-4 rounded-2xl bg-gray-50 dark:bg-gray-800/40 border border-gray-200 dark:border-gray-700 flex items-center justify-between">
          <div>
            <h4 className="text-xs font-bold text-gray-900 dark:text-white uppercase tracking-wider">
              Account Active Status
            </h4>
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
              When inactive, this staff member will be blocked from logging into the platform.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setIsActive(!isActive)}
            className={`px-3 py-1.5 rounded-xl font-bold text-xs flex items-center gap-1.5 transition-all ${
              isActive 
                ? 'bg-green-100 text-green-800 dark:bg-green-900/40 dark:text-green-300 border border-green-300 dark:border-green-700' 
                : 'bg-red-100 text-red-800 dark:bg-red-900/40 dark:text-red-300 border border-red-300 dark:border-red-700'
            }`}
          >
            <div className={`w-2 h-2 rounded-full ${isActive ? 'bg-green-500' : 'bg-red-500'}`} />
            {isActive ? 'Active Account' : 'Suspended / Inactive'}
          </button>
        </div>

        {/* Footer Actions */}
        <div className="flex items-center justify-end gap-3 pt-4 border-t border-gray-100 dark:border-gray-800">
          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            className="px-5 py-2.5 rounded-xl font-bold text-sm text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={isSubmitting}
            className={`px-6 py-2.5 rounded-xl font-bold text-sm text-white ${theme.primary} ${theme.primaryHover} shadow-md flex items-center gap-2 transition-all cursor-pointer disabled:opacity-50`}
          >
            {isSubmitting ? (
              <>
                <div className="w-4 h-4 border-2 border-white/40 border-t-white rounded-full animate-spin" />
                Saving Account...
              </>
            ) : editingStaff ? (
              <>
                <CheckCircle2 size={16} /> Save Changes
              </>
            ) : (
              <>
                <Sparkles size={16} /> Create Staff Account
              </>
            )}
          </button>
        </div>
      </form>
    </Modal>
  );
};
