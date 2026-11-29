const fs = require('fs');

let content = fs.readFileSync('src/index.tsx', 'utf-8');

const startStr = "const SuperAdminView = ({ user }: any) => {";
const endStr = "// 1. CUSTOMER DASHBOARD VIEW (DEDICATED SUKI HUB)";

const startIndex = content.indexOf(startStr);
const endIndex = content.indexOf(endStr);

if (startIndex !== -1 && endIndex !== -1) {
    const newComponent = `const SuperAdminView = ({ user }: any) => {
  const [store, setStore] = useState<StoreProfile | null>(null);

  useEffect(() => {
    // Admin handles DEMO-STORE-1 only
    db.stores.where('storeId').equals('DEMO-STORE-1').first().then(s => setStore(s || null));
  }, []);

  const toggleFeature = async (featureKey: string) => {
    if (!store) return;
    const currentFeatures = store.features || { enableUtang: true, enableInventory: true, enableStaffManagement: true };
    const newFeatures = { ...currentFeatures, [featureKey]: !currentFeatures[featureKey as keyof typeof currentFeatures] };
    await db.stores.update(store.id!, { features: newFeatures });
    setStore({ ...store, features: newFeatures });
    alert("Store permissions updated successfully.");
  };

  if (!store) return <div className="p-8">Loading Store Details...</div>;

  const features = store.features || { enableUtang: true, enableInventory: true, enableStaffManagement: true };

  return (
    <div className="space-y-6 pb-20 h-full overflow-y-auto custom-scrollbar">
      <div>
        <h1 className="text-2xl font-extrabold text-gray-900 dark:text-white flex items-center gap-2">
          <Shield className="text-emerald-600" /> Admin Access Control
        </h1>
        <p className="text-gray-500 mt-1">Manage what the store owner and staff can access in {store.name}.</p>
      </div>

      <div className="bg-white dark:bg-gray-800 rounded-3xl p-6 border border-gray-200/80 dark:border-gray-700 shadow-sm">
         <h2 className="text-lg font-bold text-gray-900 dark:text-white mb-4">Module Permissions</h2>
         <div className="space-y-4">
            <div className="flex items-center justify-between p-4 bg-gray-50 dark:bg-gray-900/40 rounded-2xl border border-gray-100 dark:border-gray-800">
               <div>
                  <h3 className="font-bold text-gray-900 dark:text-white">Credit Ledger (Utang)</h3>
                  <p className="text-xs text-gray-500">Allow the store to record and track customer debts.</p>
               </div>
               <button 
                 onClick={() => toggleFeature('enableUtang')}
                 className={\`w-12 h-6 rounded-full relative transition-colors \${features.enableUtang !== false ? 'bg-emerald-500' : 'bg-gray-300 dark:bg-gray-600'}\`}
               >
                 <span className={\`absolute top-1 left-1 bg-white w-4 h-4 rounded-full transition-transform \${features.enableUtang !== false ? 'translate-x-6' : 'translate-x-0'}\`} />
               </button>
            </div>
            
            <div className="flex items-center justify-between p-4 bg-gray-50 dark:bg-gray-900/40 rounded-2xl border border-gray-100 dark:border-gray-800">
               <div>
                  <h3 className="font-bold text-gray-900 dark:text-white">Inventory Management</h3>
                  <p className="text-xs text-gray-500">Allow the store to track stock levels and add products.</p>
               </div>
               <button 
                 onClick={() => toggleFeature('enableInventory')}
                 className={\`w-12 h-6 rounded-full relative transition-colors \${features.enableInventory !== false ? 'bg-emerald-500' : 'bg-gray-300 dark:bg-gray-600'}\`}
               >
                 <span className={\`absolute top-1 left-1 bg-white w-4 h-4 rounded-full transition-transform \${features.enableInventory !== false ? 'translate-x-6' : 'translate-x-0'}\`} />
               </button>
            </div>

            <div className="flex items-center justify-between p-4 bg-gray-50 dark:bg-gray-900/40 rounded-2xl border border-gray-100 dark:border-gray-800">
               <div>
                  <h3 className="font-bold text-gray-900 dark:text-white">Staff Management</h3>
                  <p className="text-xs text-gray-500">Allow the store owner to add/remove cashiers and view activity logs.</p>
               </div>
               <button 
                 onClick={() => toggleFeature('enableStaffManagement')}
                 className={\`w-12 h-6 rounded-full relative transition-colors \${features.enableStaffManagement !== false ? 'bg-emerald-500' : 'bg-gray-300 dark:bg-gray-600'}\`}
               >
                 <span className={\`absolute top-1 left-1 bg-white w-4 h-4 rounded-full transition-transform \${features.enableStaffManagement !== false ? 'translate-x-6' : 'translate-x-0'}\`} />
               </button>
            </div>
         </div>
      </div>
      
      <div className="bg-emerald-50 dark:bg-emerald-900/20 rounded-3xl p-6 border border-emerald-100 dark:border-emerald-800/50">
        <h2 className="text-lg font-bold text-emerald-900 dark:text-emerald-100 mb-2">Store Overseer Mode</h2>
        <p className="text-sm text-emerald-700 dark:text-emerald-300">
           As the Admin, you have full access to all tabs in the sidebar. You can view the store's Dashboard, POS, Inventory, Credit Ledger, Staff, and Activity Logs exactly as the Store Owner sees them.
        </p>
      </div>
    </div>
  );
};

`;
    
    content = content.substring(0, startIndex) + newComponent + content.substring(endIndex);
    fs.writeFileSync('src/index.tsx', content);
    console.log("Successfully replaced SuperAdminView");
} else {
    console.log("Could not find start or end strings.");
}
