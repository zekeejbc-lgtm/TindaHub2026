import React, { useRef, useState, useEffect } from 'react';
import { BrowserMultiFormatReader } from '@zxing/library';
import { X } from 'lucide-react';
import { Product } from '../../types';
import { db } from '../../services/db';
import { Button } from '../ui/Button';

interface BarcodeScannerProps {
  onScanSuccess: (product: Product, qty: number) => void;
  onUnknownCode: (code: string) => void;
  onClose: () => void;
}

export const BarcodeScanner = ({ onScanSuccess, onUnknownCode, onClose }: BarcodeScannerProps) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [scannedItem, setScannedItem] = useState<Product | null>(null);
  const [scanQty, setScanQty] = useState(1);
  const [isPaused, setIsPaused] = useState(false);
  const codeReaderRef = useRef<BrowserMultiFormatReader | null>(null);

  useEffect(() => {
    const codeReader = new BrowserMultiFormatReader();
    codeReaderRef.current = codeReader;
    const startScanning = async () => {
      try {
        if (!videoRef.current) return;
        await codeReader.decodeFromConstraints(
          { video: { facingMode: 'environment' } },
          videoRef.current,
          async (result) => {
            if (result && !isPaused) handleCode(result.getText());
          }
        );
      } catch (err: any) { console.error(err); }
    };
    if (!isPaused) startScanning();
    return () => { codeReaderRef.current?.reset(); };
  }, [isPaused]);

  const handleCode = async (code: string) => {
    new Audio('https://codeskulptor-demos.commondatastorage.googleapis.com/pang/pop.mp3').play().catch(() => {});
    setIsPaused(true);
    codeReaderRef.current?.reset();
    
    // In real app, check context storeId
    const product = await db.products.where('barcode').equals(code).first(); 
    
    if (product) {
      setScannedItem(product);
      setScanQty(1);
    } else {
      onUnknownCode(code);
      onClose();
    }
  };

  return (
    <div className="fixed inset-0 z-[60] bg-black flex flex-col">
       <div className="absolute top-0 w-full p-4 z-20 flex justify-between items-center bg-gradient-to-b from-black/80 to-transparent">
        <span className="text-white font-bold drop-shadow-md">Scan Barcode</span>
        <button onClick={onClose} className="p-2 bg-white/20 backdrop-blur-md rounded-full text-white"><X size={24}/></button>
      </div>
      <div className="flex-1 relative bg-gray-900 overflow-hidden">
        {!isPaused && <video ref={videoRef} className="w-full h-full object-cover" />}
        {isPaused && <div className="w-full h-full bg-black/80 flex items-center justify-center text-white/50">Paused</div>}
        {scannedItem && (
          <div className="absolute inset-0 z-40 flex flex-col justify-end">
             <div className="bg-white dark:bg-gray-800 rounded-t-3xl p-6 animate-in slide-in-from-bottom-2">
                 <h3 className="text-xl font-bold mb-2">{scannedItem.name}</h3>
                 <div className="flex items-center gap-4 mb-4">
                     <button onClick={() => setScanQty(Math.max(1, scanQty - 1))} className="p-4 bg-gray-100 dark:bg-gray-700 rounded-xl font-bold">-</button>
                     <span className="text-2xl font-bold">{scanQty}</span>
                     <button onClick={() => setScanQty(scanQty + 1)} className="p-4 bg-gray-100 dark:bg-gray-700 rounded-xl font-bold">+</button>
                 </div>
                 <div className="flex gap-3">
                     <Button variant="secondary" className="flex-1" onClick={() => { setScannedItem(null); setIsPaused(false); }}>Cancel</Button>
                     <Button variant="primary" className="flex-[2]" onClick={() => { onScanSuccess(scannedItem, scanQty); setScannedItem(null); setIsPaused(false); }}>Add to Cart</Button>
                 </div>
             </div>
          </div>
        )}
      </div>
    </div>
  );
};
