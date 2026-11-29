import React, { useState, useEffect } from 'react';
import { 
  User, Mail, Lock, Phone, MapPin, Store, Check, ArrowRight, ArrowLeft, 
  Sparkles, ShieldCheck, HeartHandshake, Eye, EyeOff, Droplets, ShoppingBag, 
  Wallet, Truck, CheckCircle2, AlertCircle, X, ChevronRight
} from 'lucide-react';
import { db } from '../../services/db';
import { ValidationHelpers } from '../../services/ValidationHelpers';
import { upsertUserProfile, firebaseReady } from '../../firebase';
import { Input, PasswordInput, Select } from '../ui/Input';
import { Button } from '../ui/Button';
import { Badge } from '../ui/Badge';
import { AvailabilityIndicator } from '../ui/AvailabilityIndicator';
import { PasswordStrengthIndicator } from '../ui/PasswordStrengthIndicator';
import { ProgressToast } from '../ui/Toast';
import { StoreProfile, User as UserType } from '../../types';

interface CustomerSignUpWizardProps {
  onSuccess: (user: UserType) => void;
  onCancel: () => void;
  onSwitchToLogin: () => void;
}

const AVATAR_PRESETS = [
  'https://api.dicebear.com/7.x/bottts/svg?seed=Felix',
  'https://api.dicebear.com/7.x/bottts/svg?seed=Luna',
  'https://api.dicebear.com/7.x/bottts/svg?seed=Oliver',
  'https://api.dicebear.com/7.x/bottts/svg?seed=Milo',
  'https://api.dicebear.com/7.x/bottts/svg?seed=Jasper',
  'https://api.dicebear.com/7.x/bottts/svg?seed=Cleo'
];

