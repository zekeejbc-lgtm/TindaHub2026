import React, { useContext, useState, useEffect } from 'react';
import { LogOut, Moon, Sun, Palette, Store, Save, Smartphone, Bluetooth, QrCode, SlidersHorizontal, Sparkles } from 'lucide-react';
import { ThemeContext, THEME_COLORS } from '../context/ThemeContext';
import { User, StoreProfile } from '../types';
import { db } from '../services/db';
import { Input, Select } from '../components/ui/Input';
import { Button } from '../components/ui/Button';
import { Toast } from '../components/ui/Toast';
import { ImageCropper } from '../components/shared/ImageCropper';
import { PhoneScannerPairingModal } from '../components/PhoneScannerPairingModal';
import { BluetoothScannerModal } from '../components/BluetoothScannerModal';

export const SettingsView = ({ user, logout }: { user: User, logout: () => void }) => {
  const { isDark, toggleDark, color, setColor } = useContext(ThemeContext)!;
  const [store, setStore] = useState<StoreProfile | null>(null);
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [showLogoCropper, setShowLogoCropper] = useState(false);

  // Scanner Hardware & Wireless States
  const [btScannerOpen, setBtScannerOpen] = useState(false);
  const [phonePairOpen, setPhonePairOpen] = useState(false);
  const [phoneScannerActive, setPhoneScannerActive] = useState<boolean>(() => {
    const saved = localStorage.getItem('sari_phone_scanner_active');
    return saved !== null ? saved === 'true' : true;
  });
  const [phoneSessionPin, setPhoneSessionPin] = useState<string>(() => {
    const saved = localStorage.getItem('sari_phone_scanner_pin');
    if (saved) return saved;
    const generated = Math.floor(100000 + Math.random() * 900000).toString();
    localStorage.setItem('sari_phone_scanner_pin', generated);
    return generated;
  });

  const togglePhoneScannerActive = () => {
    const next = !phoneScannerActive;
    setPhoneScannerActive(next);
    localStorage.setItem('sari_phone_scanner_active', next ? 'true' : 'false');
    setToast(next ? 'Phone Scanner Mode Enabled' : 'Phone Scanner Mode Disabled');
  };

  const generateNewPin = () => {
    const generated = Math.floor(100000 + Math.random() * 900000).toString();
    setPhoneSessionPin(generated);
    localStorage.setItem('sari_phone_scanner_pin', generated);
    setToast(`New Session PIN generated: ${generated}`);
  };

  useEffect(() => {
    if (user.storeId) {
      loadStore();
    }
  }, [user.storeId]);

  const loadStore = async () => {
    const s = await db.stores.where('storeId').equals(user.storeId!).first();
    if (s) setStore(s);
  };

  const handleSaveStore = async () => {
    if (!store) return;
    setLoading(true);
    try {
      await db.stores.update(store.id!, store);
      setToast('Store settings saved');
    } catch (err) {
      console.error(err);
      setToast('Failed to save settings');
    }
    setLoading(false);
  };

  return (
    <div className="max-w-4xl mx-auto space-y-8">
      <h2 className="text-2xl font-bold text-gray-900 dark:text-white">Settings</h2>

      {/* Appearance */}
      <div className="glass-panel p-6 rounded-2xl space-y-6">
        <h3 className="text-lg font-bold flex items-center gap-2 text-gray-900 dark:text-white">
          <Palette size={20} /> Appearance
        </h3>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="space-y-2">
            <label className="text-sm font-medium text-gray-700 dark:text-gray-300">Theme Mode</label>
            <button 
              onClick={toggleDark}
              className="w-full p-3 rounded-xl border border-gray-200 dark:border-gray-700 flex items-center justify-between hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
            >
              <span className="flex items-center gap-2 text-gray-900 dark:text-white">
                {isDark ? <Moon size={18} /> : <Sun size={18} />}
                {isDark ? 'Dark Mode' : 'Light Mode'}
              </span>
              <div className={`w-10 h-5 rounded-full relative transition-colors ${isDark ? 'bg-blue-600' : 'bg-gray-300'}`}>
                <div className={`absolute top-1 w-3 h-3 rounded-full bg-white transition-all ${isDark ? 'left-6' : 'left-1'}`} />
              </div>
            </button>
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium text-gray-700 dark:text-gray-300">Accent Color</label>
            <div className="grid grid-cols-4 gap-2">
              {Object.keys(THEME_COLORS).map((c) => (
                <button
                  key={c}
                  onClick={() => setColor(c)}
                  className={`h-12 rounded-xl border-2 transition-all ${color === c ? 'border-gray-900 dark:border-white scale-105' : 'border-transparent hover:scale-105'}`}
                  style={{ backgroundColor: THEME_COLORS[c].hex }}
                />
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Hardware & Wireless Scanners */}
      <div className="glass-panel p-6 rounded-2xl space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-lg font-bold flex items-center gap-2 text-gray-900 dark:text-white">
              <Smartphone size={20} className="text-indigo-600 dark:text-indigo-400" />
              Hardware & Wireless Scanners
            </h3>
            <p className="text-xs text-gray-500 mt-0.5">
              Manage phone wireless camera scanning and physical Bluetooth barcode readers.
            </p>
          </div>
        </div>

        {/* 1. Phone Scanner Mode Card */}
        <div className="p-4 rounded-2xl bg-indigo-50/70 dark:bg-indigo-950/30 border border-indigo-200/80 dark:border-indigo-800/60 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-indigo-100 dark:bg-indigo-900/60 text-indigo-700 dark:text-indigo-300 flex items-center justify-center font-bold">
                <Smartphone size={20} />
              </div>
              <div>
                <h4 className="font-bold text-sm text-gray-900 dark:text-white flex items-center gap-2">
                  Phone Scanner Mode
                  {phoneScannerActive && (
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 dark:bg-emerald-900/60 dark:text-emerald-300 flex items-center gap-1">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span> ACTIVE
                    </span>
                  )}
                </h4>
                <p className="text-xs text-gray-500">
                  Pair any smartphone as a wireless barcode camera scanner for this laptop/desktop POS.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={togglePhoneScannerActive}
              className={`w-12 h-6 rounded-full transition-colors relative cursor-pointer shrink-0 ${phoneScannerActive ? 'bg-indigo-600' : 'bg-gray-300 dark:bg-gray-600'}`}
              aria-label="Toggle Phone Scanner Mode"
            >
              <div className={`w-4 h-4 bg-white rounded-full absolute top-1 transition-transform shadow-xs ${phoneScannerActive ? 'left-7' : 'left-1'}`}></div>
            </button>
          </div>

          {/* Details & Actions */}
          <div className="pt-2 border-t border-indigo-200/50 dark:border-indigo-900/40 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-gray-600 dark:text-gray-400">Session PIN:</span>
              <span className="font-mono font-bold text-sm bg-white dark:bg-gray-800 px-2.5 py-1 rounded-lg border border-indigo-200 dark:border-indigo-800 text-indigo-700 dark:text-indigo-300 tracking-wider">
                {phoneSessionPin}
              </span>
              <button
                type="button"
                onClick={generateNewPin}
                className="text-xs font-bold text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer"
              >
                New PIN
              </button>
            </div>

            <Button
              size="sm"
              onClick={() => setPhonePairOpen(true)}
              className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs py-2 px-3.5 flex items-center gap-1.5 cursor-pointer"
            >
              <QrCode size={14} /> Pair Phone / View QR
            </Button>
          </div>
        </div>

        {/* 2. Bluetooth Barcode Scanner Card */}
        <div className="p-4 rounded-2xl bg-blue-50/70 dark:bg-blue-950/30 border border-blue-200/80 dark:border-blue-800/60 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-blue-100 dark:bg-blue-900/60 text-blue-700 dark:text-blue-300 flex items-center justify-center font-bold">
              <Bluetooth size={20} />
            </div>
            <div>
              <h4 className="font-bold text-sm text-gray-900 dark:text-white">Bluetooth Barcode Scanner</h4>
              <p className="text-xs text-gray-500">Connect handheld HID Bluetooth scanners or Web Bluetooth readers.</p>
            </div>
          </div>
          <Button
            size="sm"
            onClick={() => setBtScannerOpen(true)}
            className="bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs py-2 px-3.5 flex items-center gap-1.5 shrink-0 cursor-pointer"
          >
            <Bluetooth size={14} /> Configure Scanner
          </Button>
        </div>
      </div>

      {/* Store Settings (Owner Only) */}
      {user.role === 'owner' && store && (
        <div className="glass-panel p-6 rounded-2xl space-y-6">
          <h3 className="text-lg font-bold flex items-center gap-2 text-gray-900 dark:text-white">
            <Store size={20} /> Store Profile
          </h3>

          <div className="flex flex-col md:flex-row gap-6">
            <div className="flex flex-col items-center gap-3">
              <div 
                className="w-32 h-32 rounded-2xl bg-gray-100 dark:bg-gray-700 flex items-center justify-center cursor-pointer overflow-hidden border-2 border-dashed border-gray-300 dark:border-gray-600 hover:border-blue-500 transition-colors"
                onClick={() => setShowLogoCropper(true)}
              >
                {store.logoUrl ? (
                  <img src={store.logoUrl} alt="Store Logo" className="w-full h-full object-cover" />
                ) : (
                  <div className="text-center text-gray-400">
                    <Store size={32} className="mx-auto mb-1" />
                    <span className="text-xs">Upload Logo</span>
                  </div>
                )}
              </div>
              <p className="text-xs text-gray-500">Click to update logo</p>
            </div>

            <div className="flex-1 space-y-4">
              <Input label="Store Name" value={store.name} onChange={(e: any) => setStore({ ...store, name: e.target.value })} />
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Input label="Contact Number" value={store.contact || ''} onChange={(e: any) => setStore({ ...store, contact: e.target.value })} />
                <Input label="Email Address" value={store.email || ''} onChange={(e: any) => setStore({ ...store, email: e.target.value })} />
              </div>
              <Input label="Address" value={store.address || ''} onChange={(e: any) => setStore({ ...store, address: e.target.value })} />
              <div className="grid grid-cols-2 gap-4">
                <Input label="City" value={store.city || ''} onChange={(e: any) => setStore({ ...store, city: e.target.value })} />
                <Input label="Province" value={store.province || ''} onChange={(e: any) => setStore({ ...store, province: e.target.value })} />
              </div>
              
              <Button onClick={handleSaveStore} disabled={loading} className="w-full md:w-auto">
                <Save size={18} className="mr-2" /> {loading ? 'Saving...' : 'Save Changes'}
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Account Actions */}
      <div className="glass-panel p-6 rounded-2xl space-y-6">
        <h3 className="text-lg font-bold text-red-600">Danger Zone</h3>
        <div className="flex justify-between items-center">
          <div>
            <p className="font-medium text-gray-900 dark:text-white">Sign Out</p>
            <p className="text-sm text-gray-500">Log out of your account on this device</p>
          </div>
          <Button variant="danger" onClick={logout}>
            <LogOut size={18} className="mr-2" /> Logout
          </Button>
        </div>
      </div>

      {showLogoCropper && (
        <ImageCropper
          onCrop={(url) => { setStore(prev => prev ? { ...prev, logoUrl: url } : null); setShowLogoCropper(false); }}
          onClose={() => setShowLogoCropper(false)}
          uploadMetadata={{ action: 'uploadStoreLogo', data: { storeId: user.storeId } }}
          title="Update Store Logo"
          circular
        />
      )}

      {/* Hardware Bluetooth Scanner Modal */}
      <BluetoothScannerModal
        isOpen={btScannerOpen}
        onClose={() => setBtScannerOpen(false)}
        onBarcodeScanned={() => {}}
      />

      {/* Phone as Scanner & Laptop as Recorder Pairing Modal */}
      <PhoneScannerPairingModal
        isOpen={phonePairOpen}
        onClose={() => setPhonePairOpen(false)}
        storeId={user.storeId || 'DEMO-STORE-1'}
        db={db}
        onRemoteBarcodeScanned={() => {}}
        activeSessionPin={phoneSessionPin}
        onSessionPinChange={(newPin) => {
          setPhoneSessionPin(newPin);
          localStorage.setItem('sari_phone_scanner_pin', newPin);
        }}
      />

      {toast && <Toast message={toast} onClose={() => setToast(null)} />}
    </div>
  );
};
