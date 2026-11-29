import React, { useState, useEffect, useContext } from 'react';
import { Plus, Search, User as UserIcon, Phone, MapPin, DollarSign, History, Trash2, Users } from 'lucide-react';
import { ThemeContext, THEME_COLORS } from '../context/ThemeContext';
import { User, Debtor, SalesTransaction } from '../types';
import { db } from '../services/db';
import { Input } from '../components/ui/Input';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { Modal } from '../components/ui/Modal';
import { Toast } from '../components/ui/Toast';
import { ModuleStaffSection } from '../components/staff/ModuleStaffSection';

export const UtangView = ({ storeId, user }: { storeId?: string; user?: User }) => {
  const { color } = useContext(ThemeContext)!;
  const theme = THEME_COLORS[color];
  
  const [debtors, setDebtors] = useState<Debtor[]>([]);
  const [search, setSearch] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [showStaffModal, setShowStaffModal] = useState(false);
  const [selectedDebtor, setSelectedDebtor] = useState<Debtor | null>(null);
  const [paymentAmount, setPaymentAmount] = useState('');
  const [toast, setToast] = useState<string | null>(null);
  
  // Form state
  const [formData, setFormData] = useState<Partial<Debtor>>({
    name: '', location: '', contact: '', totalDebt: 0, isBlocked: false
  });

  useEffect(() => {
    loadDebtors();
  }, [storeId]);

  const loadDebtors = async () => {
    if (!storeId) return;
    const all = await db.debtors.where('storeId').equals(storeId).toArray();
    setDebtors(all);
  };

  const handleSave = async () => {
    if (!formData.name) {
      setToast('Name is required');
      return;
    }

    try {
      const debtorData: Debtor = {
        storeId: storeId!,
        name: formData.name,
        location: formData.location || '',
        contact: formData.contact || '',
        totalDebt: Number(formData.totalDebt || 0),
        isBlocked: formData.isBlocked || false,
        ...(selectedDebtor?.id ? { id: selectedDebtor.id } : {})
      };

      if (selectedDebtor) {
        await db.debtors.update(selectedDebtor.id!, debtorData);
        setToast('Customer updated');
      } else {
        await db.debtors.add(debtorData);
        setToast('Customer added');
      }

      setShowModal(false);
      setSelectedDebtor(null);
      setFormData({ name: '', location: '', contact: '', totalDebt: 0, isBlocked: false });
      loadDebtors();
    } catch (err) {
      console.error(err);
      setToast('Failed to save customer');
    }
  };

  const handlePayment = async () => {
    if (!selectedDebtor || !paymentAmount) return;
    
    const amount = Number(paymentAmount);
    if (amount <= 0) {
      setToast('Invalid amount');
      return;
    }

    try {
      // Create payment transaction
      const transaction: SalesTransaction = {
        storeId: storeId!,
        date: Date.now(),
        items: [],
        total: 0,
        profit: 0,
        paymentMode: 'debt_payment',
        paymentDetails: {
          debtorId: selectedDebtor.id,
          amountPaid: amount
        },
        synced: 0
      };

      await db.sales.add(transaction);
      
      // Update debt
      const newDebt = selectedDebtor.totalDebt - amount;
      await db.debtors.update(selectedDebtor.id!, { totalDebt: newDebt });
      
      setToast('Payment recorded');
      setShowPaymentModal(false);
      setPaymentAmount('');
      setSelectedDebtor(null);
      loadDebtors();
    } catch (err) {
      console.error(err);
      setToast('Failed to record payment');
    }
  };

  const filteredDebtors = debtors.filter(d => 
    d.name.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-6 h-full flex flex-col">
      <div className="flex flex-wrap justify-between items-center gap-3">
        <div>
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white">Utang Ledger</h2>
          <p className="text-gray-500 dark:text-gray-400">Track customer credits</p>
        </div>
        <div className="flex items-center gap-2">
          {(!user || user.role === 'owner' || user.role === 'manager' || user.role === 'superadmin' || user.role === 'co-admin') && (
            <button
              type="button"
              onClick={() => setShowStaffModal(true)}
              className="flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-rose-50 hover:bg-rose-100 dark:bg-rose-950/60 dark:hover:bg-rose-900/60 text-rose-800 dark:text-rose-300 font-bold text-xs transition-all shadow-xs cursor-pointer border border-rose-200 dark:border-rose-800"
              title="Assign & Manage Credit Officers"
            >
              <Users size={16} className="text-rose-600 dark:text-rose-400" />
              <span>Credit Staff</span>
            </button>
          )}
          <Button onClick={() => { setSelectedDebtor(null); setFormData({ name: '', location: '', contact: '', totalDebt: 0, isBlocked: false }); setShowModal(true); }}>
            <Plus size={20} className="mr-2" /> Add Customer
          </Button>
        </div>
      </div>

      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={20} />
        <input 
          type="text" 
          placeholder="Search customers..." 
          className="w-full pl-10 pr-4 py-3 rounded-xl border border-gray-200 dark:border-gray-700 dark:bg-gray-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 overflow-y-auto custom-scrollbar pb-20">
        {filteredDebtors.map(d => (
          <div key={d.id} className="bg-white dark:bg-gray-800 rounded-xl shadow-sm p-6 space-y-4 hover:shadow-md transition-shadow">
            <div className="flex justify-between items-start">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-full bg-blue-100 dark:bg-blue-900/30 flex items-center justify-center text-blue-600 dark:text-blue-400 font-bold text-xl">
                  {d.name.charAt(0).toUpperCase()}
                </div>
                <div>
                  <h3 className="font-bold text-gray-900 dark:text-white">{d.name}</h3>
                  <div className="flex items-center gap-1 text-xs text-gray-500">
                    <MapPin size={12} /> {d.location || 'No address'}
                  </div>
                </div>
              </div>
              <Badge color={d.totalDebt > 0 ? 'red' : 'green'}>
                {d.totalDebt > 0 ? 'Has Debt' : 'Paid'}
              </Badge>
            </div>

            <div className="py-4 border-t border-b border-gray-100 dark:border-gray-700">
              <p className="text-xs text-gray-500 uppercase font-bold mb-1">Total Debt</p>
              <p className="text-3xl font-bold text-red-500">₱{d.totalDebt.toFixed(2)}</p>
            </div>

            <div className="flex gap-2">
              <Button 
                className="flex-1" 
                variant="secondary"
                onClick={() => { setSelectedDebtor(d); setShowPaymentModal(true); }}
                disabled={d.totalDebt <= 0}
              >
                Pay
              </Button>
              <Button 
                className="flex-1" 
                variant="ghost"
                onClick={() => { setSelectedDebtor(d); setFormData(d); setShowModal(true); }}
              >
                Edit
              </Button>
            </div>
          </div>
        ))}
      </div>

      <Modal isOpen={showModal} onClose={() => setShowModal(false)} title={selectedDebtor ? 'Edit Customer' : 'Add Customer'}>
        <div className="space-y-4">
          <Input label="Name" value={formData.name} onChange={(e: any) => setFormData({ ...formData, name: e.target.value })} />
          <Input label="Address / Location" value={formData.location} onChange={(e: any) => setFormData({ ...formData, location: e.target.value })} />
          <Input label="Contact Number" value={formData.contact} onChange={(e: any) => setFormData({ ...formData, contact: e.target.value })} />
          <Input label="Initial Debt" type="number" value={formData.totalDebt} onChange={(e: any) => setFormData({ ...formData, totalDebt: e.target.value })} disabled={!!selectedDebtor} />
          
          <div className="flex items-center gap-2">
            <input 
              type="checkbox" 
              id="blocked" 
              checked={formData.isBlocked} 
              onChange={(e) => setFormData({ ...formData, isBlocked: e.target.checked })}
              className="w-4 h-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
            />
            <label htmlFor="blocked" className="text-sm font-medium text-gray-700 dark:text-gray-300">Block from Utang</label>
          </div>

          <Button onClick={handleSave} className="w-full">Save Customer</Button>
        </div>
      </Modal>

      <Modal isOpen={showPaymentModal} onClose={() => setShowPaymentModal(false)} title={`Payment from ${selectedDebtor?.name}`}>
        <div className="space-y-4">
          <div className="bg-red-50 dark:bg-red-900/20 p-4 rounded-xl text-center">
            <p className="text-sm text-gray-500 dark:text-gray-400">Current Debt</p>
            <p className="text-3xl font-bold text-red-500">₱{selectedDebtor?.totalDebt.toFixed(2)}</p>
          </div>
          
          <Input 
            label="Payment Amount" 
            type="number" 
            value={paymentAmount} 
            onChange={(e: any) => setPaymentAmount(e.target.value)} 
            autoFocus
          />
          
          <Button onClick={handlePayment} className="w-full">Record Payment</Button>
        </div>
      </Modal>

      {/* Credit Staff Modal */}
      <Modal
        isOpen={showStaffModal}
        onClose={() => setShowStaffModal(false)}
        title="Credit & Collection Officers"
        subtitle="Create dedicated accounts with full residential address and restrict them solely to Utang ledger and collections."
        maxWidth="max-w-4xl"
      >
        <ModuleStaffSection
          storeId={storeId || user?.storeId || 'default-store'}
          moduleKey="utang"
          moduleName="Utang / Credit Ledger"
          moduleRoleLabel="Credit Officer"
          title="Assigned Credit & Collection Staff"
          description="Credit officers assigned here will have dedicated login credentials with access strictly limited to customer credit and utang ledgers."
        />
      </Modal>

      {toast && <Toast message={toast} onClose={() => setToast(null)} />}
    </div>
  );
};
