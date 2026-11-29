import React, { useState, useEffect, useContext } from 'react';
import { Scan, ShoppingCart, Trash2, Plus, Minus, CreditCard, Banknote, User as UserIcon, X, Receipt, Search, Smartphone, Users } from 'lucide-react';
import { ThemeContext, THEME_COLORS } from '../context/ThemeContext';
import { User, Product, CartItem, SalesTransaction, Debtor, PaymentMethod } from '../types';
import { db } from '../services/db';
import { Input, Select } from '../components/ui/Input';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { Modal } from '../components/ui/Modal';
import { Toast } from '../components/ui/Toast';
import { BarcodeScanner } from '../components/shared/BarcodeScanner';
import { ImageCropper } from '../components/shared/ImageCropper';
import { PhoneScannerPairingModal } from '../components/PhoneScannerPairingModal';
import { TransactionHistoryTable } from '../components/TransactionHistoryTable';
import { ModuleStaffSection } from '../components/staff/ModuleStaffSection';

export const PosView = ({ user }: { user: User }) => {
  const { color } = useContext(ThemeContext)!;
  const theme = THEME_COLORS[color];
  
  const [cart, setCart] = useState<CartItem[]>([]);
  const [showScanner, setShowScanner] = useState(false);
  const [phonePairOpen, setPhonePairOpen] = useState(false);
  const [showHistoryModal, setShowHistoryModal] = useState(false);
  const [showStaffModal, setShowStaffModal] = useState(false);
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
  const [search, setSearch] = useState('');
  const [products, setProducts] = useState<Product[]>([]);
  const [checkoutModal, setCheckoutModal] = useState(false);
  const [paymentMode, setPaymentMode] = useState<'cash' | 'online' | 'utang'>('cash');
  const [amountReceived, setAmountReceived] = useState('');
  const [selectedDebtor, setSelectedDebtor] = useState<string>('');
  const [debtors, setDebtors] = useState<Debtor[]>([]);
  const [paymentMethods, setPaymentMethods] = useState<PaymentMethod[]>([]);
  const [selectedPaymentMethod, setSelectedPaymentMethod] = useState<string>('');
  const [refNumber, setRefNumber] = useState('');
  const [transactionFee, setTransactionFee] = useState('');
  const [receiptUrl, setReceiptUrl] = useState('');
  const [showReceiptCropper, setShowReceiptCropper] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  // Background Remote Scans Listener for Phone Scanner Mode
  useEffect(() => {
    if (!phoneScannerActive || !phoneSessionPin || !user.storeId) return;

    const interval = setInterval(async () => {
      try {
        const items = await db.remoteScans
          .where('storeId')
          .equals(user.storeId)
          .filter((item: any) => item.sessionCode === phoneSessionPin && !item.processed)
          .toArray();

        if (items && items.length > 0) {
          for (const scan of items) {
            await db.remoteScans.update(scan.id, { processed: true });
            const matched = products.find(p => p.barcode === scan.barcode);

            try {
              const ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
              const osc = ctx.createOscillator();
              const gain = ctx.createGain();
              osc.type = 'sine';
              osc.frequency.setValueAtTime(1046.50, ctx.currentTime);
              gain.gain.setValueAtTime(0.2, ctx.currentTime);
              gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.2);
              osc.connect(gain);
              gain.connect(ctx.destination);
              osc.start();
              osc.stop(ctx.currentTime + 0.2);
            } catch (e) {}

            if (matched) {
              addToCart(matched);
              setToast(`Scanned: ${matched.name}`);
            } else {
              setSearch(scan.barcode);
              setToast(`Barcode scanned: ${scan.barcode}`);
            }
          }
        }
      } catch (err) {
        console.error(err);
      }
    }, 1000);

    return () => clearInterval(interval);
  }, [phoneScannerActive, phoneSessionPin, user.storeId, products]);

  useEffect(() => {
    loadData();
  }, [user.storeId]);

  const loadData = async () => {
    if (!user.storeId) return;
    const [prods, debts, methods] = await Promise.all([
      db.products.where('storeId').equals(user.storeId).toArray(),
      db.debtors.where('storeId').equals(user.storeId).toArray(),
      db.paymentMethods.where('storeId').equals(user.storeId).toArray()
    ]);
    setProducts(prods);
    setDebtors(debts);
    setPaymentMethods(methods);
  };

  const addToCart = (product: Product, qty: number = 1) => {
    const existing = cart.find(item => item.id === product.id);
    if (existing) {
      if (existing.qty + qty > product.stock) {
        setToast(`Only ${product.stock} items in stock`);
        return;
      }
      setCart(cart.map(item => item.id === product.id ? { ...item, qty: item.qty + qty } : item));
    } else {
      if (qty > product.stock) {
        setToast(`Only ${product.stock} items in stock`);
        return;
      }
      setCart([...cart, { ...product, qty }]);
    }
  };

  const updateQty = (id: number, delta: number) => {
    setCart(cart.map(item => {
      if (item.id === id) {
        const newQty = item.qty + delta;
        if (newQty <= 0) return item;
        if (newQty > item.stock) {
          setToast(`Only ${item.stock} items in stock`);
          return item;
        }
        return { ...item, qty: newQty };
      }
      return item;
    }));
  };

  const removeFromCart = (id: number) => {
    setCart(cart.filter(item => item.id !== id));
  };

  const total = cart.reduce((sum, item) => sum + (item.price * item.qty), 0);

  const handleScanSuccess = (product: Product, qty: number) => {
    addToCart(product, qty);
    setShowScanner(false);
    setToast(`Added ${product.name}`);
  };

  const handleCheckout = async () => {
    if (cart.length === 0) return;

    try {
      const transaction: SalesTransaction = {
        storeId: user.storeId!,
        date: Date.now(),
        items: cart.map(item => ({
          productId: item.id!,
          name: item.name,
          qty: item.qty,
          price: item.price,
          cost: item.cost
        })),
        total,
        profit: cart.reduce((sum, item) => sum + ((item.price - item.cost) * item.qty), 0),
        paymentMode,
        synced: 0
      };

      if (paymentMode === 'cash') {
        if (Number(amountReceived) < total) {
          setToast('Insufficient amount received');
          return;
        }
        transaction.paymentDetails = { amountReceived: Number(amountReceived) };
      } else if (paymentMode === 'utang') {
        if (!selectedDebtor) {
          setToast('Please select a debtor');
          return;
        }
        const debtor = debtors.find(d => d.id === Number(selectedDebtor));
        if (!debtor) return;
        
        transaction.paymentDetails = { debtorId: debtor.id };
        
        // Update debtor debt
        await db.debtors.update(debtor.id!, { totalDebt: debtor.totalDebt + total });
      } else if (paymentMode === 'online') {
        if (!selectedPaymentMethod) {
          setToast('Please select a payment method');
          return;
        }
        transaction.paymentDetails = {
          methodName: paymentMethods.find(m => m.id === Number(selectedPaymentMethod))?.name,
          refNumber,
          receiptUrl,
          transactionFee: Number(transactionFee)
        };
      }

      // Save transaction
      await db.sales.add(transaction);

      // Update stock
      for (const item of cart) {
        const product = products.find(p => p.id === item.id);
        if (product) {
          await db.products.update(product.id!, { stock: product.stock - item.qty });
        }
      }

      setCart([]);
      setCheckoutModal(false);
      setAmountReceived('');
      setRefNumber('');
      setReceiptUrl('');
      setToast('Transaction completed!');
      loadData(); // Reload products to update stock
    } catch (err) {
      console.error(err);
      setToast('Transaction failed');
    }
  };

  const filteredProducts = products.filter(p => 
    p.name.toLowerCase().includes(search.toLowerCase()) || 
    p.barcode.includes(search)
  );

  return (
    <div className="h-full flex flex-col lg:flex-row gap-6">
      {/* Left: Product List */}
      <div className="flex-1 flex flex-col gap-4 h-full overflow-hidden">
        <div className="flex gap-2 items-center">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={20} />
            <input 
              type="text" 
              placeholder="Search products or scan barcode..." 
              className="w-full pl-10 pr-4 py-3 rounded-xl border border-gray-200 dark:border-gray-700 dark:bg-gray-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <Button onClick={() => setShowScanner(true)} className="h-full aspect-square flex items-center justify-center shrink-0" title="Camera Barcode Scanner">
            <Scan size={24} />
          </Button>

          {/* Transaction History Button */}
          <button
            type="button"
            onClick={() => setShowHistoryModal(true)}
            className="flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-gray-100 hover:bg-gray-200 dark:bg-gray-800 dark:hover:bg-gray-700 text-gray-700 dark:text-gray-200 font-bold text-xs transition-all shadow-xs cursor-pointer shrink-0"
            title="View Sales & Transaction History"
          >
            <Receipt size={16} className="text-indigo-600 dark:text-indigo-400 shrink-0" />
            <span className="hidden md:inline">Sales History</span>
          </button>

          {/* Cashiers & Staff Button */}
          {(user.role === 'owner' || user.role === 'manager' || user.role === 'superadmin' || user.role === 'co-admin') && (
            <button
              type="button"
              onClick={() => setShowStaffModal(true)}
              className="flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-blue-50 hover:bg-blue-100 dark:bg-blue-950/60 dark:hover:bg-blue-900/60 text-blue-700 dark:text-blue-300 font-bold text-xs transition-all shadow-xs cursor-pointer shrink-0 border border-blue-200 dark:border-blue-800"
              title="Assign & Manage POS Cashiers"
            >
              <Users size={16} className="text-blue-600 dark:text-blue-400 shrink-0" />
              <span className="hidden lg:inline">Cashiers & Staff</span>
            </button>
          )}

          {/* Phone Scanner Mode Indicator Badge */}
          {phoneScannerActive && (
            <button
              type="button"
              onClick={() => setPhonePairOpen(true)}
              className="flex items-center gap-2 px-3 py-2.5 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 border border-indigo-200 dark:border-indigo-800 text-indigo-700 dark:text-indigo-300 font-bold text-xs hover:bg-indigo-100 dark:hover:bg-indigo-900/50 transition-all shadow-xs cursor-pointer shrink-0"
              title="Phone Scanner Mode is Active. Click to view session PIN or pair phone."
            >
              <span className="relative flex h-2.5 w-2.5 shrink-0">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500"></span>
              </span>
              <Smartphone size={16} className="text-indigo-600 dark:text-indigo-400 shrink-0" />
              <span className="hidden sm:inline">Phone Scanner</span>
              <span className="font-mono text-[10px] bg-indigo-100 dark:bg-indigo-900/80 px-1.5 py-0.5 rounded text-indigo-800 dark:text-indigo-200">
                PIN: {phoneSessionPin}
              </span>
            </button>
          )}
        </div>

        <div className="flex-1 overflow-y-auto custom-scrollbar grid grid-cols-2 sm:grid-cols-3 gap-4 content-start">
          {filteredProducts.map(p => (
            <div 
              key={p.id} 
              className="bg-white dark:bg-gray-800 rounded-xl shadow-sm overflow-hidden cursor-pointer hover:shadow-md transition-all active:scale-95"
              onClick={() => addToCart(p)}
            >
              <div className="aspect-square bg-gray-100 dark:bg-gray-700 relative">
                {p.imageUrl ? (
                  <img src={p.imageUrl} alt={p.name} className="w-full h-full object-cover" />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-gray-400">
                    <ShoppingCart size={32} />
                  </div>
                )}
                <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/70 to-transparent p-2">
                  <p className="text-white font-bold text-sm truncate">{p.name}</p>
                  <p className="text-white/80 text-xs">Stock: {p.stock}</p>
                </div>
              </div>
              <div className="p-2 text-center font-bold text-blue-600 dark:text-blue-400">
                ₱{p.price.toFixed(2)}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Right: Cart */}
      <div className="w-full lg:w-96 bg-white dark:bg-gray-800 rounded-2xl shadow-lg flex flex-col h-[60vh] lg:h-full">
        <div className="p-4 border-b border-gray-100 dark:border-gray-700 flex justify-between items-center">
          <h2 className="font-bold text-lg flex items-center gap-2">
            <ShoppingCart size={20} /> Current Order
          </h2>
          <Badge color="blue">{cart.length} items</Badge>
        </div>

        <div className="flex-1 overflow-y-auto custom-scrollbar p-4 space-y-3">
          {cart.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-gray-400 space-y-2">
              <ShoppingCart size={48} className="opacity-20" />
              <p>Cart is empty</p>
            </div>
          ) : (
            cart.map(item => (
              <div key={item.id} className="flex items-center gap-3 bg-gray-50 dark:bg-gray-700/50 p-3 rounded-xl">
                <div className="w-12 h-12 rounded-lg bg-white dark:bg-gray-600 flex items-center justify-center overflow-hidden shrink-0">
                  {item.imageUrl ? <img src={item.imageUrl} className="w-full h-full object-cover" /> : <ShoppingCart size={16} />}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-bold text-sm truncate dark:text-white">{item.name}</p>
                  <p className="text-xs text-blue-600 dark:text-blue-400 font-medium">₱{item.price.toFixed(2)}</p>
                </div>
                <div className="flex items-center gap-2">
                  <button onClick={() => updateQty(item.id!, -1)} className="p-1 hover:bg-gray-200 dark:hover:bg-gray-600 rounded"><Minus size={14} /></button>
                  <span className="font-bold w-6 text-center text-sm">{item.qty}</span>
                  <button onClick={() => updateQty(item.id!, 1)} className="p-1 hover:bg-gray-200 dark:hover:bg-gray-600 rounded"><Plus size={14} /></button>
                </div>
                <button onClick={() => removeFromCart(item.id!)} className="text-red-500 hover:bg-red-50 dark:hover:bg-red-900/30 p-2 rounded-lg"><Trash2 size={16} /></button>
              </div>
            ))
          )}
        </div>

        <div className="p-4 bg-gray-50 dark:bg-gray-700/30 border-t border-gray-100 dark:border-gray-700 space-y-4">
          <div className="flex justify-between items-center text-lg font-bold">
            <span>Total</span>
            <span className="text-blue-600 dark:text-blue-400">₱{total.toFixed(2)}</span>
          </div>
          <Button 
            className="w-full py-4 text-lg shadow-lg shadow-blue-500/20" 
            disabled={cart.length === 0}
            onClick={() => setCheckoutModal(true)}
          >
            Checkout
          </Button>
        </div>
      </div>

      <Modal isOpen={checkoutModal} onClose={() => setCheckoutModal(false)} title="Checkout">
        <div className="space-y-6">
          <div className="text-center py-4 bg-blue-50 dark:bg-blue-900/20 rounded-xl">
            <p className="text-sm text-gray-500 dark:text-gray-400">Total Amount</p>
            <p className="text-4xl font-bold text-blue-600 dark:text-blue-400">₱{total.toFixed(2)}</p>
          </div>

          <div className="grid grid-cols-3 gap-2">
            <button 
              className={`p-3 rounded-xl border-2 flex flex-col items-center gap-2 transition-all ${paymentMode === 'cash' ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/30 text-blue-600' : 'border-gray-200 dark:border-gray-700 hover:border-blue-300'}`}
              onClick={() => setPaymentMode('cash')}
            >
              <Banknote size={24} />
              <span className="text-xs font-bold">Cash</span>
            </button>
            <button 
              className={`p-3 rounded-xl border-2 flex flex-col items-center gap-2 transition-all ${paymentMode === 'online' ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/30 text-blue-600' : 'border-gray-200 dark:border-gray-700 hover:border-blue-300'}`}
              onClick={() => setPaymentMode('online')}
            >
              <CreditCard size={24} />
              <span className="text-xs font-bold">Online</span>
            </button>
            <button 
              className={`p-3 rounded-xl border-2 flex flex-col items-center gap-2 transition-all ${paymentMode === 'utang' ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/30 text-blue-600' : 'border-gray-200 dark:border-gray-700 hover:border-blue-300'}`}
              onClick={() => setPaymentMode('utang')}
            >
              <UserIcon size={24} />
              <span className="text-xs font-bold">Utang</span>
            </button>
          </div>

          {paymentMode === 'cash' && (
            <div className="space-y-4">
              <Input 
                label="Amount Received" 
                type="number" 
                value={amountReceived} 
                onChange={(e: any) => setAmountReceived(e.target.value)} 
                autoFocus
              />
              {Number(amountReceived) >= total && (
                <div className="flex justify-between items-center p-4 bg-green-50 dark:bg-green-900/20 rounded-xl text-green-700 dark:text-green-400">
                  <span className="font-bold">Change</span>
                  <span className="text-xl font-bold">₱{(Number(amountReceived) - total).toFixed(2)}</span>
                </div>
              )}
            </div>
          )}

          {paymentMode === 'utang' && (
            <div className="space-y-4">
              <Select label="Select Debtor" value={selectedDebtor} onChange={(e: any) => setSelectedDebtor(e.target.value)}>
                <option value="">Select a customer...</option>
                {debtors.map(d => (
                  <option key={d.id} value={d.id}>{d.name}</option>
                ))}
              </Select>
              {/* Add new debtor button could go here */}
            </div>
          )}

          {paymentMode === 'online' && (
            <div className="space-y-4">
              <Select label="Payment Method" value={selectedPaymentMethod} onChange={(e: any) => setSelectedPaymentMethod(e.target.value)}>
                <option value="">Select method...</option>
                {paymentMethods.map(m => (
                  <option key={m.id} value={m.id}>{m.name} - {m.accountName}</option>
                ))}
              </Select>
              <Input label="Reference Number" value={refNumber} onChange={(e: any) => setRefNumber(e.target.value)} />
              <Input label="Transaction Fee (Optional)" type="number" value={transactionFee} onChange={(e: any) => setTransactionFee(e.target.value)} />
              
              <div className="space-y-2">
                <label className="text-xs font-bold uppercase text-gray-500">Receipt Image</label>
                <div 
                  className="w-full h-32 rounded-xl bg-gray-100 dark:bg-gray-700 flex items-center justify-center cursor-pointer border-2 border-dashed border-gray-300 dark:border-gray-600 hover:border-blue-500 transition-colors"
                  onClick={() => setShowReceiptCropper(true)}
                >
                  {receiptUrl ? (
                    <img src={receiptUrl} alt="Receipt" className="h-full object-contain" />
                  ) : (
                    <div className="text-center text-gray-400">
                      <Receipt size={24} className="mx-auto mb-1" />
                      <span className="text-xs">Upload Receipt</span>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          <Button onClick={handleCheckout} className="w-full py-3 text-lg">
            Complete Transaction
          </Button>
        </div>
      </Modal>

      {showScanner && (
        <BarcodeScanner 
          onScanSuccess={handleScanSuccess}
          onUnknownCode={() => {}}
          onClose={() => setShowScanner(false)}
        />
      )}

      {showReceiptCropper && (
        <ImageCropper
          onCrop={(url) => { setReceiptUrl(url); setShowReceiptCropper(false); }}
          onClose={() => setShowReceiptCropper(false)}
          uploadMetadata={{ action: 'uploadReceipt', data: { storeId: user.storeId } }}
          title="Upload Receipt"
        />
      )}

      {/* Phone as Wireless Scanner Pairing Modal */}
      <PhoneScannerPairingModal
        isOpen={phonePairOpen}
        onClose={() => setPhonePairOpen(false)}
        storeId={user.storeId || 'DEMO-STORE-1'}
        db={db}
        onRemoteBarcodeScanned={(scannedBarcode) => {
          const matched = products.find(p => p.barcode === scannedBarcode);
          if (matched) {
            addToCart(matched);
            setToast(`Added ${matched.name}`);
          } else {
            setSearch(scannedBarcode);
          }
        }}
        products={products}
        activeSessionPin={phoneSessionPin}
        onSessionPinChange={(newPin) => {
          setPhoneSessionPin(newPin);
          localStorage.setItem('sari_phone_scanner_pin', newPin);
        }}
      />

      {/* Standalone Transaction History Modal from POS */}
      <Modal
        isOpen={showHistoryModal}
        onClose={() => setShowHistoryModal(false)}
        title="Store Transaction History & Sales"
        subtitle="Review past customer checkouts, print itemized receipts, and monitor sales."
        maxWidth="max-w-5xl"
      >
        <TransactionHistoryTable 
          storeId={user.storeId} 
          userRole={user.role} 
          embedded={true}
          maxHeight="max-h-[420px]"
        />
      </Modal>

      {/* POS Cashiers & Staff Modal */}
      <Modal
        isOpen={showStaffModal}
        onClose={() => setShowStaffModal(false)}
        title="POS Cashiers & Register Staff"
        subtitle="Create dedicated cashier accounts with residential address, phone, and assign them strictly to the POS checkout register."
        maxWidth="max-w-4xl"
      >
        <ModuleStaffSection
          storeId={user.storeId || 'default-store'}
          moduleKey="pos"
          moduleName="Point of Sale (POS)"
          moduleRoleLabel="POS Cashier"
          title="Assigned POS Cashiers & Operators"
          description="Cashiers listed here have active login accounts with permissions strictly restricted to POS register checkout."
        />
      </Modal>

      {toast && <Toast message={toast} onClose={() => setToast(null)} />}
    </div>
  );
};
