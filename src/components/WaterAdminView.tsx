import React, { useState, useEffect } from 'react';
import { 
  Droplets, MapPin, Calendar, Clock, CheckCircle, AlertTriangle, 
  X, Search, Phone, User, Check, Navigation, Truck, Plus, 
  SlidersHorizontal, Repeat, CheckCircle2, Store, Zap,
  Smartphone, PhoneCall, ShieldCheck, UserCheck, ChevronRight
} from 'lucide-react';
import { WaterOrder, WaterStationSettings, WaterRider } from '../types';
import { 
  loadStoreWaterSettings, 
  WaterStationSettingsView,
  DEFAULT_STATION_COORDS 
} from './WaterStationSettingsView';
import { LeafletLocationPicker } from './WaterRefillComponents';
import { Modal } from './ui/Modal';

interface WaterAdminViewProps {
  storeId: string;
  db: any;
}

export const WaterAdminView: React.FC<WaterAdminViewProps> = ({ storeId, db }) => {
  const [orders, setOrders] = useState<WaterOrder[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [selectedMapOrder, setSelectedMapOrder] = useState<WaterOrder | null>(null);
  const [showSettingsModal, setShowSettingsModal] = useState(false);
  const [assignRiderOrder, setAssignRiderOrder] = useState<WaterOrder | null>(null);
  const [stationSettings, setStationSettings] = useState<WaterStationSettings | null>(null);

  // Manual Rider Entry in Assign Modal
  const [customRiderName, setCustomRiderName] = useState('');
  const [customRiderPhone, setCustomRiderPhone] = useState('');
  const [customRiderVehicle, setCustomRiderVehicle] = useState('Motorcycle w/ Sidecar');
  const [customRiderPlate, setCustomRiderPlate] = useState('');

  const [stats, setStats] = useState({
    pending: 0,
    scheduledToday: 0,
    outForDelivery: 0,
    totalGallons: 0,
    revenue: 0,
  });

  const loadSettings = async () => {
    try {
      const s = await loadStoreWaterSettings(db, storeId);
      setStationSettings(s);
    } catch (e) {
      console.error(e);
    }
  };

  const loadOrders = async () => {
    try {
      const all: WaterOrder[] = await db.waterOrders.where('storeId').equals(storeId).toArray();
      const sorted = all.sort((a, b) => b.createdAt - a.createdAt);
      setOrders(sorted);

      const todayStr = new Date().toISOString().split('T')[0];
      const todayDayName = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'][new Date().getDay()];

      setStats({
        pending: sorted.filter(o => o.status === 'pending').length,
        scheduledToday: sorted.filter(o => o.status !== 'cancelled' && (o.scheduledDate === todayStr || (o.scheduleType === 'recurring_days' && o.recurringDays?.includes(todayDayName)))).length,
        outForDelivery: sorted.filter(o => o.status === 'out_for_delivery' || o.status === 'washing_refilling').length,
        totalGallons: sorted.filter(o => o.status === 'delivered').reduce((acc, curr) => acc + curr.quantity, 0),
        revenue: sorted.filter(o => o.status === 'delivered').reduce((acc, curr) => acc + (curr.totalAmount || curr.quantity * 35), 0),
      });
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    loadSettings();
    loadOrders();
  }, [storeId]);

  const updateStatus = async (id: number, newStatus: WaterOrder['status']) => {
    const target = orders.find(o => o.id === id);
    // If cashier is dispatching for delivery and no rider assigned yet, prompt rider picker first
    if (newStatus === 'out_for_delivery' && target && target.type === 'delivery' && !target.riderName) {
      setAssignRiderOrder(target);
      return;
    }
    await db.waterOrders.update(id, { status: newStatus });
    await loadOrders();
  };

  const handleAssignRider = async (rider: WaterRider | { name: string; phone: string; vehicle?: string; plate?: string }) => {
    if (!assignRiderOrder?.id) return;
    await db.waterOrders.update(assignRiderOrder.id, {
      riderId: (rider as WaterRider).id || undefined,
      riderName: rider.name,
      riderPhone: rider.phone,
      riderVehicle: (rider as any).vehicle,
      riderPlate: (rider as any).plateNumber || (rider as any).plate,
      status: assignRiderOrder.status === 'washing_refilling' ? 'out_for_delivery' : assignRiderOrder.status
    });
    setAssignRiderOrder(null);
    setCustomRiderName('');
    setCustomRiderPhone('');
    setCustomRiderPlate('');
    await loadOrders();
  };

  const filteredOrders = orders.filter(o => {
    const matchesSearch = 
      o.customerName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (o.address && o.address.toLowerCase().includes(searchQuery.toLowerCase())) ||
      (o.contactPhone && o.contactPhone.includes(searchQuery)) ||
      (o.riderName && o.riderName.toLowerCase().includes(searchQuery.toLowerCase()));

    if (!matchesSearch) return false;
    if (statusFilter === 'all') return true;
    if (statusFilter === 'today') {
      const todayStr = new Date().toISOString().split('T')[0];
      const todayDayName = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'][new Date().getDay()];
      return o.scheduledDate === todayStr || (o.scheduleType === 'recurring_days' && o.recurringDays?.includes(todayDayName));
    }
    if (statusFilter === 'advanced') {
      return !!o.isAdvancedDelivery;
    }
    return o.status === statusFilter;
  });

  const registeredRiders = stationSettings?.riders || [];

  return (
    <div className="space-y-6 pb-24 h-full overflow-y-auto custom-scrollbar">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-gray-900 dark:text-white flex items-center gap-2">
            <Droplets className="text-blue-600" /> Water Refilling Orders & Deliveries
          </h1>
          <p className="text-gray-500 text-sm mt-1">
            Manage purification batches, assign riders, inspect Leaflet customer pins, and fulfill scheduled gallons.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowSettingsModal(true)}
          className="px-4 py-2.5 rounded-2xl bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300 hover:bg-blue-100 border border-blue-200 dark:border-blue-800 text-xs font-black flex items-center gap-2 transition-all active:scale-95 shadow-sm self-start sm:self-auto shrink-0 cursor-pointer"
        >
          <SlidersHorizontal size={16} /> Station Hotline & Rider Hub
        </button>
      </div>

      {/* Metrics Bar */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        <div className="bg-white dark:bg-gray-800 p-5 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-800">
          <h3 className="text-xs font-bold text-gray-500 uppercase">Pending Requests</h3>
          <p className="text-2xl font-black text-amber-500 mt-2">{stats.pending}</p>
        </div>
        <div className="bg-white dark:bg-gray-800 p-5 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-800">
          <h3 className="text-xs font-bold text-gray-500 uppercase">Scheduled Today</h3>
          <p className="text-2xl font-black text-blue-500 mt-2">{stats.scheduledToday}</p>
        </div>
        <div className="bg-white dark:bg-gray-800 p-5 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-800">
          <h3 className="text-xs font-bold text-gray-500 uppercase">In Prep / Delivery</h3>
          <p className="text-2xl font-black text-indigo-500 mt-2">{stats.outForDelivery}</p>
        </div>
        <div className="bg-white dark:bg-gray-800 p-5 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-800">
          <h3 className="text-xs font-bold text-gray-500 uppercase">Gallons Delivered</h3>
          <p className="text-2xl font-black text-emerald-500 mt-2">{stats.totalGallons}</p>
        </div>
        <div className="bg-white dark:bg-gray-800 p-5 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-800 col-span-2 lg:col-span-1">
          <h3 className="text-xs font-bold text-gray-500 uppercase">Water Revenue</h3>
          <p className="text-2xl font-black text-emerald-600 mt-2">₱{stats.revenue.toLocaleString()}</p>
        </div>
      </div>

      {/* Orders Management Panel */}
      <div className="bg-white dark:bg-gray-800 rounded-3xl p-6 shadow-sm border border-gray-200/80 dark:border-gray-700 space-y-4">
        {/* Search and Filters */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="relative w-full sm:w-80">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={16} />
            <input
              type="text"
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              placeholder="Search customer, rider, phone, address..."
              className="w-full pl-9 pr-4 py-2.5 bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-xl text-xs outline-none focus:ring-2 focus:ring-blue-500 font-medium"
            />
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto w-full sm:w-auto pb-1 custom-scrollbar">
            {[
              { id: 'all', label: 'All Orders' },
              { id: 'today', label: 'Today’s Delivery' },
              { id: 'advanced', label: '⚡ Advanced' },
              { id: 'pending', label: 'Pending' },
              { id: 'confirmed', label: 'Confirmed' },
              { id: 'washing_refilling', label: 'Refilling' },
              { id: 'out_for_delivery', label: 'Dispatched' },
              { id: 'delivered', label: 'Delivered' },
            ].map(tab => (
              <button
                key={tab.id}
                onClick={() => setStatusFilter(tab.id)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition-all ${
                  statusFilter === tab.id
                    ? 'bg-blue-600 text-white shadow-sm'
                    : 'bg-gray-100 dark:bg-gray-700/60 text-gray-600 dark:text-gray-300 hover:bg-gray-200'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* Orders List */}
        <div className="space-y-4 pt-2">
          {filteredOrders.length > 0 ? (
            filteredOrders.map(o => (
              <div
                key={o.id}
                className="p-5 rounded-2xl bg-gray-50/70 dark:bg-gray-900/50 border border-gray-200/80 dark:border-gray-700/80 flex flex-col lg:flex-row lg:items-center justify-between gap-4 hover:border-blue-300 dark:hover:border-blue-800 transition-colors"
              >
                <div className="space-y-2 max-w-xl">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className={`text-[10px] font-black px-2.5 py-1 rounded-full uppercase tracking-wider ${
                      o.status === 'pending' ? 'bg-amber-100 text-amber-800' :
                      o.status === 'confirmed' ? 'bg-blue-100 text-blue-800' :
                      o.status === 'washing_refilling' ? 'bg-indigo-100 text-indigo-800 animate-pulse' :
                      o.status === 'out_for_delivery' || o.status === 'ready_for_pickup' ? 'bg-purple-100 text-purple-800' :
                      o.status === 'delivered' ? 'bg-emerald-100 text-emerald-800' :
                      'bg-red-100 text-red-800'
                    }`}>
                      {o.status.replace(/_/g, ' ')}
                    </span>
                    <span className="text-xs font-bold px-2 py-0.5 bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-300 rounded-md uppercase">
                      {o.type}
                    </span>
                    {o.isAdvancedDelivery && (
                      <span className="text-[10px] font-black px-2 py-0.5 bg-amber-400 text-gray-950 rounded-md uppercase tracking-wider flex items-center gap-1">
                        <Zap size={11} /> Advanced to Today ({o.advancedFromDate || 'upcoming'})
                      </span>
                    )}
                    <span className="text-xs font-bold text-gray-500">
                      Order #{o.id}
                    </span>
                  </div>

                  <div>
                    <h3 className="font-extrabold text-gray-900 dark:text-white text-base">
                      {o.customerName} {o.contactPhone && <span className="text-xs font-normal text-gray-500">({o.contactPhone})</span>}
                    </h3>
                    <p className="text-xs text-gray-600 dark:text-gray-400 font-medium">
                      <b className="text-blue-600 dark:text-blue-400">{o.quantity} {o.quantity > 1 ? 'Gallons' : 'Gallon'}</b> ({o.gallonType === 'slim_faucet' ? 'Slim w/ Faucet' : 'Round 5-Gal'}) • Total: <b>₱{(o.totalAmount || o.quantity * 35).toFixed(2)}</b> ({o.paymentMethod?.toUpperCase() || 'COD'})
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-3 text-xs text-gray-500">
                    <span className="flex items-center gap-1 font-semibold text-gray-700 dark:text-gray-300">
                      <Calendar size={13} className="text-blue-500" />
                      {o.scheduleType === 'recurring_days' && o.recurringDays
                        ? `Every ${o.recurringDays.join(', ')} (${o.timeSlot || 'Anytime'})`
                        : `${o.scheduledDate ? new Date(o.scheduledDate).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' }) : 'Today'} (${o.timeSlot || 'Anytime'})`}
                    </span>
                  </div>

                  {/* Rider Assignment Badge & Call Link */}
                  {o.type === 'delivery' && (
                    <div className="flex flex-wrap items-center gap-2 pt-1 text-xs">
                      {o.riderName ? (
                        <div className="inline-flex items-center gap-2 p-1.5 px-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900 text-emerald-900 dark:text-emerald-300">
                          <Truck size={13} className="text-emerald-600" />
                          <span className="font-bold">Rider: {o.riderName}</span>
                          {o.riderPhone && (
                            <a href={`tel:${o.riderPhone}`} className="text-emerald-700 dark:text-emerald-400 underline font-semibold flex items-center gap-0.5">
                              <Phone size={10} /> {o.riderPhone}
                            </a>
                          )}
                          <button
                            type="button"
                            onClick={() => setAssignRiderOrder(o)}
                            className="ml-2 text-[10px] text-emerald-700 hover:text-emerald-900 dark:hover:text-white font-black uppercase underline cursor-pointer"
                          >
                            Change
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setAssignRiderOrder(o)}
                          className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900 text-amber-800 dark:text-amber-300 font-bold text-xs hover:bg-amber-100 transition-colors cursor-pointer"
                        >
                          <UserCheck size={13} /> + Assign Delivery Rider
                        </button>
                      )}
                    </div>
                  )}

                  {o.address && (
                    <div className="flex items-start gap-1.5 text-xs text-gray-600 dark:text-gray-400 bg-white/70 dark:bg-gray-800/70 p-2.5 rounded-xl border border-gray-200/50 dark:border-gray-700">
                      <MapPin size={14} className="text-red-500 shrink-0 mt-0.5" />
                      <div>
                        <span>{o.address}</span>
                        {o.landmark && <span className="block text-[11px] text-gray-500 font-medium mt-0.5">Landmark: {o.landmark}</span>}
                      </div>
                    </div>
                  )}
                </div>

                {/* Actions & Workflow Buttons */}
                <div className="flex flex-col sm:flex-row lg:flex-col items-end gap-2 shrink-0">
                  {/* Pinpoint Map viewer button */}
                  {o.type === 'delivery' && (
                    <button
                      type="button"
                      onClick={() => setSelectedMapOrder(o)}
                      className="px-3 py-1.5 rounded-xl bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400 hover:bg-blue-100 text-xs font-bold flex items-center gap-1.5 border border-blue-200 dark:border-blue-900 transition-colors cursor-pointer"
                    >
                      <Navigation size={13} /> View Leaflet Pin
                    </button>
                  )}

                  <div className="flex flex-wrap gap-2">
                    {o.status === 'pending' && (
                      <>
                        <button
                          onClick={() => updateStatus(o.id!, 'cancelled')}
                          className="px-3 py-2 rounded-xl bg-red-50 hover:bg-red-100 text-red-600 text-xs font-bold transition-colors cursor-pointer"
                        >
                          Decline
                        </button>
                        <button
                          onClick={() => updateStatus(o.id!, 'confirmed')}
                          className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow-md transition-colors cursor-pointer"
                        >
                          Accept Order
                        </button>
                      </>
                    )}

                    {o.status === 'confirmed' && (
                      <button
                        onClick={() => updateStatus(o.id!, 'washing_refilling')}
                        className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold shadow-md flex items-center gap-1.5 transition-colors cursor-pointer"
                      >
                        <Droplets size={14} /> Start Washing & Refilling
                      </button>
                    )}

                    {o.status === 'washing_refilling' && (
                      <button
                        onClick={() => updateStatus(o.id!, o.type === 'delivery' ? 'out_for_delivery' : 'ready_for_pickup')}
                        className="px-4 py-2 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-xs font-bold shadow-md flex items-center gap-1.5 transition-colors cursor-pointer"
                      >
                        <Truck size={14} /> {o.type === 'delivery' ? 'Dispatch for Delivery' : 'Ready for Pick-up'}
                      </button>
                    )}

                    {(o.status === 'out_for_delivery' || o.status === 'ready_for_pickup') && (
                      <button
                        onClick={() => updateStatus(o.id!, 'delivered')}
                        className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-md flex items-center gap-1.5 transition-colors cursor-pointer"
                      >
                        <CheckCircle size={14} /> Complete & Mark Delivered
                      </button>
                    )}

                    {o.status === 'delivered' && (
                      <span className="text-xs font-bold text-emerald-600 bg-emerald-50 dark:bg-emerald-950/40 px-3 py-1.5 rounded-xl flex items-center gap-1">
                        <CheckCircle size={14} /> Completed
                      </span>
                    )}

                    {o.status === 'cancelled' && (
                      <span className="text-xs font-bold text-red-500 bg-red-50 dark:bg-red-950/40 px-3 py-1.5 rounded-xl flex items-center gap-1">
                        <X size={14} /> Cancelled
                      </span>
                    )}
                  </div>
                </div>
              </div>
            ))
          ) : (
            <div className="text-center py-12 text-gray-400">
              <Droplets size={36} className="mx-auto mb-2 opacity-40 text-blue-500" />
              <p className="text-sm font-semibold">No water orders matching filters</p>
            </div>
          )}
        </div>
      </div>

      {/* RIDER ASSIGNMENT MODAL */}
      {assignRiderOrder && (
        <Modal
          isOpen={!!assignRiderOrder}
          onClose={() => setAssignRiderOrder(null)}
          maxWidth="max-w-lg"
          title={
            <div className="flex items-center gap-2">
              <Truck className="text-blue-600" size={20} />
              <span>Assign Delivery Rider</span>
            </div>
          }
          subtitle={`Order #${assignRiderOrder.id} • ${assignRiderOrder.customerName}`}
        >
          <div className="space-y-4">
            {/* List of active station riders */}
            <div className="space-y-2">
              <label className="block text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                Select from Station Riders
              </label>
              {registeredRiders.length > 0 ? (
                <div className="space-y-2 max-h-48 overflow-y-auto custom-scrollbar pr-1">
                  {registeredRiders.map(rider => (
                    <button
                      key={rider.id}
                      type="button"
                      onClick={() => handleAssignRider(rider)}
                      className="w-full p-3 rounded-2xl border border-gray-200 dark:border-gray-700 hover:border-blue-500 hover:bg-blue-50 dark:hover:bg-blue-950/40 text-left transition-all flex items-center justify-between group cursor-pointer"
                    >
                      <div>
                        <p className="font-bold text-xs text-gray-900 dark:text-white group-hover:text-blue-600">
                          {rider.name} {rider.vehicle ? `(${rider.vehicle})` : ''}
                        </p>
                        <p className="text-[11px] text-gray-500">
                          {rider.plateNumber ? `Plate: ${rider.plateNumber} • ` : ''}Phone: {rider.phone}
                        </p>
                      </div>
                      <span className="px-3 py-1 rounded-xl bg-blue-600 text-white text-[11px] font-bold group-hover:scale-105 transition-transform">
                        Assign
                      </span>
                    </button>
                  ))}
                </div>
              ) : (
                <div className="p-3 bg-gray-50 dark:bg-gray-800/60 rounded-2xl text-xs text-gray-500 text-center">
                  No riders registered in station settings yet. You can type rider details below or add them in Station Settings.
                </div>
              )}
            </div>

            {/* Custom Rider Input */}
            <div className="pt-3 border-t border-gray-200 dark:border-gray-800 space-y-3">
              <label className="block text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                Or Enter Rider Details Manually
              </label>
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  value={customRiderName}
                  onChange={e => setCustomRiderName(e.target.value)}
                  placeholder="Rider Full Name"
                  className="bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl px-3 py-2 text-xs outline-none focus:ring-2 focus:ring-blue-500 text-gray-900 dark:text-white"
                />
                <input
                  type="text"
                  value={customRiderPhone}
                  onChange={e => setCustomRiderPhone(e.target.value)}
                  placeholder="Phone (0918-xxx-xxxx)"
                  className="bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl px-3 py-2 text-xs outline-none focus:ring-2 focus:ring-blue-500 text-gray-900 dark:text-white"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  value={customRiderVehicle}
                  onChange={e => setCustomRiderVehicle(e.target.value)}
                  placeholder="Vehicle Type"
                  className="bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl px-3 py-2 text-xs outline-none focus:ring-2 focus:ring-blue-500 text-gray-900 dark:text-white"
                />
                <input
                  type="text"
                  value={customRiderPlate}
                  onChange={e => setCustomRiderPlate(e.target.value)}
                  placeholder="Plate No."
                  className="bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl px-3 py-2 text-xs outline-none focus:ring-2 focus:ring-blue-500 text-gray-900 dark:text-white"
                />
              </div>

              {customRiderName && (
                <button
                  type="button"
                  onClick={() => handleAssignRider({
                    name: customRiderName,
                    phone: customRiderPhone || '0918-000-0000',
                    vehicle: customRiderVehicle,
                    plate: customRiderPlate
                  })}
                  className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-md transition-all cursor-pointer"
                >
                  Save & Assign Custom Rider
                </button>
              )}
            </div>
          </div>
        </Modal>
      )}

      {/* ADMIN LEAFLET MAP MODAL */}
      {selectedMapOrder && (
        <Modal
          isOpen={!!selectedMapOrder}
          onClose={() => setSelectedMapOrder(null)}
          maxWidth="max-w-xl"
          title={
            <div className="flex items-center gap-2">
              <MapPin className="text-red-500" size={20} />
              <span>Customer Delivery Location Pin</span>
            </div>
          }
          subtitle={`${selectedMapOrder.customerName} • ${selectedMapOrder.address || 'Address'}`}
          footer={
            <button
              onClick={() => setSelectedMapOrder(null)}
              className="px-5 py-2.5 rounded-xl bg-gray-900 text-white dark:bg-white dark:text-gray-900 font-bold text-xs cursor-pointer hover:opacity-90 transition-opacity"
            >
              Close Map
            </button>
          }
        >
          <div className="space-y-4">
            <LeafletLocationPicker
              initialLat={selectedMapOrder.lat || DEFAULT_STATION_COORDS.lat + 0.005}
              initialLng={selectedMapOrder.lng || DEFAULT_STATION_COORDS.lng + 0.005}
              onLocationSelect={() => {}}
              readonly={true}
              height="320px"
            />

            {selectedMapOrder.landmark && (
              <div className="p-3 bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900 rounded-xl text-xs text-amber-800 dark:text-amber-300">
                <b>Landmark Notes:</b> {selectedMapOrder.landmark}
              </div>
            )}
          </div>
        </Modal>
      )}

      {/* STORE OWNER WATER SETTINGS MODAL */}
      {showSettingsModal && (
        <Modal
          isOpen={showSettingsModal}
          onClose={() => {
            setShowSettingsModal(false);
            loadSettings();
          }}
          maxWidth="max-w-4xl"
          hideHeader={true}
        >
          <div className="relative">
            <button
              onClick={() => {
                setShowSettingsModal(false);
                loadSettings();
              }}
              className="absolute top-2 right-2 w-9 h-9 rounded-full bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 dark:hover:bg-gray-600 flex items-center justify-center text-gray-600 dark:text-gray-200 z-10 transition-all cursor-pointer"
            >
              <X size={18} />
            </button>
            <WaterStationSettingsView 
              storeId={storeId} 
              db={db} 
              onSaved={() => {
                setShowSettingsModal(false);
                loadSettings();
              }} 
            />
          </div>
        </Modal>
      )}
    </div>
  );
};
