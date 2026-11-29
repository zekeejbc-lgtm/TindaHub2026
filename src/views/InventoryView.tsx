import React, { useState, useEffect, useContext } from 'react';
import { Plus, Search, Scan, Grid, List, Trash2, Edit, Package, AlertTriangle, Users } from 'lucide-react';
import { ThemeContext, THEME_COLORS } from '../context/ThemeContext';
import { User, Product } from '../types';
import { db } from '../services/db';
import { Input } from '../components/ui/Input';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { Modal } from '../components/ui/Modal';
import { Toast } from '../components/ui/Toast';
import { ImageCropper } from '../components/shared/ImageCropper';
import { BarcodeScanner } from '../components/shared/BarcodeScanner';
import { ModuleStaffSection } from '../components/staff/ModuleStaffSection';

export const InventoryView = ({ user }: { user: User }) => {
  const { color } = useContext(ThemeContext)!;
  const theme = THEME_COLORS[color];
  
  const [products, setProducts] = useState<Product[]>([]);
  const [viewMode, setViewMode] = useState<'list' | 'grid'>('list');
  const [search, setSearch] = useState('');
  const [showScanner, setShowScanner] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [showStaffModal, setShowStaffModal] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  
  // Form state
  const [formData, setFormData] = useState<Partial<Product>>({
    barcode: '', name: '', price: 0, cost: 0, stock: 0, minStock: 5, imageUrl: ''
  });
  const [showCropper, setShowCropper] = useState(false);

  useEffect(() => {
    loadProducts();
  }, [user.storeId]);

  const loadProducts = async () => {
    if (!user.storeId) return;
    const all = await db.products.where('storeId').equals(user.storeId).toArray();
    setProducts(all);
  };

  const filteredProducts = products.filter(p => 
    p.name.toLowerCase().includes(search.toLowerCase()) || 
    p.barcode.includes(search)
  );

  const handleSave = async () => {
    try {
      if (!formData.barcode || !formData.name || !formData.price || !formData.cost) {
        setToast('Please fill in all required fields');
        return;
      }

      const productData: Product = {
        storeId: user.storeId!,
        barcode: formData.barcode,
        name: formData.name,
        price: Number(formData.price),
        cost: Number(formData.cost),
        stock: Number(formData.stock || 0),
        minStock: Number(formData.minStock || 5),
        imageUrl: formData.imageUrl,
        synced: 0,
        ...(editingProduct?.id ? { id: editingProduct.id } : {})
      };

      if (editingProduct) {
        await db.products.update(editingProduct.id!, productData);
        setToast('Product updated successfully');
      } else {
        // Check for duplicate barcode
        const existing = await db.products.where('barcode').equals(formData.barcode!).first();
        if (existing && existing.storeId === user.storeId) {
          setToast('Barcode already exists');
          return;
        }
        await db.products.add(productData);
        setToast('Product added successfully');
      }

      setShowModal(false);
      setEditingProduct(null);
      setFormData({ barcode: '', name: '', price: 0, cost: 0, stock: 0, minStock: 5, imageUrl: '' });
      loadProducts();
    } catch (err) {
      console.error(err);
      setToast('Failed to save product');
    }
  };

  const handleDelete = async (id: number) => {
    if (confirm('Are you sure you want to delete this product?')) {
      await db.products.delete(id);
      setToast('Product deleted');
      loadProducts();
    }
  };

  const openEdit = (p: Product) => {
    setEditingProduct(p);
    setFormData(p);
    setShowModal(true);
  };

  const handleScanSuccess = (p: Product, qty: number) => {
    // If scanning in inventory view, maybe we want to edit it or just highlight it
    setSearch(p.barcode);
    setShowScanner(false);
    setToast(`Found: ${p.name}`);
  };

  const handleUnknownCode = (code: string) => {
    setShowScanner(false);
    if (confirm(`Product with barcode ${code} not found. Add it?`)) {
      setFormData({ ...formData, barcode: code });
      setShowModal(true);
    }
  };

  return (
    <div className="space-y-6 h-full flex flex-col">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white">Inventory</h2>
          <p className="text-gray-500 dark:text-gray-400">Manage your products and stock</p>
        </div>
        <div className="flex flex-wrap gap-2 w-full sm:w-auto">
          {(user.role === 'owner' || user.role === 'manager' || user.role === 'superadmin' || user.role === 'co-admin') && (
            <button
              type="button"
              onClick={() => setShowStaffModal(true)}
              className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-50 hover:bg-amber-100 dark:bg-amber-950/60 dark:hover:bg-amber-900/60 text-amber-800 dark:text-amber-300 font-bold text-xs transition-all shadow-xs cursor-pointer border border-amber-200 dark:border-amber-800"
              title="Assign & Manage Inventory Clerks"
            >
              <Users size={16} className="text-amber-600 dark:text-amber-400" />
              <span>Inventory Staff</span>
            </button>
          )}
          <Button onClick={() => setShowScanner(true)} variant="secondary">
            <Scan size={20} className="mr-2" /> Scan
          </Button>
          <Button onClick={() => { setEditingProduct(null); setFormData({ barcode: '', name: '', price: 0, cost: 0, stock: 0, minStock: 5, imageUrl: '' }); setShowModal(true); }}>
            <Plus size={20} className="mr-2" /> Add Product
          </Button>
        </div>
      </div>

      <div className="flex flex-col sm:flex-row gap-4 items-center bg-white dark:bg-gray-800 p-4 rounded-xl shadow-sm">
        <div className="relative flex-1 w-full">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={20} />
          <input 
            type="text" 
            placeholder="Search by name or barcode..." 
            className="w-full pl-10 pr-4 py-2 rounded-lg border border-gray-200 dark:border-gray-700 dark:bg-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <div className="flex bg-gray-100 dark:bg-gray-700 rounded-lg p-1">
          <button 
            className={`p-2 rounded-md transition-all ${viewMode === 'list' ? 'bg-white dark:bg-gray-600 shadow-sm' : 'text-gray-500 dark:text-gray-400'}`}
            onClick={() => setViewMode('list')}
          >
            <List size={20} />
          </button>
          <button 
            className={`p-2 rounded-md transition-all ${viewMode === 'grid' ? 'bg-white dark:bg-gray-600 shadow-sm' : 'text-gray-500 dark:text-gray-400'}`}
            onClick={() => setViewMode('grid')}
          >
            <Grid size={20} />
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto custom-scrollbar">
        {viewMode === 'list' ? (
          <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm overflow-hidden">
            <table className="w-full text-left">
              <thead className="bg-gray-50 dark:bg-gray-700/50 text-gray-500 dark:text-gray-400 text-sm uppercase">
                <tr>
                  <th className="p-4">Product</th>
                  <th className="p-4">Barcode</th>
                  <th className="p-4 text-right">Cost</th>
                  <th className="p-4 text-right">Price</th>
                  <th className="p-4 text-center">Stock</th>
                  <th className="p-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-gray-700">
                {filteredProducts.map(p => (
                  <tr key={p.id} className="hover:bg-gray-50 dark:hover:bg-gray-700/30 transition-colors">
                    <td className="p-4">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-lg bg-gray-100 dark:bg-gray-700 flex items-center justify-center overflow-hidden">
                          {p.imageUrl ? <img src={p.imageUrl} alt={p.name} className="w-full h-full object-cover" /> : <Package size={20} className="text-gray-400" />}
                        </div>
                        <div>
                          <p className="font-medium text-gray-900 dark:text-white">{p.name}</p>
                          {p.stock <= p.minStock && (
                            <span className="text-xs text-red-500 flex items-center gap-1"><AlertTriangle size={10} /> Low Stock</span>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="p-4 text-gray-500 dark:text-gray-400 font-mono text-sm">{p.barcode}</td>
                    <td className="p-4 text-right text-gray-500 dark:text-gray-400">₱{p.cost.toFixed(2)}</td>
                    <td className="p-4 text-right font-medium text-gray-900 dark:text-white">₱{p.price.toFixed(2)}</td>
                    <td className="p-4 text-center">
                      <Badge color={p.stock <= 0 ? 'red' : p.stock <= p.minStock ? 'yellow' : 'green'}>
                        {p.stock}
                      </Badge>
                    </td>
                    <td className="p-4 text-right">
                      <div className="flex justify-end gap-2">
                        <button onClick={() => openEdit(p)} className="p-2 hover:bg-blue-50 dark:hover:bg-blue-900/30 text-blue-600 rounded-lg transition-colors">
                          <Edit size={18} />
                        </button>
                        <button onClick={() => handleDelete(p.id!)} className="p-2 hover:bg-red-50 dark:hover:bg-red-900/30 text-red-600 rounded-lg transition-colors">
                          <Trash2 size={18} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
            {filteredProducts.map(p => (
              <div key={p.id} className="bg-white dark:bg-gray-800 rounded-xl shadow-sm overflow-hidden hover:shadow-md transition-shadow group">
                <div className="aspect-square bg-gray-100 dark:bg-gray-700 relative">
                  {p.imageUrl ? (
                    <img src={p.imageUrl} alt={p.name} className="w-full h-full object-cover" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-gray-400">
                      <Package size={48} />
                    </div>
                  )}
                  <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
                    <button onClick={() => openEdit(p)} className="p-2 bg-white rounded-full text-gray-900 hover:bg-blue-50"><Edit size={20} /></button>
                    <button onClick={() => handleDelete(p.id!)} className="p-2 bg-white rounded-full text-red-600 hover:bg-red-50"><Trash2 size={20} /></button>
                  </div>
                  {p.stock <= p.minStock && (
                    <div className="absolute top-2 right-2 bg-red-500 text-white text-xs px-2 py-1 rounded-full font-bold shadow-sm">
                      Low Stock
                    </div>
                  )}
                </div>
                <div className="p-4">
                  <h3 className="font-bold text-gray-900 dark:text-white truncate">{p.name}</h3>
                  <p className="text-xs text-gray-500 dark:text-gray-400 mb-2 font-mono">{p.barcode}</p>
                  <div className="flex justify-between items-end">
                    <div>
                      <p className="text-xs text-gray-400">Price</p>
                      <p className="font-bold text-lg text-blue-600 dark:text-blue-400">₱{p.price.toFixed(2)}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-xs text-gray-400">Stock</p>
                      <p className={`font-bold ${p.stock <= p.minStock ? 'text-red-500' : 'text-gray-700 dark:text-gray-300'}`}>{p.stock}</p>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <Modal isOpen={showModal} onClose={() => setShowModal(false)} title={editingProduct ? 'Edit Product' : 'Add New Product'}>
        <div className="space-y-4">
          <div className="flex justify-center">
            <div 
              className="w-24 h-24 rounded-xl bg-gray-100 dark:bg-gray-700 flex items-center justify-center cursor-pointer overflow-hidden border-2 border-dashed border-gray-300 dark:border-gray-600 hover:border-blue-500 transition-colors"
              onClick={() => setShowCropper(true)}
            >
              {formData.imageUrl ? (
                <img src={formData.imageUrl} alt="Preview" className="w-full h-full object-cover" />
              ) : (
                <div className="text-center">
                  <Package size={24} className="mx-auto text-gray-400 mb-1" />
                  <span className="text-[10px] text-gray-500">Add Image</span>
                </div>
              )}
            </div>
          </div>

          <Input label="Barcode" value={formData.barcode} onChange={(e: any) => setFormData({ ...formData, barcode: e.target.value })} placeholder="Scan or type barcode" />
          <Input label="Product Name" value={formData.name} onChange={(e: any) => setFormData({ ...formData, name: e.target.value })} placeholder="e.g. Sardines" />
          
          <div className="grid grid-cols-2 gap-4">
            <Input label="Cost (Capital)" type="number" value={formData.cost} onChange={(e: any) => setFormData({ ...formData, cost: e.target.value })} />
            <Input label="Selling Price" type="number" value={formData.price} onChange={(e: any) => setFormData({ ...formData, price: e.target.value })} />
          </div>
          
          <div className="grid grid-cols-2 gap-4">
            <Input label="Current Stock" type="number" value={formData.stock} onChange={(e: any) => setFormData({ ...formData, stock: e.target.value })} />
            <Input label="Min Stock Alert" type="number" value={formData.minStock} onChange={(e: any) => setFormData({ ...formData, minStock: e.target.value })} />
          </div>

          <Button onClick={handleSave} className="w-full">
            {editingProduct ? 'Update Product' : 'Save Product'}
          </Button>
        </div>
      </Modal>

      {showScanner && (
        <BarcodeScanner 
          onScanSuccess={handleScanSuccess}
          onUnknownCode={handleUnknownCode}
          onClose={() => setShowScanner(false)}
        />
      )}

      {showCropper && (
        <ImageCropper
          onCrop={(url) => { setFormData({ ...formData, imageUrl: url }); setShowCropper(false); }}
          onClose={() => setShowCropper(false)}
          uploadMetadata={{ action: 'uploadProductImage', data: { storeId: user.storeId } }}
          title="Product Image"
        />
      )}

      {/* Inventory Staff Modal */}
      <Modal
        isOpen={showStaffModal}
        onClose={() => setShowStaffModal(false)}
        title="Inventory Clerks & Stock Keepers"
        subtitle="Create dedicated accounts with full residential address and restrict them solely to inventory management."
        maxWidth="max-w-4xl"
      >
        <ModuleStaffSection
          storeId={user.storeId || 'default-store'}
          moduleKey="inventory"
          moduleName="Inventory Management"
          moduleRoleLabel="Inventory Clerk"
          title="Assigned Inventory Clerks & Supervisors"
          description="Inventory clerks assigned here will have login credentials with access strictly limited to the Inventory & Stock catalog."
        />
      </Modal>

      {toast && <Toast message={toast} onClose={() => setToast(null)} />}
    </div>
  );
};
