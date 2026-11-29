import React, { useState, useEffect } from 'react';
import { 
  Package, Droplets, Plus, Trash2, Edit3, Save, RotateCcw, Check, 
  Sparkles, DollarSign, SlidersHorizontal, Tag, ShieldCheck, MapPin, 
  Layers, Clock, Info, CheckCircle2, ChevronRight, Eye, RefreshCw,
  Truck, Phone, User, Search, AlertCircle, X, Shield, Users
} from 'lucide-react';
import { 
  WaterStationSettings, WaterContainerOption, WaterServiceOption, 
  WaterAddonOption, WaterQuantitySettings, WaterRider 
} from '../types';
import { Modal } from './ui/Modal';
import { ModuleStaffSection } from './staff/ModuleStaffSection';

export const DEFAULT_STATION_COORDS = {
  lat: 14.5648,
  lng: 121.0315,
  name: 'TindaHub PureFlow Refilling Station',
  address: 'Brgy. Poblacion, Water Station Hub',
  phone: '0917-888-9283',
  emergencyPhone: '0918-294-8119'
};

export const WATER_PRICING = {
  refill: 35,
  new_container_slim: 260,
  new_container_round: 240,
  addons: {
    seal: { name: 'Sanitary Heat-Shrink Cap Seal', price: 0 },
    electric_pump: { name: 'Rechargeable Electric Dispenser Pump', price: 190 },
    manual_pump: { name: 'Manual Hand-Press Water Pump', price: 80 },
    metal_stand: { name: 'Tabletop Metal Dispenser Stand', price: 280 },
  },
  deliveryFee: 10,
  freeDeliveryMinGallons: 2,
};

export const DEFAULT_CONTAINERS: WaterContainerOption[] = [
  {
    id: 'slim_faucet',
    name: '5-Gallon Slim with Faucet',
    description: 'Built-in dispenser faucet tap for countertop convenience',
    capacity: '5 Gallons (18.9 L)',
    newContainerPrice: 260,
    stock: 45,
    iconType: 'slim',
    enabled: true,
  },
  {
    id: 'round',
    name: '5-Gallon Round Container',
    description: 'Standard round container for top-load water dispensers',
    capacity: '5 Gallons (18.9 L)',
    newContainerPrice: 240,
    stock: 60,
    iconType: 'round',
    enabled: true,
  },
  {
    id: 'slim_3gal',
    name: '3-Gallon Compact Bottle',
    description: 'Lightweight easy-carry bottle ideal for desks and condos',
    capacity: '3 Gallons (11.3 L)',
    newContainerPrice: 190,
    stock: 25,
    iconType: 'bottle',
    enabled: true,
  }
];

export const DEFAULT_SERVICE_OPTIONS: WaterServiceOption[] = [
  {
    id: 'refill',
    name: 'Refill / Swap Bottle',
    description: 'Exchange your sanitized empty container for a fresh purified refill',
    priceType: 'base_refill',
    badge: 'Most Popular',
    enabled: true,
  },
  {
    id: 'new_container',
    name: 'Buy Brand New + Water',
    description: 'Brand new high-grade BPA-free container filled with 16-stage purified water',
    priceType: 'container_plus_water',
    badge: 'New Bottle',
    enabled: true,
  },
  {
    id: 'container_deposit',
    name: 'Container Deposit / Borrow',
    description: 'Borrow container for ₱150 refundable deposit + standard refill rate',
    priceType: 'deposit',
    fixedPrice: 150,
    badge: 'Borrow & Return',
    enabled: true,
  },
  {
    id: 'empty_container',
    name: 'Buy Empty Container Only',
    description: 'Purchase empty sanitized food-grade water container without water fill',
    priceType: 'fixed_price',
    fixedPrice: 220,
    badge: 'Hardware Only',
    enabled: false,
  }
];

export const DEFAULT_ADDONS: WaterAddonOption[] = [
  {
    id: 'seal',
    name: 'Sanitary Heat-Shrink Cap Seal',
    description: 'Tamper-evident hygiene seal on cap spout',
    price: 0,
    category: 'hygiene',
    stock: 500,
    enabled: true,
  },
  {
    id: 'electric_pump',
    name: 'Rechargeable Electric Dispenser Pump',
    description: 'USB-rechargeable automatic 1-touch suction water pump',
    price: 190,
    category: 'accessory',
    stock: 18,
    enabled: true,
  },
  {
    id: 'manual_pump',
    name: 'Manual Hand-Press Water Pump',
    description: 'Durable manual press water dispenser pump',
    price: 80,
    category: 'accessory',
    stock: 30,
    enabled: true,
  },
  {
    id: 'metal_stand',
    name: 'Tabletop Metal Dispenser Stand',
    description: 'Sturdy steel countertop stand with non-slip rubber feet',
    price: 280,
    category: 'equipment',
    stock: 12,
    enabled: true,
  },
  {
    id: 'mineral_drop',
    name: 'Alkaline Mineral Booster Drops',
    description: 'Electrolyte and essential minerals infusion for hydration',
    price: 50,
    category: 'mineral',
    stock: 40,
    enabled: true,
  },
  {
    id: 'extra_spigot',
    name: 'Replacement Dispenser Spigot Tap',
    description: 'Food-grade leakproof silicone gasket valve tap',
    price: 45,
    category: 'accessory',
    stock: 25,
    enabled: true,
  }
];

export const DEFAULT_QUANTITY_RULES: WaterQuantitySettings = {
  minQuantity: 1,
  maxQuantity: 50,
  defaultQuantity: 2,
  quickPresets: [1, 2, 3, 5, 10],
  baseRefillPrice: 35,
  deliveryFee: 10,
  freeDeliveryMinGallons: 2,
  rushFee: 20,
};

export const DEFAULT_TIME_SLOTS = [
  'Morning (8:00 AM - 12:00 PM)',
  'Afternoon (1:00 PM - 5:00 PM)',
  'Evening (5:00 PM - 7:30 PM)',
  'Rush / Immediate Dispatch'
];

export const DEFAULT_RIDERS: WaterRider[] = [
  {
    id: 'rider_1',
    storeId: 'DEMO-STORE-1',
    name: 'Kuya Jun Reyes',
    phone: '0918-294-8119',
    vehicleType: 'motorcycle_sidecar',
    vehicleName: 'Motorcycle with Heavy-Duty Sidecar',
    plateNumber: 'NCK-8492',
    status: 'available',
    activeDeliveriesCount: 0,
    totalDeliveriesCompleted: 142,
    notes: 'Primary rider for Poblacion, San Antonio & Riverside zone',
    createdAt: Date.now() - 86400000 * 30
  },
  {
    id: 'rider_2',
    storeId: 'DEMO-STORE-1',
    name: 'Carlo Mendoza',
    phone: '0917-555-1234',
    vehicleType: 'tricycle',
    vehicleName: 'Commercial Water Delivery Tricycle',
    plateNumber: 'ABC-1029',
    status: 'available',
    activeDeliveriesCount: 0,
    totalDeliveriesCompleted: 98,
    notes: 'Handles high-volume 5-gallon commercial and condo drops',
    createdAt: Date.now() - 86400000 * 15
  },
  {
    id: 'rider_3',
    storeId: 'DEMO-STORE-1',
    name: 'Mark Bautista',
    phone: '0922-839-4410',
    vehicleType: 'ebike',
    vehicleName: 'Eco E-Bike Cargo Box',
    plateNumber: 'EB-7721',
    status: 'available',
    activeDeliveriesCount: 0,
    totalDeliveriesCompleted: 64,
    notes: 'Fast inner-street and alleyway door drops',
    createdAt: Date.now() - 86400000 * 7
  }
];

