import React, { useState, useEffect } from 'react';
import { Search, Store, MapPin, ExternalLink, Lock, Unlock, AlertTriangle, Check, ShieldAlert, DollarSign, Calendar } from 'lucide-react';
import { StoreProfile } from '../../types';
import { db } from '../../services/db';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Modal } from '../../components/ui/Modal';
import { Toast } from '../../components/ui/Toast';

export const SuperAdminStores = () => {
  const [stores, setStores] = useState<StoreProfile[]>([]);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<'all' | 'active' | 'frozen'>('all');
  const [toast, setToast] = useState<string | null>(null);

  // Freeze Modal State
  const [freezeModalStore, setFreezeModalStore] = useState<StoreProfile | null>(null);
  const [freezeReason, setFreezeReason] = useState('Unpaid Monthly Subscription / Service Fee');
  const [freezeNotes, setFreezeNotes] = useState('Store services suspended due to unpaid monthly platform fees.');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    loadStores();
  }, []);

  const loadStores = async () => {
    const all = await db.stores.toArray();
    setStores(all);
  };

  const handleToggleFreeze = async (s: StoreProfile) => {
    const isFrozen = s.status === 'suspended' || s.status === 'frozen' || s.subscriptionStatus === 'frozen' || s.isFrozen === true;

    if (isFrozen) {
      // Unfreeze / Start Store
      setLoading(true);
      try {
        await db.stores.update(s.id!, {
          status: 'active',
          subscriptionStatus: 'active',
          isFrozen: false,
          freezeReason: undefined,
          freezeNotes: undefined,
          lastPaymentDate: Date.now()
        });
        setToast(`✅ Started & Unfrozen store "${s.name}" (Marked Active/Paid)`);
        await loadStores();
      } catch (err) {
        console.error(err);
        setToast('Failed to start store');
      }
      setLoading(false);
    } else {
      setFreezeModalStore(s);
      setFreezeReason('Unpaid Monthly Subscription / Service Fee');
      setFreezeNotes('Store services suspended due to unpaid monthly platform fees.');
    }
  };

  const confirmFreeze = async () => {
    if (!freezeModalStore) return;
    setLoading(true);
    try {
      await db.stores.update(freezeModalStore.id!, {
        status: 'frozen',
        subscriptionStatus: 'frozen',
        isFrozen: true,
        freezeReason: freezeReason.trim() || 'Unpaid Monthly Service Fee',
        freezeNotes: freezeNotes.trim() || 'Store operations suspended due to unpaid dues.',
        frozenAt: Date.now()
      });
      setToast(`🔒 Store "${freezeModalStore.name}" is now FROZEN due to non-payment.`);
      setFreezeModalStore(null);
      await loadStores();
    } catch (err) {
      console.error(err);
      setToast('Failed to freeze store');
    }
    setLoading(false);
  };

  const filteredStores = stores.filter(s => {
    const isFrozen = s.status === 'suspended' || s.status === 'frozen' || s.subscriptionStatus === 'frozen' || s.isFrozen === true;
    if (filter === 'active' && isFrozen) return false;
    if (filter === 'frozen' && !isFrozen) return false;
    return s.name.toLowerCase().includes(search.toLowerCase()) || 
           s.storeId.toLowerCase().includes(search.toLowerCase()) ||
           s.ownerName.toLowerCase().includes(search.toLowerCase());
  });

  return (
    <div className="space-y-6 pb-16">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-black text-gray-900 dark:text-white tracking-tight">Store Management & Billing</h2>
          <p className="text-xs text-gray-500">Monitor store accounts, manage operational status, and freeze non-paying stores.</p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={16} />
            <input 
              type="text" 
              placeholder="Search stores, IDs, owners..." 
              className="pl-9 pr-4 py-2 rounded-xl text-xs border border-gray-200 dark:border-gray-700 dark:bg-gray-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500 w-56"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <div className="flex bg-gray-100 dark:bg-gray-800 p-1 rounded-xl gap-1">
            {(['all', 'active', 'frozen'] as const).map(f => (
              <button
                key={f}
                onClick={() => setFilter(f)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold capitalize transition-all cursor-pointer ${
                  filter === f 
                    ? 'bg-white dark:bg-gray-700 text-gray-900 dark:text-white shadow-xs' 
                    : 'text-gray-500 hover:text-gray-900 dark:hover:text-white'
                }`}
              >
                {f}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredStores.map(s => {
          const isFrozen = s.status === 'suspended' || s.status === 'frozen' || s.subscriptionStatus === 'frozen' || s.isFrozen === true;
          const monthlyFee = s.monthlyPlanFee || 499;

          return (
            <div 
              key={s.id} 
              className={`rounded-2xl border overflow-hidden transition-all shadow-xs hover:shadow-md ${
                isFrozen 
                  ? 'bg-red-50/40 dark:bg-red-950/20 border-red-200 dark:border-red-900/60 ring-1 ring-red-400/20' 
                  : 'bg-white dark:bg-gray-800 border-gray-100 dark:border-gray-700'
              }`}
            >
              <div className="h-32 bg-gray-100 dark:bg-gray-700 relative">
                {s.storeImageUrl ? (
                  <img src={s.storeImageUrl} alt={s.name} className="w-full h-full object-cover" />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-gray-400">
                    <Store size={48} />
                  </div>
                )}
                <div className="absolute top-3 right-3 flex items-center gap-1.5">
                  <span className={`px-2.5 py-1 rounded-full text-xs font-extrabold shadow-sm flex items-center gap-1 ${
                    isFrozen ? 'bg-red-600 text-white' : 'bg-emerald-600 text-white'
                  }`}>
                    {isFrozen ? <Lock size={11} /> : <Check size={11} />}
                    {isFrozen ? 'Frozen (Unpaid)' : 'Active (Paid)'}
                  </span>
                </div>
              </div>

              <div className="p-6">
                <div className="flex items-center gap-4 -mt-12 mb-4">
                  <div className="w-16 h-16 rounded-2xl bg-white dark:bg-gray-800 p-1 shadow-md border border-gray-100 dark:border-gray-700 shrink-0">
                    {s.logoUrl ? (
                      <img src={s.logoUrl} className="w-full h-full object-cover rounded-xl" />
                    ) : (
                      <div className="w-full h-full bg-gray-100 dark:bg-gray-700 rounded-xl flex items-center justify-center">
                        <Store size={24} className="text-gray-400" />
                      </div>
                    )}
                  </div>
                  <div>
                    <h3 className="font-bold text-lg text-gray-900 dark:text-white leading-tight">{s.name}</h3>
                    <p className="text-xs text-gray-500 font-mono">{s.storeId}</p>
                  </div>
                </div>
                
                <div className="space-y-2 text-xs text-gray-600 dark:text-gray-300 mb-4">
                  <div className="flex items-center gap-2">
                    <MapPin size={14} className="text-gray-400 shrink-0" />
                    <span className="truncate">{s.address || 'No address specified'}</span>
                  </div>
                  
                  <div className="flex justify-between items-center pt-2 border-t border-gray-100 dark:border-gray-700">
                    <span className="text-gray-400">Owner:</span>
                    <span className="font-semibold text-gray-800 dark:text-gray-200">{s.ownerName}</span>
                  </div>

                  <div className="flex justify-between items-center">
                    <span className="text-gray-400">Subscription Dues:</span>
                    <span className="font-bold text-gray-900 dark:text-white">₱{monthlyFee.toLocaleString()}/mo</span>
                  </div>

                  {isFrozen && (
                    <div className="p-3 bg-red-100/70 dark:bg-red-950/50 rounded-xl border border-red-200 dark:border-red-800/40 text-red-900 dark:text-red-200 space-y-1 mt-2">
                      <p className="font-bold flex items-center gap-1">
                        <ShieldAlert size={13} /> {s.freezeReason || 'Service Non-payment'}
                      </p>
                      <p className="text-[11px] text-red-800/80 dark:text-red-300/80 line-clamp-2">
                        {s.freezeNotes || 'Operations locked until payment is settled.'}
                      </p>
                    </div>
                  )}
                </div>

                {/* Freeze / Start Button */}
                <div className="pt-2 border-t border-gray-100 dark:border-gray-700 flex gap-2 items-center">
                  {isFrozen ? (
                    <Button 
                      size="sm" 
                      onClick={() => handleToggleFreeze(s)}
                      disabled={loading}
                      className="flex-1 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs cursor-pointer"
                    >
                      <Unlock size={13} className="mr-1" /> Start Store (Unfreeze)
                    </Button>
                  ) : (
                    <Button 
                      size="sm" 
                      variant="danger"
                      onClick={() => handleToggleFreeze(s)}
                      disabled={loading}
                      className="flex-1 font-bold text-xs cursor-pointer"
                    >
                      <Lock size={13} className="mr-1" /> Freeze (Did Not Pay)
                    </Button>
                  )}

                  {s.googleMapsLink && (
                    <a href={s.googleMapsLink} target="_blank" rel="noreferrer" className="p-2 rounded-xl bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300 hover:text-blue-600 transition-colors">
                      <ExternalLink size={14} />
                    </a>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* FREEZE MODAL */}
      {freezeModalStore && (
        <Modal 
          isOpen={!!freezeModalStore} 
          onClose={() => setFreezeModalStore(null)} 
          title={`Freeze Store: ${freezeModalStore.name}`}
        >
          <div className="space-y-4">
            <div className="p-4 bg-red-50 dark:bg-red-950/40 rounded-2xl border border-red-200 dark:border-red-900/60 text-xs text-red-900 dark:text-red-200">
              <p className="font-bold mb-1 flex items-center gap-1.5">
                <AlertTriangle size={15} /> Non-Payment Store Freeze Confirmation
              </p>
              <p>
                Freezing this store will immediately block the Store Owner and Cashiers from running POS transactions, registering credit, and modifying inventory.
              </p>
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-600 dark:text-gray-300 uppercase mb-1">
                Freeze Reason
              </label>
              <select 
                value={freezeReason}
                onChange={(e) => setFreezeReason(e.target.value)}
                className="w-full bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-xl px-3 py-2.5 text-sm font-medium outline-none focus:ring-2 focus:ring-red-500"
              >
                <option value="Unpaid Monthly Subscription / Service Fee">Unpaid Monthly Subscription / Service Fee</option>
                <option value="Overdue Platform Dues (2+ Billing Cycles)">Overdue Platform Dues (2+ Billing Cycles)</option>
                <option value="Non-Payment of Water Refilling Module Add-on">Non-Payment of Water Refilling Module Add-on</option>
                <option value="Temporary Suspension by Platform Admin">Temporary Suspension by Platform Admin</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-600 dark:text-gray-300 uppercase mb-1">
                Instructions / Notes for Store Owner
              </label>
              <textarea 
                rows={3}
                value={freezeNotes}
                onChange={(e) => setFreezeNotes(e.target.value)}
                className="w-full bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-xl p-3 text-xs outline-none focus:ring-2 focus:ring-red-500"
                placeholder="Message shown to store owner on the lock screen..."
              />
            </div>

            <div className="pt-2 flex gap-3">
              <Button variant="secondary" className="flex-1" onClick={() => setFreezeModalStore(null)}>
                Cancel
              </Button>
              <Button variant="danger" className="flex-1 font-bold" onClick={confirmFreeze} disabled={loading}>
                <Lock size={14} className="mr-1.5" /> Freeze Store
              </Button>
            </div>
          </div>
        </Modal>
      )}

      {toast && <Toast message={toast} onClose={() => setToast(null)} />}
    </div>
  );
};
