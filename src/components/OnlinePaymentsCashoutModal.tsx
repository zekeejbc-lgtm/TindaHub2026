import React, { useState, useEffect, useMemo } from 'react';
import { createPortal } from 'react-dom';
import { ArrowUpRight, DollarSign, Wallet, CheckCircle, Clock, X, AlertCircle, FileText, Download, Building2, CreditCard, ShieldCheck, Camera, Plus, RefreshCw, Upload, Check, Eye } from 'lucide-react';

interface OnlinePaymentsCashoutModalProps {
  isOpen: boolean;
  onClose: () => void;
  storeId: string;
  user: any;
  db: any;
}

export const OnlinePaymentsCashoutModal: React.FC<OnlinePaymentsCashoutModalProps> = ({
  isOpen,
  onClose,
  storeId,
  user,
  db
}) => {
  const [transactions, setTransactions] = useState<any[]>([]);
  const [cashoutHistory, setCashoutHistory] = useState<any[]>([]);
  const [paymentMethods, setPaymentMethods] = useState<any[]>([]);
  const [isCreatingCashout, setIsCreatingCashout] = useState(false);
  const [selectedVoucher, setSelectedVoucher] = useState<any | null>(null);

  // New Cashout Form State
  const [selectedProvider, setSelectedProvider] = useState<string>('GCash');
  const [cashoutType, setCashoutType] = useState<'bank_payout' | 'cash_drawer_swap' | 'supplier_expense'>('bank_payout');
  const [amount, setAmount] = useState('');
  const [fee, setFee] = useState('0');
  const [destinationAccount, setDestinationAccount] = useState('');
  const [destinationName, setDestinationName] = useState('');
  const [referenceNo, setReferenceNo] = useState('');
  const [notes, setNotes] = useState('');
  const [proofImage, setProofImage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Load Data
  const loadData = async () => {
    try {
      const txns = await db.transactions.where('storeId').equals(storeId).toArray();
      const cashouts = await db.onlineCashouts.where('storeId').equals(storeId).toArray();
      const methods = await db.paymentMethods.where('storeId').equals(storeId).toArray();

      setTransactions(txns);
      setCashoutHistory(cashouts.sort((a: any, b: any) => b.timestamp - a.timestamp));
      setPaymentMethods(methods);
    } catch (err) {
      console.error('Error loading cashout data:', err);
    }
  };

  useEffect(() => {
    if (isOpen) {
      loadData();
    }
  }, [isOpen, storeId]);

  // Compute Total Collected Online Payments vs Total Cashouts
  const metrics = useMemo(() => {
    const onlineTxns = transactions.filter(t => t.paymentMode === 'online');
    const totalCollected = onlineTxns.reduce((sum, t) => sum + (t.total || t.totalAmount || 0), 0);

    const approvedCashouts = cashoutHistory.filter(c => c.status === 'approved' || c.status === 'settled');
    const totalCashedOut = approvedCashouts.reduce((sum, c) => sum + (c.amount || 0), 0);

    const netAvailable = Math.max(0, totalCollected - totalCashedOut);

    // Breakdown per provider (GCash, Maya, etc)
    const providerMap = new Map<string, { collected: number; cashedOut: number }>();
    
    onlineTxns.forEach(t => {
      const provider = t.onlinePaymentMethod || 'GCash';
      const existing = providerMap.get(provider) || { collected: 0, cashedOut: 0 };
      existing.collected += (t.total || t.totalAmount || 0);
      providerMap.set(provider, existing);
    });

    approvedCashouts.forEach(c => {
      const provider = c.provider || 'GCash';
      const existing = providerMap.get(provider) || { collected: 0, cashedOut: 0 };
      existing.cashedOut += (c.amount || 0);
      providerMap.set(provider, existing);
    });

    const breakdown = Array.from(providerMap.entries()).map(([provider, val]) => ({
      provider,
      collected: val.collected,
      cashedOut: val.cashedOut,
      available: Math.max(0, val.collected - val.cashedOut)
    }));

    return { totalCollected, totalCashedOut, netAvailable, breakdown };
  }, [transactions, cashoutHistory]);

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const reader = new FileReader();
      reader.onload = () => {
        setProofImage(reader.result as string);
      };
      reader.readAsDataURL(e.target.files[0]);
    }
  };

  const handleCreateCashoutSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const numAmount = parseFloat(amount);
    const numFee = parseFloat(fee) || 0;

    if (!numAmount || numAmount <= 0) {
      alert("Please enter a valid cashout amount.");
      return;
    }

    if (numAmount > metrics.netAvailable) {
      if (!confirm(`The requested cashout amount (₱${numAmount.toLocaleString()}) exceeds total available e-wallet balance (₱${metrics.netAvailable.toLocaleString()}). Proceed anyway?`)) {
        return;
      }
    }

    setIsSubmitting(true);
    try {
      const isOwner = user.role === 'owner' || user.role === 'superadmin';
      const newCashout = {
        storeId,
        provider: selectedProvider,
        type: cashoutType,
        amount: numAmount,
        fee: numFee,
        netAmount: Math.max(0, numAmount - numFee),
        destinationAccount: destinationAccount || 'Physical Cash Drawer',
        destinationName: destinationName || user.name,
        referenceNo: referenceNo || `CSH-${Math.floor(100000 + Math.random() * 900000)}`,
        notes,
        proofImage,
        requestedBy: user.name,
        requestedByRole: user.role,
        status: isOwner ? 'approved' : 'pending',
        approvedBy: isOwner ? user.name : null,
        timestamp: Date.now(),
        date: new Date().toISOString()
      };

      await db.onlineCashouts.add(newCashout);
      await loadData();

      // Reset Form
      setIsCreatingCashout(false);
      setAmount('');
      setFee('0');
      setDestinationAccount('');
      setDestinationName('');
      setReferenceNo('');
      setNotes('');
      setProofImage(null);

      alert(isOwner ? "Online payment cashout recorded and approved!" : "Cashout request submitted for Store Owner approval.");
    } catch (err) {
      console.error(err);
      alert("Failed to record cashout.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleApproveCashout = async (id: number) => {
    try {
      await db.onlineCashouts.update(id, {
        status: 'approved',
        approvedBy: user.name,
        approvedAt: Date.now()
      });
      await loadData();
      alert("Cashout request approved successfully!");
    } catch (err) {
      console.error(err);
    }
  };

  if (!isOpen) return null;

  return createPortal(
    <div className="fixed inset-0 z-[9999] overflow-y-auto custom-scrollbar flex min-h-full items-center justify-center p-3 sm:p-5 md:p-6 animate-in fade-in duration-200">
      <div className="fixed inset-0 bg-slate-950/75 dark:bg-black/85 backdrop-blur-md transition-opacity" onClick={onClose} />
      <div className="relative w-full max-w-4xl max-h-[calc(100vh-2.5rem)] sm:max-h-[calc(100vh-3.5rem)] bg-white dark:bg-gray-900 rounded-3xl p-5 sm:p-6 shadow-2xl border border-gray-100/90 dark:border-gray-800 space-y-6 overflow-y-auto custom-scrollbar my-auto z-10 animate-in zoom-in-95 duration-150">
        
        {/* Header */}
        <div className="flex justify-between items-center border-b border-gray-100 dark:border-gray-700 pb-4">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-emerald-100 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center border border-emerald-200 dark:border-emerald-800 shrink-0">
              <Wallet size={24} />
            </div>
            <div>
              <h2 className="text-xl font-black text-gray-900 dark:text-white flex items-center gap-2">
                Online Payments Cashout & Payout Ledger
              </h2>
              <p className="text-xs text-gray-500 font-medium">
                Settle GCash, Maya & E-Wallet funds into physical cash drawer or bank accounts
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-full bg-gray-100 dark:bg-gray-700 flex items-center justify-center text-gray-500 hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors"
          >
            <X size={18} />
          </button>
        </div>

        {/* Metrics Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="p-5 rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-md space-y-1">
            <span className="text-xs font-bold uppercase tracking-wider opacity-90 block">Available E-Wallet Balance</span>
            <p className="text-3xl font-black">₱{metrics.netAvailable.toLocaleString('en-US', { minimumFractionDigits: 2 })}</p>
            <p className="text-[11px] opacity-80 font-medium">Ready for withdrawal or cash drawer swap</p>
          </div>

          <div className="p-5 rounded-2xl bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 shadow-xs space-y-1">
            <span className="text-xs font-bold text-gray-500 uppercase tracking-wider block">Total E-Wallet Payments Collected</span>
            <p className="text-2xl font-black text-blue-600 dark:text-blue-400">₱{metrics.totalCollected.toLocaleString('en-US', { minimumFractionDigits: 2 })}</p>
            <p className="text-[11px] text-gray-400">From POS GCash, Maya & Bank QR sales</p>
          </div>

          <div className="p-5 rounded-2xl bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 shadow-xs space-y-1">
            <span className="text-xs font-bold text-gray-500 uppercase tracking-wider block">Total Cashouts & Payouts</span>
            <p className="text-2xl font-black text-amber-600 dark:text-amber-400">₱{metrics.totalCashedOut.toLocaleString('en-US', { minimumFractionDigits: 2 })}</p>
            <p className="text-[11px] text-gray-400">Transferred or swapped to cash drawer</p>
          </div>
        </div>

        {/* Action Button & Provider Breakdown */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2 overflow-x-auto pb-1 custom-scrollbar">
            {metrics.breakdown.length > 0 ? (
              metrics.breakdown.map((b, idx) => (
                <div key={idx} className="px-3.5 py-2 bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-xl text-xs shrink-0">
                  <span className="font-bold text-gray-900 dark:text-white mr-2">{b.provider}:</span>
                  <span className="font-black text-emerald-600 dark:text-emerald-400">₱{b.available.toLocaleString()}</span>
                </div>
              ))
            ) : (
              <span className="text-xs text-gray-400 italic">No online collections recorded yet.</span>
            )}
          </div>

          <button
            type="button"
            onClick={() => setIsCreatingCashout(!isCreatingCashout)}
            className="px-5 py-3 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-black text-xs flex items-center justify-center gap-2 shadow-md transition-all shrink-0 cursor-pointer"
          >
            {isCreatingCashout ? <X size={16} /> : <Plus size={16} />}
            <span>{isCreatingCashout ? 'Cancel New Cashout' : 'New Online Cashout / Payout'}</span>
          </button>
        </div>

        {/* CREATE CASHOUT FORM MODAL / EXPANDABLE */}
        {isCreatingCashout && (
          <form onSubmit={handleCreateCashoutSubmit} className="p-6 bg-emerald-50/60 dark:bg-emerald-950/20 border-2 border-emerald-200 dark:border-emerald-800 rounded-3xl space-y-4 animate-fadeIn">
            <h3 className="text-base font-black text-gray-900 dark:text-white flex items-center gap-2">
              <ArrowUpRight size={18} className="text-emerald-600" /> Record E-Wallet Cashout / Payout
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              
              <div className="space-y-1">
                <label className="text-xs font-bold text-gray-700 dark:text-gray-300">Online Payment Provider</label>
                <select
                  value={selectedProvider}
                  onChange={e => setSelectedProvider(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-white dark:bg-gray-900 border border-gray-300 dark:border-gray-700 rounded-xl text-xs font-bold outline-none focus:ring-2 focus:ring-emerald-500"
                >
                  <option value="GCash">GCash</option>
                  <option value="Maya">Maya</option>
                  <option value="GoTyme">GoTyme Bank</option>
                  <option value="Bank Transfer">Bank Transfer (BDO / BPI / UnionBank)</option>
                  <option value="QRPH">QRPH Universal</option>
                </select>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-gray-700 dark:text-gray-300">Cashout Type</label>
                <select
                  value={cashoutType}
                  onChange={e => setCashoutType(e.target.value as any)}
                  className="w-full px-3.5 py-2.5 bg-white dark:bg-gray-900 border border-gray-300 dark:border-gray-700 rounded-xl text-xs font-bold outline-none focus:ring-2 focus:ring-emerald-500"
                >
                  <option value="bank_payout">Bank / E-Wallet Withdrawal to Owner Account</option>
                  <option value="cash_drawer_swap">Physical Cash Drawer Swap (E-Wallet to Cash)</option>
                  <option value="supplier_expense">Direct Supplier / Store Expense Payment</option>
                </select>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-gray-700 dark:text-gray-300">Amount (₱)</label>
                <input
                  type="number"
                  step="any"
                  value={amount}
                  onChange={e => setAmount(e.target.value)}
                  placeholder="e.g. 5000"
                  required
                  className="w-full px-3.5 py-2.5 bg-white dark:bg-gray-900 border border-gray-300 dark:border-gray-700 rounded-xl text-sm font-black outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-gray-700 dark:text-gray-300">Transfer / Processing Fee ₱ (Optional)</label>
                <input
                  type="number"
                  step="any"
                  value={fee}
                  onChange={e => setFee(e.target.value)}
                  placeholder="e.g. 15"
                  className="w-full px-3.5 py-2.5 bg-white dark:bg-gray-900 border border-gray-300 dark:border-gray-700 rounded-xl text-xs font-bold outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-gray-700 dark:text-gray-300">Destination Account # / Wallet</label>
                <input
                  type="text"
                  value={destinationAccount}
                  onChange={e => setDestinationAccount(e.target.value)}
                  placeholder="e.g. 0917-123-4567 or BDO 1234..."
                  className="w-full px-3.5 py-2.5 bg-white dark:bg-gray-900 border border-gray-300 dark:border-gray-700 rounded-xl text-xs font-medium outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-gray-700 dark:text-gray-300">Reference / Trace #</label>
                <input
                  type="text"
                  value={referenceNo}
                  onChange={e => setReferenceNo(e.target.value)}
                  placeholder="e.g. 10029384756"
                  className="w-full px-3.5 py-2.5 bg-white dark:bg-gray-900 border border-gray-300 dark:border-gray-700 rounded-xl text-xs font-mono outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>

            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1">
                <label className="text-xs font-bold text-gray-700 dark:text-gray-300">Notes / Purpose</label>
                <input
                  type="text"
                  value={notes}
                  onChange={e => setNotes(e.target.value)}
                  placeholder="e.g. Replenished physical cash drawer for weekend operations"
                  className="w-full px-3.5 py-2.5 bg-white dark:bg-gray-900 border border-gray-300 dark:border-gray-700 rounded-xl text-xs font-medium outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-gray-700 dark:text-gray-300">Attach Transfer Proof / Receipt (Optional)</label>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleImageUpload}
                  className="w-full text-xs text-gray-500 file:mr-3 file:py-2 file:px-4 file:rounded-xl file:border-0 file:text-xs file:font-bold file:bg-emerald-100 file:text-emerald-700 hover:file:bg-emerald-200"
                />
              </div>
            </div>

            {proofImage && (
              <div className="p-2 bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-700 inline-block">
                <img src={proofImage} alt="Proof" className="h-20 object-contain rounded-lg" />
              </div>
            )}

            <div className="flex justify-end pt-2">
              <button
                type="submit"
                disabled={isSubmitting}
                className="px-6 py-3 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-black text-xs shadow-md transition-all active:scale-98 disabled:opacity-50 flex items-center gap-2 cursor-pointer"
              >
                {isSubmitting ? <RefreshCw size={16} className="animate-spin" /> : <CheckCircle size={16} />}
                <span>Submit Cashout & Update Ledger</span>
              </button>
            </div>

          </form>
        )}

        {/* CASHOUT HISTORY TABLE */}
        <div className="space-y-3">
          <h3 className="text-sm font-black text-gray-900 dark:text-white uppercase tracking-wider">
            Online Cashouts & Settlement Ledger
          </h3>

          {cashoutHistory.length > 0 ? (
            <div className="border border-gray-200 dark:border-gray-700 rounded-2xl overflow-hidden shadow-xs">
              <table className="w-full text-left text-xs">
                <thead className="bg-gray-50 dark:bg-gray-900 text-gray-500 font-bold border-b border-gray-200 dark:border-gray-700">
                  <tr>
                    <th className="p-3">Reference / Date</th>
                    <th className="p-3">Provider & Type</th>
                    <th className="p-3">Requested By</th>
                    <th className="p-3">Amount</th>
                    <th className="p-3">Status</th>
                    <th className="p-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                  {cashoutHistory.map((item) => (
                    <tr key={item.id} className="hover:bg-gray-50/50 dark:hover:bg-gray-900/50 transition-colors">
                      <td className="p-3 font-medium">
                        <span className="font-mono font-bold text-gray-900 dark:text-white block">{item.referenceNo}</span>
                        <span className="text-[10px] text-gray-400">
                          {new Date(item.timestamp).toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric', hour: '2-digit', minute: '2-digit' })}
                        </span>
                      </td>

                      <td className="p-3 font-bold">
                        <span className="px-2 py-0.5 rounded-md bg-blue-100 dark:bg-blue-950 text-blue-700 dark:text-blue-300 text-[10px] uppercase font-black mr-2">
                          {item.provider}
                        </span>
                        <span className="text-gray-700 dark:text-gray-300">
                          {item.type === 'bank_payout' ? 'Bank Withdrawal' : item.type === 'cash_drawer_swap' ? 'Cash Drawer Swap' : 'Supplier Expense'}
                        </span>
                      </td>

                      <td className="p-3">
                        <span className="font-bold text-gray-800 dark:text-gray-200 block">{item.requestedBy}</span>
                        <span className="text-[10px] text-gray-400 capitalize">{item.requestedByRole}</span>
                      </td>

                      <td className="p-3 font-black text-emerald-600 dark:text-emerald-400">
                        ₱{item.amount?.toLocaleString('en-US', { minimumFractionDigits: 2 })}
                        {item.fee > 0 && <span className="block text-[10px] text-gray-400 font-normal">Fee: ₱{item.fee}</span>}
                      </td>

                      <td className="p-3">
                        <span className={`px-2.5 py-1 rounded-full text-[10px] font-black uppercase tracking-wider ${
                          item.status === 'approved' || item.status === 'settled'
                            ? 'bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300'
                            : 'bg-amber-100 dark:bg-amber-950 text-amber-800 dark:text-amber-300'
                        }`}>
                          {item.status}
                        </span>
                      </td>

                      <td className="p-3 text-right space-x-2">
                        {item.status === 'pending' && (user.role === 'owner' || user.role === 'superadmin') && (
                          <button
                            type="button"
                            onClick={() => handleApproveCashout(item.id)}
                            className="px-3 py-1 bg-emerald-600 text-white font-bold text-[11px] rounded-lg shadow-xs hover:bg-emerald-700"
                          >
                            Approve
                          </button>
                        )}

                        <button
                          type="button"
                          onClick={() => setSelectedVoucher(item)}
                          className="px-3 py-1 bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-200 font-bold text-[11px] rounded-lg hover:bg-gray-200"
                        >
                          Voucher
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="text-center py-8 text-gray-400 border-2 border-dashed border-gray-200 dark:border-gray-700 rounded-2xl">
              <Wallet size={32} className="mx-auto mb-2 opacity-40 text-emerald-500" />
              <p className="text-xs font-bold">No online cashouts or settlements recorded yet.</p>
            </div>
          )}
        </div>

        {/* PRINTABLE VOUCHER MODAL */}
        {selectedVoucher && (
          <div className="fixed inset-0 z-[10000] overflow-y-auto custom-scrollbar flex min-h-full items-center justify-center p-3 sm:p-5 animate-in fade-in duration-200">
            <div className="fixed inset-0 bg-slate-950/75 dark:bg-black/85 backdrop-blur-md transition-opacity" onClick={() => setSelectedVoucher(null)} />
            <div className="relative bg-white dark:bg-gray-800 rounded-3xl w-full max-w-md p-6 shadow-2xl border border-gray-100 dark:border-gray-700 space-y-4 my-auto z-10 animate-in zoom-in-95 duration-150">
              <div className="flex justify-between items-center border-b border-gray-100 dark:border-gray-700 pb-3">
                <h3 className="font-extrabold text-sm text-gray-900 dark:text-white flex items-center gap-2">
                  <FileText size={16} className="text-emerald-600" /> Cashout Voucher #{selectedVoucher.referenceNo}
                </h3>
                <button onClick={() => setSelectedVoucher(null)} className="w-8 h-8 rounded-full bg-gray-100 dark:bg-gray-700 flex items-center justify-center">
                  <X size={16} />
                </button>
              </div>

              <div className="p-4 bg-gray-50 dark:bg-gray-900 rounded-2xl space-y-2 text-xs">
                <div className="flex justify-between"><span className="text-gray-500">Provider:</span> <b className="text-blue-600">{selectedVoucher.provider}</b></div>
                <div className="flex justify-between"><span className="text-gray-500">Cashout Type:</span> <b className="capitalize">{selectedVoucher.type?.replace(/_/g, ' ')}</b></div>
                <div className="flex justify-between"><span className="text-gray-500">Gross Amount:</span> <b className="text-emerald-600 text-sm">₱{selectedVoucher.amount?.toLocaleString()}</b></div>
                <div className="flex justify-between"><span className="text-gray-500">Fee:</span> <b>₱{selectedVoucher.fee || 0}</b></div>
                <div className="flex justify-between"><span className="text-gray-500">Destination:</span> <b>{selectedVoucher.destinationAccount}</b></div>
                <div className="flex justify-between"><span className="text-gray-500">Requested By:</span> <b>{selectedVoucher.requestedBy} ({selectedVoucher.requestedByRole})</b></div>
                <div className="flex justify-between"><span className="text-gray-500">Status:</span> <b className="uppercase text-emerald-600">{selectedVoucher.status}</b></div>
                {selectedVoucher.notes && (
                  <div className="pt-2 border-t text-gray-600 dark:text-gray-300">
                    <b>Notes:</b> {selectedVoucher.notes}
                  </div>
                )}
              </div>

              {selectedVoucher.proofImage && (
                <div className="space-y-1">
                  <span className="text-[10px] font-bold text-gray-400 uppercase">Transfer Receipt Image:</span>
                  <img src={selectedVoucher.proofImage} alt="Receipt Proof" className="w-full h-32 object-contain rounded-xl border" />
                </div>
              )}

              <div className="flex justify-end gap-2 pt-2">
                <button
                  onClick={() => window.print()}
                  className="px-4 py-2 bg-emerald-600 text-white font-bold text-xs rounded-xl flex items-center gap-1"
                >
                  <Download size={14} /> Print Voucher
                </button>
                <button
                  onClick={() => setSelectedVoucher(null)}
                  className="px-4 py-2 bg-gray-100 text-gray-800 font-bold text-xs rounded-xl"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        )}

      </div>
    </div>,
    document.body
  );
};