export const getDefaultWaterSettings = (storeId: string): WaterStationSettings => ({
  storeId,
  stationName: 'TindaHub PureFlow Refilling Station',
  address: 'Brgy. Poblacion, Water Station Hub',
  contactPhone: '0917-888-9283',
  emergencyPhone: '0918-294-8119',
  lat: 14.5648,
  lng: 121.0315,
  containers: DEFAULT_CONTAINERS,
  serviceOptions: DEFAULT_SERVICE_OPTIONS,
  addons: DEFAULT_ADDONS,
  quantityRules: DEFAULT_QUANTITY_RULES,
  timeSlots: DEFAULT_TIME_SLOTS,
  riders: DEFAULT_RIDERS,
  updatedAt: Date.now()
});

export const loadStoreWaterSettings = async (db: any, storeId: string): Promise<WaterStationSettings> => {
  try {
    if (db && db.waterSettings) {
      const found = await db.waterSettings.where('storeId').equals(storeId).first();
      if (found) {
        // Ensure riders exist
        if (!found.riders || found.riders.length === 0) {
          found.riders = DEFAULT_RIDERS;
        }
        return found;
      }
    }
  } catch (e) {
    console.warn("Could not query waterSettings from db, using defaults", e);
  }

  // Check localStorage as fallback
  try {
    const saved = localStorage.getItem(`tindahub_watersettings_${storeId}`);
    if (saved) {
      const parsed = JSON.parse(saved);
      if (!parsed.riders || parsed.riders.length === 0) parsed.riders = DEFAULT_RIDERS;
      return parsed;
    }
  } catch (e) {
    // Ignore fallback error
  }

  return getDefaultWaterSettings(storeId);
};

export const persistStoreWaterSettings = async (db: any, settings: WaterStationSettings): Promise<void> => {
  try {
    // Save to localStorage as immediate durable backup
    localStorage.setItem(`tindahub_watersettings_${settings.storeId}`, JSON.stringify({
      ...settings,
      updatedAt: Date.now()
    }));

    if (db && db.waterSettings) {
      const existing = await db.waterSettings.where('storeId').equals(settings.storeId).first();
      if (existing && existing.id) {
        await db.waterSettings.update(existing.id, { ...settings, updatedAt: Date.now() });
      } else {
        await db.waterSettings.add({ ...settings, updatedAt: Date.now() });
      }
    }
  } catch (e) {
    console.error("Failed to persist waterSettings in db", e);
  }
};

interface WaterStationSettingsViewProps {
  storeId: string;
  db: any;
  onSaved?: () => void;
}

