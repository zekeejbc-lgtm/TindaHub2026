import React, { useState } from 'react';
import { Shield, ArrowRight } from 'lucide-react';
import { User, Role } from '../types';
import { db } from '../services/db';
import { signInWithGoogle, firebaseReady } from '../firebase';
import { useConnectionStatus } from '../hooks/useConnectionStatus';
import { findUserByCredentials } from '../services/auth';
import { Input, PasswordInput } from '../components/ui/Input';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { Toast } from '../components/ui/Toast';
import { ConnectionBanner } from '../components/ui/ConnectionBanner';
import { CustomerSignUpWizard } from '../components/auth/CustomerSignUpWizard';
import { GoogleAccountPickerModal, GoogleGIcon } from '../components/auth/GoogleAccountPickerModal';

type LandingView = 'login' | 'customer-signup';

export const LandingPage = ({ onLogin }: { onLogin: (u: User) => void }) => {
  const [view, setView] = useState<LandingView>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [showGoogleModal, setShowGoogleModal] = useState(false);
  const status = useConnectionStatus();

  const handleGoogleSignInWithAccount = async (account: { name: string; email: string; photoURL?: string }) => {
    try {
      setLoading(true);
      setShowGoogleModal(false);
      
      // Look up if user already exists
      const existing = await db.users.where('email').equalsIgnoreCase(account.email).first();
      if (existing) {
        if (existing.isActive === false || existing.status === 'suspended') {
          setToast('This account is currently inactive or suspended. Please contact support.');
          setLoading(false);
          return;
        }
        onLogin(existing);
        setToast(`Welcome back, ${existing.name}!`);
        setLoading(false);
        return;
      }

      // New Google User - create customer profile
      const newGoogleUser: User = {
        id: Date.now(),
        oderId: `CUST-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`,
        username: account.email.split('@')[0].toLowerCase().replace(/[^a-z0-9_]/g, '') || `user_${Date.now().toString().slice(-4)}`,
        name: account.name || 'Google User',
        role: 'customer',
        email: account.email,
        avatarUrl: account.photoURL || `https://api.dicebear.com/7.x/bottts/svg?seed=${encodeURIComponent(account.email)}`,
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

      await db.users.add(newGoogleUser);
      onLogin(newGoogleUser);
      setToast(`Signed in with Google as ${newGoogleUser.name}`);
    } catch (e) {
      console.error(e);
      setToast('Google sign-in encountered an error.');
    } finally {
      setLoading(false);
    }
  };

  const handleGoogle = async () => {
    if (firebaseReady) {
      try {
        setLoading(true);
        const googleUser = await signInWithGoogle();
        if (googleUser && googleUser.email) {
          await handleGoogleSignInWithAccount({
            name: googleUser.displayName || 'Google User',
            email: googleUser.email,
            photoURL: googleUser.photoURL || undefined
          });
          return;
        }
      } catch (e: any) {
        console.warn('Firebase Google sign-in fallback:', e);
        setShowGoogleModal(true);
      } finally {
        setLoading(false);
      }
    } else {
      setShowGoogleModal(true);
    }
  };

  const handleLogin = async () => {
    setLoading(true);
    const user = await findUserByCredentials(db, email || '', password || '', status);
    if (!user) {
      setToast('Invalid email or password');
      setLoading(false);
      return;
    }

    if (user.isActive === false || user.status === 'suspended') {
      setToast('This staff account is currently inactive or suspended. Please contact the store owner.');
      setLoading(false);
      return;
    }

    const u: User = {
      id: user.id || Date.now(),
      username: user.username || email.split('@')[0],
      name: user.name || 'User',
      role: (user.role as Role) || 'owner',
      assignedRoleTitle: user.assignedRoleTitle,
      allowedModules: user.allowedModules,
      permissions: user.permissions,
      storeId: user.storeId,
      avatarUrl: user.avatarUrl,
      email: user.email,
      contact: user.contact || user.phone,
      phone: user.phone || user.contact,
      address: user.address,
      isActive: user.isActive !== false,
      status: user.status || 'active'
    };
    onLogin(u);
    setLoading(false);
  };

  // Render Login View
  const renderLogin = () => (
    <div className="w-full max-w-md bg-white dark:bg-gray-800 rounded-3xl shadow-2xl border border-gray-100 dark:border-gray-700 p-6 sm:p-7 relative z-10 animate-in fade-in zoom-in-95 duration-300">
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-2.5">
          <div className="w-10 h-10 rounded-2xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center font-black text-xl shadow-xs">
            T
          </div>
          <div>
            <h1 className="text-2xl font-black tracking-tight text-gray-900 dark:text-white">TindaHub</h1>
            <p className="text-xs text-gray-500 dark:text-gray-400">Sari-Sari & Water Station Platform</p>
          </div>
        </div>
        <Badge color="green">v2.5</Badge>
      </div>

      <p className="text-xs text-gray-600 dark:text-gray-300 mt-2">
        Sign in to your owner, staff, operator, or customer account
      </p>

      <div className="mt-5 space-y-3.5">
        <Input 
          label="Email or Username" 
          type="text" 
          value={email} 
          onChange={(e: any) => setEmail(e.target.value)} 
          onKeyDown={(e: any) => e.key === 'Enter' && handleLogin()}
          placeholder="your.email@gmail.com"
        />
        <PasswordInput 
          label="Password" 
          value={password} 
          onChange={(e: any) => setPassword(e.target.value)} 
          onKeyDown={(e: any) => e.key === 'Enter' && handleLogin()}
          placeholder="••••••••"
        />
        <Button className="w-full py-3 font-bold text-sm shadow-md shadow-emerald-500/20" onClick={handleLogin} disabled={loading}>
          {loading ? 'Signing in...' : 'Sign In'}
        </Button>

        {/* Divider: Or continue with */}
        <div className="relative my-4">
          <div className="absolute inset-0 flex items-center">
            <div className="w-full border-t border-gray-200 dark:border-gray-700" />
          </div>
          <div className="relative flex justify-center text-xs uppercase">
            <span className="bg-white dark:bg-gray-800 px-3 text-gray-500 dark:text-gray-400 font-semibold tracking-wider text-[10px]">
              Or continue with
            </span>
          </div>
        </div>

        {/* Continue with Google Button */}
        <button
          type="button"
          onClick={handleGoogle}
          disabled={loading}
          className="w-full flex items-center justify-center gap-3 py-3 px-4 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800/80 hover:bg-gray-50 dark:hover:bg-gray-700/80 text-gray-800 dark:text-gray-100 font-bold text-xs sm:text-sm transition-all duration-200 shadow-xs hover:shadow-md cursor-pointer disabled:opacity-50"
        >
          <GoogleGIcon />
          <span>Continue with Google</span>
        </button>
      </div>

      {/* Subtle Simple Sign-up Link */}
      <div className="mt-5 pt-4 border-t border-gray-100 dark:border-gray-700/80 flex items-center justify-center gap-1.5 text-xs text-gray-500 dark:text-gray-400">
        <span>Don't have an account?</span>
        <button
          type="button"
          onClick={() => setView('customer-signup')}
          className="font-bold text-emerald-600 dark:text-emerald-400 hover:underline cursor-pointer flex items-center gap-1"
        >
          <span>Sign up</span>
          <ArrowRight size={12} />
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex items-center justify-center p-4 sm:p-6 relative">
      <div className="absolute inset-0 pointer-events-none overflow-hidden">
        <div className="mx-auto max-w-5xl h-64 bg-gradient-to-r from-emerald-500/10 via-blue-500/10 to-purple-500/10 blur-3xl rounded-full" />
      </div>
      
      {view === 'login' && renderLogin()}
      {view === 'customer-signup' && (
        <CustomerSignUpWizard
          onSuccess={(newCustomer) => {
            onLogin(newCustomer);
            setToast(`Welcome to TindaHub, ${newCustomer.name}!`);
          }}
          onCancel={() => setView('login')}
          onSwitchToLogin={() => setView('login')}
        />
      )}
      
      <GoogleAccountPickerModal
        isOpen={showGoogleModal}
        onClose={() => setShowGoogleModal(false)}
        onSelectAccount={handleGoogleSignInWithAccount}
      />

      <ConnectionBanner />
      {toast && <Toast message={toast} onClose={() => setToast(null)} />}
    </div>
  );
};