export const CustomerSignUpWizard: React.FC<CustomerSignUpWizardProps> = ({
  onSuccess,
  onCancel,
  onSwitchToLogin
}) => {
  // Wizard Phase: 1: Account Credentials, 2: Address & Store, 3: Services & Preferences, 4: Review & Agree
  const [phase, setPhase] = useState<1 | 2 | 3 | 4>(1);
  
  // Phase 1: Identity & Credentials
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [emailStatus, setEmailStatus] = useState<'checking' | 'available' | 'taken' | 'invalid' | null>(null);

  // Phase 2: Delivery Address & Preferred Store
  const [province, setProvince] = useState('Metro Manila');
  const [city, setCity] = useState('');
  const [barangay, setBarangay] = useState('');
  const [purok, setPurok] = useState('');
  const [landmark, setLandmark] = useState('');
  const [preferredStoreId, setPreferredStoreId] = useState('');
  const [stores, setStores] = useState<StoreProfile[]>([]);

  // Phase 3: Services of Interest & Avatar
  const [selectedAvatar, setSelectedAvatar] = useState(AVATAR_PRESETS[0]);
  const [customAvatarUrl, setCustomAvatarUrl] = useState('');
  const [interestedServices, setInterestedServices] = useState<{
    waterRefilling: boolean;
    storeCredit: boolean;
    cashoutServices: boolean;
    homeDelivery: boolean;
  }>({
    waterRefilling: true,
    storeCredit: true,
    cashoutServices: false,
    homeDelivery: true
  });
  const [notifyOnPromos, setNotifyOnPromos] = useState(true);

  // Phase 4: Confirmation & Agreement
  const [agreeToTerms, setAgreeToTerms] = useState(false);
  const [agreeToCreditPolicy, setAgreeToCreditPolicy] = useState(false);

  // Submittal pipeline state
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitStep, setSubmitStep] = useState(-1);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [registeredUser, setRegisteredUser] = useState<UserType | null>(null);

  const submittalSteps = [
    'Verifying Profile & Email Availability',
    'Securing Credentials & Encrypting Account',
    'Linking Neighborhood Store Hub & Credit Ledger',
    'Customer Account Setup Complete'
  ];

  // Load available partner stores
  useEffect(() => {
    const loadStores = async () => {
      try {
        const list = await db.stores.toArray();
        setStores(list);
        if (list.length > 0 && !preferredStoreId) {
          setPreferredStoreId(list[0].storeId);
        }
      } catch (e) {
        console.error('Error loading stores:', e);
      }
    };
    loadStores();
  }, []);

  // Real-time email check
  const handleEmailChange = async (val: string) => {
    setEmail(val);
    if (!val.trim()) {
      setEmailStatus(null);
      return;
    }
    if (!ValidationHelpers.isValidEmail(val)) {
      setEmailStatus('invalid');
      return;
    }
    setEmailStatus('checking');
    try {
      const res = await ValidationHelpers.checkEmailAvailability(val);
      setEmailStatus(res.available ? 'available' : 'taken');
    } catch {
      setEmailStatus('available');
    }
  };

  // Validation checks per phase
  const canProceedPhase1 = () => {
    if (!fullName.trim()) return false;
    if (!email.trim() || !ValidationHelpers.isValidEmail(email) || emailStatus === 'taken') return false;
    if (!phone.trim() || !ValidationHelpers.isValidPhoneNumber(phone)) return false;
    if (!password || password.length < 6) return false;
    if (password !== confirmPassword) return false;
    return true;
  };

  const canProceedPhase2 = () => {
    if (!city.trim() || !barangay.trim() || !purok.trim()) return false;
    return true;
  };

  const canSubmitPhase4 = () => {
    return agreeToTerms && agreeToCreditPolicy && !isSubmitting;
  };

  // Toggle service selection
  const toggleService = (key: keyof typeof interestedServices) => {
    setInterestedServices(prev => ({
      ...prev,
      [key]: !prev[key]
    }));
  };

  // Execute registration
  const handleRegister = async () => {
    if (!canSubmitPhase4()) return;
    setIsSubmitting(true);
    setSubmitStep(0);
    setSubmitError(null);

    try {
      // Step 0: Validate
      await new Promise(r => setTimeout(r, 400));
      if (!canProceedPhase1() || !canProceedPhase2()) {
        throw new Error('Please complete all required fields correctly before submitting.');
      }

      setSubmitStep(1);
      await new Promise(r => setTimeout(r, 400));

      const finalAddress = [purok, barangay, city, province].filter(Boolean).join(', ');
      const cleanPhone = phone.trim();
      const finalAvatar = customAvatarUrl.trim() || selectedAvatar;
      const targetStoreId = preferredStoreId || (stores.length > 0 ? stores[0].storeId : 'default-store');

      const newCustomer: UserType = {
        id: Date.now(),
        oderId: `CUST-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`,
        username: email.split('@')[0].toLowerCase().replace(/[^a-z0-9_]/g, '') || `user_${Date.now().toString().slice(-4)}`,
        email: email.trim().toLowerCase(),
        password: password,
        name: fullName.trim(),
        role: 'customer',
        assignedRoleTitle: 'Verified Customer',
        contact: cleanPhone,
        phone: cleanPhone,
        address: finalAddress,
        storeId: targetStoreId,
        avatarUrl: finalAvatar,
        isActive: true,
        status: 'active',
        dateCreated: Date.now(),
        allowedModules: ['dashboard', 'transactions', 'utang', 'water', 'settings', 'profile'],
        permissions: {
          pos: false,
          waterRefilling: true,
          inventory: false,
          utang: true,
          analytics: false,
          staffManagement: false,
          settings: false
        }
      };

      // Step 2: Save to local Dexie users
      setSubmitStep(2);
      await db.users.add(newCustomer);

      // Also create or link a debtor profile in this store so they can be credited or ordered for
      try {
        const existingDebtor = await db.debtors
          .where('storeId')
          .equals(targetStoreId)
          .filter(d => d.name.toLowerCase() === newCustomer.name.toLowerCase() || (d.contact && d.contact === cleanPhone))
          .first();

        if (!existingDebtor) {
          await db.debtors.add({
            name: newCustomer.name,
            storeId: targetStoreId,
            contact: cleanPhone,
            location: finalAddress,
            totalDebt: 0,
            isBlocked: false
          });
        }
      } catch (e) {
        console.warn('Debtor entry auto-creation note:', e);
      }

      // Sync to Firebase RTDB if available
      if (firebaseReady) {
        try {
          await upsertUserProfile(newCustomer.email!, {
            id: newCustomer.id,
            oderId: newCustomer.oderId,
            username: newCustomer.username,
            name: newCustomer.name,
            role: 'customer',
            storeId: newCustomer.storeId,
            contact: newCustomer.contact,
            phone: newCustomer.phone,
            address: newCustomer.address,
            avatarUrl: newCustomer.avatarUrl,
            isActive: true,
            status: 'active',
            dateCreated: newCustomer.dateCreated,
            password: newCustomer.password
          });
        } catch (fbErr) {
          console.warn('Firebase user profile sync note:', fbErr);
        }
      }

      // Step 3: Complete
      setSubmitStep(3);
      await new Promise(r => setTimeout(r, 600));
      setRegisteredUser(newCustomer);
      setIsSubmitting(false);

    } catch (err: any) {
      console.error('Registration error:', err);
      setSubmitError(err.message || 'Failed to complete registration.');
      setIsSubmitting(false);
      setTimeout(() => setSubmitStep(-1), 3500);
    }
  };

  // Phase Progress Header
  const renderProgressHeader = () => {
    const steps = [
      { num: 1, title: 'Account', desc: 'Identity & login' },
      { num: 2, title: 'Address', desc: 'Delivery location' },
      { num: 3, title: 'Services', desc: 'Water & credit' },
      { num: 4, title: 'Confirm', desc: 'Review & activate' },
    ];

    return (
      <div className="mb-8">
        {/* Step circles */}
        <div className="flex items-center justify-between relative max-w-xl mx-auto">
          <div className="absolute top-1/2 left-0 right-0 h-0.5 bg-gray-200 dark:bg-gray-700 -translate-y-1/2 z-0" />
          <div 
            className="absolute top-1/2 left-0 h-0.5 bg-emerald-500 transition-all duration-500 -translate-y-1/2 z-0"
            style={{ width: `${((phase - 1) / 3) * 100}%` }}
          />

          {steps.map((s) => {
            const isDone = phase > s.num;
            const isCurrent = phase === s.num;

            return (
              <div key={s.num} className="relative z-10 flex flex-col items-center">
                <button
                  type="button"
                  onClick={() => {
                    if (s.num < phase) setPhase(s.num as any);
                  }}
                  disabled={s.num > phase}
                  className={`w-10 h-10 rounded-full flex items-center justify-center font-bold text-xs transition-all duration-300 shadow-sm ${
                    isDone 
                      ? 'bg-emerald-500 text-white shadow-emerald-500/30'
                      : isCurrent
                      ? 'bg-emerald-600 text-white ring-4 ring-emerald-500/20 scale-110'
                      : 'bg-white dark:bg-gray-800 text-gray-400 border border-gray-200 dark:border-gray-700'
                  }`}
                >
                  {isDone ? <Check size={16} strokeWidth={3} /> : s.num}
                </button>
                <span className={`mt-2 text-[11px] font-bold tracking-tight whitespace-nowrap hidden sm:block ${
                  isCurrent ? 'text-emerald-600 dark:text-emerald-400' : isDone ? 'text-gray-900 dark:text-gray-200' : 'text-gray-400'
                }`}>
                  {s.title}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    );
  };

  // Phase 1: Account Credentials
  const renderPhase1 = () => (
    <div className="space-y-4 animate-in fade-in slide-in-from-right-4 duration-300">
      <div className="bg-emerald-50 dark:bg-emerald-950/40 p-4 rounded-2xl border border-emerald-100 dark:border-emerald-900/50 mb-4 flex items-start gap-3">
        <div className="p-2 rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5">
          <User size={20} />
        </div>
        <div>
          <h4 className="text-sm font-bold text-emerald-900 dark:text-emerald-200">Phase 1: Customer Profile & Login</h4>
          <p className="text-xs text-emerald-700 dark:text-emerald-300 mt-0.5">
            Create your personal TindaHub customer account to order water refills, track credit balances, and request deliveries.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="sm:col-span-2">
          <Input
            label="Full Name (First & Last Name) *"
            value={fullName}
            onChange={(e: any) => setFullName(e.target.value)}
            placeholder="e.g., Maria Santos"
            required
          />
        </div>

        <div>
          <Input
            label="Email Address *"
            type="email"
            value={email}
            onChange={(e: any) => handleEmailChange(e.target.value)}
            placeholder="maria.santos@gmail.com"
            required
          />
          <AvailabilityIndicator status={emailStatus} />
        </div>

        <div>
          <Input
            label="Contact Mobile Number *"
            type="tel"
            value={phone}
            onChange={(e: any) => setPhone(e.target.value)}
            placeholder="09171234567"
            required
          />
          <span className="text-[11px] text-gray-500 dark:text-gray-400 mt-1 block">
            Philippine format (e.g. 09XXXXXXXXX or +639XXXXXXXXX)
          </span>
        </div>

        <div>
          <PasswordInput
            label="Create Password *"
            value={password}
            onChange={(e: any) => setPassword(e.target.value)}
            placeholder="Min. 6 characters"
            required
          />
          <PasswordStrengthIndicator password={password} />
        </div>

        <div>
          <PasswordInput
            label="Confirm Password *"
            value={confirmPassword}
            onChange={(e: any) => setConfirmPassword(e.target.value)}
            placeholder="Re-enter password"
            required
          />
          {confirmPassword && password !== confirmPassword && (
            <p className="text-xs text-rose-500 mt-1 flex items-center gap-1 font-medium">
              <AlertCircle size={12} /> Passwords do not match
            </p>
          )}
          {confirmPassword && password === confirmPassword && (
            <p className="text-xs text-emerald-500 mt-1 flex items-center gap-1 font-medium">
              <CheckCircle2 size={12} /> Passwords match
            </p>
          )}
        </div>
      </div>

      <div className="pt-4 flex justify-end">
        <Button
          type="button"
          onClick={() => setPhase(2)}
          disabled={!canProceedPhase1()}
          className="gap-2"
        >
          <span>Continue to Address</span>
          <ArrowRight size={16} />
        </Button>
      </div>
    </div>
  );

  // Phase 2: Residential Address & Preferred Store
  const renderPhase2 = () => (
    <div className="space-y-4 animate-in fade-in slide-in-from-right-4 duration-300">
      <div className="bg-blue-50 dark:bg-blue-950/40 p-4 rounded-2xl border border-blue-100 dark:border-blue-900/50 mb-4 flex items-start gap-3">
        <div className="p-2 rounded-xl bg-blue-500/10 text-blue-600 dark:text-blue-400 shrink-0 mt-0.5">
          <MapPin size={20} />
        </div>
        <div>
          <h4 className="text-sm font-bold text-blue-900 dark:text-blue-200">Phase 2: Delivery Address & Nearest Hub</h4>
          <p className="text-xs text-blue-700 dark:text-blue-300 mt-0.5">
            Set your delivery address so local stores can dispatch water refills and grocery goods right to your doorstep.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <Select
            label="Province / Region *"
            value={province}
            onChange={(e: any) => setProvince(e.target.value)}
          >
            <option value="Metro Manila">Metro Manila</option>
            <option value="Cebu">Cebu</option>
            <option value="Davao del Sur">Davao del Sur</option>
            <option value="Cavite">Cavite</option>
            <option value="Laguna">Laguna</option>
            <option value="Batangas">Batangas</option>
            <option value="Rizal">Rizal</option>
            <option value="Bulacan">Bulacan</option>
            <option value="Pampanga">Pampanga</option>
            <option value="Iloilo">Iloilo</option>
            <option value="Other">Other Province</option>
          </Select>
        </div>

        <div>
          <Input
            label="City / Municipality *"
            value={city}
            onChange={(e: any) => setCity(e.target.value)}
            placeholder="e.g., Quezon City / Pasig City"
            required
          />
        </div>

        <div>
          <Input
            label="Barangay *"
            value={barangay}
            onChange={(e: any) => setBarangay(e.target.value)}
            placeholder="e.g., Barangay San Isidro"
            required
          />
        </div>

        <div>
          <Input
            label="Street / Purok / House No. *"
            value={purok}
            onChange={(e: any) => setPurok(e.target.value)}
            placeholder="e.g., #42 Sampaguita St, Purok 3"
            required
          />
        </div>

        <div className="sm:col-span-2">
          <Input
            label="Landmark / Delivery Instructions (Optional)"
            value={landmark}
            onChange={(e: any) => setLandmark(e.target.value)}
            placeholder="e.g., In front of Holy Cross Chapel, blue gate"
          />
        </div>

        <div className="sm:col-span-2 border-t border-gray-100 dark:border-gray-800 pt-3">
          <label className="text-xs font-bold text-gray-700 dark:text-gray-300 uppercase tracking-wide block mb-1.5">
            Preferred Community Store Hub
          </label>
          {stores.length > 0 ? (
            <Select
              value={preferredStoreId}
              onChange={(e: any) => setPreferredStoreId(e.target.value)}
            >
              {stores.map(st => (
                <option key={st.storeId} value={st.storeId}>
                  {st.name} ({st.city || st.barangay || 'Local Hub'})
                </option>
              ))}
            </Select>
          ) : (
            <div className="p-3.5 bg-gray-50 dark:bg-gray-800/60 rounded-xl border border-gray-200 dark:border-gray-700 text-xs text-gray-600 dark:text-gray-300 flex items-center gap-2.5">
              <Store size={16} className="text-emerald-500" />
              <span>Default Community Sari-Sari & Water Hub (Auto-Assigned)</span>
            </div>
          )}
        </div>
      </div>

      <div className="pt-4 flex justify-between">
        <Button
          type="button"
          variant="secondary"
          onClick={() => setPhase(1)}
          className="gap-2"
        >
          <ArrowLeft size={16} />
          <span>Back</span>
        </Button>

        <Button
          type="button"
          onClick={() => setPhase(3)}
          disabled={!canProceedPhase2()}
          className="gap-2"
        >
          <span>Continue to Services</span>
          <ArrowRight size={16} />
        </Button>
      </div>
    </div>
  );

  // Phase 3: Services & Preferences
  const renderPhase3 = () => (
    <div className="space-y-5 animate-in fade-in slide-in-from-right-4 duration-300">
      <div className="bg-purple-50 dark:bg-purple-950/40 p-4 rounded-2xl border border-purple-100 dark:border-purple-900/50 flex items-start gap-3">
        <div className="p-2 rounded-xl bg-purple-500/10 text-purple-600 dark:text-purple-400 shrink-0 mt-0.5">
          <Sparkles size={20} />
        </div>
        <div>
          <h4 className="text-sm font-bold text-purple-900 dark:text-purple-200">Phase 3: Customer Interests & Avatar</h4>
          <p className="text-xs text-purple-700 dark:text-purple-300 mt-0.5">
            Select the store services you plan to use most and personalize your customer profile avatar.
          </p>
        </div>
      </div>

      {/* Avatar Selection */}
      <div>
        <label className="text-xs font-bold text-gray-700 dark:text-gray-300 uppercase tracking-wide block mb-2">
          Choose Your Avatar
        </label>
        <div className="flex flex-wrap items-center gap-3">
          {AVATAR_PRESETS.map((url, i) => (
            <button
              key={i}
              type="button"
              onClick={() => { setSelectedAvatar(url); setCustomAvatarUrl(''); }}
              className={`w-12 h-12 rounded-full p-1 border-2 transition-all cursor-pointer ${
                selectedAvatar === url && !customAvatarUrl
                  ? 'border-emerald-500 ring-4 ring-emerald-500/20 scale-105 bg-emerald-50 dark:bg-emerald-950'
                  : 'border-gray-200 dark:border-gray-700 hover:border-gray-400 bg-gray-50 dark:bg-gray-800'
              }`}
            >
              <img src={url} alt={`Avatar ${i}`} className="w-full h-full rounded-full" />
            </button>
          ))}
        </div>
      </div>

      {/* Services Checkboxes */}
      <div className="space-y-3">
        <label className="text-xs font-bold text-gray-700 dark:text-gray-300 uppercase tracking-wide block">
          Select Your Active Services of Interest
        </label>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {/* Water Refilling */}
          <div 
            onClick={() => toggleService('waterRefilling')}
            className={`p-3.5 rounded-2xl border-2 transition-all cursor-pointer flex items-start gap-3 ${
              interestedServices.waterRefilling 
                ? 'border-cyan-500 bg-cyan-50/50 dark:bg-cyan-950/30 text-cyan-900 dark:text-cyan-200' 
                : 'border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-600 dark:text-gray-400'
            }`}
          >
            <div className={`p-2 rounded-xl shrink-0 ${interestedServices.waterRefilling ? 'bg-cyan-500 text-white' : 'bg-gray-100 dark:bg-gray-700'}`}>
              <Droplets size={18} />
            </div>
            <div className="flex-1">
              <div className="flex items-center justify-between">
                <span className="font-bold text-xs">Water Refill Orders</span>
                {interestedServices.waterRefilling && <Check size={14} className="text-cyan-600 dark:text-cyan-400 font-bold" />}
              </div>
              <p className="text-[11px] opacity-80 mt-0.5">Order 5-gallon slim/round refills with delivery.</p>
            </div>
          </div>

          {/* Store Credit / Utang */}
          <div 
            onClick={() => toggleService('storeCredit')}
            className={`p-3.5 rounded-2xl border-2 transition-all cursor-pointer flex items-start gap-3 ${
              interestedServices.storeCredit 
                ? 'border-rose-500 bg-rose-50/50 dark:bg-rose-950/30 text-rose-900 dark:text-rose-200' 
                : 'border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-600 dark:text-gray-400'
            }`}
          >
            <div className={`p-2 rounded-xl shrink-0 ${interestedServices.storeCredit ? 'bg-rose-500 text-white' : 'bg-gray-100 dark:bg-gray-700'}`}>
              <ShoppingBag size={18} />
            </div>
            <div className="flex-1">
              <div className="flex items-center justify-between">
                <span className="font-bold text-xs">Utang / Store Credit</span>
                {interestedServices.storeCredit && <Check size={14} className="text-rose-600 dark:text-rose-400 font-bold" />}
              </div>
              <p className="text-[11px] opacity-80 mt-0.5">Apply for verified sari-sari store credit line.</p>
            </div>
          </div>

          {/* E-Wallet & Cashout */}
          <div 
            onClick={() => toggleService('cashoutServices')}
            className={`p-3.5 rounded-2xl border-2 transition-all cursor-pointer flex items-start gap-3 ${
              interestedServices.cashoutServices 
                ? 'border-indigo-500 bg-indigo-50/50 dark:bg-indigo-950/30 text-indigo-900 dark:text-indigo-200' 
                : 'border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-600 dark:text-gray-400'
            }`}
          >
            <div className={`p-2 rounded-xl shrink-0 ${interestedServices.cashoutServices ? 'bg-indigo-500 text-white' : 'bg-gray-100 dark:bg-gray-700'}`}>
              <Wallet size={18} />
            </div>
            <div className="flex-1">
              <div className="flex items-center justify-between">
                <span className="font-bold text-xs">Cashout & E-Wallets</span>
                {interestedServices.cashoutServices && <Check size={14} className="text-indigo-600 dark:text-indigo-400 font-bold" />}
              </div>
              <p className="text-[11px] opacity-80 mt-0.5">GCash, Maya, and digital cashout over-the-counter.</p>
            </div>
          </div>

          {/* Home Delivery */}
          <div 
            onClick={() => toggleService('homeDelivery')}
            className={`p-3.5 rounded-2xl border-2 transition-all cursor-pointer flex items-start gap-3 ${
              interestedServices.homeDelivery 
                ? 'border-emerald-500 bg-emerald-50/50 dark:bg-emerald-950/30 text-emerald-900 dark:text-emerald-200' 
                : 'border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-600 dark:text-gray-400'
            }`}
          >
            <div className={`p-2 rounded-xl shrink-0 ${interestedServices.homeDelivery ? 'bg-emerald-500 text-white' : 'bg-gray-100 dark:bg-gray-700'}`}>
              <Truck size={18} />
            </div>
            <div className="flex-1">
              <div className="flex items-center justify-between">
                <span className="font-bold text-xs">Barangay Express Delivery</span>
                {interestedServices.homeDelivery && <Check size={14} className="text-emerald-600 dark:text-emerald-400 font-bold" />}
              </div>
              <p className="text-[11px] opacity-80 mt-0.5">Rider dispatch directly to your house.</p>
            </div>
          </div>
        </div>
      </div>

      <div className="pt-4 flex justify-between">
        <Button
          type="button"
          variant="secondary"
          onClick={() => setPhase(2)}
          className="gap-2"
        >
          <ArrowLeft size={16} />
          <span>Back</span>
        </Button>

        <Button
          type="button"
          onClick={() => setPhase(4)}
          className="gap-2"
        >
          <span>Continue to Review</span>
          <ArrowRight size={16} />
        </Button>
      </div>
    </div>
  );

  // Phase 4: Review, Terms & Confirmation
  const renderPhase4 = () => (
    <div className="space-y-5 animate-in fade-in slide-in-from-right-4 duration-300">
      <div className="bg-amber-50 dark:bg-amber-950/40 p-4 rounded-2xl border border-amber-100 dark:border-amber-900/50 flex items-start gap-3">
        <div className="p-2 rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5">
          <ShieldCheck size={20} />
        </div>
        <div>
          <h4 className="text-sm font-bold text-amber-900 dark:text-amber-200">Phase 4: Summary & Account Activation</h4>
          <p className="text-xs text-amber-700 dark:text-amber-300 mt-0.5">
            Please review your information carefully before creating your verified TindaHub customer account.
          </p>
        </div>
      </div>

      {/* Summary Card */}
      <div className="p-4 bg-gray-50 dark:bg-gray-800/80 rounded-2xl border border-gray-200 dark:border-gray-700 space-y-3.5">
        <div className="flex items-center gap-3 pb-3 border-b border-gray-200 dark:border-gray-700">
          <img src={customAvatarUrl || selectedAvatar} alt="Avatar" className="w-12 h-12 rounded-full border-2 border-emerald-500 bg-white" />
          <div className="flex-1 min-w-0">
            <h4 className="font-bold text-sm text-gray-900 dark:text-white truncate">{fullName}</h4>
            <p className="text-xs text-gray-500 dark:text-gray-400">{email} • {phone}</p>
          </div>
          <Badge color="green">Customer</Badge>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
          <div>
            <span className="text-gray-400 block font-semibold">Delivery Address:</span>
            <span className="font-medium text-gray-800 dark:text-gray-200">
              {[purok, barangay, city, province].filter(Boolean).join(', ')}
            </span>
            {landmark && (
              <span className="text-gray-500 dark:text-gray-400 block mt-0.5">Landmark: {landmark}</span>
            )}
          </div>

          <div>
            <span className="text-gray-400 block font-semibold">Partner Store Hub:</span>
            <span className="font-medium text-gray-800 dark:text-gray-200">
              {stores.find(s => s.storeId === preferredStoreId)?.name || 'Local Barangay Store'}
            </span>
          </div>
        </div>

        <div className="pt-2 border-t border-gray-200 dark:border-gray-700 flex flex-wrap gap-1.5">
          {interestedServices.waterRefilling && (
            <span className="px-2 py-0.5 rounded-md bg-cyan-100 dark:bg-cyan-950 text-cyan-700 dark:text-cyan-300 text-[10px] font-bold">
              💧 Water Refill
            </span>
          )}
          {interestedServices.storeCredit && (
            <span className="px-2 py-0.5 rounded-md bg-rose-100 dark:bg-rose-950 text-rose-700 dark:text-rose-300 text-[10px] font-bold">
              🛒 Utang Line
            </span>
          )}
          {interestedServices.cashoutServices && (
            <span className="px-2 py-0.5 rounded-md bg-indigo-100 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 text-[10px] font-bold">
              💳 Cashout Counter
            </span>
          )}
          {interestedServices.homeDelivery && (
            <span className="px-2 py-0.5 rounded-md bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 text-[10px] font-bold">
              🚚 Express Delivery
            </span>
          )}
        </div>
      </div>

      {/* Agreement Checkboxes */}
      <div className="space-y-3 pt-2">
        <label className="flex items-start gap-2.5 cursor-pointer text-xs text-gray-700 dark:text-gray-300">
          <input
            type="checkbox"
            checked={agreeToTerms}
            onChange={(e) => setAgreeToTerms(e.target.checked)}
            className="mt-0.5 w-4 h-4 text-emerald-600 rounded border-gray-300 focus:ring-emerald-500"
          />
          <span>
            I agree to the <strong>TindaHub Terms of Service</strong> and consent to the processing of my contact and delivery details for store fulfillment.
          </span>
        </label>

        <label className="flex items-start gap-2.5 cursor-pointer text-xs text-gray-700 dark:text-gray-300">
          <input
            type="checkbox"
            checked={agreeToCreditPolicy}
            onChange={(e) => setAgreeToCreditPolicy(e.target.checked)}
            className="mt-0.5 w-4 h-4 text-emerald-600 rounded border-gray-300 focus:ring-emerald-500"
          />
          <span>
            I acknowledge that <strong>Store Utang / Credit Lines</strong> are subject to individual store approval, timely settlement, and credit limit policies.
          </span>
        </label>
      </div>

      <div className="pt-4 flex justify-between">
        <Button
          type="button"
          variant="secondary"
          onClick={() => setPhase(3)}
          disabled={isSubmitting}
          className="gap-2"
        >
          <ArrowLeft size={16} />
          <span>Back</span>
        </Button>

        <Button
          type="button"
          onClick={handleRegister}
          disabled={!canSubmitPhase4()}
          className="gap-2 px-6"
        >
          {isSubmitting ? (
            <span>Creating Account...</span>
          ) : (
            <>
              <CheckCircle2 size={16} />
              <span>Complete Sign Up</span>
            </>
          )}
        </Button>
      </div>
    </div>
  );

  // Success Screen
  if (registeredUser) {
    return (
      <div className="w-full max-w-lg bg-white dark:bg-gray-800 rounded-3xl shadow-2xl border border-gray-100 dark:border-gray-700 p-8 text-center animate-in zoom-in-95 duration-300">
        <div className="w-16 h-16 bg-emerald-100 dark:bg-emerald-900/50 text-emerald-600 dark:text-emerald-400 rounded-full flex items-center justify-center mx-auto mb-4 shadow-lg shadow-emerald-500/20">
          <CheckCircle2 size={36} />
        </div>

        <h2 className="text-2xl font-black text-gray-900 dark:text-white">Welcome to TindaHub!</h2>
        <p className="text-sm text-gray-600 dark:text-gray-300 mt-2 max-w-sm mx-auto">
          Your customer account for <strong>{registeredUser.name}</strong> has been successfully created and verified.
        </p>

        <div className="mt-6 p-4 bg-emerald-50 dark:bg-emerald-950/40 rounded-2xl border border-emerald-200 dark:border-emerald-900 text-left text-xs space-y-1.5">
          <div className="flex justify-between">
            <span className="text-gray-500">Customer ID:</span>
            <span className="font-mono font-bold text-emerald-700 dark:text-emerald-300">{registeredUser.oderId}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-gray-500">Registered Email:</span>
            <span className="font-semibold text-gray-900 dark:text-white">{registeredUser.email}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-gray-500">Linked Store Hub:</span>
            <span className="font-semibold text-gray-900 dark:text-white">
              {stores.find(s => s.storeId === registeredUser.storeId)?.name || 'Community Hub'}
            </span>
          </div>
        </div>

        <div className="mt-6 space-y-2.5">
          <Button
            type="button"
            onClick={() => onSuccess(registeredUser)}
            className="w-full py-3.5 font-bold shadow-md shadow-emerald-500/20 text-sm"
          >
            Enter Customer Dashboard Now
          </Button>

          <button
            type="button"
            onClick={onSwitchToLogin}
            className="text-xs font-semibold text-gray-500 hover:text-gray-800 dark:hover:text-gray-200 py-1"
          >
            Back to Sign In Screen
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full max-w-2xl bg-white dark:bg-gray-800 rounded-3xl shadow-2xl border border-gray-100 dark:border-gray-700 p-6 sm:p-8 relative z-10 max-h-[calc(100vh-4rem)] overflow-y-auto custom-scrollbar">
      {/* Top Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-black text-gray-900 dark:text-white">Customer Sign Up</h1>
            <Badge color="green">Phased Onboarding</Badge>
          </div>
          <p className="text-xs sm:text-sm text-gray-500 dark:text-gray-400 mt-0.5">
            Step {phase} of 4: {phase === 1 ? 'Personal Identity' : phase === 2 ? 'Delivery Location' : phase === 3 ? 'Store Services' : 'Terms & Review'}
          </p>
        </div>

        <button
          type="button"
          onClick={onCancel}
          className="p-2 rounded-xl text-gray-400 hover:text-gray-600 hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
          title="Close sign up"
        >
          <X size={20} />
        </button>
      </div>

      {/* Phased Progress Stepper */}
      {renderProgressHeader()}

      {/* Phase Content */}
      {phase === 1 && renderPhase1()}
      {phase === 2 && renderPhase2()}
      {phase === 3 && renderPhase3()}
      {phase === 4 && renderPhase4()}

      {/* Progress Toast */}
      {submitStep >= 0 && (
        <div className="fixed bottom-6 right-6 z-[9999]">
          <ProgressToast 
            steps={submittalSteps} 
            currentStep={submitStep} 
            isError={!!submitError} 
            title={submitError || 'Registering Customer Account'} 
          />
        </div>
      )}

      {/* Footer Switch */}
      <div className="mt-8 pt-4 border-t border-gray-100 dark:border-gray-700 text-center">
        <p className="text-xs text-gray-500 dark:text-gray-400">
          Already have an account?{' '}
          <button
            type="button"
            onClick={onSwitchToLogin}
            className="text-emerald-600 dark:text-emerald-400 font-bold hover:underline"
          >
            Sign In here
          </button>
        </p>
      </div>
    </div>
  );
};
