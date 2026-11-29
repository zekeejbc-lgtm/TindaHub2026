import React, { useState, useEffect, useRef } from 'react';
import L from 'leaflet';
import { 
  Calendar as CalendarIcon, Clock, MapPin, Droplets, Truck, Store, 
  Search, ChevronLeft, ChevronRight, CheckCircle2, AlertTriangle, 
  X, Phone, Navigation, Plus, Repeat, Check, User, DollarSign, 
  CreditCard, QrCode, FileText, Banknote, Shield, CheckCircle,
  ExternalLink, Sparkles, Filter, ChevronDown, ListFilter, ArrowRight,
  Boxes, CalendarDays, SlidersHorizontal, Info, Eye, Layers, Copy
} from 'lucide-react';
import { WaterOrder } from '../types';
import { DEFAULT_STATION_COORDS } from './WaterStationSettingsView';

interface WaterSchedulesCalendarViewProps {
  storeId: string;
  db: any;
  onNavigateToOrders?: () => void;
}

// Custom Leaflet marker generator
const createCalendarMapIcon = (type: 'customer' | 'station' | 'rider') => {
  let html = '';
  if (type === 'station') {
    html = `
      <div style="background:#2563eb;color:white;width:38px;height:38px;border-radius:50%;display:flex;align-items:center;justify-content:center;box-shadow:0 4px 12px rgba(37,99,235,0.4);border:3px solid white;">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
          <path d="M12 2.69l5.66 5.66a8 8 0 1 1-11.31 0z"></path>
        </svg>
      </div>
    `;
  } else if (type === 'customer') {
    html = `
      <div style="background:#ef4444;color:white;width:38px;height:38px;border-radius:50%;display:flex;align-items:center;justify-content:center;box-shadow:0 4px 14px rgba(239,68,68,0.5);border:3px solid white;animation:pulse 2s infinite;">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
          <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"></path>
          <circle cx="12" cy="10" r="3"></circle>
        </svg>
      </div>
    `;
  } else {
    html = `
      <div style="background:#10b981;color:white;width:38px;height:38px;border-radius:50%;display:flex;align-items:center;justify-content:center;box-shadow:0 4px 12px rgba(16,185,129,0.4);border:3px solid white;">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
          <path d="M14 18V6a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v11a1 1 0 0 0 1 1h2"></path>
          <path d="M15 18H9"></path>
          <path d="M19 18h2a1 1 0 0 0 1-1v-3.65a1 1 0 0 0-.22-.624l-3.48-4.35A1 1 0 0 0 17.52 8H14"></path>
          <circle cx="17" cy="18" r="2"></circle>
          <circle cx="7" cy="18" r="2"></circle>
        </svg>
      </div>
    `;
  }

  return L.divIcon({
    html,
    className: 'calendar-leaflet-marker',
    iconSize: [38, 38],
    iconAnchor: [19, 19],
    popupAnchor: [0, -20]
  });
};

// Embedded Leaflet Map for Schedule Details
const ScheduleLeafletMap: React.FC<{ order: WaterOrder; height?: string }> = ({ order, height = '300px' }) => {
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);

  const targetLat = order.lat || DEFAULT_STATION_COORDS.lat + 0.004;
  const targetLng = order.lng || DEFAULT_STATION_COORDS.lng + 0.004;

  useEffect(() => {
    if (!mapContainerRef.current) return;

    if (mapInstanceRef.current) {
      mapInstanceRef.current.remove();
      mapInstanceRef.current = null;
    }

    const map = L.map(mapContainerRef.current, {
      center: [targetLat, targetLng],
      zoom: 15,
      zoomControl: true,
    });

    mapInstanceRef.current = map;

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 19,
    }).addTo(map);

    // Station Marker
    const stationIcon = createCalendarMapIcon('station');
    L.marker([DEFAULT_STATION_COORDS.lat, DEFAULT_STATION_COORDS.lng], {
      icon: stationIcon,
    }).addTo(map).bindPopup('<b>Water Refilling Station Hub</b><br/>Origin point for dispatches');

    // Customer Marker
    const customerIcon = createCalendarMapIcon('customer');
    const customerMarker = L.marker([targetLat, targetLng], {
      icon: customerIcon,
    }).addTo(map).bindPopup(`<b>${order.customerName}</b><br/>${order.address || 'Delivery Address'}`).openPopup();

    // Draw route line between station and customer
    const latlngs: [number, number][] = [
      [DEFAULT_STATION_COORDS.lat, DEFAULT_STATION_COORDS.lng],
      [targetLat, targetLng]
    ];
    L.polyline(latlngs, { color: '#3b82f6', weight: 3, opacity: 0.8, dashArray: '6, 8' }).addTo(map);

    // Auto fit bounds
    const bounds = L.latLngBounds(latlngs);
    map.fitBounds(bounds, { padding: [40, 40] });

    setTimeout(() => {
      map.invalidateSize();
    }, 250);

    return () => {
      map.remove();
      mapInstanceRef.current = null;
    };
  }, [order.id, targetLat, targetLng]);

  return (
    <div className="rounded-2xl overflow-hidden border border-gray-200 dark:border-gray-700 relative shadow-inner">
      <div ref={mapContainerRef} style={{ height, width: '100%' }} />
      <div className="absolute bottom-2 left-2 z-[400] bg-white/90 dark:bg-gray-800/90 backdrop-blur-md px-2.5 py-1 rounded-lg text-[10px] font-bold text-gray-700 dark:text-gray-200 border border-gray-200/60 dark:border-gray-700 shadow-xs flex items-center gap-1.5">
        <span className="w-2 h-2 rounded-full bg-red-500 animate-ping"></span>
        <span>Customer: {order.customerName}</span>
      </div>
    </div>
  );
};

