const fs = require('fs');
let content = fs.readFileSync('src/index.tsx', 'utf-8');

const navStart = "{user.role === 'customer' ? (";

const startIndex = content.indexOf(navStart, content.indexOf("className=\"flex-1 px-4 mt-2 overflow-y-auto"));
if (startIndex !== -1) {
    let braceCount = 0;
    let endIndex = -1;
    for (let i = startIndex; i < content.length; i++) {
        if (content[i] === '{') braceCount++;
        else if (content[i] === '}') {
            braceCount--;
            if (braceCount === 0) {
                endIndex = i + 1;
                break;
            }
        }
    }

    if (endIndex !== -1) {
        const replacement = `{user.role === 'customer' ? (
                <>
                  <NavItem id="dashboard" icon={LayoutDashboard} label="My Suki Hub" />
                  <NavItem id="catalog" icon={ShoppingBag} label="Store Catalog & Prices" />
                  <NavItem id="orders" icon={Receipt} label="My Purchases" />
                  {storeFeatures?.enableUtang !== false && <NavItem id="utang" icon={CreditCard} label="My Credit & Payments" />}
                  <NavItem id="settings" icon={Settings} label="Settings & Help" />
                </>
             ) : user.role === 'superadmin' ? (
                <>
                  <NavItem id="superadmin" icon={Shield} label="Admin Controls" />
                  <NavItem id="settings" icon={Settings} label="Settings" />
                </>
             ) : (
                <>
                  <NavItem id="dashboard" icon={LayoutDashboard} label="Funds & Analytics" />
                  <NavItem id="pos" icon={ScanLine} label="Register (POS)" />
                  {storeFeatures?.enableInventory !== false && <NavItem id="inventory" icon={Package} label="Inventory" />}
                  {storeFeatures?.enableUtang !== false && <NavItem id="utang" icon={FileText} label="Credit Ledger" />}
                  {user.role === 'owner' && storeFeatures?.enableStaffManagement !== false && <NavItem id="staff" icon={Users} label="Staff" />}
                  {user.role === 'owner' && storeFeatures?.enableStaffManagement !== false && <NavItem id="logs" icon={History} label="Activity Logs" />}
                  <NavItem id="settings" icon={Settings} label="Settings" />
                </>
             )}`;

        content = content.substring(0, startIndex) + replacement + content.substring(endIndex);
        fs.writeFileSync('src/index.tsx', content);
        console.log("Replaced nav logic for superadmin");
    }
}
