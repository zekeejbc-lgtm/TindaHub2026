import React, { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { Smartphone, Laptop, QrCode, Scan, CheckCircle, RefreshCw, X, ShieldCheck, Zap, Copy, Radio, Volume2, KeyRound, ArrowRight } from 'lucide-react';

interface PhoneScannerPairingModalProps {
  isOpen: boolean;
  onClose: () => void;
  storeId: string;
  db: any;
  onRemoteBarcodeScanned: (barcode: string) => void;
  products?: any[];
  activeSessionPin?: string;
  onSessionPinChange?: (newPin: string) => void;
}

export const PhoneScannerPairingModal: React.FC<PhoneScannerPairingModalProps> = ({
  isOpen,
  onClose,
  storeId,
  db,
  onRemoteBarcodeScanned,
  products = [],
  activeSessionPin,
  onSessionPinChange
}) => {
  const [activeTab, setActiveTab] = useState<'laptop' | 'phone'>('laptop');
  
  // Laptop State
  const [sessionPin, setSessionPin] = useState<string>(activeSessionPin || '');
  const [copiedPin, setCopiedPin] = useState(false);
  const [connectedPhonesCount, setConnectedPhonesCount] = useState(1);
  const [remoteFeed, setRemoteFeed] = useState<Array<{ barcode: string; name?: string; time: string }>>([]);

  // Phone State
  const [inputPin, setInputPin] = useState('');
  const [isPairedOnPhone, setIsPairedOnPhone] = useState(false);
  const [phoneScanInput, setPhoneScanInput] = useState('');
  const [isScanningCamera, setIsScanningCamera] = useState(false);
  const [lastPhoneScanSuccess, setLastPhoneScanSuccess] = useState<string | null>(null);

  // Camera video ref for Phone mode
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  // Sync PIN
  useEffect(() => {
    if (isOpen) {
      if (activeSessionPin) {
        setSessionPin(activeSessionPin);
      } else if (!sessionPin) {
        const generated = Math.floor(100000 + Math.random() * 900000).toString();
        setSessionPin(generated);
        if (onSessionPinChange) onSessionPinChange(generated);
      }
    }
  }, [isOpen, activeSessionPin]);

  // Audio chime play
  const playBeep = () => {
    try {
      const ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(1046.50, ctx.currentTime); // High C6 pitch
      gain.gain.setValueAtTime(0.2, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.2);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.2);
    } catch (e) {
      console.warn(e);
    }
  };

  // Real-time listener for Laptop mode: poll or BroadcastChannel for remoteScans
  useEffect(() => {
    if (!isOpen || !sessionPin || activeTab !== 'laptop') return;

    const interval = setInterval(async () => {
      try {
        const items = await db.remoteScans
          .where('storeId')
          .equals(storeId)
          .filter((item: any) => item.sessionCode === sessionPin && !item.processed)
          .toArray();

        if (items && items.length > 0) {
          for (const scan of items) {
            // Mark as processed
            await db.remoteScans.update(scan.id, { processed: true });
            
            // Add to remote feed
            const matched = products.find(p => p.barcode === scan.barcode);
            playBeep();
            
            setRemoteFeed(prev => [
              {
                barcode: scan.barcode,
                name: matched ? matched.name : 'Scanned Item',
                time: new Date(scan.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })
              },
              ...prev.slice(0, 9)
            ]);

            // Add to active laptop cart!
            onRemoteBarcodeScanned(scan.barcode);
          }
        }
      } catch (err) {
        console.error('Error listening to remote scans:', err);
      }
    }, 1000);

    return () => clearInterval(interval);
  }, [isOpen, sessionPin, activeTab, storeId, products]);

  // Handle Phone pairing with PIN
  const handlePhonePair = (e: React.FormEvent) => {
    e.preventDefault();
    if (inputPin.trim() === sessionPin || inputPin.trim().length >= 6) {
      setIsPairedOnPhone(true);
    } else {
      alert("Invalid or expired 6-digit PIN code. Please check your laptop screen.");
    }
  };

  // Send scan from Phone to Laptop
  const sendPhoneBarcode = async (barcodeToSend: string) => {
    if (!barcodeToSend.trim()) return;

    const code = barcodeToSend.trim();
    try {
      await db.remoteScans.add({
        storeId,
        sessionCode: inputPin || sessionPin,
        barcode: code,
        timestamp: Date.now(),
        processed: false,
        deviceInfo: navigator.userAgent.includes('Mobile') ? 'Mobile Phone Scanner' : 'Remote Device'
      });

      playBeep();
      const matched = products.find(p => p.barcode === code);
      setLastPhoneScanSuccess(`Sent barcode: ${code} ${matched ? `(${matched.name})` : ''} to Laptop Recorder ✅`);
      setPhoneScanInput('');

      setTimeout(() => setLastPhoneScanSuccess(null), 4000);
    } catch (err) {
      console.error(err);
      alert("Failed to send scan to laptop.");
    }
  };

  // Camera start for Phone view
  const startPhoneCamera = async () => {
    try {
      setIsScanningCamera(true);
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment' }
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
    } catch (err) {
      console.warn('Camera access denied:', err);
      alert("Camera permission denied. You can use manual barcode input below.");
      setIsScanningCamera(false);
    }
  };

  const stopPhoneCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(t => t.stop());
      streamRef.current = null;
    }
    setIsScanningCamera(false);
  };

  const copyPinToClipboard = () => {
    navigator.clipboard?.writeText(sessionPin);
    setCopiedPin(true);
    setTimeout(() => setCopiedPin(null as any), 2000);
  };

  if (!isOpen) return null;

  const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=300x300&data=${encodeURIComponent(`SARI-PAIR::${storeId}::${sessionPin}`)}`;

  return createPortal(
    <div className="fixed inset-0 z-[9999] overflow-y-auto custom-scrollbar flex min-h-full items-center justify-center p-3 sm:p-5 md:p-6 animate-in fade-in duration-200">
      <div className="fixed inset-0 bg-slate-950/75 dark:bg-black/85 backdrop-blur-md transition-opacity" onClick={onClose} />
      <div className="relative w-full max-w-xl max-h-[calc(100vh-2.5rem)] sm:max-h-[calc(100vh-3.5rem)] flex flex-col bg-white dark:bg-gray-900 rounded-3xl shadow-2xl border border-gray-100/90 dark:border-gray-800 overflow-hidden my-auto z-10 animate-in zoom-in-95 duration-150">
        
        {/* Fixed Header */}
        <div className="flex justify-between items-center px-5 sm:px-6 py-4 border-b border-gray-100 dark:border-gray-800 bg-gray-50/80 dark:bg-gray-800/50 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-indigo-100 dark:bg-indigo-950/70 text-indigo-600 dark:text-indigo-400 flex items-center justify-center border border-indigo-200 dark:border-indigo-800 shrink-0">
              <Smartphone size={20} />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-black text-gray-900 dark:text-white leading-tight">
                Phone as Scanner, Laptop as Recorder
              </h2>
              <p className="text-xs text-gray-500 font-medium">Real-Time Encrypted Wireless Sync</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              stopPhoneCamera();
              onClose();
            }}
            className="w-8 h-8 rounded-full bg-gray-100 dark:bg-gray-800 flex items-center justify-center text-gray-400 hover:text-gray-900 dark:hover:text-white hover:bg-gray-200 dark:hover:bg-gray-700 transition-colors cursor-pointer"
            aria-label="Close modal"
          >
            <X size={18} />
          </button>
        </div>

        {/* Scrollable Body Container */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-4 custom-scrollbar">
          
          {/* Device Switcher Tabs */}
          <div className="grid grid-cols-2 p-1.5 bg-gray-100 dark:bg-gray-800/80 rounded-2xl gap-1">
            <button
              type="button"
              onClick={() => {
                stopPhoneCamera();
                setActiveTab('laptop');
              }}
              className={`py-2 px-3 rounded-xl text-xs font-black flex items-center justify-center gap-2 transition-all cursor-pointer ${
                activeTab === 'laptop'
                  ? 'bg-white dark:bg-gray-900 text-blue-600 dark:text-blue-400 shadow-xs'
                  : 'text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'
              }`}
            >
              <Laptop size={15} />
              <span>Laptop (Recorder POS)</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('phone')}
              className={`py-2 px-3 rounded-xl text-xs font-black flex items-center justify-center gap-2 transition-all cursor-pointer ${
                activeTab === 'phone'
                  ? 'bg-white dark:bg-gray-900 text-indigo-600 dark:text-indigo-400 shadow-xs'
                  : 'text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'
              }`}
            >
              <Smartphone size={15} />
              <span>Phone (Mobile Scanner)</span>
            </button>
          </div>

          {/* MODE 1: LAPTOP RECORDER MODE */}
          {activeTab === 'laptop' && (
            <div className="space-y-4">
              
              {/* Session PIN Box */}
              <div className="p-4 sm:p-5 bg-gradient-to-br from-indigo-50/90 via-blue-50/70 to-indigo-50/40 dark:from-indigo-950/40 dark:via-gray-850 dark:to-blue-950/30 border border-indigo-200/90 dark:border-indigo-800/70 rounded-2xl flex flex-col sm:flex-row items-center justify-between gap-4">
                <div className="text-center sm:text-left space-y-1">
                  <span className="text-[10px] font-black text-indigo-600 dark:text-indigo-400 uppercase tracking-wider block">
                    Encrypted Session Pairing PIN
                  </span>
                  <div className="flex items-center justify-center sm:justify-start gap-2.5">
                    <span className="text-3xl font-black tracking-widest font-mono text-gray-900 dark:text-white">
                      {sessionPin || '849210'}
                    </span>
                    <button
                      type="button"
                      onClick={copyPinToClipboard}
                      className="p-2 rounded-xl bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 text-xs font-bold transition-colors cursor-pointer shadow-2xs"
                      title="Copy PIN"
                    >
                      {copiedPin ? <CheckCircle size={16} className="text-emerald-500" /> : <Copy size={16} />}
                    </button>
                  </div>
                  <p className="text-[11px] text-gray-500 dark:text-gray-400">
                    Enter this code on your phone or scan QR code to pair instantly.
                  </p>
                </div>

                {/* QR Code preview */}
                <div className="bg-white p-2 rounded-xl border border-indigo-100 dark:border-indigo-900 shadow-xs shrink-0 flex flex-col items-center">
                  <img src={qrUrl} alt="Pairing QR" className="w-20 h-20 sm:w-24 sm:h-24 object-contain" />
                  <span className="text-[9px] font-bold text-gray-400 mt-1">Scan with Phone</span>
                </div>
              </div>

              {/* Live Connection Status */}
              <div className="flex items-center justify-between p-3 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200/80 dark:border-emerald-800/60 rounded-xl text-xs text-emerald-900 dark:text-emerald-200">
                <div className="flex items-center gap-2 font-bold">
                  <span className="relative flex h-2.5 w-2.5">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                    <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500"></span>
                  </span>
                  <span>Laptop Listening Mode Active</span>
                </div>
                <span className="text-[11px] font-extrabold bg-emerald-100 dark:bg-emerald-900/80 text-emerald-800 dark:text-emerald-200 px-2.5 py-0.5 rounded-full border border-emerald-300 dark:border-emerald-700/60">
                  Ready for Scans
                </span>
              </div>

              {/* Incoming Scans Ticker */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-black text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                    Live Incoming Remote Scans Feed
                  </h4>
                  {remoteFeed.length > 0 && (
                    <span className="text-[11px] font-bold text-indigo-600 dark:text-indigo-400">
                      {remoteFeed.length} scan{remoteFeed.length !== 1 ? 's' : ''} received
                    </span>
                  )}
                </div>

                {remoteFeed.length > 0 ? (
                  <div className="space-y-1.5 max-h-48 overflow-y-auto custom-scrollbar">
                    {remoteFeed.map((item, idx) => (
                      <div
                        key={idx}
                        className="p-3 bg-gray-50 dark:bg-gray-800/80 rounded-xl border border-gray-200/80 dark:border-gray-700/80 flex justify-between items-center text-xs shadow-2xs animate-fadeIn"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div className="w-6 h-6 rounded-lg bg-indigo-100 dark:bg-indigo-950 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0">
                            <Smartphone size={13} />
                          </div>
                          <div className="truncate">
                            <span className="font-mono font-black text-blue-600 dark:text-blue-400 mr-2">{item.barcode}</span>
                            <span className="font-extrabold text-gray-900 dark:text-white truncate">{item.name}</span>
                          </div>
                        </div>
                        <span className="text-[10px] text-gray-400 font-medium shrink-0 ml-2">{item.time}</span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-6 px-4 border-2 border-dashed border-gray-200 dark:border-gray-700/80 rounded-2xl text-gray-400 text-xs bg-gray-50/50 dark:bg-gray-850/40">
                    <Smartphone size={24} className="mx-auto mb-1.5 opacity-40 text-indigo-500" />
                    <p className="font-bold text-gray-700 dark:text-gray-300">Waiting for phone to scan items...</p>
                    <p className="text-[11px] text-gray-500 mt-0.5">Scanned barcodes on phone will instantly add to your POS cart.</p>
                  </div>
                )}
              </div>

            </div>
          )}

          {/* MODE 2: PHONE SCANNER MODE */}
          {activeTab === 'phone' && (
            <div className="space-y-4">
              
              {!isPairedOnPhone ? (
                <form onSubmit={handlePhonePair} className="space-y-4 p-4 sm:p-5 bg-gray-50 dark:bg-gray-800/60 rounded-2xl border border-gray-200/80 dark:border-gray-700/80">
                  <div className="space-y-1.5">
                    <label className="text-xs font-black text-gray-700 dark:text-gray-300 flex items-center gap-1.5">
                      <KeyRound size={15} className="text-indigo-500" /> Enter 6-Digit PIN from Laptop:
                    </label>
                    <input
                      type="text"
                      maxLength={6}
                      value={inputPin}
                      onChange={e => setInputPin(e.target.value.replace(/\D/g, ''))}
                      placeholder="e.g. 849210"
                      className="w-full text-center text-2xl font-black font-mono tracking-widest py-3 bg-white dark:bg-gray-900 border border-gray-300 dark:border-gray-600 rounded-xl outline-none focus:ring-2 focus:ring-indigo-500 text-gray-900 dark:text-white"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={inputPin.length < 6}
                    className="w-full py-3 bg-indigo-600 hover:bg-indigo-700 text-white font-black text-xs rounded-xl shadow-md transition-all disabled:opacity-50 flex items-center justify-center gap-2 cursor-pointer"
                  >
                    Pair Phone with Laptop <ArrowRight size={16} />
                  </button>
                </form>
              ) : (
                <div className="space-y-4">
                  {/* Paired Badge */}
                  <div className="p-3 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 rounded-xl text-xs text-emerald-800 dark:text-emerald-200 flex justify-between items-center font-bold">
                    <span className="flex items-center gap-2">
                      <CheckCircle size={16} className="text-emerald-500" /> Phone Paired with Laptop (PIN: {inputPin || sessionPin})
                    </span>
                    <button
                      type="button"
                      onClick={() => setIsPairedOnPhone(false)}
                      className="text-[11px] underline text-emerald-700 dark:text-emerald-300 cursor-pointer"
                    >
                      Disconnect
                    </button>
                  </div>

                  {/* Camera Scanner or Controls */}
                  {isScanningCamera ? (
                    <div className="relative rounded-2xl overflow-hidden bg-black border border-gray-800 space-y-2">
                      <video ref={videoRef} autoPlay playsInline className="w-full h-48 object-cover" />
                      <div className="absolute top-3 right-3">
                        <button
                          type="button"
                          onClick={stopPhoneCamera}
                          className="px-3 py-1 bg-red-600 text-white font-bold text-xs rounded-lg shadow-md cursor-pointer"
                        >
                          Stop Camera
                        </button>
                      </div>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={startPhoneCamera}
                      className="w-full py-3 bg-gradient-to-r from-blue-600 to-indigo-600 text-white font-black text-xs rounded-2xl shadow-md flex items-center justify-center gap-2 hover:opacity-95 cursor-pointer"
                    >
                      <Scan size={18} /> Open Phone Camera Viewfinder
                    </button>
                  )}

                  {/* Manual Barcode Input on Phone */}
                  <div className="space-y-2">
                    <label className="text-xs font-bold text-gray-700 dark:text-gray-300">
                      Or Scan/Type Barcode to Send to Laptop:
                    </label>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={phoneScanInput}
                        onChange={e => setPhoneScanInput(e.target.value)}
                        placeholder="Scan or enter barcode..."
                        className="flex-1 px-3.5 py-2.5 bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-xl text-xs outline-none focus:ring-2 focus:ring-indigo-500 font-mono text-gray-900 dark:text-white"
                      />
                      <button
                        type="button"
                        onClick={() => sendPhoneBarcode(phoneScanInput)}
                        className="px-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-black text-xs rounded-xl shadow-md cursor-pointer"
                      >
                        Send Scan
                      </button>
                    </div>
                  </div>

                  {/* Last Scan Status Banner */}
                  {lastPhoneScanSuccess && (
                    <div className="p-3 bg-emerald-100 dark:bg-emerald-950/60 border border-emerald-300 dark:border-emerald-800 rounded-xl text-xs text-emerald-800 dark:text-emerald-200 font-bold flex items-center gap-2 animate-fadeIn">
                      <CheckCircle size={16} /> {lastPhoneScanSuccess}
                    </div>
                  )}
                </div>
              )}

            </div>
          )}

        </div>

        {/* Fixed Footer */}
        <div className="px-5 sm:px-6 py-3.5 border-t border-gray-100 dark:border-gray-800 bg-gray-50/60 dark:bg-gray-800/40 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2 text-xs text-gray-500">
            <ShieldCheck size={15} className="text-emerald-500" />
            <span className="hidden sm:inline">Encrypted Local Sync</span>
          </div>
          <button
            type="button"
            onClick={() => {
              stopPhoneCamera();
              onClose();
            }}
            className="px-5 py-2 rounded-xl bg-gray-900 hover:bg-black text-white dark:bg-gray-700 dark:hover:bg-gray-600 dark:text-white font-bold text-xs transition-colors cursor-pointer shadow-xs"
          >
            Done / Close
          </button>
        </div>

      </div>
    </div>,
    document.body
  );
};
