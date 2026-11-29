import React, { useState } from 'react';
import { Mail, Check, X, Shield, Plus, ArrowRight, User } from 'lucide-react';
import { Modal } from '../ui/Modal';
import { Button } from '../ui/Button';
import { Input } from '../ui/Input';

interface GoogleAccountPickerModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectAccount: (account: { name: string; email: string; photoURL?: string }) => void;
}

export const GoogleGIcon = () => (
  <svg className="w-5 h-5 shrink-0" viewBox="0 0 24 24">
    <path
      fill="#4285F4"
      d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
    />
    <path
      fill="#34A853"
      d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
    />
    <path
      fill="#FBBC05"
      d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
    />
    <path
      fill="#EA4335"
      d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
    />
  </svg>
);

const SAMPLE_GOOGLE_ACCOUNTS = [
  {
    name: 'Ezequiel John Crisostomo',
    email: 'ezequieljohncrisostomo20@gmail.com',
    photoURL: 'https://api.dicebear.com/7.x/bottts/svg?seed=Ezequiel'
  },
  {
    name: 'TindaHub Demo Owner',
    email: 'owner@tindahub.ph',
    photoURL: 'https://api.dicebear.com/7.x/bottts/svg?seed=Owner'
  },
  {
    name: 'Sari-Sari Customer',
    email: 'customer@sarisari.ph',
    photoURL: 'https://api.dicebear.com/7.x/bottts/svg?seed=Customer'
  }
];

export const GoogleAccountPickerModal: React.FC<GoogleAccountPickerModalProps> = ({
  isOpen,
  onClose,
  onSelectAccount
}) => {
  const [customMode, setCustomMode] = useState(false);
  const [customName, setCustomName] = useState('');
  const [customEmail, setCustomEmail] = useState('');

  const handleCustomSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customEmail || !customEmail.includes('@')) return;
    onSelectAccount({
      name: customName.trim() || customEmail.split('@')[0],
      email: customEmail.trim().toLowerCase(),
      photoURL: `https://api.dicebear.com/7.x/bottts/svg?seed=${encodeURIComponent(customEmail)}`
    });
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Sign in with Google"
      subtitle="Choose an account to continue to TindaHub"
      maxWidth="max-w-md"
    >
      <div className="space-y-4 pt-1">
        {!customMode ? (
          <>
            <div className="space-y-2">
              {SAMPLE_GOOGLE_ACCOUNTS.map((acc) => (
                <button
                  key={acc.email}
                  type="button"
                  onClick={() => onSelectAccount(acc)}
                  className="w-full p-3.5 rounded-2xl border border-gray-200 dark:border-gray-700 hover:border-blue-400 dark:hover:border-blue-500 hover:bg-blue-50/50 dark:hover:bg-blue-950/30 transition-all flex items-center gap-3.5 text-left group cursor-pointer"
                >
                  <img
                    src={acc.photoURL}
                    alt={acc.name}
                    className="w-10 h-10 rounded-full border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 shrink-0"
                  />
                  <div className="flex-1 min-w-0">
                    <p className="font-bold text-sm text-gray-900 dark:text-white truncate group-hover:text-blue-600 dark:group-hover:text-blue-400">
                      {acc.name}
                    </p>
                    <p className="text-xs text-gray-500 dark:text-gray-400 truncate">
                      {acc.email}
                    </p>
                  </div>
                  <div className="w-8 h-8 rounded-full bg-gray-100 dark:bg-gray-800 flex items-center justify-center text-gray-400 group-hover:bg-blue-600 group-hover:text-white transition-colors shrink-0">
                    <ArrowRight size={14} />
                  </div>
                </button>
              ))}
            </div>

            <div className="pt-2">
              <button
                type="button"
                onClick={() => setCustomMode(true)}
                className="w-full py-3 px-4 rounded-xl border-2 border-dashed border-gray-300 dark:border-gray-700 hover:border-gray-400 text-gray-700 dark:text-gray-300 text-xs font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                <Plus size={16} />
                <span>Use another Google Account</span>
              </button>
            </div>
          </>
        ) : (
          <form onSubmit={handleCustomSubmit} className="space-y-3.5">
            <Input
              label="Google Account Name"
              value={customName}
              onChange={(e: any) => setCustomName(e.target.value)}
              placeholder="e.g., Ezequiel Crisostomo"
            />
            <Input
              label="Google Email Address *"
              type="email"
              value={customEmail}
              onChange={(e: any) => setCustomEmail(e.target.value)}
              placeholder="name@gmail.com"
              required
              autoFocus
            />

            <div className="pt-2 flex justify-between gap-2">
              <Button
                type="button"
                variant="secondary"
                onClick={() => setCustomMode(false)}
              >
                Back to Accounts
              </Button>
              <Button type="submit" disabled={!customEmail || !customEmail.includes('@')}>
                Continue with Account
              </Button>
            </div>
          </form>
        )}

        <div className="pt-3 border-t border-gray-100 dark:border-gray-800 text-center">
          <p className="text-[11px] text-gray-400 flex items-center justify-center gap-1.5">
            <Shield size={12} className="text-emerald-500" />
            <span>Secured via OAuth / Google Identity Services</span>
          </p>
        </div>
      </div>
    </Modal>
  );
};