export const WaterSchedulesCalendarView: React.FC<WaterSchedulesCalendarViewProps> = ({
  storeId,
  db,
  onNavigateToOrders
}) => {
  const [orders, setOrders] = useState<WaterOrder[]>([]);
  const [currentDate, setCurrentDate] = useState<Date>(new Date());
  const [selectedDateStr, setSelectedDateStr] = useState<string>(new Date().toISOString().split('T')[0]);
  const [activeTabFilter, setActiveTabFilter] = useState<'all' | 'today' | 'selected' | 'recurring' | 'onetime'>('today');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedSchedule, setSelectedSchedule] = useState<WaterOrder | null>(null);
  const [showAddScheduleModal, setShowAddScheduleModal] = useState(false);
  const [copiedPhone, setCopiedPhone] = useState(false);

  // New Schedule form state
  const [newSchedule, setNewSchedule] = useState({
    customerName: '',
    contactPhone: '',
    address: '',
    landmark: '',
    type: 'delivery' as 'delivery' | 'pickup',
    gallonType: 'slim_faucet',
    quantity: 2,
    totalAmount: 70,
    paymentMethod: 'cod' as 'cod' | 'gcash' | 'maya' | 'utang',
    scheduleType: 'specific_date' as 'specific_date' | 'recurring_days',
    scheduledDate: new Date().toISOString().split('T')[0],
    recurringDays: ['Monday', 'Thursday'],
    timeSlot: 'Morning (8:00 AM - 12:00 PM)',
    notes: '',
  });

  const loadAllOrders = async () => {
    try {
      const all: WaterOrder[] = await db.waterOrders.where('storeId').equals(storeId).toArray();
      const sorted = all.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
      setOrders(sorted);
    } catch (err) {
      console.error('Failed to load water schedules', err);
    }
  };

  useEffect(() => {
    loadAllOrders();
  }, [storeId]);

  const updateOrderStatus = async (id: number, newStatus: WaterOrder['status']) => {
    try {
      await db.waterOrders.update(id, { status: newStatus });
      await loadAllOrders();
      if (selectedSchedule && selectedSchedule.id === id) {
        setSelectedSchedule({ ...selectedSchedule, status: newStatus });
      }
    } catch (err) {
      console.error('Failed to update status', err);
    }
  };

  // Helper to get today's day name (e.g. 'Monday', 'Friday')
  const todayDate = new Date();
  const todayStr = todayDate.toISOString().split('T')[0];
  const dayNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const todayDayName = dayNames[todayDate.getDay()];

  // Check if an order matches a specific date
  const isOrderOnDate = (order: WaterOrder, date: Date) => {
    const dStr = date.toISOString().split('T')[0];
    const dDayName = dayNames[date.getDay()];

    if (order.scheduleType === 'recurring_days') {
      return order.recurringDays?.includes(dDayName) && order.status !== 'cancelled';
    }
    return order.scheduledDate === dStr && order.status !== 'cancelled';
  };

  // Today's Deliveries Due
  const todayDeliveries = orders.filter(o => {
    if (o.status === 'cancelled') return false;
    const isToday = isOrderOnDate(o, todayDate);
    return isToday;
  });

  const todayDeliveryCount = todayDeliveries.filter(o => o.type === 'delivery').length;
  const todayPickupCount = todayDeliveries.filter(o => o.type === 'pickup').length;
  const todayTotalGallons = todayDeliveries.reduce((sum, o) => sum + (o.quantity || 0), 0);
  const todayCompletedCount = todayDeliveries.filter(o => o.status === 'delivered').length;
  const todayPendingCount = todayDeliveries.filter(o => o.status !== 'delivered').length;
  const todayRevenue = todayDeliveries.reduce((sum, o) => sum + (o.totalAmount || o.quantity * 35), 0);

  // Calendar calculations
  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();

  const monthNames = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ];

  const firstDayOfMonth = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const daysInPrevMonth = new Date(year, month, 0).getDate();

  const handlePrevMonth = () => {
    setCurrentDate(new Date(year, month - 1, 1));
  };

  const handleNextMonth = () => {
    setCurrentDate(new Date(year, month + 1, 1));
  };

  const handleTodayClick = () => {
    const now = new Date();
    setCurrentDate(now);
    setSelectedDateStr(now.toISOString().split('T')[0]);
    setActiveTabFilter('today');
  };

  const handleDateClick = (dayNumber: number) => {
    const d = new Date(year, month, dayNumber);
    const dStr = d.toISOString().split('T')[0];
    setSelectedDateStr(dStr);
    setActiveTabFilter('selected');
  };

  // Filtered schedules list
  const filteredSchedules = orders.filter(o => {
    if (o.status === 'cancelled') return false;

    // Search query
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const match = 
        o.customerName?.toLowerCase().includes(q) ||
        o.address?.toLowerCase().includes(q) ||
        o.contactPhone?.includes(q) ||
        o.landmark?.toLowerCase().includes(q);
      if (!match) return false;
    }

    if (activeTabFilter === 'today') {
      return isOrderOnDate(o, todayDate);
    }
    if (activeTabFilter === 'selected') {
      const targetDate = new Date(selectedDateStr);
      return isOrderOnDate(o, targetDate);
    }
    if (activeTabFilter === 'recurring') {
      return o.scheduleType === 'recurring_days';
    }
    if (activeTabFilter === 'onetime') {
      return o.scheduleType === 'specific_date';
    }
    return true;
  });

  const handleCreateSchedule = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSchedule.customerName.trim()) return;

    try {
      const createdOrder: WaterOrder = {
        storeId,
        customerId: 'manual-customer-' + Date.now(),
        customerName: newSchedule.customerName,
        contactPhone: newSchedule.contactPhone,
        address: newSchedule.address,
        landmark: newSchedule.landmark,
        type: newSchedule.type,
        gallonType: newSchedule.gallonType,
        orderOption: 'refill',
        quantity: Number(newSchedule.quantity) || 1,
        totalAmount: Number(newSchedule.totalAmount) || (Number(newSchedule.quantity) * 35),
        paymentMethod: newSchedule.paymentMethod,
        scheduleType: newSchedule.scheduleType,
        scheduledDate: newSchedule.scheduleType === 'specific_date' ? newSchedule.scheduledDate : undefined,
        recurringDays: newSchedule.scheduleType === 'recurring_days' ? newSchedule.recurringDays : undefined,
        timeSlot: newSchedule.timeSlot,
        notes: newSchedule.notes,
        status: 'confirmed',
        lat: DEFAULT_STATION_COORDS.lat + (Math.random() - 0.5) * 0.015,
        lng: DEFAULT_STATION_COORDS.lng + (Math.random() - 0.5) * 0.015,
        createdAt: Date.now(),
      };

      await db.waterOrders.add(createdOrder);
      await loadAllOrders();
      setShowAddScheduleModal(false);

      // Reset form
      setNewSchedule({
        customerName: '',
        contactPhone: '',
        address: '',
        landmark: '',
        type: 'delivery',
        gallonType: 'slim_faucet',
        quantity: 2,
        totalAmount: 70,
        paymentMethod: 'cod',
        scheduleType: 'specific_date',
        scheduledDate: new Date().toISOString().split('T')[0],
        recurringDays: ['Monday', 'Thursday'],
        timeSlot: 'Morning (8:00 AM - 12:00 PM)',
        notes: '',
      });
    } catch (err) {
      console.error('Error creating schedule', err);
    }
  };

  const toggleRecurringDay = (day: string) => {
    setNewSchedule(prev => {
      const exists = prev.recurringDays.includes(day);
      if (exists) {
        if (prev.recurringDays.length <= 1) return prev; // Keep at least one
        return { ...prev, recurringDays: prev.recurringDays.filter(d => d !== day) };
      } else {
        return { ...prev, recurringDays: [...prev.recurringDays, day] };
      }
    });
  };

  return (
    <div className="space-y-6 pb-24 h-full overflow-y-auto custom-scrollbar">
      {/* 1. HEADER & HERO METRICS */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="p-2 rounded-2xl bg-blue-100 dark:bg-blue-900/40 text-blue-600 dark:text-blue-400">
              <CalendarIcon size={22} />
            </span>
            <div>
              <h1 className="text-2xl font-black text-gray-900 dark:text-white">
                Schedules & Delivery Calendar
              </h1>
              <p className="text-gray-500 text-xs mt-0.5">
                Manage recurring Suki refill subscriptions, one-time delivery bookings, and daily rider dispatch routes.
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto">
          {onNavigateToOrders && (
            <button
              onClick={onNavigateToOrders}
              className="px-3.5 py-2.5 rounded-2xl bg-gray-100 dark:bg-gray-800 hover:bg-gray-200 text-gray-700 dark:text-gray-300 text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer"
            >
              <Droplets size={15} /> All Orders
            </button>
          )}
          <button
            onClick={() => setShowAddScheduleModal(true)}
            className="px-4 py-2.5 rounded-2xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white text-xs font-extrabold shadow-md flex items-center gap-2 transition-all active:scale-95 cursor-pointer"
          >
            <Plus size={16} /> Add New Schedule
          </button>
        </div>
      </div>

      {/* 2. PROMINENT "TODAY'S DELIVERIES TO BE DONE" HERO CARD */}
      <div className="rounded-3xl bg-gradient-to-br from-blue-600 via-indigo-600 to-sky-700 text-white p-6 sm:p-7 shadow-xl relative overflow-hidden">
        {/* Subtle background graphics */}
        <div className="absolute right-0 top-0 translate-x-12 -translate-y-8 w-64 h-64 bg-white/10 rounded-full blur-2xl pointer-events-none" />
        <div className="absolute left-1/3 bottom-0 w-48 h-48 bg-sky-400/10 rounded-full blur-xl pointer-events-none" />

        <div className="relative z-10">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-5 border-b border-white/20">
            <div>
              <div className="flex items-center gap-2 text-blue-100 text-xs font-bold uppercase tracking-wider">
                <Truck size={16} className="text-yellow-300" />
                <span>Today's Water Deliveries & Fulfillment</span>
                <span className="px-2 py-0.5 rounded-full bg-white/20 text-white text-[10px] font-black">
                  {todayDayName}, {todayDate.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                </span>
              </div>
              <h2 className="text-xl sm:text-2xl font-black mt-1">
                {todayPendingCount > 0 ? (
                  <span>{todayPendingCount} Deliveries Due for Fulfillment Today</span>
                ) : (
                  <span>All Set! Today's Deliveries Completed</span>
                )}
              </h2>
            </div>

            {/* Quick Metrics Badges */}
            <div className="grid grid-cols-3 gap-2.5 sm:gap-3 shrink-0">
              <div className="bg-white/10 backdrop-blur-md px-3.5 py-2.5 rounded-2xl border border-white/15 text-center">
                <div className="text-[10px] font-bold text-blue-100 uppercase">Gallons Due</div>
                <div className="text-xl font-black text-white">{todayTotalGallons}</div>
              </div>
              <div className="bg-white/10 backdrop-blur-md px-3.5 py-2.5 rounded-2xl border border-white/15 text-center">
                <div className="text-[10px] font-bold text-blue-100 uppercase">Completed</div>
                <div className="text-xl font-black text-emerald-300">{todayCompletedCount} / {todayDeliveries.length}</div>
              </div>
              <div className="bg-white/10 backdrop-blur-md px-3.5 py-2.5 rounded-2xl border border-white/15 text-center">
                <div className="text-[10px] font-bold text-blue-100 uppercase">Est. Revenue</div>
                <div className="text-xl font-black text-yellow-300">₱{todayRevenue.toFixed(0)}</div>
              </div>
            </div>
          </div>

          {/* Today's Delivery Items Horizontal/Card Stream */}
          <div className="mt-5">
            {todayDeliveries.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                {todayDeliveries.map((order) => {
                  const isDelivered = order.status === 'delivered';
                  const isOut = order.status === 'out_for_delivery';
                  const isWashing = order.status === 'washing_refilling';

                  return (
                    <div
                      key={order.id}
                      onClick={() => setSelectedSchedule(order)}
                      className="group bg-white/15 hover:bg-white/25 backdrop-blur-md border border-white/20 hover:border-white/40 p-4 rounded-2xl transition-all cursor-pointer flex flex-col justify-between space-y-3"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="flex items-center gap-1.5">
                            <span className="font-black text-sm text-white truncate max-w-[170px]">
                              {order.customerName}
                            </span>
                            {order.scheduleType === 'recurring_days' && (
                              <span className="px-1.5 py-0.5 rounded-md bg-yellow-400/90 text-yellow-950 font-black text-[9px] uppercase tracking-wider flex items-center gap-0.5" title="Recurring Suki Subscription">
                                <Repeat size={9} /> Suki
                              </span>
                            )}
                          </div>
                          <p className="text-[11px] text-blue-100 mt-0.5 flex items-center gap-1">
                            <Clock size={11} className="text-blue-200" />
                            <span>{order.timeSlot || 'Standard Delivery'}</span>
                          </p>
                        </div>

                        {/* Status Badge */}
                        <span className={`text-[10px] font-black px-2.5 py-1 rounded-full uppercase tracking-wider shadow-xs ${
                          isDelivered ? 'bg-emerald-400 text-emerald-950' :
                          isOut ? 'bg-purple-300 text-purple-950 animate-pulse' :
                          isWashing ? 'bg-amber-300 text-amber-950' :
                          'bg-white/90 text-blue-950'
                        }`}>
                          {order.status.replace(/_/g, ' ')}
                        </span>
                      </div>

                      {/* Middle: Gallon details + Address */}
                      <div className="space-y-1 text-xs">
                        <div className="flex items-center justify-between font-bold text-white">
                          <span className="flex items-center gap-1 text-yellow-200">
                            <Droplets size={13} />
                            {order.quantity}x {order.gallonType === 'slim_faucet' ? 'Slim w/ Faucet' : 'Round 5-Gal'}
                          </span>
                          <span className="text-blue-100">
                            ₱{(order.totalAmount || order.quantity * 35).toFixed(2)}
                          </span>
                        </div>

                        {order.address && (
                          <div className="text-[11px] text-blue-100 flex items-start gap-1 line-clamp-1 opacity-90">
                            <MapPin size={11} className="text-red-300 shrink-0 mt-0.5" />
                            <span className="truncate">{order.address}</span>
                          </div>
                        )}
                      </div>

                      {/* Bottom row: Quick action buttons */}
                      <div className="pt-2 border-t border-white/15 flex items-center justify-between gap-2 text-xs">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedSchedule(order);
                          }}
                          className="px-2.5 py-1 rounded-xl bg-white/20 hover:bg-white/30 text-white font-bold text-[11px] flex items-center gap-1 transition-all"
                        >
                          <Navigation size={11} /> Leaflet Pin
                        </button>

                        <div className="flex items-center gap-1">
                          {!isDelivered ? (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                updateOrderStatus(order.id!, isOut ? 'delivered' : isWashing ? 'out_for_delivery' : 'washing_refilling');
                              }}
                              className="px-3 py-1 rounded-xl bg-white text-blue-700 hover:bg-blue-50 font-black text-[11px] shadow-sm flex items-center gap-1 transition-all active:scale-95"
                            >
                              {isOut ? <CheckCircle size={12} /> : <Truck size={12} />}
                              <span>{isOut ? 'Mark Delivered' : isWashing ? 'Dispatch' : 'Refill'}</span>
                            </button>
                          ) : (
                            <span className="text-[11px] font-bold text-emerald-200 flex items-center gap-1">
                              <CheckCircle size={13} /> Done
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="p-6 rounded-2xl bg-white/10 backdrop-blur-md text-center border border-white/15">
                <Droplets size={32} className="mx-auto text-blue-200 mb-2 opacity-80" />
                <p className="text-sm font-bold text-white">No delivery orders scheduled for today ({todayDayName})</p>
                <p className="text-xs text-blue-100 mt-0.5">Click "Add New Schedule" to book a customer or select another date on the calendar below.</p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* 3. INTERACTIVE CALENDAR & SCHEDULES SECTION */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* LEFT / TOP: CALENDAR GRID (5 Cols on large screens) */}
        <div className="lg:col-span-6 xl:col-span-5 bg-white dark:bg-gray-800 rounded-3xl p-5 sm:p-6 shadow-sm border border-gray-200/80 dark:border-gray-700 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="p-1.5 rounded-xl bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400">
                <CalendarDays size={18} />
              </span>
              <div>
                <h3 className="font-extrabold text-base text-gray-900 dark:text-white">
                  {monthNames[month]} {year}
                </h3>
                <p className="text-[11px] text-gray-500">Pick a day to inspect scheduled gallons</p>
              </div>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                onClick={handleTodayClick}
                className="px-2.5 py-1 rounded-xl bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 text-gray-700 dark:text-gray-200 text-xs font-bold transition-all cursor-pointer"
              >
                Today
              </button>
              <button
                onClick={handlePrevMonth}
                className="p-1.5 rounded-xl hover:bg-gray-100 dark:hover:bg-gray-700 text-gray-600 dark:text-gray-300 transition-colors cursor-pointer"
                title="Previous Month"
              >
                <ChevronLeft size={18} />
              </button>
              <button
                onClick={handleNextMonth}
                className="p-1.5 rounded-xl hover:bg-gray-100 dark:hover:bg-gray-700 text-gray-600 dark:text-gray-300 transition-colors cursor-pointer"
                title="Next Month"
              >
                <ChevronRight size={18} />
              </button>
            </div>
          </div>

          {/* Weekday Labels */}
          <div className="grid grid-cols-7 gap-1 text-center font-bold text-[11px] text-gray-400 uppercase py-1 border-b border-gray-100 dark:border-gray-800">
            {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d, i) => (
              <div key={d} className={i === 0 || i === 6 ? 'text-gray-400 dark:text-gray-500' : ''}>
                {d}
              </div>
            ))}
          </div>

          {/* Days Grid */}
          <div className="grid grid-cols-7 gap-1.5">
            {/* Previous month filler days */}
            {Array.from({ length: firstDayOfMonth }).map((_, i) => {
              const prevDayNum = daysInPrevMonth - firstDayOfMonth + i + 1;
              return (
                <div
                  key={`prev-${i}`}
                  className="h-16 p-1 rounded-2xl bg-gray-50/40 dark:bg-gray-900/20 text-gray-300 dark:text-gray-600 text-xs font-semibold flex flex-col justify-between opacity-50"
                >
                  <span className="text-[10px] pl-1">{prevDayNum}</span>
                </div>
              );
            })}

            {/* Current month days */}
            {Array.from({ length: daysInMonth }).map((_, i) => {
              const dayNum = i + 1;
              const cellDate = new Date(year, month, dayNum);
              const cellDateStr = cellDate.toISOString().split('T')[0];
              const isToday = cellDateStr === todayStr;
              const isSelected = cellDateStr === selectedDateStr && activeTabFilter === 'selected';

              // Find orders for this date
              const dayOrders = orders.filter(o => isOrderOnDate(o, cellDate));
              const dayGallons = dayOrders.reduce((acc, o) => acc + (o.quantity || 0), 0);
              const hasRecurring = dayOrders.some(o => o.scheduleType === 'recurring_days');
              const hasPending = dayOrders.some(o => o.status !== 'delivered' && o.status !== 'cancelled');

              return (
                <button
                  key={`day-${dayNum}`}
                  type="button"
                  onClick={() => handleDateClick(dayNum)}
                  className={`h-16 sm:h-20 p-1 sm:p-1.5 rounded-2xl border text-left flex flex-col justify-between transition-all relative overflow-hidden group cursor-pointer ${
                    isSelected
                      ? 'border-blue-600 bg-blue-50/90 dark:bg-blue-950/60 ring-2 ring-blue-500/50 shadow-sm'
                      : isToday
                      ? 'border-blue-400 bg-blue-50/40 dark:bg-blue-950/30 text-gray-900 dark:text-white'
                      : dayOrders.length > 0
                      ? 'border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800/90 hover:border-blue-300'
                      : 'border-gray-100 dark:border-gray-800 bg-gray-50/30 dark:bg-gray-900/30 hover:border-gray-300 text-gray-600 dark:text-gray-400'
                  }`}
                >
                  {/* Day Number Header */}
                  <div className="flex items-center justify-between w-full">
                    <span className={`text-[11px] font-black w-5 h-5 rounded-full flex items-center justify-center ${
                      isToday 
                        ? 'bg-blue-600 text-white' 
                        : isSelected 
                        ? 'bg-blue-700 text-white' 
                        : 'text-gray-700 dark:text-gray-300'
                    }`}>
                      {dayNum}
                    </span>

                    {dayGallons > 0 && (
                      <span className="text-[9px] font-extrabold px-1 rounded-md bg-blue-100 dark:bg-blue-900/50 text-blue-700 dark:text-blue-300">
                        {dayGallons}g
                      </span>
                    )}
                  </div>

                  {/* Schedule Indicators inside Cell */}
                  <div className="w-full space-y-0.5 overflow-hidden">
                    {dayOrders.slice(0, 2).map((ord) => (
                      <div
                        key={ord.id}
                        className={`text-[9px] font-bold px-1 py-0.5 rounded truncate flex items-center gap-0.5 ${
                          ord.status === 'delivered'
                            ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
                            : ord.scheduleType === 'recurring_days'
                            ? 'bg-amber-100 text-amber-900 dark:bg-amber-950/60 dark:text-amber-300'
                            : 'bg-blue-100 text-blue-900 dark:bg-blue-950/60 dark:text-blue-300'
                        }`}
                      >
                        {ord.scheduleType === 'recurring_days' ? <Repeat size={8} className="shrink-0" /> : <Droplets size={8} className="shrink-0" />}
                        <span className="truncate">{ord.customerName?.split(' ')[0]}</span>
                      </div>
                    ))}

                    {dayOrders.length > 2 && (
                      <div className="text-[8px] font-bold text-gray-500 pl-0.5">
                        +{dayOrders.length - 2} more
                      </div>
                    )}
                  </div>
                </button>
              );
            })}
          </div>

          {/* Calendar Legend */}
          <div className="pt-3 border-t border-gray-100 dark:border-gray-800 flex flex-wrap items-center justify-between text-[11px] text-gray-500 gap-2">
            <div className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-blue-500"></span>
              <span>One-Time</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-amber-500"></span>
              <span>Recurring Suki</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500"></span>
              <span>Delivered</span>
            </div>
          </div>
        </div>

        {/* RIGHT / BOTTOM: DETAILED SCHEDULE CARDS (7 Cols on large screens) */}
        <div className="lg:col-span-6 xl:col-span-7 space-y-4">
          {/* Filter Bar */}
          <div className="bg-white dark:bg-gray-800 rounded-3xl p-4 sm:p-5 shadow-sm border border-gray-200/80 dark:border-gray-700 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={15} />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={e => setSearchQuery(e.target.value)}
                  placeholder="Search customer name, phone, address..."
                  className="w-full pl-9 pr-4 py-2 bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-xl text-xs outline-none focus:ring-2 focus:ring-blue-500 font-medium"
                />
              </div>

              {activeTabFilter === 'selected' && (
                <div className="text-xs font-bold text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-950/40 px-3 py-1.5 rounded-xl border border-blue-200 dark:border-blue-800 shrink-0">
                  Showing: {new Date(selectedDateStr).toLocaleDateString('en-US', { month: 'short', day: 'numeric', weekday: 'short' })}
                </div>
              )}
            </div>

            {/* Filter Pills */}
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 custom-scrollbar">
              {[
                { id: 'today', label: `Today's Due (${todayDeliveries.length})` },
                { id: 'all', label: `All Schedules (${orders.length})` },
                { id: 'recurring', label: `Recurring Suki Plans (${orders.filter(o => o.scheduleType === 'recurring_days').length})` },
                { id: 'onetime', label: `One-Time (${orders.filter(o => o.scheduleType === 'specific_date').length})` },
              ].map(tab => (
                <button
                  key={tab.id}
                  onClick={() => setActiveTabFilter(tab.id as any)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition-all cursor-pointer ${
                    activeTabFilter === tab.id
                      ? 'bg-blue-600 text-white shadow-sm'
                      : 'bg-gray-100 dark:bg-gray-700/60 text-gray-600 dark:text-gray-300 hover:bg-gray-200'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          {/* Detailed Cards List */}
          <div className="space-y-3.5">
            {filteredSchedules.length > 0 ? (
              filteredSchedules.map((schedule) => {
                const isRecurring = schedule.scheduleType === 'recurring_days';
                const isDelivered = schedule.status === 'delivered';
                const isOut = schedule.status === 'out_for_delivery';
                const isWashing = schedule.status === 'washing_refilling';

                return (
                  <div
                    key={schedule.id}
                    onClick={() => setSelectedSchedule(schedule)}
                    className="bg-white dark:bg-gray-800 rounded-3xl p-5 shadow-sm border border-gray-200/80 dark:border-gray-700 hover:border-blue-400 dark:hover:border-blue-600 transition-all cursor-pointer flex flex-col space-y-3 group"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2 border-b border-gray-100 dark:border-gray-800">
                      <div className="flex items-center gap-2.5">
                        <div className="w-9 h-9 rounded-2xl bg-blue-100 dark:bg-blue-900/40 text-blue-700 dark:text-blue-300 font-black text-sm flex items-center justify-center uppercase shrink-0">
                          {schedule.customerName ? schedule.customerName[0] : 'U'}
                        </div>
                        <div>
                          <div className="flex items-center gap-2">
                            <h4 className="font-extrabold text-sm text-gray-900 dark:text-white group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors">
                              {schedule.customerName}
                            </h4>
                            {isRecurring ? (
                              <span className="px-2 py-0.5 rounded-full bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 font-bold text-[10px] flex items-center gap-1">
                                <Repeat size={10} /> Suki Plan
                              </span>
                            ) : (
                              <span className="px-2 py-0.5 rounded-full bg-blue-100 dark:bg-blue-950/60 text-blue-800 dark:text-blue-300 font-bold text-[10px] flex items-center gap-1">
                                <CalendarIcon size={10} /> One-Time
                              </span>
                            )}
                          </div>
                          {schedule.contactPhone && (
                            <p className="text-xs text-gray-500 font-medium">
                              {schedule.contactPhone}
                            </p>
                          )}
                        </div>
                      </div>

                      {/* Status and Type Pills */}
                      <div className="flex items-center gap-1.5 self-start sm:self-auto">
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300 uppercase flex items-center gap-1">
                          {schedule.type === 'delivery' ? <Truck size={12} /> : <Store size={12} />}
                          {schedule.type}
                        </span>
                        <span className={`text-[10px] font-black px-2.5 py-1 rounded-full uppercase tracking-wider ${
                          schedule.status === 'pending' ? 'bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300' :
                          schedule.status === 'confirmed' ? 'bg-blue-100 text-blue-800 dark:bg-blue-900/40 dark:text-blue-300' :
                          schedule.status === 'washing_refilling' ? 'bg-indigo-100 text-indigo-800 dark:bg-indigo-900/40 dark:text-indigo-300' :
                          schedule.status === 'out_for_delivery' || schedule.status === 'ready_for_pickup' ? 'bg-purple-100 text-purple-800 dark:bg-purple-900/40 dark:text-purple-300' :
                          schedule.status === 'delivered' ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300' :
                          'bg-red-100 text-red-800 dark:bg-red-900/40 dark:text-red-300'
                        }`}>
                          {schedule.status.replace(/_/g, ' ')}
                        </span>
                      </div>
                    </div>

                    {/* Middle Info Grid */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                      <div className="space-y-1">
                        <div className="flex items-center gap-1.5 text-gray-700 dark:text-gray-300 font-bold">
                          <Droplets size={14} className="text-blue-600 dark:text-blue-400" />
                          <span>{schedule.quantity}x {schedule.gallonType === 'slim_faucet' ? 'Slim w/ Faucet' : 'Round 5-Gal'}</span>
                        </div>
                        <div className="flex items-center gap-1.5 text-gray-500 font-medium">
                          <Clock size={13} className="text-gray-400" />
                          <span>{schedule.timeSlot || 'Anytime'}</span>
                        </div>
                      </div>

                      <div className="space-y-1">
                        <div className="flex items-center gap-1.5 text-gray-700 dark:text-gray-300 font-bold">
                          <CalendarIcon size={14} className="text-indigo-600 dark:text-indigo-400" />
                          <span>
                            {isRecurring && schedule.recurringDays
                              ? `Every ${schedule.recurringDays.join(', ')}`
                              : schedule.scheduledDate 
                              ? new Date(schedule.scheduledDate).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' }) 
                              : 'Immediate'}
                          </span>
                        </div>
                        <div className="flex items-center gap-1.5 text-gray-500 font-medium">
                          <DollarSign size={13} className="text-emerald-600" />
                          <span>₱{(schedule.totalAmount || schedule.quantity * 35).toFixed(2)} ({schedule.paymentMethod?.toUpperCase() || 'COD'})</span>
                        </div>
                      </div>
                    </div>

                    {/* Address Banner */}
                    {schedule.address && (
                      <div className="p-2.5 rounded-2xl bg-gray-50 dark:bg-gray-900/60 border border-gray-100 dark:border-gray-800 text-xs text-gray-600 dark:text-gray-400 flex items-start gap-2">
                        <MapPin size={14} className="text-red-500 shrink-0 mt-0.5" />
                        <div className="min-w-0 flex-1">
                          <p className="truncate font-medium text-gray-800 dark:text-gray-200">{schedule.address}</p>
                          {schedule.landmark && (
                            <p className="text-[11px] text-gray-500 mt-0.5">Landmark: {schedule.landmark}</p>
                          )}
                        </div>
                      </div>
                    )}

                    {/* Bottom CTA Row */}
                    <div className="pt-2 flex items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedSchedule(schedule);
                        }}
                        className="px-3 py-1.5 rounded-xl bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400 hover:bg-blue-100 text-xs font-bold flex items-center gap-1.5 transition-colors"
                      >
                        <Eye size={13} /> View Details & Map Leaflet
                      </button>

                      <div className="flex items-center gap-1.5">
                        {schedule.status === 'pending' && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              updateOrderStatus(schedule.id!, 'confirmed');
                            }}
                            className="px-3 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold transition-all shadow-xs"
                          >
                            Accept
                          </button>
                        )}
                        {schedule.status === 'confirmed' && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              updateOrderStatus(schedule.id!, 'washing_refilling');
                            }}
                            className="px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold transition-all shadow-xs"
                          >
                            Refill
                          </button>
                        )}
                        {schedule.status === 'washing_refilling' && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              updateOrderStatus(schedule.id!, schedule.type === 'delivery' ? 'out_for_delivery' : 'ready_for_pickup');
                            }}
                            className="px-3 py-1.5 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-xs font-bold transition-all shadow-xs flex items-center gap-1"
                          >
                            <Truck size={12} /> Dispatch
                          </button>
                        )}
                        {schedule.status === 'out_for_delivery' && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              updateOrderStatus(schedule.id!, 'delivered');
                            }}
                            className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition-all shadow-xs flex items-center gap-1"
                          >
                            <CheckCircle size={12} /> Complete
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })
            ) : (
              <div className="bg-white dark:bg-gray-800 rounded-3xl p-10 text-center border border-gray-200/80 dark:border-gray-700 space-y-3">
                <CalendarIcon size={40} className="mx-auto text-blue-500/50" />
                <h4 className="font-extrabold text-gray-900 dark:text-white text-base">No schedules found</h4>
                <p className="text-xs text-gray-500 max-w-sm mx-auto">
                  There are no scheduled water refills matching your search filter or selected date.
                </p>
                <button
                  type="button"
                  onClick={() => setShowAddScheduleModal(true)}
                  className="px-4 py-2 rounded-2xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs shadow-md inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Plus size={14} /> Create First Schedule
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* 4. FULL DETAILED SCHEDULE INFO + LEAFLET MAP MODAL */}
      {selectedSchedule && (
        <div className="fixed inset-0 z-[9999] overflow-y-auto custom-scrollbar flex min-h-full items-center justify-center p-3 sm:p-5 md:p-6 animate-in fade-in duration-200">
          <div className="fixed inset-0 bg-slate-950/75 dark:bg-black/85 backdrop-blur-md transition-opacity" onClick={() => setSelectedSchedule(null)} />
          <div className="relative w-full max-w-2xl max-h-[calc(100vh-2.5rem)] sm:max-h-[calc(100vh-3.5rem)] bg-white dark:bg-gray-900 rounded-3xl shadow-2xl border border-gray-100/90 dark:border-gray-800 flex flex-col my-auto z-10 overflow-hidden animate-in zoom-in-95 duration-150">
            {/* Modal Header */}
            <div className="p-4 sm:p-5 bg-gradient-to-r from-blue-600 to-indigo-600 text-white flex justify-between items-start shrink-0">
              <div className="min-w-0 flex-1 pr-3">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="px-2.5 py-0.5 rounded-full bg-white/20 text-white text-[11px] font-extrabold">
                    Order #{selectedSchedule.id}
                  </span>
                  {selectedSchedule.scheduleType === 'recurring_days' ? (
                    <span className="px-2.5 py-0.5 rounded-full bg-amber-400 text-amber-950 text-[11px] font-extrabold flex items-center gap-1">
                      <Repeat size={11} /> Suki Subscription
                    </span>
                  ) : (
                    <span className="px-2.5 py-0.5 rounded-full bg-white/10 text-white text-[11px] font-extrabold">
                      One-Time Booking
                    </span>
                  )}
                </div>
                <h2 className="text-lg sm:text-xl font-black text-white mt-1.5 truncate">
                  {selectedSchedule.customerName}
                </h2>
                <p className="text-xs text-blue-100 mt-0.5">
                  Created on {new Date(selectedSchedule.createdAt || Date.now()).toLocaleString()}
                </p>
              </div>

              <button
                onClick={() => setSelectedSchedule(null)}
                className="w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-white/15 hover:bg-white/25 active:scale-95 flex items-center justify-center text-white transition-all shrink-0 cursor-pointer shadow-xs"
                title="Close"
              >
                <X size={18} />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-4 sm:p-5 space-y-4 overflow-y-auto custom-scrollbar flex-1">
              {/* Status Workflow Ribbon */}
              <div className="p-3.5 rounded-2xl bg-gray-50 dark:bg-gray-800/60 border border-gray-200/80 dark:border-gray-700/80 space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-gray-500 uppercase">Current Order Status</span>
                  <span className={`text-xs font-black px-3 py-1 rounded-full uppercase ${
                    selectedSchedule.status === 'delivered' ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300' :
                    selectedSchedule.status === 'out_for_delivery' ? 'bg-purple-100 text-purple-800 dark:bg-purple-900/40 dark:text-purple-300' :
                    selectedSchedule.status === 'washing_refilling' ? 'bg-indigo-100 text-indigo-800 dark:bg-indigo-900/40 dark:text-indigo-300' :
                    'bg-blue-100 text-blue-800 dark:bg-blue-900/40 dark:text-blue-300'
                  }`}>
                    {selectedSchedule.status.replace(/_/g, ' ')}
                  </span>
                </div>

                {/* Status Update Quick Buttons */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => updateOrderStatus(selectedSchedule.id!, 'confirmed')}
                    className={`p-2 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                      selectedSchedule.status === 'confirmed'
                        ? 'bg-blue-600 text-white border-blue-600 shadow-xs'
                        : 'bg-white dark:bg-gray-800 border-gray-200 dark:border-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-50'
                    }`}
                  >
                    1. Confirmed
                  </button>
                  <button
                    type="button"
                    onClick={() => updateOrderStatus(selectedSchedule.id!, 'washing_refilling')}
                    className={`p-2 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                      selectedSchedule.status === 'washing_refilling'
                        ? 'bg-indigo-600 text-white border-indigo-600 shadow-xs'
                        : 'bg-white dark:bg-gray-800 border-gray-200 dark:border-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-50'
                    }`}
                  >
                    2. Wash & Refill
                  </button>
                  <button
                    type="button"
                    onClick={() => updateOrderStatus(selectedSchedule.id!, 'out_for_delivery')}
                    className={`p-2 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                      selectedSchedule.status === 'out_for_delivery'
                        ? 'bg-purple-600 text-white border-purple-600 shadow-xs'
                        : 'bg-white dark:bg-gray-800 border-gray-200 dark:border-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-50'
                    }`}
                  >
                    3. Out / Dispatch
                  </button>
                  <button
                    type="button"
                    onClick={() => updateOrderStatus(selectedSchedule.id!, 'delivered')}
                    className={`p-2 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                      selectedSchedule.status === 'delivered'
                        ? 'bg-emerald-600 text-white border-emerald-600 shadow-xs'
                        : 'bg-white dark:bg-gray-800 border-gray-200 dark:border-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-50'
                    }`}
                  >
                    4. Delivered
                  </button>
                </div>
              </div>

              {/* Schedule & Quantity Details Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div className="p-3.5 rounded-2xl bg-gray-50 dark:bg-gray-800/60 border border-gray-200/80 dark:border-gray-700/80 space-y-1.5">
                  <h4 className="font-bold text-gray-900 dark:text-white flex items-center gap-1.5 text-xs uppercase text-gray-500">
                    <Droplets size={14} className="text-blue-500" /> Refill Order Specs
                  </h4>
                  <div className="space-y-1 text-gray-600 dark:text-gray-300">
                    <div className="flex justify-between">
                      <span>Gallon Count:</span>
                      <b className="text-gray-900 dark:text-white">{selectedSchedule.quantity} Gallons</b>
                    </div>
                    <div className="flex justify-between">
                      <span>Container Type:</span>
                      <b className="text-gray-900 dark:text-white">{selectedSchedule.gallonType === 'slim_faucet' ? 'Slim with Faucet' : 'Round 5-Gallon'}</b>
                    </div>
                    <div className="flex justify-between">
                      <span>Fulfillment:</span>
                      <b className="text-gray-900 dark:text-white capitalize">{selectedSchedule.type}</b>
                    </div>
                    <div className="flex justify-between">
                      <span>Total Amount:</span>
                      <b className="text-blue-600 dark:text-blue-400 font-extrabold">₱{(selectedSchedule.totalAmount || selectedSchedule.quantity * 35).toFixed(2)}</b>
                    </div>
                    <div className="flex justify-between">
                      <span>Payment Mode:</span>
                      <b className="text-gray-900 dark:text-white uppercase">{selectedSchedule.paymentMethod || 'COD'}</b>
                    </div>
                  </div>
                </div>

                <div className="p-3.5 rounded-2xl bg-gray-50 dark:bg-gray-800/60 border border-gray-200/80 dark:border-gray-700/80 space-y-1.5">
                  <h4 className="font-bold text-gray-900 dark:text-white flex items-center gap-1.5 text-xs uppercase text-gray-500">
                    <CalendarDays size={14} className="text-indigo-500" /> Timing & Frequency
                  </h4>
                  <div className="space-y-1 text-gray-600 dark:text-gray-300">
                    <div className="flex justify-between">
                      <span>Schedule Type:</span>
                      <b className="text-gray-900 dark:text-white">{selectedSchedule.scheduleType === 'recurring_days' ? 'Weekly Recurring' : 'Single Delivery'}</b>
                    </div>
                    {selectedSchedule.scheduleType === 'recurring_days' ? (
                      <div className="flex justify-between">
                        <span>Refill Days:</span>
                        <b className="text-amber-600 dark:text-amber-400 font-bold">{selectedSchedule.recurringDays?.join(', ')}</b>
                      </div>
                    ) : (
                      <div className="flex justify-between">
                        <span>Delivery Date:</span>
                        <b className="text-gray-900 dark:text-white">{selectedSchedule.scheduledDate || 'Today'}</b>
                      </div>
                    )}
                    <div className="flex justify-between">
                      <span>Time Window:</span>
                      <b className="text-gray-900 dark:text-white">{selectedSchedule.timeSlot || 'Anytime / Rush'}</b>
                    </div>
                    {selectedSchedule.notes && (
                      <div className="pt-1 border-t border-gray-200 dark:border-gray-700">
                        <span className="text-gray-500">Notes: </span>
                        <span className="font-medium text-gray-900 dark:text-white">{selectedSchedule.notes}</span>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Customer & Location Section */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-bold text-gray-500 uppercase flex items-center gap-1.5">
                    <MapPin size={14} className="text-red-500" /> Customer Delivery Location & Leaflet Pin
                  </h4>
                  {selectedSchedule.contactPhone && (
                    <div className="flex items-center gap-2">
                      <a
                        href={`tel:${selectedSchedule.contactPhone}`}
                        className="px-2.5 py-1 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 text-xs font-bold flex items-center gap-1 hover:bg-emerald-100"
                      >
                        <Phone size={12} /> Call: {selectedSchedule.contactPhone}
                      </a>
                    </div>
                  )}
                </div>

                {/* Address details card */}
                <div className="p-3.5 rounded-2xl bg-blue-50/50 dark:bg-blue-950/30 border border-blue-100 dark:border-blue-900/40 text-xs space-y-1">
                  <p className="font-bold text-gray-900 dark:text-white">{selectedSchedule.address || 'Standard Poblacion Area'}</p>
                  {selectedSchedule.landmark && (
                    <p className="text-gray-600 dark:text-gray-400"><b>Landmark / Gate:</b> {selectedSchedule.landmark}</p>
                  )}
                </div>

                {/* EMBEDDED LEAFLET MAP */}
                <ScheduleLeafletMap order={selectedSchedule} height="260px" />
              </div>
            </div>

            {/* Modal Bottom Actions */}
            <div className="p-3.5 sm:p-4 bg-gray-50 dark:bg-gray-800/90 border-t border-gray-200 dark:border-gray-700/80 flex flex-wrap items-center justify-between gap-3 shrink-0">
              <div className="text-xs text-gray-500">
                Coordinates: <b>{(selectedSchedule.lat || DEFAULT_STATION_COORDS.lat).toFixed(4)}, {(selectedSchedule.lng || DEFAULT_STATION_COORDS.lng).toFixed(4)}</b>
              </div>

              <div className="flex items-center gap-2">
                <a
                  href={`https://www.google.com/maps/dir/?api=1&destination=${selectedSchedule.lat || DEFAULT_STATION_COORDS.lat},${selectedSchedule.lng || DEFAULT_STATION_COORDS.lng}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-4 py-2 rounded-xl bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 text-gray-800 dark:text-gray-200 font-bold text-xs flex items-center gap-1.5 transition-all"
                >
                  <ExternalLink size={13} /> Open Directions
                </a>
                <button
                  type="button"
                  onClick={() => setSelectedSchedule(null)}
                  className="px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs shadow-md transition-all cursor-pointer"
                >
                  Done
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 5. ADD NEW SCHEDULE MODAL */}
      {showAddScheduleModal && (
        <div className="fixed inset-0 z-[9999] overflow-y-auto custom-scrollbar flex min-h-full items-center justify-center p-3 sm:p-5 md:p-6 animate-in fade-in duration-200">
          <div className="fixed inset-0 bg-slate-950/75 dark:bg-black/85 backdrop-blur-md transition-opacity" onClick={() => setShowAddScheduleModal(false)} />
          <div className="relative w-full max-w-xl max-h-[calc(100vh-2.5rem)] sm:max-h-[calc(100vh-3.5rem)] bg-white dark:bg-gray-900 rounded-3xl shadow-2xl border border-gray-100/90 dark:border-gray-800 flex flex-col my-auto z-10 overflow-hidden animate-in zoom-in-95 duration-150">
            <div className="p-4 sm:p-5 bg-gradient-to-r from-blue-600 to-indigo-600 text-white flex justify-between items-start shrink-0">
              <div>
                <h2 className="text-lg sm:text-xl font-black text-white flex items-center gap-2">
                  <Plus className="text-blue-200" /> Book / Create Water Schedule
                </h2>
                <p className="text-xs text-blue-100 mt-0.5">
                  Register a new recurring Suki refill plan or a one-time customer delivery.
                </p>
              </div>
              <button
                onClick={() => setShowAddScheduleModal(false)}
                className="w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center text-white transition-all cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleCreateSchedule} className="p-4 sm:p-5 space-y-4 text-xs overflow-y-auto custom-scrollbar flex-1">
              {/* Customer Info */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-gray-700 dark:text-gray-300 mb-1">Customer Name *</label>
                  <input
                    type="text"
                    required
                    value={newSchedule.customerName}
                    onChange={e => setNewSchedule({ ...newSchedule, customerName: e.target.value })}
                    placeholder="e.g. Aling Juana Gomez"
                    className="w-full bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-xl px-3 py-2 outline-none focus:ring-2 focus:ring-blue-500 font-medium"
                  />
                </div>
                <div>
                  <label className="block font-bold text-gray-700 dark:text-gray-300 mb-1">Contact Phone</label>
                  <input
                    type="tel"
                    value={newSchedule.contactPhone}
                    onChange={e => setNewSchedule({ ...newSchedule, contactPhone: e.target.value })}
                    placeholder="e.g. 0917-123-4567"
                    className="w-full bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-xl px-3 py-2 outline-none focus:ring-2 focus:ring-blue-500 font-medium"
                  />
                </div>
              </div>

              {/* Address & Landmark */}
              <div>
                <label className="block font-bold text-gray-700 dark:text-gray-300 mb-1">Delivery Address</label>
                <input
                  type="text"
                  value={newSchedule.address}
                  onChange={e => setNewSchedule({ ...newSchedule, address: e.target.value })}
                  placeholder="e.g. Block 12 Lot 4, Sunflower St., Poblacion"
                  className="w-full bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-xl px-3 py-2 outline-none focus:ring-2 focus:ring-blue-500 font-medium"
                />
              </div>

              <div>
                <label className="block font-bold text-gray-700 dark:text-gray-300 mb-1">Landmark / Note</label>
                <input
                  type="text"
                  value={newSchedule.landmark}
                  onChange={e => setNewSchedule({ ...newSchedule, landmark: e.target.value })}
                  placeholder="e.g. Near Brgy Hall, green gate"
                  className="w-full bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-xl px-3 py-2 outline-none focus:ring-2 focus:ring-blue-500 font-medium"
                />
              </div>

              {/* Schedule Type Selection */}
              <div>
                <label className="block font-bold text-gray-700 dark:text-gray-300 mb-1.5">Schedule Frequency</label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setNewSchedule({ ...newSchedule, scheduleType: 'specific_date' })}
                    className={`p-3 rounded-2xl border text-left transition-all cursor-pointer ${
                      newSchedule.scheduleType === 'specific_date'
                        ? 'border-blue-500 bg-blue-50 dark:bg-blue-950/40 text-blue-900 dark:text-blue-200 font-bold'
                        : 'border-gray-200 dark:border-gray-700 text-gray-700 dark:text-gray-300'
                    }`}
                  >
                    <div className="font-bold flex items-center gap-1.5">
                      <CalendarIcon size={14} className="text-blue-600" /> One-Time Delivery
                    </div>
                    <div className="text-[11px] text-gray-500 mt-0.5">Specific calendar date</div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setNewSchedule({ ...newSchedule, scheduleType: 'recurring_days' })}
                    className={`p-3 rounded-2xl border text-left transition-all cursor-pointer ${
                      newSchedule.scheduleType === 'recurring_days'
                        ? 'border-blue-500 bg-blue-50 dark:bg-blue-950/40 text-blue-900 dark:text-blue-200 font-bold'
                        : 'border-gray-200 dark:border-gray-700 text-gray-700 dark:text-gray-300'
                    }`}
                  >
                    <div className="font-bold flex items-center gap-1.5">
                      <Repeat size={14} className="text-amber-600" /> Recurring Suki Plan
                    </div>
                    <div className="text-[11px] text-gray-500 mt-0.5">Repeats every week</div>
                  </button>
                </div>
              </div>

              {/* Date or Recurring Days input */}
              {newSchedule.scheduleType === 'specific_date' ? (
                <div>
                  <label className="block font-bold text-gray-700 dark:text-gray-300 mb-1">Target Date</label>
                  <input
                    type="date"
                    required
                    value={newSchedule.scheduledDate}
                    onChange={e => setNewSchedule({ ...newSchedule, scheduledDate: e.target.value })}
                    className="w-full bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-xl px-3 py-2 outline-none focus:ring-2 focus:ring-blue-500 font-medium"
                  />
                </div>
              ) : (
                <div>
                  <label className="block font-bold text-gray-700 dark:text-gray-300 mb-1.5">Select Recurring Days</label>
                  <div className="grid grid-cols-7 gap-1">
                    {['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'].map(d => {
                      const isSel = newSchedule.recurringDays.includes(d);
                      return (
                        <button
                          key={d}
                          type="button"
                          onClick={() => toggleRecurringDay(d)}
                          className={`py-2 rounded-xl text-center text-[10px] uppercase font-bold transition-all cursor-pointer ${
                            isSel
                              ? 'bg-blue-600 text-white shadow-xs'
                              : 'bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300 hover:bg-gray-200'
                          }`}
                        >
                          {d.substring(0, 3)}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Gallon Specs */}
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block font-bold text-gray-700 dark:text-gray-300 mb-1">Gallon Count</label>
                  <input
                    type="number"
                    min="1"
                    value={newSchedule.quantity}
                    onChange={e => {
                      const q = Math.max(1, parseInt(e.target.value) || 1);
                      setNewSchedule({ ...newSchedule, quantity: q, totalAmount: q * 35 });
                    }}
                    className="w-full bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-xl px-3 py-2 outline-none focus:ring-2 focus:ring-blue-500 font-medium"
                  />
                </div>
                <div>
                  <label className="block font-bold text-gray-700 dark:text-gray-300 mb-1">Gallon Type</label>
                  <select
                    value={newSchedule.gallonType}
                    onChange={e => setNewSchedule({ ...newSchedule, gallonType: e.target.value })}
                    className="w-full bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-xl px-3 py-2 outline-none focus:ring-2 focus:ring-blue-500 font-medium"
                  >
                    <option value="slim_faucet">Slim w/ Faucet</option>
                    <option value="round">Round 5-Gal</option>
                  </select>
                </div>
                <div className="col-span-2 sm:col-span-1">
                  <label className="block font-bold text-gray-700 dark:text-gray-300 mb-1">Total (₱)</label>
                  <input
                    type="number"
                    value={newSchedule.totalAmount}
                    onChange={e => setNewSchedule({ ...newSchedule, totalAmount: parseFloat(e.target.value) || 0 })}
                    className="w-full bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-xl px-3 py-2 outline-none focus:ring-2 focus:ring-blue-500 font-medium"
                  />
                </div>
              </div>

              {/* Submit Buttons */}
              <div className="pt-3 border-t border-gray-200 dark:border-gray-700 flex justify-end gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => setShowAddScheduleModal(false)}
                  className="px-4 py-2.5 rounded-xl bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 text-gray-700 dark:text-gray-300 font-bold text-xs cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-6 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-black text-xs shadow-md transition-all cursor-pointer"
                >
                  Save Schedule
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
