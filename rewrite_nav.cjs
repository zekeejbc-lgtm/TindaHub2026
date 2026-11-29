const fs = require('fs');

let content = fs.readFileSync('src/index.tsx', 'utf-8');

const startStr = "const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(true); // Default to collapsed for Dynamic effect";
const targetIndex = content.indexOf(startStr);

if (targetIndex !== -1) {
    const insertCode = `
  const [storeFeatures, setStoreFeatures] = useState<{enableUtang?: boolean, enableInventory?: boolean, enableStaffManagement?: boolean} | null>(null);

  useEffect(() => {
    // Poll or fetch the store to get features (for immediate sync since we use local DB)
    const loadFeatures = async () => {
      const storeIdToFetch = user.storeId || 'DEMO-STORE-1';
      const s = await db.stores.where('storeId').equals(storeIdToFetch).first();
      if (s && s.features) {
         setStoreFeatures(s.features);
      } else {
         setStoreFeatures({ enableUtang: true, enableInventory: true, enableStaffManagement: true });
      }
    };
    loadFeatures();
    
    // Auto-refresh interval just in case admin updates it while cashier is active
    const interval = setInterval(loadFeatures, 2000);
    return () => clearInterval(interval);
  }, [user.storeId]);
`;
    content = content.substring(0, targetIndex + startStr.length) + insertCode + content.substring(targetIndex + startStr.length);
    fs.writeFileSync('src/index.tsx', content);
    console.log("Successfully inserted feature fetching");
} else {
    console.log("Could not find insertion point.");
}
