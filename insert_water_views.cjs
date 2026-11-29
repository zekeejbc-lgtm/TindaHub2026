const fs = require('fs');
let content = fs.readFileSync('src/index.tsx', 'utf-8');

const componentsToInsert = `
// --- WATER REFILLING VIEWS ---

const WaterAdminView = ({ storeId }: { storeId: string }) => {
  const [orders, setOrders] = useState<WaterOrder[]>([]);
  const [stats, setStats] = useState({ pending: 0, scheduledToday: 0, totalGallons: 0 });

  const loadOrders = async () => {
    const all = await db.waterOrders.where('storeId').equals(storeId).toArray();
    setOrders(all.sort((a, b) => b.createdAt - a.createdAt));

    const todayStr = new Date().toISOString().split('T')[0];
    setStats({
      pending: all.filter(o => o.status === 'pending').length,
      scheduledToday: all.filter(o => o.status !== 'cancelled' && o.scheduledDate === todayStr).length,
      totalGallons: all.filter(o => o.status === 'delivered').reduce((acc, curr) => acc + curr.quantity, 0)
    });
  };

  useEffect(() => {
    loadOrders();
  }, [storeId]);

  const updateStatus = async (id: number, newStatus: 'confirmed' | 'delivered' | 'cancelled') => {
    await db.waterOrders.update(id, { status: newStatus });
    loadOrders();
  };

  return (
    <div className="space-y-6 pb-24 h-full overflow-y-auto custom-scrollbar">
      <div>
        <h1 className="text-2xl font-extrabold text-gray-900 dark:text-white flex items-center gap-2">
          <Droplets className="text-blue-600" /> Water Refilling Orders
        </h1>
        <p className="text-gray-500 mt-1">Manage deliveries, pickups, and scheduled gallons.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white dark:bg-gray-800 p-5 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-800">
           <h3 className="text-sm font-bold text-gray-500 uppercase">Pending Requests</h3>
           <p className="text-3xl font-black text-amber-500 mt-2">{stats.pending}</p>
        </div>
        <div className="bg-white dark:bg-gray-800 p-5 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-800">
           <h3 className="text-sm font-bold text-gray-500 uppercase">Scheduled Today</h3>
           <p className="text-3xl font-black text-blue-500 mt-2">{stats.scheduledToday}</p>
        </div>
        <div className="bg-white dark:bg-gray-800 p-5 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-800">
           <h3 className="text-sm font-bold text-gray-500 uppercase">Total Gallons Sold</h3>
           <p className="text-3xl font-black text-emerald-500 mt-2">{stats.totalGallons}</p>
        </div>
      </div>

      <div className="bg-white dark:bg-gray-800 rounded-2xl p-6 shadow-sm border border-gray-100 dark:border-gray-800">
        <h2 className="font-bold text-lg mb-4 text-gray-900 dark:text-white">Recent Orders</h2>
        <div className="space-y-4">
          {orders.length > 0 ? orders.map(o => (
             <div key={o.id} className="flex flex-col md:flex-row md:items-center justify-between p-4 bg-gray-50 dark:bg-gray-900/50 rounded-xl border border-gray-100 dark:border-gray-700">
               <div className="mb-4 md:mb-0">
                 <div className="flex items-center gap-2 mb-1">
                   <span className={\`text-xs font-bold px-2 py-1 rounded-md uppercase \${
                     o.status === 'pending' ? 'bg-amber-100 text-amber-800' :
                     o.status === 'confirmed' ? 'bg-blue-100 text-blue-800' :
                     o.status === 'delivered' ? 'bg-emerald-100 text-emerald-800' :
                     'bg-red-100 text-red-800'
                   }\`}>{o.status}</span>
                   <span className="text-xs text-gray-500 font-bold uppercase">{o.type}</span>
                 </div>
                 <p className="font-bold text-gray-900 dark:text-white text-lg">{o.customerName}</p>
                 <p className="text-sm text-gray-600 dark:text-gray-400 font-medium">
                   {o.quantity} {o.quantity > 1 ? 'Gallons' : 'Gallon'} • Scheduled: {o.scheduledDate}
                 </p>
               </div>
               
               {o.status === 'pending' && (
                  <div className="flex gap-2">
                     <Button variant="secondary" onClick={() => updateStatus(o.id!, 'cancelled')} className="text-red-500">Decline</Button>
                     <Button className="bg-blue-600 hover:bg-blue-700" onClick={() => updateStatus(o.id!, 'confirmed')}>Confirm</Button>
                  </div>
               )}
               {o.status === 'confirmed' && (
                  <Button className="bg-emerald-600 hover:bg-emerald-700" onClick={() => updateStatus(o.id!, 'delivered')}>Mark as Completed</Button>
               )}
             </div>
          )) : (
             <p className="text-gray-500 text-center py-8">No water orders yet.</p>
          )}
        </div>
      </div>
    </div>
  );
};

const CustomerWaterView = ({ user }: { user: User }) => {
  const [orders, setOrders] = useState<WaterOrder[]>([]);
  const [quantity, setQuantity] = useState(1);
  const [type, setType] = useState<'delivery'|'pickup'>('delivery');
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);

  const loadOrders = async () => {
    const all = await db.waterOrders.where('customerId').equals(user.id!.toString()).toArray();
    setOrders(all.sort((a, b) => b.createdAt - a.createdAt));
  };

  useEffect(() => { loadOrders(); }, []);

  const placeOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (quantity < 1) return alert("Must order at least 1 gallon.");
    await db.waterOrders.add({
      storeId: user.storeId!,
      customerId: user.id!.toString(),
      customerName: user.name,
      type,
      quantity,
      scheduledDate: date,
      status: 'pending',
      createdAt: Date.now()
    });
    setQuantity(1);
    loadOrders();
    alert("Water order placed successfully!");
  };

  return (
    <div className="space-y-6 pb-24 h-full overflow-y-auto custom-scrollbar">
      <div>
        <h1 className="text-2xl font-extrabold text-gray-900 dark:text-white flex items-center gap-2">
          <Droplets className="text-blue-600" /> Order Water Gallons
        </h1>
        <p className="text-gray-500 mt-1">Request water refills for delivery or pickup.</p>
      </div>

      <div className="grid md:grid-cols-2 gap-6">
         <div className="bg-white dark:bg-gray-800 rounded-2xl p-6 shadow-sm border border-gray-200/80 dark:border-gray-700">
           <h2 className="font-bold mb-4">Place a New Request</h2>
           <form onSubmit={placeOrder} className="space-y-4">
             <div>
               <label className="block text-xs font-bold text-gray-500 uppercase mb-2">Quantity (Gallons)</label>
               <div className="flex items-center gap-4">
                 <button type="button" onClick={() => setQuantity(Math.max(1, quantity - 1))} className="w-10 h-10 rounded-xl bg-gray-100 dark:bg-gray-700 flex items-center justify-center font-bold">-</button>
                 <span className="text-xl font-bold">{quantity}</span>
                 <button type="button" onClick={() => setQuantity(quantity + 1)} className="w-10 h-10 rounded-xl bg-blue-100 text-blue-700 flex items-center justify-center font-bold">+</button>
               </div>
             </div>
             
             <div>
               <label className="block text-xs font-bold text-gray-500 uppercase mb-2">Order Type</label>
               <div className="grid grid-cols-2 gap-3">
                 <button type="button" onClick={() => setType('delivery')} className={\`p-3 rounded-xl border text-sm font-bold \${type === 'delivery' ? 'border-blue-500 bg-blue-50 text-blue-700' : 'border-gray-200 dark:border-gray-700'}\`}>Delivery</button>
                 <button type="button" onClick={() => setType('pickup')} className={\`p-3 rounded-xl border text-sm font-bold \${type === 'pickup' ? 'border-blue-500 bg-blue-50 text-blue-700' : 'border-gray-200 dark:border-gray-700'}\`}>Store Pick-up</button>
               </div>
             </div>

             <div>
               <label className="block text-xs font-bold text-gray-500 uppercase mb-2">Schedule Date</label>
               <input 
                 type="date" 
                 required
                 min={new Date().toISOString().split('T')[0]}
                 className="w-full bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-xl px-4 py-3 font-medium outline-none focus:ring-2 focus:ring-blue-500" 
                 value={date} 
                 onChange={e => setDate(e.target.value)} 
               />
             </div>
             
             <Button type="submit" className="w-full bg-blue-600 hover:bg-blue-700 mt-2 shadow-md">Submit Order</Button>
           </form>
         </div>

         <div className="bg-white dark:bg-gray-800 rounded-2xl p-6 shadow-sm border border-gray-200/80 dark:border-gray-700 flex flex-col h-full min-h-[400px]">
           <h2 className="font-bold mb-4">My Past Requests</h2>
           <div className="space-y-4 overflow-y-auto custom-scrollbar flex-1 pr-2">
             {orders.length > 0 ? orders.map(o => (
                <div key={o.id} className="p-4 bg-gray-50 dark:bg-gray-900/40 rounded-xl border border-gray-100 dark:border-gray-800">
                   <div className="flex justify-between items-start mb-2">
                      <span className="font-bold text-gray-900 dark:text-white">{o.quantity} {o.quantity > 1 ? 'Gallons' : 'Gallon'}</span>
                      <span className={\`text-[10px] font-bold px-2 py-0.5 rounded-full uppercase \${
                         o.status === 'pending' ? 'bg-amber-100 text-amber-800' :
                         o.status === 'confirmed' ? 'bg-blue-100 text-blue-800' :
                         o.status === 'delivered' ? 'bg-emerald-100 text-emerald-800' :
                         'bg-red-100 text-red-800'
                       }\`}>{o.status}</span>
                   </div>
                   <div className="text-xs text-gray-500 font-medium">Type: <span className="uppercase text-gray-800 dark:text-gray-200">{o.type}</span></div>
                   <div className="text-xs text-gray-500 font-medium">Scheduled: {o.scheduledDate}</div>
                </div>
             )) : (
                <p className="text-gray-400 text-center py-6 text-sm">No requests found.</p>
             )}
           </div>
         </div>
      </div>
    </div>
  );
};
`;

content = content.replace("// --- APP SHELL ---", componentsToInsert + "\n\n// --- APP SHELL ---");


const oldNav = `<NavItem id="utang" icon={CreditCard} label="My Credit & Payments" />}`;
const newNav = `<NavItem id="utang" icon={CreditCard} label="My Credit & Payments" />}
                  {storeFeatures?.enableWaterRefilling && <NavItem id="water-order" icon={Droplets} label="Order Water" />}`;
content = content.replace(oldNav, newNav);


const oldView = `{view === 'utang' && <CustomerCreditView user={user} />}`;
const newView = `{view === 'utang' && <CustomerCreditView user={user} />}
                      {view === 'water-order' && <CustomerWaterView user={user} />}`;
content = content.replace(oldView, newView);

fs.writeFileSync('src/index.tsx', content);
console.log("Inserted water components");
