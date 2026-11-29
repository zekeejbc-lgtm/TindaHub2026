const fs = require('fs');
let content = fs.readFileSync('src/index.tsx', 'utf-8');

const targetStr = "const CustomerDashboardView = ({ user, onNavigate }: { user: User; onNavigate?: (view: string) => void }) => {";
const index = content.indexOf(targetStr);

if (index !== -1) {
    const missingComps = `
const StoreReceivablesWidget = ({ storeId, onNavigate }: { storeId: string; onNavigate?: (view: string) => void }) => {
  const [totalDebts, setTotalDebts] = useState(0);

  useEffect(() => {
    const load = async () => {
      const debtors = await db.debtors.where('storeId').equals(storeId).toArray();
      const sum = debtors.reduce((acc, d) => acc + (d.totalDebt || 0), 0);
      setTotalDebts(sum);
    };
    load();
  }, [storeId]);

  return (
    <div className="bg-gradient-to-r from-emerald-600 to-emerald-500 rounded-3xl p-6 shadow-lg text-white relative overflow-hidden cursor-pointer" onClick={() => onNavigate && onNavigate('utang')}>
      <div className="relative z-10 flex justify-between items-center">
        <div>
          <p className="text-emerald-100 font-medium mb-1 text-sm md:text-base">Total Receivables (Utang)</p>
          <h2 className="text-3xl md:text-4xl font-black tracking-tight">₱{totalDebts.toFixed(2)}</h2>
        </div>
        <div className="w-12 h-12 rounded-2xl bg-white/20 flex items-center justify-center backdrop-blur-sm shrink-0">
          <FileText className="text-white" size={24} />
        </div>
      </div>
      <div className="absolute top-0 right-0 w-64 h-64 bg-white/10 rounded-full blur-3xl -translate-y-1/2 translate-x-1/3"></div>
    </div>
  );
};

const EnlargedQRModal = ({ isOpen, onClose, paymentMethod, onProceedToRepay }: any) => {
  if (!paymentMethod) return null;
  return (
    <Modal isOpen={isOpen} onClose={onClose} title={\`Pay via \${paymentMethod.name}\`}>
      <div className="flex flex-col items-center p-2">
        {paymentMethod.qrCodeUrl && (
          <img src={paymentMethod.qrCodeUrl} alt="QR Code" className="w-64 h-64 rounded-xl mb-6 shadow-sm border border-gray-100" />
        )}
        <div className="text-center mb-8">
          <p className="font-bold text-gray-900 dark:text-white text-lg">{paymentMethod.accountName}</p>
          <p className="text-xl font-mono text-gray-500 tracking-widest mt-1 bg-gray-100 dark:bg-gray-800 px-4 py-2 rounded-lg">{paymentMethod.accountNumber}</p>
        </div>
        <div className="flex w-full gap-3">
          <Button variant="secondary" className="flex-1" onClick={onClose}>Close</Button>
          <Button onClick={() => {
            onClose();
            if (onProceedToRepay) onProceedToRepay(paymentMethod.name);
          }} className="flex-1 bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-3 rounded-xl shadow-lg shadow-emerald-600/20">
            I've Sent It
          </Button>
        </div>
      </div>
    </Modal>
  );
};

const CustomerRepaymentModal = ({ isOpen, onClose, user, debtor, store, payMethods, initialMethod, onPaymentCompleted }: any) => {
  const [amount, setAmount] = useState('');
  const [method, setMethod] = useState(initialMethod || (payMethods && payMethods[0]?.name) || '');
  const [refId, setRefId] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
     if (isOpen) {
        setAmount('');
        setRefId('');
        if (initialMethod) setMethod(initialMethod);
        else if (payMethods && payMethods.length > 0) setMethod(payMethods[0].name);
     }
  }, [isOpen, initialMethod, payMethods]);

  const handlePay = async () => {
    if (!amount || isNaN(Number(amount)) || Number(amount) <= 0) {
       alert('Please enter a valid amount.');
       return;
    }
    setIsSubmitting(true);
    try {
      if (debtor) {
        const amt = Number(amount);
        const newTotal = Math.max(0, debtor.totalDebt - amt);
        await db.debtors.update(debtor.id, { totalDebt: newTotal });
        
        if (user && user.storeId) {
           await db.transactions.add({
             storeId: user.storeId,
             date: Date.now(),
             items: [],
             total: amt,
             profit: 0,
             paymentMode: 'online',
             paymentDetails: { methodName: method, refNumber: refId }
           });
           
           try {
             await db.auditLogs.add({
               storeId: user.storeId,
               userId: user.id || 0,
               userName: user.name,
               userRole: user.role,
               action: 'Customer Suki Payment',
               details: \`Paid ₱\${amt} via \${method} (Ref: \${refId || 'N/A'})\`,
               timestamp: Date.now()
             });
           } catch(e) {}
        }
      }
      setTimeout(() => {
        setIsSubmitting(false);
        onClose();
        if (onPaymentCompleted) onPaymentCompleted();
        alert('Payment reported successfully! Store owner will verify this.');
      }, 800);
    } catch(e) {
      console.error(e);
      setIsSubmitting(false);
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Report Payment">
      <div className="space-y-5">
        <div>
          <label className="block text-xs font-bold text-gray-500 uppercase mb-2">Amount Paid (₱)</label>
          <input type="number" className="w-full bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-xl px-4 py-3 font-medium outline-none focus:ring-2 focus:ring-emerald-500 transition-shadow" placeholder="0.00" value={amount} onChange={(e) => setAmount(e.target.value)} />
        </div>
        <div>
          <label className="block text-xs font-bold text-gray-500 uppercase mb-2">Payment Method Used</label>
          <select className="w-full bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-xl px-4 py-3 font-medium outline-none focus:ring-2 focus:ring-emerald-500 transition-shadow" value={method} onChange={(e) => setMethod(e.target.value)}>
            {payMethods?.map((m: any) => (
              <option key={m.id} value={m.name}>{m.name}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-xs font-bold text-gray-500 uppercase mb-2">Reference Number (Optional)</label>
          <input type="text" className="w-full bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-xl px-4 py-3 font-medium outline-none focus:ring-2 focus:ring-emerald-500 transition-shadow" placeholder="e.g. 1234567890" value={refId} onChange={(e) => setRefId(e.target.value)} />
        </div>
        
        <div className="pt-4 flex gap-3">
          <Button variant="secondary" className="flex-1" onClick={onClose} disabled={isSubmitting}>Cancel</Button>
          <Button className="flex-1 bg-emerald-600 hover:bg-emerald-700 text-white shadow-lg shadow-emerald-600/20" onClick={handlePay} disabled={isSubmitting}>
            {isSubmitting ? 'Processing...' : 'Submit Payment'}
          </Button>
        </div>
      </div>
    </Modal>
  );
};

`;
    content = content.substring(0, index) + missingComps + content.substring(index);
    fs.writeFileSync('src/index.tsx', content);
    console.log("Recreated missing components");
} else {
    console.log("Could not find insertion point.");
}
