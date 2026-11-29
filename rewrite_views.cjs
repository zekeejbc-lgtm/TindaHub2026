const fs = require('fs');
let content = fs.readFileSync('src/index.tsx', 'utf-8');

const navStart = "{user.role === 'customer' ? (";
const navEnd = "</main>";

const startIndex = content.indexOf(navStart, content.indexOf("<div className=\"max-w-7xl mx-auto min-h-full flex flex-col pb-12\">"));
if (startIndex !== -1) {
    let braceCount = 0;
    let endIndex = -1;
    // Finding the matching closing bracket or HTML tag is hard, so we'll just regex it or find by index.
    const beforeStr = content.substring(0, startIndex);
    const split2 = content.substring(startIndex);
    const endOffset = split2.indexOf("</div>\n          </div>\n       </main>");
    
    if (endOffset !== -1) {
       const replacement = `{user.role === 'customer' ? (
                   <>
                      {view === 'dashboard' && <CustomerDashboardView user={user} onNavigate={setView} />}
                      {view === 'catalog' && <CustomerCatalogView user={user} onNavigate={setView} />}
                      {view === 'orders' && <CustomerOrdersView user={user} />}
                      {view === 'utang' && <CustomerCreditView user={user} />}
                      {view === 'settings' && <SettingsView user={user} logout={logout} onUpdateUser={setUser} />}
                      {!['dashboard', 'catalog', 'orders', 'utang', 'settings'].includes(view) && (
                         <CustomerDashboardView user={user} onNavigate={setView} />
                      )}
                   </>
                ) : (
                   <>
                      {view === 'superadmin' && user.role === 'superadmin' && <SuperAdminView user={user} />}
                      {view === 'dashboard' && <DashboardView user={user} onNavigate={setView} />}
                      {view === 'pos' && <PosView user={user} cart={cart} addToCart={addToCart} updateCartQty={updateQty} updateCartItem={updateCartItem} clearCart={() => setCart([])} />}
                      {view === 'inventory' && <InventoryView user={user} />}
                      {view === 'utang' && <UtangView user={user} />}
                      {view === 'staff' && <StaffView storeId={user.storeId} />}
                      {view === 'logs' && <ActivityLogsView storeId={user.storeId} />}
                      {view === 'settings' && <SettingsView user={user} logout={logout} onUpdateUser={setUser} />}
                   </>
                )}
             `;
             
       content = beforeStr + replacement + split2.substring(endOffset);
       fs.writeFileSync('src/index.tsx', content);
       console.log("Replaced view routing logic");
    } else {
        console.log("Could not find end block");
    }
} else {
    console.log("Could not find start block");
}
