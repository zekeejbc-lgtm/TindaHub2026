const fs = require('fs');
let content = fs.readFileSync('src/index.tsx', 'utf-8');

const target = `  if (!activeModule && storeFeatures) {
     return <ModuleSelectionView user={user} storeFeatures={storeFeatures} onSelect={setActiveModule} logout={logout} />;
  }

  const { color, isDark, toggleDark } = useContext(ThemeContext)!;
  const [storeProfile, setStoreProfile] = useState<StoreProfile | null>(null);

  // FETCH STORE PROFILE FOR BRANDING
  useEffect(() => {
     if(user.storeId) {
        db.stores.where('storeId').equals(user.storeId).first().then(setStoreProfile);
     }
  }, [user.storeId]);`;

const replacement = `  const { color, isDark, toggleDark } = useContext(ThemeContext)!;
  const [storeProfile, setStoreProfile] = useState<StoreProfile | null>(null);

  // FETCH STORE PROFILE FOR BRANDING
  useEffect(() => {
     if(user.storeId) {
        db.stores.where('storeId').equals(user.storeId).first().then(setStoreProfile);
     }
  }, [user.storeId]);

  if (!activeModule && storeFeatures) {
     // Check if we need to show module selection
     if (user.role === 'superadmin' || user.role === 'customer' || !storeFeatures.enableWaterRefilling) {
        // they get auto-assigned 'sarisari' in the useEffect above, so we might briefly hit this while activeModule is null.
        // It's safe to return null briefly.
        return null; 
     }
     return <ModuleSelectionView user={user} storeFeatures={storeFeatures} onSelect={setActiveModule} logout={logout} />;
  }`;

if (content.includes(target)) {
    content = content.replace(target, replacement);
    fs.writeFileSync('src/index.tsx', content);
    console.log("Success");
} else {
    console.log("Target not found");
}
