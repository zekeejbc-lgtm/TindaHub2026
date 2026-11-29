import React, { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { Bluetooth, Scan, CheckCircle, AlertCircle, X, Volume2, VolumeX, ShieldCheck, Zap, Laptop, RefreshCw } from 'lucide-react';

interface BluetoothScannerModalProps {
  isOpen: boolean;
  onClose: () => void;
  onBarcodeScanned: (barcode: string) => void;
  products?: any[];
}

export const BluetoothScannerModal: React.FC<BluetoothScannerModalProps> = ({
  isOpen,
  onClose,
  onBarcodeScanned,
  products = []
}) => {
  const [isConnected, setIsConnected] = useState(true); // Default active in HID listener mode
  const [bluetoothDeviceName, setBluetoothDeviceName] = useState<string | null>(null);
  const [webBtSupported, setWebBtSupported] = useState(false);
  const [isPairing, setIsPairing] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [recentScans, setRecentScans] = useState<Array<{ barcode: string; name?: string; time: string }>>([]);
  const [manualInput, setManualInput] = useState('');
  const [testResult, setTestResult] = useState<string | null>(null);

  // Keypress buffer for rapid HID scanner reading
  const bufferRef = useRef<string>('');
  const lastKeyTimeRef = useRef<number>(0);

  useEffect(() => {
    setWebBtSupported(typeof navigator !== 'undefined' && 'bluetooth' in navigator);
  }, []);

  // Audio Beep Synthesizer for scan confirmation
  const playBeep = () => {
    if (!soundEnabled) return;
    try {
      const ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(880, ctx.currentTime); // 880Hz pitch
      gain.gain.setValueAtTime(0.15, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.00001, ctx.currentTime + 0.15);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.15);
    } catch (err) {
      console.warn('Audio play error:', err);
    }
  };

  // Global Keydown Listener for Bluetooth Barcode Scanners (HID)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Ignore typing if focused on standard text inputs or textareas
      const activeEl = document.activeElement;
      if (activeEl && (activeEl.tagName === 'INPUT' || activeEl.tagName === 'TEXTAREA') && activeEl.id !== 'bt_scanner_test_input') {
        return;
      }

      const now = Date.now();
      const timeDiff = now - lastKeyTimeRef.current;
      lastKeyTimeRef.current = now;

      if (e.key === 'Enter') {
        if (bufferRef.current.trim().length >= 3) {
          const scanned = bufferRef.current.trim();
          handleScannedBarcode(scanned);
          bufferRef.current = '';
        }
        return;
      }

      // If time between keystrokes is small (< 70ms), it's a barcode scanner
      if (timeDiff > 200) {
        bufferRef.current = ''; // Reset buffer if user is typing slowly manually
      }

      if (e.key.length === 1) {
        bufferRef.current += e.key;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [products, soundEnabled]);

  const handleScannedBarcode = (barcode: string) => {
    playBeep();
    const matchedProduct = products.find(p => p.barcode === barcode);
    const newScan = {
      barcode,
      name: matchedProduct ? matchedProduct.name : 'Unknown Product',
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })
    };
    setRecentScans(prev => [newScan, ...prev.slice(0, 9)]);
    setTestResult(`Scanned: ${barcode} ${matchedProduct ? `(${matchedProduct.name})` : ''}`);
    onBarcodeScanned(barcode);
  };

  const connectWebBluetooth = async () => {
    if (!(navigator as any).bluetooth) {
      alert("Web Bluetooth API is not supported in this browser environment. HID Keyboard mode is active by default.");
      return;
    }
    try {
      setIsPairing(true);
      const device = await (navigator as any).bluetooth.requestDevice({
        acceptAllDevices: true,
        optionalServices: ['human_interface_device', 'battery_service']
      });
      if (device) {
        setBluetoothDeviceName(device.name || 'Generic Barcode Scanner');
        setIsConnected(true);
      }
    } catch (err: any) {
      console.warn('Bluetooth pairing canceled or failed:', err);
    } finally {
      setIsPairing(false);
    }
  };

  const handleManualTestSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!manualInput.trim()) return;
    handleScannedBarcode(manualInput.trim());
    setManualInput('');
  };

  if (!isOpen) return null;

  return createPortal(
    <div className="fixed inset-0 z-[9999] overflow-y-auto custom-scrollbar flex min-h-full items-center justify-center p-3 sm:p-5 md:p-6 animate-in fade-in duration-200">
      <div className="fixed inset-0 bg-slate-950/75 dark:bg-black/85 backdrop-blur-md transition-opacity" onClick={onClose} />
      <div className="relative w-full max-w-lg max-h-[calc(100vh-2.5rem)] sm:max-h-[calc(100vh-3.5rem)] flex flex-col bg-white dark:bg-gray-900 rounded-3xl shadow-2xl border border-gray-100/90 dark:border-gray-800 overflow-hidden my-auto z-10 animate-in zoom-in-95 duration-150">
        
        {/* Fixed Header */}
        <div className="flex justify-between items-center px-5 sm:px-6 py-4 border-b border-gray-100 dark:border-gray-800 bg-gray-50/80 dark:bg-gray-800/50 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-blue-100 dark:bg-blue-950/70 text-blue-600 dark:text-blue-400 flex items-center justify-center border border-blue-200 dark:border-blue-800 shrink-0">
              <Bluetooth size={20} className="animate-pulse" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-black text-gray-900 dark:text-white leading-tight">
                Bluetooth Barcode Scanner
              </h2>
              <p className="text-xs text-gray-500 font-medium">Wireless HID Keyboard & Web Bluetooth Pairing</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-gray-100 dark:bg-gray-800 flex items-center justify-center text-gray-400 hover:text-gray-900 dark:hover:text-white hover:bg-gray-200 dark:hover:bg-gray-700 transition-colors cursor-pointer"
            aria-label="Close modal"
          >
            <X size={18} />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-4 custom-scrollbar">

          {/* Live Status Banner */}
          <div className={`p-4 rounded-2xl border flex items-center justify-between gap-3 ${
            isConnected 
              ? 'bg-emerald-50 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-900 text-emerald-900 dark:text-emerald-200' 
              : 'bg-amber-50 dark:bg-amber-950/30 border-amber-200 dark:border-amber-900 text-amber-900 dark:text-amber-200'
          }`}>
            <div className="flex items-center gap-3">
              <div className={`w-3 h-3 rounded-full ${isConnected ? 'bg-emerald-500 animate-ping' : 'bg-amber-500'}`} />
              <div>
                <span className="font-black text-xs uppercase tracking-wider block">
                  {isConnected ? 'Scanner Active & Ready' : 'Disconnected'}
                </span>
                <p className="text-xs opacity-80">
                  {bluetoothDeviceName ? `Paired to ${bluetoothDeviceName}` : 'Listening for wireless Bluetooth & USB barcode scanners'}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setSoundEnabled(!soundEnabled)}
              className="p-2 rounded-xl bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
              title="Toggle Scan Beep Sound"
            >
              {soundEnabled ? <Volume2 size={16} className="text-emerald-500" /> : <VolumeX size={16} className="text-gray-400" />}
            </button>
          </div>

          {/* Instructions */}
          <div className="p-4 bg-gray-50 dark:bg-gray-800/60 rounded-2xl border border-gray-200/80 dark:border-gray-700/80 text-xs space-y-2 text-gray-600 dark:text-gray-300">
            <div className="flex items-center gap-2 font-black text-gray-900 dark:text-white">
              <Zap size={15} className="text-amber-500" /> How Bluetooth Scanners Work:
            </div>
            <p>
              1. Turn on your wireless Bluetooth Barcode Scanner and pair it with your device (laptop/PC/tablet).
            </p>
            <p>
              2. Simply aim and scan any barcode on products. Items automatically get added to the cart!
            </p>
          </div>

          {/* Pair Web Bluetooth Button */}
          {webBtSupported && (
            <div className="pt-1">
              <button
                type="button"
                onClick={connectWebBluetooth}
                disabled={isPairing}
                className="w-full py-3 px-4 rounded-2xl bg-blue-600 hover:bg-blue-700 text-white font-extrabold text-xs flex items-center justify-center gap-2 shadow-md transition-all active:scale-98 disabled:opacity-50 cursor-pointer"
              >
                {isPairing ? (
                  <>
                    <RefreshCw size={16} className="animate-spin" /> Searching for Bluetooth Hardware...
                  </>
                ) : (
                  <>
                    <Bluetooth size={16} /> Pair Direct Web Bluetooth Device
                  </>
                )}
              </button>
            </div>
          )}

          {/* Test Input & Recent Scans */}
          <div className="space-y-3 pt-2">
            <form onSubmit={handleManualTestSubmit} className="flex gap-2">
              <input
                id="bt_scanner_test_input"
                type="text"
                value={manualInput}
                onChange={e => setManualInput(e.target.value)}
                placeholder="Test scan or type barcode here..."
                className="flex-1 px-3.5 py-2.5 bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-xl text-xs outline-none focus:ring-2 focus:ring-blue-500 font-mono text-gray-900 dark:text-white"
              />
              <button
                type="submit"
                className="px-4 py-2.5 bg-gray-900 text-white dark:bg-white dark:text-gray-900 font-bold text-xs rounded-xl hover:opacity-90 transition-opacity cursor-pointer"
              >
                Simulate Scan
              </button>
            </form>

            {testResult && (
              <div className="p-3 bg-emerald-100/70 dark:bg-emerald-950/40 border border-emerald-300 dark:border-emerald-800 rounded-xl text-xs text-emerald-800 dark:text-emerald-300 font-bold flex items-center gap-2">
                <CheckCircle size={15} /> {testResult}
              </div>
            )}

            {/* Recent Scans List */}
            <div>
              <h4 className="text-xs font-black text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-2">Live Scan History</h4>
              {recentScans.length > 0 ? (
                <div className="space-y-1.5 max-h-36 overflow-y-auto custom-scrollbar">
                  {recentScans.map((s, idx) => (
                    <div key={idx} className="p-2.5 bg-gray-50 dark:bg-gray-850 rounded-xl border border-gray-100 dark:border-gray-800 flex justify-between items-center text-xs">
                      <div>
                        <span className="font-mono font-bold text-blue-600 dark:text-blue-400 mr-2">{s.barcode}</span>
                        <span className="text-gray-700 dark:text-gray-300 font-medium">{s.name}</span>
                      </div>
                      <span className="text-[10px] text-gray-400">{s.time}</span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-gray-400 italic py-2">No scans recorded yet in this session.</p>
              )}
            </div>
          </div>

        </div>

        {/* Fixed Footer */}
        <div className="px-5 sm:px-6 py-3.5 border-t border-gray-100 dark:border-gray-800 bg-gray-50/60 dark:bg-gray-800/40 flex justify-between items-center shrink-0">
          <div className="flex items-center gap-2 text-xs text-gray-500">
            <ShieldCheck size={15} className="text-blue-500" />
            <span>HID Wireless Ready</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2 rounded-xl bg-gray-900 hover:bg-black text-white dark:bg-gray-700 dark:hover:bg-gray-600 dark:text-white font-bold text-xs transition-colors cursor-pointer shadow-xs"
          >
            Done
          </button>
        </div>

      </div>
    </div>,
    document.body
  );
};