export const WaterStationSettingsView: React.FC<WaterStationSettingsViewProps> = ({ storeId, db, onSaved }) => {
  const [settings, setSettings] = useState<WaterStationSettings>(() => getDefaultWaterSettings(storeId));
  const [activeTab, setActiveTab] = useState<'containers' | 'services' | 'quantity' | 'addons' | 'station' | 'riders' | 'staff' | 'preview'>('station');
  const [isSaving, setIsSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [editingContainerId, setEditingContainerId] = useState<string | null>(null);
  const [editingServiceId, setEditingServiceId] = useState<string | null>(null);
  const [editingAddonId, setEditingAddonId] = useState<string | null>(null);

  // Rider Management Modal State
  const [showRiderModal, setShowRiderModal] = useState(false);
  const [editingRider, setEditingRider] = useState<WaterRider | null>(null);
  const [riderName, setRiderName] = useState('');
  const [riderPhone, setRiderPhone] = useState('');
  const [riderVehicleType, setRiderVehicleType] = useState<WaterRider['vehicleType']>('motorcycle_sidecar');
  const [riderVehicleName, setRiderVehicleName] = useState('');
  const [riderPlate, setRiderPlate] = useState('');
  const [riderStatus, setRiderStatus] = useState<WaterRider['status']>('available');
  const [riderNotes, setRiderNotes] = useState('');
  const [riderSearch, setRiderSearch] = useState('');

  // Load from DB or local state
  useEffect(() => {
    loadStoreWaterSettings(db, storeId).then(loaded => {
      setSettings(loaded);
    });
  }, [storeId, db]);

  const handleSave = async () => {
    setIsSaving(true);
    await persistStoreWaterSettings(db, settings);
    setIsSaving(false);
    setSaveSuccess(true);
    if (onSaved) onSaved();
    setTimeout(() => setSaveSuccess(false), 3000);
  };

  const handleResetDefaults = () => {
    if (window.confirm("Reset all water station container formats, rates, delivery riders, and station hotline to default presets?")) {
      setSettings(getDefaultWaterSettings(storeId));
    }
  };

  // Containers management
  const updateContainer = (id: string, updates: Partial<WaterContainerOption>) => {
    setSettings(prev => ({
      ...prev,
      containers: prev.containers.map(c => c.id === id ? { ...c, ...updates } : c)
    }));
  };

  const addContainer = () => {
    const newId = `custom_container_${Date.now()}`;
    const newContainer: WaterContainerOption = {
      id: newId,
      name: 'New Container Format',
      description: 'Description of container format',
      capacity: '5 Gallons (18.9 L)',
      newContainerPrice: 250,
      stock: 30,
      iconType: 'slim',
      enabled: true,
    };
    setSettings(prev => ({
      ...prev,
      containers: [...prev.containers, newContainer]
    }));
    setEditingContainerId(newId);
  };

  const deleteContainer = (id: string) => {
    if (settings.containers.length <= 1) {
      alert("You must keep at least 1 container format.");
      return;
    }
    setSettings(prev => ({
      ...prev,
      containers: prev.containers.filter(c => c.id !== id)
    }));
  };

  // Services management
  const updateService = (id: string, updates: Partial<WaterServiceOption>) => {
    setSettings(prev => ({
      ...prev,
      serviceOptions: prev.serviceOptions.map(s => s.id === id ? { ...s, ...updates } : s)
    }));
  };

  const addService = () => {
    const newId = `custom_service_${Date.now()}`;
    const newService: WaterServiceOption = {
      id: newId,
      name: 'New Service Option',
      description: 'Description of water refilling service',
      priceType: 'base_refill',
      badge: 'Special',
      enabled: true,
    };
    setSettings(prev => ({
      ...prev,
      serviceOptions: [...prev.serviceOptions, newService]
    }));
    setEditingServiceId(newId);
  };

  const deleteService = (id: string) => {
    if (settings.serviceOptions.length <= 1) {
      alert("You must keep at least 1 service option.");
      return;
    }
    setSettings(prev => ({
      ...prev,
      serviceOptions: prev.serviceOptions.filter(s => s.id !== id)
    }));
  };

  // Add-ons management
  const updateAddon = (id: string, updates: Partial<WaterAddonOption>) => {
    setSettings(prev => ({
      ...prev,
      addons: prev.addons.map(a => a.id === id ? { ...a, ...updates } : a)
    }));
  };

  const addAddon = () => {
    const newId = `custom_addon_${Date.now()}`;
    const newAddon: WaterAddonOption = {
      id: newId,
      name: 'New Station Add-on',
      description: 'Description of accessory or hygiene seal',
      price: 50,
      category: 'accessory',
      stock: 20,
      enabled: true,
    };
    setSettings(prev => ({
      ...prev,
      addons: [...prev.addons, newAddon]
    }));
    setEditingAddonId(newId);
  };

  const deleteAddon = (id: string) => {
    setSettings(prev => ({
      ...prev,
      addons: prev.addons.filter(a => a.id !== id)
    }));
  };

  // Quantity presets management
  const addQuickPreset = (num: number) => {
    if (settings.quantityRules.quickPresets.includes(num)) return;
    const sorted = [...settings.quantityRules.quickPresets, num].sort((a, b) => a - b);
    setSettings(prev => ({
      ...prev,
      quantityRules: { ...prev.quantityRules, quickPresets: sorted }
    }));
  };

  const removeQuickPreset = (num: number) => {
    if (settings.quantityRules.quickPresets.length <= 1) return;
    setSettings(prev => ({
      ...prev,
      quantityRules: {
        ...prev.quantityRules,
        quickPresets: prev.quantityRules.quickPresets.filter(p => p !== num)
      }
    }));
  };

  // Rider Management Handlers
  const openNewRiderModal = () => {
    setEditingRider(null);
    setRiderName('');
    setRiderPhone('0918-');
    setRiderVehicleType('motorcycle_sidecar');
    setRiderVehicleName('Motorcycle with Sidecar');
    setRiderPlate('');
    setRiderStatus('available');
    setRiderNotes('');
    setShowRiderModal(true);
  };

  const openEditRiderModal = (rider: WaterRider) => {
    setEditingRider(rider);
    setRiderName(rider.name);
    setRiderPhone(rider.phone);
    setRiderVehicleType(rider.vehicleType);
    setRiderVehicleName(rider.vehicleName || '');
    setRiderPlate(rider.plateNumber || '');
    setRiderStatus(rider.status);
    setRiderNotes(rider.notes || '');
    setShowRiderModal(true);
  };

  const handleSaveRider = (e: React.FormEvent) => {
    e.preventDefault();
    if (!riderName.trim() || !riderPhone.trim()) {
      alert("Please provide both Rider Name and Contact Phone Number.");
      return;
    }

    const currentRiders = settings.riders || [];
    if (editingRider) {
      // Update existing rider
      const updated = currentRiders.map(r => r.id === editingRider.id ? {
        ...r,
        name: riderName.trim(),
        phone: riderPhone.trim(),
        vehicleType: riderVehicleType,
        vehicleName: riderVehicleName.trim() || (
          riderVehicleType === 'motorcycle_sidecar' ? 'Motorcycle w/ Sidecar' :
          riderVehicleType === 'tricycle' ? 'Delivery Tricycle' :
          riderVehicleType === 'ebike' ? 'Electric Cargo Bike' :
          riderVehicleType === 'multicab' ? 'Multicab / Pickup' :
          riderVehicleType === 'bicycle' ? 'Bicycle w/ Cart' : 'Custom Vehicle'
        ),
        plateNumber: riderPlate.trim(),
        status: riderStatus,
        notes: riderNotes.trim()
      } : r);
      setSettings(prev => ({ ...prev, riders: updated }));
    } else {
      // Create new rider
      const newRider: WaterRider = {
        id: `rider_${Date.now()}`,
        storeId,
        name: riderName.trim(),
        phone: riderPhone.trim(),
        vehicleType: riderVehicleType,
        vehicleName: riderVehicleName.trim() || (
          riderVehicleType === 'motorcycle_sidecar' ? 'Motorcycle w/ Sidecar' :
          riderVehicleType === 'tricycle' ? 'Delivery Tricycle' :
          riderVehicleType === 'ebike' ? 'Electric Cargo Bike' :
          riderVehicleType === 'multicab' ? 'Multicab / Pickup' :
          riderVehicleType === 'bicycle' ? 'Bicycle w/ Cart' : 'Custom Vehicle'
        ),
        plateNumber: riderPlate.trim(),
        status: riderStatus,
        activeDeliveriesCount: 0,
        totalDeliveriesCompleted: 0,
        notes: riderNotes.trim(),
        createdAt: Date.now()
      };
      setSettings(prev => ({ ...prev, riders: [...currentRiders, newRider] }));
    }

    setShowRiderModal(false);
  };

  const handleDeleteRider = (riderId: string) => {
    if (window.confirm("Are you sure you want to remove this delivery rider?")) {
      const currentRiders = settings.riders || [];
      setSettings(prev => ({
        ...prev,
        riders: currentRiders.filter(r => r.id !== riderId)
      }));
    }
  };

  const toggleRiderStatus = (riderId: string) => {
    const currentRiders = settings.riders || [];
    const updated = currentRiders.map(r => {
      if (r.id === riderId) {
        const nextStatus: WaterRider['status'] = 
          r.status === 'available' ? 'on_delivery' : 
          r.status === 'on_delivery' ? 'off_duty' : 'available';
        return { ...r, status: nextStatus };
      }
      return r;
    });
    setSettings(prev => ({ ...prev, riders: updated }));
  };

  const filteredRiders = (settings.riders || []).filter(r => 
    r.name.toLowerCase().includes(riderSearch.toLowerCase()) ||
    r.phone.includes(riderSearch) ||
    (r.vehicleName && r.vehicleName.toLowerCase().includes(riderSearch.toLowerCase())) ||
    (r.plateNumber && r.plateNumber.toLowerCase().includes(riderSearch.toLowerCase()))
  );

  return (
    <div className="space-y-6 pb-24 h-full overflow-y-auto custom-scrollbar">
      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white dark:bg-gray-800 p-6 rounded-3xl border border-gray-200/80 dark:border-gray-700 shadow-sm">
        <div>
          <div className="flex items-center gap-2 text-blue-600 dark:text-blue-400 font-bold text-xs uppercase tracking-wider mb-1">
            <SlidersHorizontal size={14} /> Station Owner Management Suite
          </div>
          <h1 className="text-2xl font-black text-gray-900 dark:text-white flex items-center gap-2">
            <Droplets className="text-blue-600" /> Water Station Hub, Hotlines & Riders
          </h1>
          <p className="text-gray-500 text-xs sm:text-sm mt-1">
            Set station hotline number, configure unlimited delivery riders for cashier dispatch, and customize container formats.
          </p>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={handleResetDefaults}
            className="px-3.5 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 hover:bg-gray-100 dark:hover:bg-gray-700 text-gray-700 dark:text-gray-300 text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer"
          >
            <RotateCcw size={14} /> Reset Defaults
          </button>

          <button
            type="button"
            onClick={handleSave}
            disabled={isSaving}
            className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-black shadow-md shadow-blue-500/20 transition-all flex items-center gap-2 active:scale-95 cursor-pointer"
          >
            {saveSuccess ? (
              <>
                <CheckCircle2 size={16} className="text-emerald-300 animate-bounce" /> Saved Successfully!
              </>
            ) : isSaving ? (
              <>
                <RefreshCw size={14} className="animate-spin" /> Saving...
              </>
            ) : (
              <>
                <Save size={14} /> Save Changes
              </>
            )}
          </button>
        </div>
      </div>

      {/* Tabs Navigation */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1 custom-scrollbar">
        {[
          { id: 'station', label: 'Station Hub & Hotline', icon: MapPin },
          { id: 'staff', label: 'Station Operators & Staff', icon: Users },
          { id: 'riders', label: 'Delivery Riders', icon: Truck, count: (settings.riders || []).length },
          { id: 'containers', label: 'Container Formats', icon: Package, count: settings.containers.length },
          { id: 'services', label: 'Service Options', icon: RefreshCw, count: settings.serviceOptions.length },
          { id: 'quantity', label: 'Gallon Rates & Rules', icon: SlidersHorizontal, count: `₱${settings.quantityRules.baseRefillPrice}` },
          { id: 'addons', label: 'Add-ons & Accessories', icon: Sparkles, count: settings.addons.length },
          { id: 'preview', label: 'Customer Live Preview', icon: Eye }
        ].map(tab => {
          const IconComp = tab.icon;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              className={`px-4 py-2.5 rounded-2xl text-xs font-bold whitespace-nowrap transition-all flex items-center gap-2 border cursor-pointer ${
                activeTab === tab.id
                  ? 'bg-blue-600 border-blue-600 text-white shadow-sm'
                  : 'bg-white dark:bg-gray-800 border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-300 hover:border-gray-300'
              }`}
            >
              <IconComp size={15} />
              <span>{tab.label}</span>
              {tab.count !== undefined && (
                <span className={`px-2 py-0.5 rounded-full text-[10px] font-black ${
                  activeTab === tab.id ? 'bg-white/20 text-white' : 'bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300'
                }`}>
                  {tab.count}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* TAB 1: STATION HUB & HOTLINE NUMBERS */}
      {activeTab === 'station' && (
        <div className="grid md:grid-cols-2 gap-6">
          <div className="bg-white dark:bg-gray-800 p-6 rounded-3xl border border-gray-200/80 dark:border-gray-700 space-y-4 shadow-sm text-xs">
            <div className="flex items-center justify-between pb-2 border-b border-gray-100 dark:border-gray-700">
              <h2 className="text-base font-extrabold text-gray-900 dark:text-white flex items-center gap-2">
                <Phone className="text-blue-600" size={18} /> Station Hotline & Contact Information
              </h2>
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400">
                Customer Facing
              </span>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block font-bold text-gray-700 dark:text-gray-300 mb-1">
                  Water Station Brand / Display Name
                </label>
                <input
                  type="text"
                  value={settings.stationName}
                  onChange={e => setSettings(prev => ({ ...prev, stationName: e.target.value }))}
                  placeholder="e.g. TindaHub PureFlow Refilling Station"
                  className="w-full p-2.5 bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-xl font-bold text-sm outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              {/* Primary Call Station Number */}
              <div className="p-4 rounded-2xl bg-blue-50/70 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-900/40 space-y-2">
                <div className="flex items-center gap-1.5 text-xs font-black text-blue-900 dark:text-blue-200 uppercase">
                  <Phone size={14} className="text-blue-600" /> Primary Call Station Number (Hotline)
                </div>
                <p className="text-[11px] text-gray-600 dark:text-gray-400">
                  This phone number is dialed when customers click the <b>"Call Station"</b> button in their live tracker.
                </p>
                <input
                  type="text"
                  value={settings.contactPhone}
                  onChange={e => setSettings(prev => ({ ...prev, contactPhone: e.target.value }))}
                  placeholder="e.g. 0917-888-9283 or (02) 8888-1234"
                  className="w-full p-2.5 bg-white dark:bg-gray-900 border border-blue-300 dark:border-blue-800 rounded-xl font-mono font-bold text-sm outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              {/* Emergency / Alternative Hotline */}
              <div>
                <label className="block font-bold text-gray-700 dark:text-gray-300 mb-1">
                  Secondary / Emergency Backup Contact
                </label>
                <input
                  type="text"
                  value={settings.emergencyPhone || ''}
                  onChange={e => setSettings(prev => ({ ...prev, emergencyPhone: e.target.value }))}
                  placeholder="e.g. 0918-294-8119"
                  className="w-full p-2.5 bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-xl font-mono font-semibold"
                />
              </div>

              <div>
                <label className="block font-bold text-gray-700 dark:text-gray-300 mb-1">
                  Physical Station Address & Landmark
                </label>
                <textarea
                  rows={2}
                  value={settings.address}
                  onChange={e => setSettings(prev => ({ ...prev, address: e.target.value }))}
                  placeholder="e.g. Brgy. Poblacion, Near Barangay Hall, Manila"
                  className="w-full p-2.5 bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-xl text-xs"
                />
              </div>
            </div>
          </div>

          <div className="bg-white dark:bg-gray-800 p-6 rounded-3xl border border-gray-200/80 dark:border-gray-700 space-y-4 shadow-sm text-xs">
            <h2 className="text-base font-extrabold text-gray-900 dark:text-white flex items-center gap-2">
              <Clock className="text-blue-600" size={18} /> Delivery Windows & Daily Dispatch Slots
            </h2>
            <p className="text-gray-500">
              Customers can pick from these time windows when submitting their refill requests.
            </p>

            <div className="space-y-2">
              {settings.timeSlots.map((slot, idx) => (
                <div key={idx} className="flex items-center gap-2">
                  <input
                    type="text"
                    value={slot}
                    onChange={e => {
                      const updated = [...settings.timeSlots];
                      updated[idx] = e.target.value;
                      setSettings(prev => ({ ...prev, timeSlots: updated }));
                    }}
                    className="flex-1 p-2.5 bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-xl font-bold"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (settings.timeSlots.length <= 1) return;
                      setSettings(prev => ({
                        ...prev,
                        timeSlots: prev.timeSlots.filter((_, i) => i !== idx)
                      }));
                    }}
                    className="p-2.5 rounded-xl bg-red-50 text-red-500 hover:bg-red-100 cursor-pointer"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              ))}

              <button
                type="button"
                onClick={() => setSettings(prev => ({ ...prev, timeSlots: [...prev.timeSlots, 'Custom Slot (e.g. 6:00 PM - 8:00 PM)'] }))}
                className="w-full py-2.5 bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 rounded-xl font-bold text-xs text-gray-700 dark:text-gray-300 flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Plus size={14} /> Add Delivery Time Window
              </button>
            </div>
          </div>
        </div>
      )}

      {/* TAB: WATER STATION OPERATORS & STAFF */}
      {activeTab === 'staff' && (
        <div className="space-y-6">
          <ModuleStaffSection
            storeId={storeId}
            moduleKey="water"
            moduleName="Water Refilling Station"
            moduleRoleLabel="Water Operator"
            title="Assigned Water Station Operators & Technicians"
            description="Create dedicated water operator accounts with full address, phone number, and restrict their login access solely to the Water Refilling Station module."
          />
        </div>
      )}

      {/* TAB 2: DELIVERY RIDERS MANAGEMENT (Store Owner can add unlimited riders) */}
      {activeTab === 'riders' && (
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-base font-extrabold text-gray-900 dark:text-white flex items-center gap-2">
                <Truck className="text-blue-600" size={20} /> Station Delivery Riders Roster
              </h2>
              <p className="text-xs text-gray-500 mt-0.5">
                Create as many riders as you want. Cashiers and water operators can assign any of these riders when dispatching deliveries.
              </p>
            </div>

            <div className="flex items-center gap-2">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={14} />
                <input
                  type="text"
                  value={riderSearch}
                  onChange={e => setRiderSearch(e.target.value)}
                  placeholder="Search rider or phone..."
                  className="pl-8 pr-3 py-2 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl text-xs outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <button
                type="button"
                onClick={openNewRiderModal}
                className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-black shadow-md flex items-center gap-1.5 transition-all active:scale-95 cursor-pointer shrink-0"
              >
                <Plus size={15} /> Add Delivery Rider
              </button>
            </div>
          </div>

          {/* Riders List Grid */}
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredRiders.length > 0 ? (
              filteredRiders.map((rider) => {
                const isAvailable = rider.status === 'available';
                const isOnDelivery = rider.status === 'on_delivery';

                return (
                  <div
                    key={rider.id}
                    className="p-5 rounded-3xl bg-white dark:bg-gray-800 border border-gray-200/80 dark:border-gray-700 shadow-sm space-y-3 relative flex flex-col justify-between"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-2.5">
                          <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-blue-600 to-indigo-700 text-white flex items-center justify-center font-black text-sm shadow-sm">
                            {rider.name ? rider.name[0] : 'R'}
                          </div>
                          <div>
                            <h3 className="font-extrabold text-sm text-gray-900 dark:text-white leading-tight">
                              {rider.name}
                            </h3>
                            <span className="text-[11px] font-mono text-gray-500 flex items-center gap-1 mt-0.5">
                              <Phone size={11} className="text-blue-500" /> {rider.phone}
                            </span>
                          </div>
                        </div>

                        {/* Status Toggle Pill */}
                        <button
                          type="button"
                          onClick={() => toggleRiderStatus(rider.id)}
                          title="Click to toggle status"
                          className={`text-[10px] font-black px-2.5 py-1 rounded-full uppercase tracking-wider transition-all cursor-pointer ${
                            isAvailable
                              ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300'
                              : isOnDelivery
                              ? 'bg-blue-100 text-blue-800 dark:bg-blue-950/50 dark:text-blue-300 animate-pulse'
                              : 'bg-gray-100 text-gray-600 dark:bg-gray-700 dark:text-gray-400'
                          }`}
                        >
                          {rider.status.replace('_', ' ')}
                        </button>
                      </div>

                      {/* Vehicle & Plate Info */}
                      <div className="mt-3 p-3 rounded-2xl bg-gray-50 dark:bg-gray-900/60 border border-gray-100 dark:border-gray-700/60 text-xs space-y-1">
                        <div className="flex justify-between items-center text-gray-700 dark:text-gray-300">
                          <span className="text-gray-500 font-medium flex items-center gap-1">
                            <Truck size={12} className="text-blue-500" /> Vehicle:
                          </span>
                          <span className="font-bold">{rider.vehicleName || 'Sidecar / Tricycle'}</span>
                        </div>
                        {rider.plateNumber && (
                          <div className="flex justify-between items-center text-gray-700 dark:text-gray-300">
                            <span className="text-gray-500 font-medium">Plate / ID:</span>
                            <span className="font-mono font-bold bg-white dark:bg-gray-800 px-1.5 py-0.5 rounded border border-gray-200 dark:border-gray-700 text-[11px]">
                              {rider.plateNumber}
                            </span>
                          </div>
                        )}
                        {rider.notes && (
                          <div className="pt-1 text-[11px] text-gray-500 italic border-t border-gray-200/50 dark:border-gray-700/50">
                            {rider.notes}
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Rider Card Footer Actions */}
                    <div className="flex items-center justify-between pt-2 border-t border-gray-100 dark:border-gray-700/80 text-xs">
                      <a
                        href={`tel:${rider.phone}`}
                        className="inline-flex items-center gap-1 font-bold text-blue-600 dark:text-blue-400 hover:underline"
                      >
                        <Phone size={12} /> Dial ({rider.phone})
                      </a>

                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => openEditRiderModal(rider)}
                          className="p-1.5 rounded-lg bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 text-gray-700 dark:text-gray-200 transition-colors cursor-pointer"
                          title="Edit Rider"
                        >
                          <Edit3 size={14} />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteRider(rider.id)}
                          className="p-1.5 rounded-lg bg-red-50 dark:bg-red-950/40 hover:bg-red-100 text-red-600 dark:text-red-400 transition-colors cursor-pointer"
                          title="Remove Rider"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })
            ) : (
              <div className="col-span-full py-12 text-center text-gray-400 bg-gray-50 dark:bg-gray-900/40 rounded-3xl border border-dashed border-gray-200 dark:border-gray-700">
                <Truck size={40} className="mx-auto mb-2 opacity-40 text-blue-500" />
                <p className="font-bold text-sm text-gray-700 dark:text-gray-300">No delivery riders registered</p>
                <p className="text-xs text-gray-500 mt-1">Click "Add Delivery Rider" above to register your delivery fleet.</p>
              </div>
            )}
          </div>

          {/* ADD / EDIT RIDER MODAL */}
          {showRiderModal && (
            <Modal
              isOpen={showRiderModal}
              onClose={() => setShowRiderModal(false)}
              maxWidth="max-w-lg"
              title={
                <div className="flex items-center gap-2">
                  <Truck size={20} className="text-blue-600 dark:text-blue-400" />
                  <span>{editingRider ? 'Edit Delivery Rider' : 'Register New Delivery Rider'}</span>
                </div>
              }
              subtitle="Configure fleet delivery rider details and assigned transport"
            >
              <form onSubmit={handleSaveRider} className="space-y-4 text-xs">
                <div>
                  <label className="block font-bold text-gray-700 dark:text-gray-300 mb-1">
                    Rider Full Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={riderName}
                    onChange={e => setRiderName(e.target.value)}
                    placeholder="e.g. Kuya Jun Reyes"
                    className="w-full p-2.5 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl font-bold text-sm outline-none focus:ring-2 focus:ring-blue-500 text-gray-900 dark:text-white"
                  />
                </div>

                <div>
                  <label className="block font-bold text-gray-700 dark:text-gray-300 mb-1">
                    Rider Contact / Mobile Phone Number *
                  </label>
                  <input
                    type="text"
                    required
                    value={riderPhone}
                    onChange={e => setRiderPhone(e.target.value)}
                    placeholder="e.g. 0918-294-8119"
                    className="w-full p-2.5 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl font-mono font-bold text-sm outline-none focus:ring-2 focus:ring-blue-500 text-gray-900 dark:text-white"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block font-bold text-gray-700 dark:text-gray-300 mb-1">
                      Vehicle Format
                    </label>
                    <select
                      value={riderVehicleType}
                      onChange={e => {
                        const vt = e.target.value as any;
                        setRiderVehicleType(vt);
                        if (!riderVehicleName) {
                          setRiderVehicleName(
                            vt === 'motorcycle_sidecar' ? 'Motorcycle with Sidecar' :
                            vt === 'tricycle' ? 'Commercial Tricycle' :
                            vt === 'ebike' ? 'Electric Cargo Bike' :
                            vt === 'multicab' ? 'Multicab / Pickup' :
                            vt === 'bicycle' ? 'Bicycle w/ Cart' : 'Custom Vehicle'
                          );
                        }
                      }}
                      className="w-full p-2.5 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl font-semibold text-gray-900 dark:text-white"
                    >
                      <option value="motorcycle_sidecar">Motorcycle w/ Sidecar</option>
                      <option value="tricycle">Commercial Tricycle</option>
                      <option value="ebike">E-Bike / Cargo Bike</option>
                      <option value="multicab">Multicab / Truck</option>
                      <option value="bicycle">Bicycle with Cart</option>
                      <option value="custom">Custom Transport</option>
                    </select>
                  </div>

                  <div>
                    <label className="block font-bold text-gray-700 dark:text-gray-300 mb-1">
                      Plate / Vehicle ID #
                    </label>
                    <input
                      type="text"
                      value={riderPlate}
                      onChange={e => setRiderPlate(e.target.value)}
                      placeholder="e.g. NCK-8492"
                      className="w-full p-2.5 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl font-mono font-semibold text-gray-900 dark:text-white"
                    />
                  </div>
                </div>

                <div>
                  <label className="block font-bold text-gray-700 dark:text-gray-300 mb-1">
                    Vehicle Label / Model Description
                  </label>
                  <input
                    type="text"
                    value={riderVehicleName}
                    onChange={e => setRiderVehicleName(e.target.value)}
                    placeholder="e.g. Red Yamaha w/ 8-Gallon Stainless Carrier"
                    className="w-full p-2.5 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl text-gray-900 dark:text-white"
                  />
                </div>

                <div>
                  <label className="block font-bold text-gray-700 dark:text-gray-300 mb-1">
                    Initial Duty Status
                  </label>
                  <div className="grid grid-cols-3 gap-2">
                    {[
                      { id: 'available', label: 'Available' },
                      { id: 'on_delivery', label: 'On Delivery' },
                      { id: 'off_duty', label: 'Off Duty' },
                    ].map(st => (
                      <button
                        key={st.id}
                        type="button"
                        onClick={() => setRiderStatus(st.id as any)}
                        className={`p-2 rounded-xl text-center font-bold border transition-all cursor-pointer ${
                          riderStatus === st.id
                            ? 'bg-blue-600 border-blue-600 text-white shadow-xs'
                            : 'bg-gray-50 dark:bg-gray-800 border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-400'
                        }`}
                      >
                        {st.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block font-bold text-gray-700 dark:text-gray-300 mb-1">
                    Assigned Area / Notes
                  </label>
                  <textarea
                    rows={2}
                    value={riderNotes}
                    onChange={e => setRiderNotes(e.target.value)}
                    placeholder="e.g. Primary for Barangay San Antonio, high-rise condominiums, or heavy routes"
                    className="w-full p-2.5 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl text-gray-900 dark:text-white"
                  />
                </div>

                <div className="pt-3 border-t border-gray-100 dark:border-gray-800 flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setShowRiderModal(false)}
                    className="px-4 py-2.5 rounded-xl bg-gray-100 dark:bg-gray-800 hover:bg-gray-200 text-gray-700 dark:text-gray-300 font-bold cursor-pointer transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold shadow-md cursor-pointer flex items-center gap-1.5 transition-colors"
                  >
                    <Check size={14} /> {editingRider ? 'Save Rider Changes' : 'Register Rider'}
                  </button>
                </div>
              </form>
            </Modal>
          )}
        </div>
      )}

      {/* TAB 3: CONTAINER FORMATS */}
      {activeTab === 'containers' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-extrabold text-gray-900 dark:text-white flex items-center gap-2">
                <Package className="text-blue-600" size={18} /> Water Container Formats
              </h2>
              <p className="text-xs text-gray-500">Enable, disable, and adjust container formats and purchase pricing.</p>
            </div>
            <button
              onClick={addContainer}
              className="px-3.5 py-2 bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400 hover:bg-blue-100 rounded-xl text-xs font-bold flex items-center gap-1.5 border border-blue-200 dark:border-blue-800 transition-colors cursor-pointer"
            >
              <Plus size={14} /> Add Container Format
            </button>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
            {settings.containers.map(container => {
              const isEditing = editingContainerId === container.id;
              return (
                <div
                  key={container.id}
                  className={`p-5 rounded-3xl bg-white dark:bg-gray-800 border transition-all space-y-3 ${
                    container.enabled 
                      ? 'border-gray-200 dark:border-gray-700 shadow-sm' 
                      : 'border-dashed border-gray-300 dark:border-gray-700 opacity-60 bg-gray-50/50 dark:bg-gray-900/30'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-2xl bg-blue-50 dark:bg-blue-950/50 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0">
                        {container.iconType === 'slim' ? <Droplets size={22} /> : container.iconType === 'round' ? <Layers size={22} /> : <Package size={22} />}
                      </div>
                      <div>
                        <span className="text-[10px] font-black uppercase text-blue-600 dark:text-blue-400 tracking-wider">
                          {container.capacity}
                        </span>
                        <h3 className="font-extrabold text-sm text-gray-900 dark:text-white leading-tight">{container.name}</h3>
                      </div>
                    </div>

                    <label className="relative inline-flex items-center cursor-pointer">
                      <input
                        type="checkbox"
                        checked={container.enabled}
                        onChange={e => updateContainer(container.id, { enabled: e.target.checked })}
                        className="sr-only peer"
                      />
                      <div className="w-9 h-5 bg-gray-200 peer-focus:outline-none rounded-full peer dark:bg-gray-700 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-blue-600"></div>
                    </label>
                  </div>

                  {isEditing ? (
                    <div className="space-y-3 pt-2 border-t border-gray-100 dark:border-gray-700 text-xs">
                      <div>
                        <label className="block text-[10px] font-bold text-gray-500 uppercase mb-1">Container Name</label>
                        <input
                          type="text"
                          value={container.name}
                          onChange={e => updateContainer(container.id, { name: e.target.value })}
                          className="w-full p-2 bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-xl font-semibold"
                        />
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <label className="block text-[10px] font-bold text-gray-500 uppercase mb-1">New Container Price (₱)</label>
                          <input
                            type="number"
                            value={container.newContainerPrice}
                            onChange={e => updateContainer(container.id, { newContainerPrice: Number(e.target.value) || 0 })}
                            className="w-full p-2 bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-xl font-semibold"
                          />
                        </div>
                        <div>
                          <label className="block text-[10px] font-bold text-gray-500 uppercase mb-1">Capacity</label>
                          <input
                            type="text"
                            value={container.capacity}
                            onChange={e => updateContainer(container.id, { capacity: e.target.value })}
                            className="w-full p-2 bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-xl font-semibold"
                          />
                        </div>
                      </div>
                      <div>
                        <label className="block text-[10px] font-bold text-gray-500 uppercase mb-1">Description</label>
                        <textarea
                          rows={2}
                          value={container.description}
                          onChange={e => updateContainer(container.id, { description: e.target.value })}
                          className="w-full p-2 bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-xl text-xs"
                        />
                      </div>
                      <div className="flex justify-between items-center pt-2">
                        <button
                          type="button"
                          onClick={() => deleteContainer(container.id)}
                          className="text-red-500 hover:text-red-700 text-xs font-bold flex items-center gap-1 cursor-pointer"
                        >
                          <Trash2 size={13} /> Delete
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingContainerId(null)}
                          className="px-3 py-1.5 bg-blue-600 text-white rounded-lg font-bold text-xs cursor-pointer"
                        >
                          Done
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-2 text-xs">
                      <p className="text-gray-500 dark:text-gray-400 text-xs line-clamp-2">{container.description}</p>
                      <div className="flex items-center justify-between pt-2 border-t border-gray-100 dark:border-gray-700/80">
                        <div>
                          <span className="text-[10px] text-gray-400 block">New Bottle Price</span>
                          <span className="font-extrabold text-blue-600 dark:text-blue-400 text-sm">₱{container.newContainerPrice}.00</span>
                        </div>
                        <button
                          type="button"
                          onClick={() => setEditingContainerId(container.id)}
                          className="p-2 rounded-xl bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 text-gray-700 dark:text-gray-300 transition-colors cursor-pointer"
                        >
                          <Edit3 size={14} />
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 4: SERVICE OPTIONS */}
      {activeTab === 'services' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-extrabold text-gray-900 dark:text-white flex items-center gap-2">
                <RefreshCw className="text-blue-600" size={18} /> Service Packages & Options
              </h2>
              <p className="text-xs text-gray-500">Refill / Swap Bottle, Buy Brand New, Container Deposit, or Hardware Only.</p>
            </div>
            <button
              onClick={addService}
              className="px-3.5 py-2 bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400 hover:bg-blue-100 rounded-xl text-xs font-bold flex items-center gap-1.5 border border-blue-200 dark:border-blue-800 transition-colors cursor-pointer"
            >
              <Plus size={14} /> Add Service Option
            </button>
          </div>

          <div className="grid md:grid-cols-2 gap-4">
            {settings.serviceOptions.map(service => {
              const isEditing = editingServiceId === service.id;
              return (
                <div
                  key={service.id}
                  className={`p-5 rounded-3xl bg-white dark:bg-gray-800 border transition-all space-y-3 ${
                    service.enabled 
                      ? 'border-gray-200 dark:border-gray-700 shadow-sm' 
                      : 'border-dashed border-gray-300 dark:border-gray-700 opacity-60 bg-gray-50/50 dark:bg-gray-900/30'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="font-extrabold text-sm text-gray-900 dark:text-white">{service.name}</h3>
                        {service.badge && (
                          <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded-full bg-blue-100 dark:bg-blue-900/60 text-blue-700 dark:text-blue-300">
                            {service.badge}
                          </span>
                        )}
                      </div>
                      <span className="text-[11px] font-bold text-blue-600 dark:text-blue-400 block mt-0.5 capitalize">
                        Model: {service.priceType.replace(/_/g, ' ')}
                      </span>
                    </div>

                    <label className="relative inline-flex items-center cursor-pointer">
                      <input
                        type="checkbox"
                        checked={service.enabled}
                        onChange={e => updateService(service.id, { enabled: e.target.checked })}
                        className="sr-only peer"
                      />
                      <div className="w-9 h-5 bg-gray-200 peer-focus:outline-none rounded-full peer dark:bg-gray-700 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-blue-600"></div>
                    </label>
                  </div>

                  {isEditing ? (
                    <div className="space-y-3 pt-2 border-t border-gray-100 dark:border-gray-700 text-xs">
                      <div>
                        <label className="block text-[10px] font-bold text-gray-500 uppercase mb-1">Service Name</label>
                        <input
                          type="text"
                          value={service.name}
                          onChange={e => updateService(service.id, { name: e.target.value })}
                          className="w-full p-2 bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-xl font-semibold"
                        />
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <label className="block text-[10px] font-bold text-gray-500 uppercase mb-1">Price Calculation Type</label>
                          <select
                            value={service.priceType}
                            onChange={e => updateService(service.id, { priceType: e.target.value as any })}
                            className="w-full p-2 bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-xl font-semibold text-xs"
                          >
                            <option value="base_refill">Base Refill Rate (₱35/gal)</option>
                            <option value="container_plus_water">New Bottle Price + Water</option>
                            <option value="deposit">Deposit Fee + Water Refill</option>
                            <option value="fixed_price">Fixed Flat Price</option>
                          </select>
                        </div>
                        <div>
                          <label className="block text-[10px] font-bold text-gray-500 uppercase mb-1">Fixed/Deposit Amount (₱)</label>
                          <input
                            type="number"
                            value={service.fixedPrice || 0}
                            onChange={e => updateService(service.id, { fixedPrice: Number(e.target.value) || 0 })}
                            className="w-full p-2 bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-xl font-semibold"
                          />
                        </div>
                      </div>
                      <div>
                        <label className="block text-[10px] font-bold text-gray-500 uppercase mb-1">Badge Tag</label>
                        <input
                          type="text"
                          value={service.badge || ''}
                          onChange={e => updateService(service.id, { badge: e.target.value })}
                          placeholder="e.g. Most Popular"
                          className="w-full p-2 bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-xl font-semibold"
                        />
                      </div>
                      <div className="flex justify-between items-center pt-2">
                        <button
                          type="button"
                          onClick={() => deleteService(service.id)}
                          className="text-red-500 hover:text-red-700 text-xs font-bold flex items-center gap-1 cursor-pointer"
                        >
                          <Trash2 size={13} /> Delete
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingServiceId(null)}
                          className="px-3 py-1.5 bg-blue-600 text-white rounded-lg font-bold text-xs cursor-pointer"
                        >
                          Done
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-2 text-xs">
                      <p className="text-gray-500 dark:text-gray-400 text-xs line-clamp-2">{service.description}</p>
                      <div className="flex items-center justify-between pt-2 border-t border-gray-100 dark:border-gray-700/80">
                        <span className="text-xs font-bold text-gray-700 dark:text-gray-300">
                          {service.priceType === 'base_refill' ? 'Standard ₱35 / Gal' :
                           service.priceType === 'deposit' ? `₱${service.fixedPrice || 150} Deposit + Refill` :
                           service.priceType === 'fixed_price' ? `₱${service.fixedPrice || 0} Fixed` : 'Bottle + Water'}
                        </span>
                        <button
                          type="button"
                          onClick={() => setEditingServiceId(service.id)}
                          className="p-2 rounded-xl bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 text-gray-700 dark:text-gray-300 transition-colors cursor-pointer"
                        >
                          <Edit3 size={14} />
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 5: GALLON RATES & RULES */}
      {activeTab === 'quantity' && (
        <div className="grid md:grid-cols-2 gap-6">
          <div className="bg-white dark:bg-gray-800 p-6 rounded-3xl border border-gray-200/80 dark:border-gray-700 space-y-4 shadow-sm">
            <h2 className="text-base font-extrabold text-gray-900 dark:text-white flex items-center gap-2">
              <DollarSign className="text-blue-600" size={18} /> Base Refill Price & Gallon Limits
            </h2>

            <div className="space-y-4 text-xs">
              <div>
                <label className="block font-bold text-gray-700 dark:text-gray-300 mb-1">
                  Base Refill Price per 5-Gallon (₱)
                </label>
                <div className="flex items-center gap-2">
                  <span className="text-xl font-black text-blue-600 dark:text-blue-400">₱</span>
                  <input
                    type="number"
                    value={settings.quantityRules.baseRefillPrice}
                    onChange={e => setSettings(prev => ({
                      ...prev,
                      quantityRules: { ...prev.quantityRules, baseRefillPrice: Number(e.target.value) || 35 }
                    }))}
                    className="w-full p-2.5 bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-xl font-extrabold text-base"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-gray-700 dark:text-gray-300 mb-1">Minimum Order Qty</label>
                  <input
                    type="number"
                    min={1}
                    value={settings.quantityRules.minQuantity}
                    onChange={e => setSettings(prev => ({
                      ...prev,
                      quantityRules: { ...prev.quantityRules, minQuantity: Number(e.target.value) || 1 }
                    }))}
                    className="w-full p-2.5 bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-xl font-bold"
                  />
                </div>
                <div>
                  <label className="block font-bold text-gray-700 dark:text-gray-300 mb-1">Maximum Order Qty</label>
                  <input
                    type="number"
                    value={settings.quantityRules.maxQuantity}
                    onChange={e => setSettings(prev => ({
                      ...prev,
                      quantityRules: { ...prev.quantityRules, maxQuantity: Number(e.target.value) || 50 }
                    }))}
                    className="w-full p-2.5 bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-xl font-bold"
                  />
                </div>
              </div>
            </div>
          </div>

          <div className="bg-white dark:bg-gray-800 p-6 rounded-3xl border border-gray-200/80 dark:border-gray-700 space-y-4 shadow-sm">
            <h2 className="text-base font-extrabold text-gray-900 dark:text-white flex items-center gap-2">
              <Tag className="text-blue-600" size={18} /> Delivery Fee & Quick Increment Chips
            </h2>

            <div className="space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-gray-700 dark:text-gray-300 mb-1">Standard Delivery Fee (₱)</label>
                  <input
                    type="number"
                    value={settings.quantityRules.deliveryFee}
                    onChange={e => setSettings(prev => ({
                      ...prev,
                      quantityRules: { ...prev.quantityRules, deliveryFee: Number(e.target.value) || 0 }
                    }))}
                    className="w-full p-2.5 bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-xl font-bold"
                  />
                </div>
                <div>
                  <label className="block font-bold text-gray-700 dark:text-gray-300 mb-1">Free Delivery Min Gallons</label>
                  <input
                    type="number"
                    value={settings.quantityRules.freeDeliveryMinGallons}
                    onChange={e => setSettings(prev => ({
                      ...prev,
                      quantityRules: { ...prev.quantityRules, freeDeliveryMinGallons: Number(e.target.value) || 0 }
                    }))}
                    className="w-full p-2.5 bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-xl font-bold"
                  />
                </div>
              </div>

              {/* Quick Preset Buttons Editor */}
              <div className="pt-3 border-t border-gray-100 dark:border-gray-700">
                <label className="block font-bold text-gray-700 dark:text-gray-300 mb-2">
                  Customer Quick-Select Gallon Pills
                </label>
                <div className="flex flex-wrap items-center gap-2 mb-3">
                  {settings.quantityRules.quickPresets.map(preset => (
                    <span
                      key={preset}
                      className="px-3 py-1.5 rounded-xl bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400 font-black text-xs flex items-center gap-1.5 border border-blue-200 dark:border-blue-900"
                    >
                      {preset} gal
                      <button
                        type="button"
                        onClick={() => removeQuickPreset(preset)}
                        className="hover:text-red-500 transition-colors cursor-pointer"
                      >
                        ×
                      </button>
                    </span>
                  ))}
                </div>

                <div className="flex items-center gap-2">
                  {[1, 2, 3, 4, 5, 8, 10, 12, 15, 20].map(n => {
                    const exists = settings.quantityRules.quickPresets.includes(n);
                    return (
                      <button
                        key={n}
                        type="button"
                        disabled={exists}
                        onClick={() => addQuickPreset(n)}
                        className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                          exists 
                            ? 'bg-gray-100 dark:bg-gray-800 text-gray-400 cursor-not-allowed' 
                            : 'bg-blue-600 text-white hover:bg-blue-700 active:scale-95'
                        }`}
                      >
                        +{n}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 6: ADD-ONS & ACCESSORIES */}
      {activeTab === 'addons' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-extrabold text-gray-900 dark:text-white flex items-center gap-2">
                <Sparkles className="text-blue-600" size={18} /> Station Accessories & Add-ons
              </h2>
              <p className="text-xs text-gray-500">Configure heat-shrink seals, dispenser pumps, tabletop stands, and mineral drops.</p>
            </div>
            <button
              onClick={addAddon}
              className="px-3.5 py-2 bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400 hover:bg-blue-100 rounded-xl text-xs font-bold flex items-center gap-1.5 border border-blue-200 dark:border-blue-800 transition-colors cursor-pointer"
            >
              <Plus size={14} /> Add Station Add-on
            </button>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
            {settings.addons.map(addon => {
              const isEditing = editingAddonId === addon.id;
              return (
                <div
                  key={addon.id}
                  className={`p-5 rounded-3xl bg-white dark:bg-gray-800 border transition-all space-y-3 ${
                    addon.enabled 
                      ? 'border-gray-200 dark:border-gray-700 shadow-sm' 
                      : 'border-dashed border-gray-300 dark:border-gray-700 opacity-60 bg-gray-50/50 dark:bg-gray-900/30'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="text-[10px] font-black uppercase text-blue-600 dark:text-blue-400 tracking-wider">
                        {addon.category || 'Accessory'}
                      </span>
                      <h3 className="font-extrabold text-sm text-gray-900 dark:text-white">{addon.name}</h3>
                    </div>

                    <label className="relative inline-flex items-center cursor-pointer">
                      <input
                        type="checkbox"
                        checked={addon.enabled}
                        onChange={e => updateAddon(addon.id, { enabled: e.target.checked })}
                        className="sr-only peer"
                      />
                      <div className="w-9 h-5 bg-gray-200 peer-focus:outline-none rounded-full peer dark:bg-gray-700 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-blue-600"></div>
                    </label>
                  </div>

                  {isEditing ? (
                    <div className="space-y-3 pt-2 border-t border-gray-100 dark:border-gray-700 text-xs">
                      <div>
                        <label className="block text-[10px] font-bold text-gray-500 uppercase mb-1">Addon Name</label>
                        <input
                          type="text"
                          value={addon.name}
                          onChange={e => updateAddon(addon.id, { name: e.target.value })}
                          className="w-full p-2 bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-xl font-semibold"
                        />
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <label className="block text-[10px] font-bold text-gray-500 uppercase mb-1">Price (₱, 0 = FREE)</label>
                          <input
                            type="number"
                            value={addon.price}
                            onChange={e => updateAddon(addon.id, { price: Number(e.target.value) || 0 })}
                            className="w-full p-2 bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-xl font-semibold"
                          />
                        </div>
                        <div>
                          <label className="block text-[10px] font-bold text-gray-500 uppercase mb-1">Category</label>
                          <select
                            value={addon.category || 'accessory'}
                            onChange={e => updateAddon(addon.id, { category: e.target.value as any })}
                            className="w-full p-2 bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-xl font-semibold text-xs"
                          >
                            <option value="hygiene">Hygiene / Seal</option>
                            <option value="accessory">Accessory / Pump</option>
                            <option value="equipment">Equipment / Stand</option>
                            <option value="mineral">Mineral Booster</option>
                          </select>
                        </div>
                      </div>
                      <div>
                        <label className="block text-[10px] font-bold text-gray-500 uppercase mb-1">Description</label>
                        <textarea
                          rows={2}
                          value={addon.description}
                          onChange={e => updateAddon(addon.id, { description: e.target.value })}
                          className="w-full p-2 bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-xl text-xs"
                        />
                      </div>
                      <div className="flex justify-between items-center pt-2">
                        <button
                          type="button"
                          onClick={() => deleteAddon(addon.id)}
                          className="text-red-500 hover:text-red-700 text-xs font-bold flex items-center gap-1 cursor-pointer"
                        >
                          <Trash2 size={13} /> Delete
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingAddonId(null)}
                          className="px-3 py-1.5 bg-blue-600 text-white rounded-lg font-bold text-xs cursor-pointer"
                        >
                          Done
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-2 text-xs">
                      <p className="text-gray-500 dark:text-gray-400 text-xs line-clamp-2">{addon.description}</p>
                      <div className="flex items-center justify-between pt-2 border-t border-gray-100 dark:border-gray-700/80">
                        <span className="text-xs font-black text-blue-600 dark:text-blue-400">
                          {addon.price === 0 ? 'FREE' : `+₱${addon.price}.00`}
                        </span>
                        <button
                          type="button"
                          onClick={() => setEditingAddonId(addon.id)}
                          className="p-2 rounded-xl bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 text-gray-700 dark:text-gray-300 transition-colors cursor-pointer"
                        >
                          <Edit3 size={14} />
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 7: LIVE CUSTOMER PREVIEW */}
      {activeTab === 'preview' && (
        <div className="bg-white dark:bg-gray-800 p-6 md:p-8 rounded-3xl border border-gray-200/80 dark:border-gray-700 shadow-sm space-y-6">
          <div>
            <span className="text-[10px] font-black uppercase tracking-wider text-blue-600 bg-blue-50 dark:bg-blue-950/40 px-2.5 py-1 rounded-full">
              Live Customer Portal Simulation
            </span>
            <h2 className="text-lg font-black text-gray-900 dark:text-white mt-1">
              How Customers See Your Station Options & Rates
            </h2>
            <p className="text-xs text-gray-500">
              Hotline: <b>{settings.contactPhone}</b> • Assigned Riders: <b>{(settings.riders || []).length} registered</b>
            </p>
          </div>

          <div className="p-6 rounded-3xl bg-gray-50 dark:bg-gray-900/60 border border-gray-200/80 dark:border-gray-700 space-y-6">
            {/* Containers */}
            <div>
              <label className="block text-xs font-bold text-gray-500 uppercase mb-2">Available Containers</label>
              <div className="grid sm:grid-cols-3 gap-3">
                {settings.containers.filter(c => c.enabled).map((c, i) => (
                  <div key={c.id} className={`p-4 rounded-2xl border-2 bg-white dark:bg-gray-800 ${i === 0 ? 'border-blue-500' : 'border-gray-200 dark:border-gray-700'}`}>
                    <div className="p-2 rounded-xl bg-blue-50 dark:bg-blue-950/50 text-blue-600 dark:text-blue-400 w-fit mb-2">
                      {c.iconType === 'slim' ? <Droplets size={20} /> : c.iconType === 'round' ? <Layers size={20} /> : <Package size={20} />}
                    </div>
                    <h4 className="font-bold text-sm text-gray-900 dark:text-white">{c.name}</h4>
                    <span className="text-[11px] font-bold text-blue-600 block mt-1">₱{c.newContainerPrice}.00 new</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Services */}
            <div>
              <label className="block text-xs font-bold text-gray-500 uppercase mb-2">Service Packages</label>
              <div className="grid sm:grid-cols-2 gap-3">
                {settings.serviceOptions.filter(s => s.enabled).map((s, i) => (
                  <div key={s.id} className={`p-4 rounded-2xl border bg-white dark:bg-gray-800 ${i === 0 ? 'border-blue-500 bg-blue-50/20' : 'border-gray-200 dark:border-gray-700'}`}>
                    <div className="flex justify-between items-center">
                      <h4 className="font-bold text-sm text-gray-900 dark:text-white">{s.name}</h4>
                      {s.badge && <span className="text-[10px] font-black px-2 py-0.5 rounded bg-blue-100 text-blue-700">{s.badge}</span>}
                    </div>
                    <p className="text-xs text-gray-500 mt-1">{s.description}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
