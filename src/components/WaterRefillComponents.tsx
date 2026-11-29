import React, { useState, useEffect, useRef } from 'react';
import L from 'leaflet';
import { 
  Droplets, MapPin, Calendar, Clock, CheckCircle, AlertTriangle, 
  X, Search, ChevronRight, ChevronLeft, ArrowRight, RotateCcw, 
  Phone, User, Check, Sparkles, Navigation, Truck, Plus, Minus,
  CreditCard, QrCode, Shield, RefreshCw, Layers, SlidersHorizontal,
  Info, ExternalLink, CalendarDays, Repeat, CheckCircle2, Store,
  Boxes, DollarSign, FileText, ShoppingBag, Banknote, Smartphone,
  Calculator, Receipt, Zap, FastForward, UserCheck, PhoneCall,
  Flame, CheckSquare
} from 'lucide-react';
import { WaterOrder, User as UserType, WaterStationSettings } from '../types';
import { 
  loadStoreWaterSettings, 
  getDefaultWaterSettings, 
  WaterStationSettingsView,
  DEFAULT_STATION_COORDS,
  WATER_PRICING
} from './WaterStationSettingsView';
import { CustomerScheduleView } from './CustomerScheduleView';
export { WaterAdminView } from './WaterAdminView';

// --- CUSTOM SVG LEAFLET MARKERS ---
const createCustomIcon = (type: 'station' | 'customer' | 'rider') => {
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
      <div style="background:#ef4444;color:white;width:38px;height:38px;border-radius:50%;display:flex;align-items:center;justify-content:center;box-shadow:0 4px 12px rgba(239,68,68,0.4);border:3px solid white;animation:pulse 2s infinite;">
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
    className: 'custom-leaflet-marker',
    iconSize: [38, 38],
    iconAnchor: [19, 19],
    popupAnchor: [0, -20]
  });
};

// ==========================================
// 1. LEAFLET LOCATION PICKER COMPONENT
// ==========================================
interface LeafletPickerProps {
  initialLat?: number;
  initialLng?: number;
  onLocationSelect: (loc: { lat: number; lng: number; addressSuggestion?: string }) => void;
  height?: string;
  readonly?: boolean;
}

export const LeafletLocationPicker: React.FC<LeafletPickerProps> = ({
  initialLat = 14.5648,
  initialLng = 121.0315,
  onLocationSelect,
  height = '320px',
  readonly = false
}) => {
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const markerRef = useRef<L.Marker | null>(null);
  const [coords, setCoords] = useState<{ lat: number; lng: number }>({ lat: initialLat, lng: initialLng });
  const [isLocating, setIsLocating] = useState(false);

  // Preset Philippines locations for quick pinpointing
  const PRESETS = [
    { name: 'Poblacion (Station Hub)', lat: 14.5648, lng: 121.0315 },
    { name: 'San Antonio', lat: 14.5880, lng: 121.0620 },
    { name: 'Diliman / QC', lat: 14.6538, lng: 121.0685 },
    { name: 'BGC / Taguig', lat: 14.5547, lng: 121.0475 },
    { name: 'Kapitolyo Pasig', lat: 14.5732, lng: 121.0592 },
  ];

  useEffect(() => {
    if (!mapContainerRef.current) return;

    // Clean up if already exists
    if (mapInstanceRef.current) {
      mapInstanceRef.current.remove();
      mapInstanceRef.current = null;
    }

    const map = L.map(mapContainerRef.current, {
      center: [coords.lat, coords.lng],
      zoom: 15,
      zoomControl: true,
    });

    mapInstanceRef.current = map;

    // Standard OpenStreetMap Tiles
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
      maxZoom: 19
    }).addTo(map);

    // Marker
    const customerIcon = createCustomIcon('customer');
    const marker = L.marker([coords.lat, coords.lng], {
      icon: customerIcon,
      draggable: !readonly,
    }).addTo(map);

    markerRef.current = marker;

    if (!readonly) {
      marker.bindPopup('<b>Your Delivery Location</b><br/>Drag pin or click map to adjust.').openPopup();

      marker.on('dragend', () => {
        const pos = marker.getLatLng();
        setCoords({ lat: pos.lat, lng: pos.lng });
        onLocationSelect({ lat: pos.lat, lng: pos.lng });
      });

      map.on('click', (e: L.LeafletMouseEvent) => {
        marker.setLatLng(e.latlng);
        setCoords({ lat: e.latlng.lat, lng: e.latlng.lng });
        onLocationSelect({ lat: e.latlng.lat, lng: e.latlng.lng });
      });
    }

    // Force tile recalculation on load
    setTimeout(() => {
      map.invalidateSize();
    }, 200);

    return () => {
      map.remove();
      mapInstanceRef.current = null;
    };
  }, []);

  // Pan to preset location
  const handleSelectPreset = (presetLat: number, presetLng: number, name: string) => {
    setCoords({ lat: presetLat, lng: presetLng });
    if (markerRef.current && mapInstanceRef.current) {
      markerRef.current.setLatLng([presetLat, presetLng]);
      mapInstanceRef.current.flyTo([presetLat, presetLng], 16);
    }
    onLocationSelect({ lat: presetLat, lng: presetLng, addressSuggestion: name });
  };

  // Locate user with GPS
  const handleGetLocation = () => {
    if (!navigator.geolocation) {
      alert('Geolocation is not supported by your browser.');
      return;
    }
    setIsLocating(true);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setIsLocating(false);
        const { latitude, longitude } = position.coords;
        setCoords({ lat: latitude, lng: longitude });
        if (markerRef.current && mapInstanceRef.current) {
          markerRef.current.setLatLng([latitude, longitude]);
          mapInstanceRef.current.flyTo([latitude, longitude], 17);
        }
        onLocationSelect({ lat: latitude, lng: longitude, addressSuggestion: 'Current GPS Location' });
      },
      (error) => {
        setIsLocating(false);
        alert('Could not access GPS location. You can drag the pin on the map instead.');
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  };

  return (
    <div className="space-y-2">
      <div className="relative rounded-2xl overflow-hidden border border-gray-200 dark:border-gray-700 shadow-inner">
        <div ref={mapContainerRef} style={{ height, width: '100%', minHeight: '260px' }} />
        
        {!readonly && (
          <div className="absolute top-3 right-3 z-[1000] flex flex-col gap-2">
            <button
              type="button"
              onClick={handleGetLocation}
              disabled={isLocating}
              className="flex items-center gap-1.5 px-3 py-2 bg-white/95 dark:bg-gray-900/95 backdrop-blur text-blue-600 dark:text-blue-400 text-xs font-bold rounded-xl shadow-lg border border-blue-100 dark:border-blue-900/40 hover:bg-blue-50 transition-all active:scale-95"
            >
              <Navigation size={14} className={isLocating ? 'animate-spin' : ''} />
              {isLocating ? 'Locating...' : 'My GPS Location'}
            </button>
          </div>
        )}

        <div className="absolute bottom-3 left-3 z-[1000] bg-white/90 dark:bg-gray-900/90 backdrop-blur px-3 py-1.5 rounded-lg border border-gray-200/80 dark:border-gray-700 shadow-sm text-[11px] font-mono text-gray-700 dark:text-gray-300 flex items-center gap-1.5">
          <MapPin size={12} className="text-red-500" />
          <span>Pin: {coords.lat.toFixed(4)}, {coords.lng.toFixed(4)}</span>
        </div>
      </div>

      {!readonly && (
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 custom-scrollbar text-xs">
          <span className="text-gray-400 text-[11px] font-medium shrink-0">Quick Area:</span>
          {PRESETS.map((p, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => handleSelectPreset(p.lat, p.lng, p.name)}
              className="px-2.5 py-1 rounded-lg bg-gray-100 dark:bg-gray-800 hover:bg-blue-50 dark:hover:bg-blue-900/30 text-gray-700 dark:text-gray-300 hover:text-blue-600 text-xs font-semibold whitespace-nowrap transition-colors border border-transparent hover:border-blue-200"
            >
              {p.name}
            </button>
          ))}
        </div>
      )}
    </div>
  );
};

// ==========================================
// 2. LEAFLET ORDER TRACKER MAP
// ==========================================
interface LeafletTrackerMapProps {
  customerLat: number;
  customerLng: number;
  customerName?: string;
  orderStatus: string;
}

export const LeafletOrderTrackerMap: React.FC<LeafletTrackerMapProps> = ({
  customerLat,
  customerLng,
  customerName = 'Customer Doorstep',
  orderStatus
}) => {
  const mapContainerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!mapContainerRef.current) return;

    const stationLat = DEFAULT_STATION_COORDS.lat;
    const stationLng = DEFAULT_STATION_COORDS.lng;

    // Calculate rider intermediate position depending on status
    let riderLat = stationLat;
    let riderLng = stationLng;
    if (orderStatus === 'out_for_delivery') {
      // 65% towards customer
      riderLat = stationLat + (customerLat - stationLat) * 0.65;
      riderLng = stationLng + (customerLng - stationLng) * 0.65;
    } else if (orderStatus === 'delivered') {
      riderLat = customerLat;
      riderLng = customerLng;
    }

    const bounds = L.latLngBounds([
      [stationLat, stationLng],
      [customerLat, customerLng],
    ]);

    const map = L.map(mapContainerRef.current, {
      zoomControl: true,
    }).fitBounds(bounds, { padding: [40, 40] });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap',
      maxZoom: 19
    }).addTo(map);

    // Station Marker
    L.marker([stationLat, stationLng], { icon: createCustomIcon('station') })
      .addTo(map)
      .bindPopup(`<b>${DEFAULT_STATION_COORDS.name}</b><br/>Origin Station`)
      .openPopup();

    // Customer Marker
    L.marker([customerLat, customerLng], { icon: createCustomIcon('customer') })
      .addTo(map)
      .bindPopup(`<b>${customerName}</b><br/>Delivery Destination`);

    // Rider Marker (if active or dispatched)
    if (orderStatus === 'out_for_delivery' || orderStatus === 'washing_refilling') {
      L.marker([riderLat, riderLng], { icon: createCustomIcon('rider') })
        .addTo(map)
        .bindPopup(`<b>Delivery Rider (Kuya Jun)</b><br/>En route with your water gallons!`);
    }

    // Connect with Route Polyline
    L.polyline(
      [
        [stationLat, stationLng],
        [riderLat, riderLng],
        [customerLat, customerLng],
      ],
      {
        color: '#2563eb',
        weight: 4,
        opacity: 0.8,
        dashArray: '8, 8',
      }
    ).addTo(map);

    setTimeout(() => {
      map.invalidateSize();
    }, 200);

    return () => {
      map.remove();
    };
  }, [customerLat, customerLng, orderStatus]);

  return (
    <div className="relative rounded-2xl overflow-hidden border border-gray-200 dark:border-gray-700 shadow-sm bg-gray-100 dark:bg-gray-900">
      <div ref={mapContainerRef} style={{ height: '220px', width: '100%' }} />
      <div className="absolute top-3 left-3 z-[1000] bg-white/95 dark:bg-gray-900/95 backdrop-blur-sm px-3 py-1.5 rounded-xl shadow-md border border-gray-200 dark:border-gray-700 text-xs font-bold flex items-center gap-2">
        <span className="w-2 h-2 rounded-full bg-emerald-500 animate-ping" />
        <span className="text-gray-900 dark:text-white">Live Refill Route</span>
      </div>
    </div>
  );
};

// ==========================================
// 3. LIVE ORDER TRACKING MODAL FOR CUSTOMER
// ==========================================
interface OrderTrackerModalProps {
  order: WaterOrder;
  onClose: () => void;
  onCancelOrder?: (orderId: number) => void;
  db?: any;
}

export const OrderTrackerModal: React.FC<OrderTrackerModalProps> = ({
  order: initialOrder,
  onClose,
  onCancelOrder,
  db
}) => {
  const [order, setOrder] = useState<WaterOrder>(initialOrder);
  const [stationSettings, setStationSettings] = useState<WaterStationSettings | null>(null);

  useEffect(() => {
    setOrder(initialOrder);
  }, [initialOrder]);

  // Load station settings for dynamic hotline and rider info
  useEffect(() => {
    if (db) {
      loadStoreWaterSettings(db, initialOrder.storeId || 'DEMO-STORE-1').then(setStationSettings);
    }
  }, [db, initialOrder.storeId]);

  // Real-time synchronization: poll local cache if db is available
  useEffect(() => {
    if (!db || !initialOrder.id) return;
    const interval = setInterval(async () => {
      try {
        const fresh = await db.waterOrders.get(initialOrder.id);
        if (fresh) {
          setOrder(fresh);
        }
      } catch (e) {
        // silent error handling
      }
    }, 1500);
    return () => clearInterval(interval);
  }, [db, initialOrder.id]);

  const steps = [
    { 
      key: 'pending', 
      title: 'Placed', 
      desc: 'Waiting for station confirmation', 
      icon: Clock 
    },
    { 
      key: 'confirmed', 
      title: 'Confirmed', 
      desc: 'Order confirmed & queued for refilling', 
      icon: CheckCircle2 
    },
    { 
      key: 'washing_refilling', 
      title: 'Purifying', 
      desc: 'Sanitizing bottles & 16-stage water filtration', 
      icon: Droplets 
    },
    { 
      key: 'out_for_delivery', 
      title: order.type === 'delivery' ? 'Dispatched' : 'Ready', 
      desc: order.type === 'delivery' ? 'Rider is on the way to your address' : 'Ready for pickup at station counter', 
      icon: order.type === 'delivery' ? Truck : Store 
    },
    { 
      key: 'delivered', 
      title: order.type === 'delivery' ? 'Delivered' : 'Picked-up', 
      desc: 'Order complete. Enjoy pure fresh water!', 
      icon: CheckCircle 
    },
  ];

  const getStepIndex = (status: string) => {
    switch (status) {
      case 'pending': return 0;
      case 'confirmed': return 1;
      case 'washing_refilling': return 2;
      case 'out_for_delivery': 
      case 'ready_for_pickup': return 3;
      case 'delivered': return 4;
      case 'cancelled': return -1;
      default: return 0;
    }
  };

  const currentStepIdx = getStepIndex(order.status);
  const isCancelled = order.status === 'cancelled';

  const stationName = stationSettings?.stationName || DEFAULT_STATION_COORDS.name;
  const stationAddress = stationSettings?.stationAddress || DEFAULT_STATION_COORDS.address;
  const stationPhone = stationSettings?.contactPhone || DEFAULT_STATION_COORDS.phone;
  const emergencyPhone = stationSettings?.emergencyPhone || DEFAULT_STATION_COORDS.emergencyPhone;

  return (
    <div className="fixed inset-0 z-[9999] overflow-y-auto custom-scrollbar flex min-h-full items-center justify-center p-3 sm:p-5 md:p-6 animate-in fade-in duration-200">
      <div className="fixed inset-0 bg-slate-950/75 dark:bg-black/85 backdrop-blur-md transition-opacity" onClick={onClose} />
      <div className="relative w-full max-w-2xl max-h-[calc(100vh-2.5rem)] sm:max-h-[calc(100vh-3.5rem)] bg-white dark:bg-gray-900 rounded-3xl shadow-2xl border border-gray-100/90 dark:border-gray-800 flex flex-col my-auto z-10 overflow-hidden animate-in zoom-in-95 duration-150">
        {/* Fixed Header */}
        <div className="p-4 sm:p-5 bg-gradient-to-r from-blue-600 via-blue-700 to-indigo-700 text-white flex justify-between items-start shrink-0">
          <div className="min-w-0 flex-1 pr-3">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="px-2.5 py-0.5 rounded-full bg-white/20 text-[11px] font-extrabold uppercase tracking-wide">
                Order #{order.id || 'REQ'}
              </span>
              {order.isAdvancedDelivery && (
                <span className="px-2 py-0.5 rounded-full bg-amber-400 text-gray-900 text-[10px] font-black uppercase tracking-wide flex items-center gap-1">
                  ⚡ Advanced Delivery
                </span>
              )}
              <span className="text-[11px] text-blue-100 font-medium">
                {new Date(order.createdAt).toLocaleDateString()} at {new Date(order.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
              </span>
            </div>
            <h2 className="text-lg sm:text-xl font-black mt-1.5 flex items-center gap-2 text-white">
              <Droplets className="text-blue-200 shrink-0" size={22} />
              <span>Tracking Water Order</span>
            </h2>
            <div className="text-xs text-blue-100 mt-1 font-medium flex items-center gap-1.5 flex-wrap">
              <span>{order.quantity} {order.quantity > 1 ? 'Gallons' : 'Gallon'}</span>
              <span>•</span>
              <span>{order.gallonType === 'slim_faucet' ? 'Slim with Faucet' : order.gallonType === 'round' ? 'Round 5-Gal' : 'Standard Container'}</span>
              <span>•</span>
              <span className="inline-flex items-center gap-1 font-bold bg-white/10 px-2 py-0.5 rounded-md">
                {order.type === 'delivery' ? <Truck size={12} /> : <Store size={12} />}
                {order.type === 'delivery' ? 'Home Delivery' : 'Store Pick-up'}
              </span>
            </div>
          </div>

          <button 
            onClick={onClose} 
            className="w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-white/15 hover:bg-white/25 active:scale-95 flex items-center justify-center text-white transition-all shrink-0 cursor-pointer shadow-xs"
            title="Close tracker"
          >
            <X size={18} />
          </button>
        </div>

        {/* Scrollable Content Body */}
        <div className="p-4 sm:p-5 space-y-4 overflow-y-auto custom-scrollbar flex-1">
          {/* Status Tracker Stepper */}
          {isCancelled ? (
            <div className="p-4 rounded-2xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 flex items-center gap-3 text-red-700 dark:text-red-300">
              <AlertTriangle className="shrink-0" size={24} />
              <div>
                <h4 className="font-bold text-sm">Order Cancelled</h4>
                <p className="text-xs mt-0.5">This water delivery request has been cancelled.</p>
              </div>
            </div>
          ) : (
            <div className="bg-gray-50 dark:bg-gray-800/80 p-4 sm:p-5 rounded-2xl border border-gray-200/80 dark:border-gray-700/80 shadow-xs">
              <div className="relative flex justify-between items-start px-1 sm:px-2">
                {/* Connecting Line */}
                <div className="absolute top-4 left-6 right-6 h-1 bg-gray-200 dark:bg-gray-700 -z-0">
                  <div 
                    className="h-full bg-blue-600 transition-all duration-500 rounded-full"
                    style={{ width: `${(Math.max(0, currentStepIdx) / (steps.length - 1)) * 100}%` }}
                  />
                </div>

                {steps.map((step, idx) => {
                  const Icon = step.icon;
                  const isDone = currentStepIdx > idx;
                  const isCurrent = currentStepIdx === idx;
                  return (
                    <div key={idx} className="flex flex-col items-center text-center relative z-10 w-16 sm:w-20">
                      <div className={`w-8 h-8 sm:w-9 sm:h-9 rounded-full flex items-center justify-center font-bold text-xs sm:text-sm transition-all ${
                        isDone 
                          ? 'bg-blue-600 text-white shadow-sm' 
                          : isCurrent 
                          ? 'bg-blue-600 text-white ring-4 ring-blue-100 dark:ring-blue-900/60 shadow-md scale-105' 
                          : 'bg-white dark:bg-gray-800 border-2 border-gray-300 dark:border-gray-600 text-gray-400'
                      }`}>
                        {isDone ? <Check size={14} strokeWidth={3} /> : <Icon size={14} />}
                      </div>
                      <span className={`text-[10px] sm:text-[11px] font-bold mt-1.5 leading-tight ${
                        isCurrent ? 'text-blue-600 dark:text-blue-400' : isDone ? 'text-gray-800 dark:text-gray-200' : 'text-gray-400'
                      }`}>
                        {step.title}
                      </span>
                    </div>
                  );
                })}
              </div>

              <div className="mt-4 pt-3 border-t border-gray-200 dark:border-gray-700/60 flex items-center justify-between text-xs">
                <span className="text-gray-500 font-medium">Status Update:</span>
                <span className="font-bold text-blue-600 dark:text-blue-400 flex items-center gap-1.5 text-right">
                  <span className="w-2 h-2 rounded-full bg-blue-500 animate-ping shrink-0" />
                  <span>{steps[currentStepIdx]?.desc || 'Processing order'}</span>
                </span>
              </div>
            </div>
          )}

          {/* Leaflet Live Map Tracking */}
          {order.type === 'delivery' && (
            <div className="space-y-1.5">
              <div className="flex justify-between items-center px-1">
                <h3 className="text-xs sm:text-sm font-bold text-gray-900 dark:text-white flex items-center gap-1.5">
                  <MapPin size={15} className="text-blue-600" />
                  Live Delivery Map
                </h3>
                <span className="text-[11px] text-gray-500 font-medium">
                  {order.status === 'out_for_delivery' ? 'Estimated arrival: 15–20 mins' : 'Target destination point'}
                </span>
              </div>
              <LeafletOrderTrackerMap
                customerLat={order.lat || DEFAULT_STATION_COORDS.lat + 0.008}
                customerLng={order.lng || DEFAULT_STATION_COORDS.lng + 0.006}
                customerName={order.customerName}
                orderStatus={order.status}
              />
            </div>
          )}

          {/* Station & Rider Hotline */}
          <div className="grid sm:grid-cols-2 gap-3">
            {/* Station Call Card */}
            <div className="p-3.5 rounded-2xl bg-blue-50/70 dark:bg-blue-950/30 border border-blue-100 dark:border-blue-900/40 space-y-2">
              <div className="flex items-center gap-1.5 text-[11px] font-bold text-blue-800 dark:text-blue-300 uppercase">
                <Store size={13} /> Refilling Station Hotline
              </div>
              <div>
                <p className="font-bold text-gray-900 dark:text-white text-xs">{stationName}</p>
                <p className="text-[11px] text-gray-600 dark:text-gray-400 mt-0.5">{stationAddress}</p>
              </div>
              <div className="flex flex-wrap gap-2 pt-1">
                <a 
                  href={`tel:${stationPhone}`}
                  className="inline-flex items-center gap-1 text-xs font-bold px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl transition-colors shadow-xs"
                >
                  <Phone size={11} /> Call Station ({stationPhone})
                </a>
                {emergencyPhone && (
                  <a 
                    href={`tel:${emergencyPhone}`}
                    className="inline-flex items-center gap-1 text-xs font-bold px-3 py-1.5 bg-amber-600 hover:bg-amber-700 text-white rounded-xl transition-colors shadow-xs"
                    title="Emergency / Urgent Hotline"
                  >
                    <Phone size={11} /> Hotline 2
                  </a>
                )}
              </div>
            </div>

            {/* Rider Call Card */}
            <div className="p-3.5 rounded-2xl bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-100 dark:border-emerald-900/40 space-y-2">
              <div className="flex items-center gap-1.5 text-[11px] font-bold text-emerald-800 dark:text-emerald-300 uppercase">
                <Truck size={13} /> Delivery Rider Assigned
              </div>
              {order.riderName || order.riderPhone ? (
                <>
                  <div>
                    <p className="font-bold text-gray-900 dark:text-white text-xs">
                      {order.riderName || 'Station Delivery Rider'} {order.riderVehicle ? `(${order.riderVehicle})` : ''}
                    </p>
                    <p className="text-[11px] text-gray-600 dark:text-gray-400 mt-0.5">
                      {order.riderPlate ? `Plate: ${order.riderPlate} • ` : ''}Phone: {order.riderPhone || 'Station Dispatch'}
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2 pt-1">
                    {order.riderPhone && (
                      <>
                        <a 
                          href={`tel:${order.riderPhone}`}
                          className="inline-flex items-center gap-1 text-xs font-bold px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl transition-colors shadow-xs"
                        >
                          <Phone size={11} /> Call Rider
                        </a>
                        <a 
                          href={`sms:${order.riderPhone}`}
                          className="inline-flex items-center gap-1 text-xs font-bold px-3 py-1.5 bg-emerald-700 hover:bg-emerald-800 text-white rounded-xl transition-colors shadow-xs"
                        >
                          <Smartphone size={11} /> SMS Rider
                        </a>
                      </>
                    )}
                  </div>
                </>
              ) : (
                <>
                  <div>
                    <p className="font-bold text-gray-900 dark:text-white text-xs">Dispatching Station Rider...</p>
                    <p className="text-[11px] text-gray-600 dark:text-gray-400 mt-0.5">
                      A delivery rider will be assigned once purification is complete.
                    </p>
                  </div>
                  <div className="pt-1">
                    <a 
                      href={`tel:${stationPhone}`}
                      className="inline-flex items-center gap-1 text-xs font-bold px-3 py-1.5 bg-gray-200 dark:bg-gray-700 hover:bg-gray-300 text-gray-800 dark:text-gray-200 rounded-xl transition-colors shadow-xs"
                    >
                      <Phone size={11} /> Inquire with Dispatcher
                    </a>
                  </div>
                </>
              )}
            </div>
          </div>

          {/* Schedule & Address Details */}
          <div className="p-3.5 rounded-2xl bg-gray-50 dark:bg-gray-800/60 border border-gray-200/80 dark:border-gray-700/80 space-y-2 text-xs">
            <div className="flex justify-between items-center">
              <span className="text-gray-500 font-medium">Schedule:</span>
              <span className="font-bold text-gray-900 dark:text-white flex items-center gap-1.5 justify-end">
                {order.scheduleType === 'recurring_days' && order.recurringDays ? (
                  <>
                    <Repeat size={12} className="text-blue-500" />
                    <span>Every {order.recurringDays.join(', ')} ({order.timeSlot || 'Anytime'})</span>
                  </>
                ) : (
                  <>
                    <Calendar size={12} className="text-blue-500" />
                    <span>{order.scheduledDate ? new Date(order.scheduledDate).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' }) : 'Today'} ({order.timeSlot || 'Anytime'})</span>
                  </>
                )}
              </span>
            </div>
            {order.type === 'delivery' && (
              <div className="flex justify-between items-start">
                <span className="text-gray-500 font-medium shrink-0">Address:</span>
                <span className="font-bold text-gray-900 dark:text-white text-right max-w-xs">{order.address || 'Address provided on map'}</span>
              </div>
            )}
            {order.landmark && (
              <div className="flex justify-between items-start">
                <span className="text-gray-500 font-medium shrink-0">Landmark:</span>
                <span className="font-medium text-gray-700 dark:text-gray-300 text-right">{order.landmark}</span>
              </div>
            )}
            <div className="flex justify-between items-center">
              <span className="text-gray-500 font-medium">Payment Mode:</span>
              <span className="font-bold text-gray-900 dark:text-white uppercase">{order.paymentMethod || 'COD (Cash)'}</span>
            </div>
            <div className="flex justify-between items-center pt-2 border-t border-gray-200 dark:border-gray-700">
              <span className="text-gray-700 dark:text-gray-300 font-bold">Total Amount Due:</span>
              <span className="font-black text-blue-600 dark:text-blue-400 text-sm">₱{(order.totalAmount || order.quantity * 35).toFixed(2)}</span>
            </div>
          </div>
        </div>

        {/* Fixed Footer Actions */}
        <div className="p-3.5 sm:p-4 bg-gray-50 dark:bg-gray-800/90 border-t border-gray-200 dark:border-gray-700/80 flex justify-between items-center shrink-0">
          {order.status === 'pending' && onCancelOrder ? (
            <button
              onClick={() => {
                if (confirm('Are you sure you want to cancel this water request?')) {
                  onCancelOrder(order.id!);
                  onClose();
                }
              }}
              className="px-3.5 py-2 rounded-xl text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 text-xs font-bold transition-colors cursor-pointer"
            >
              Cancel Request
            </button>
          ) : <div />}
          <button
            onClick={onClose}
            className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs shadow-md transition-all active:scale-95 cursor-pointer ml-auto"
          >
            Close Tracker
          </button>
        </div>
      </div>
    </div>
  );
};

// ==========================================
// 4. MULTI-STEP CUSTOMER WATER VIEW
// ==========================================
interface CustomerWaterViewProps {
  user: UserType;
  db: any;
}

export const CustomerWaterView: React.FC<CustomerWaterViewProps> = ({ user, db }) => {
  const [orders, setOrders] = useState<WaterOrder[]>([]);
  const [activeTab, setActiveTab] = useState<'all' | 'active' | 'completed'>('all');
  const [customerSubTab, setCustomerSubTab] = useState<'order' | 'schedules' | 'history'>('order');
  const [trackingOrder, setTrackingOrder] = useState<WaterOrder | null>(null);
  const [settings, setSettings] = useState<WaterStationSettings>(() => getDefaultWaterSettings(user.storeId || 'DEMO-STORE-1'));

  // Multi-Step Form State
  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);
  const [gallonType, setGallonType] = useState<string>('slim_faucet');
  const [orderOption, setOrderOption] = useState<string>('refill');
  const [quantity, setQuantity] = useState(2);
  const [selectedAddons, setSelectedAddons] = useState<string[]>(['seal']);

  // Delivery & Map
  const [fulfillmentType, setFulfillmentType] = useState<'delivery' | 'pickup'>('delivery');
  const [address, setAddress] = useState('');
  const [landmark, setLandmark] = useState('');
  const [contactPhone, setContactPhone] = useState((user as any)?.contact || (user as any)?.phone || '0917-293-8491');
  const [coordinates, setCoordinates] = useState<{ lat: number; lng: number }>({
    lat: DEFAULT_STATION_COORDS.lat,
    lng: DEFAULT_STATION_COORDS.lng
  });

  // Scheduling
  const [scheduleType, setScheduleType] = useState<'specific_date' | 'recurring_days'>('specific_date');
  const [scheduledDate, setScheduledDate] = useState(() => {
    const today = new Date();
    return today.toISOString().split('T')[0];
  });
  const [recurringDays, setRecurringDays] = useState<string[]>(['Monday', 'Thursday']);
  const [timeSlot, setTimeSlot] = useState('Morning (8:00 AM - 12:00 PM)');

  // Payment & Notes
  const [paymentMethod, setPaymentMethod] = useState<'cod' | 'gcash' | 'maya' | 'utang'>('cod');
  const [paymentRef, setPaymentRef] = useState('');
  const [notes, setNotes] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Load store settings & customer orders
  const loadOrders = async () => {
    try {
      const custId = user?.id !== undefined && user?.id !== null ? String(user.id) : (user?.username || 'customer');
      const all: WaterOrder[] = await db.waterOrders.toArray();
      // Match orders for this customer or default demo customer orders
      const matchingOrders = all.filter((o: WaterOrder) => 
        o.customerId === custId || 
        o.customerId === user?.username || 
        o.customerId === 'customer' || 
        (user?.role === 'customer' && !o.customerId)
      );
      setOrders(matchingOrders.sort((a: WaterOrder, b: WaterOrder) => b.createdAt - a.createdAt));
    } catch (err) {
      console.error("Error loading water orders:", err);
    }
  };

  useEffect(() => {
    loadOrders();
    loadStoreWaterSettings(db, user.storeId || 'DEMO-STORE-1').then(loaded => {
      setSettings(loaded);
      if (loaded.containers && loaded.containers.length > 0) {
        const firstEnabled = loaded.containers.find(c => c.enabled);
        if (firstEnabled) setGallonType(firstEnabled.id);
      }
      if (loaded.serviceOptions && loaded.serviceOptions.length > 0) {
        const firstService = loaded.serviceOptions.find(s => s.enabled);
        if (firstService) setOrderOption(firstService.id);
      }
      if (loaded.quantityRules) {
        setQuantity(loaded.quantityRules.defaultQuantity || 2);
      }
      if (loaded.timeSlots && loaded.timeSlots.length > 0) {
        setTimeSlot(loaded.timeSlots[0]);
      }
      if (loaded.lat && loaded.lng) {
        setCoordinates({ lat: loaded.lat, lng: loaded.lng });
      }
    });
  }, [user, db]);

  // Pricing calculations
  const calculateTotal = () => {
    const container = settings.containers.find(c => c.id === gallonType) || settings.containers[0];
    const service = settings.serviceOptions.find(s => s.id === orderOption) || settings.serviceOptions[0];

    let unitPrice = settings.quantityRules.baseRefillPrice;

    if (service) {
      if (service.priceType === 'container_plus_water') {
        unitPrice = container ? container.newContainerPrice : (settings.quantityRules.baseRefillPrice + 200);
      } else if (service.priceType === 'deposit') {
        unitPrice = settings.quantityRules.baseRefillPrice + (service.fixedPrice || 150);
      } else if (service.priceType === 'fixed_price') {
        unitPrice = service.fixedPrice || settings.quantityRules.baseRefillPrice;
      } else {
        unitPrice = settings.quantityRules.baseRefillPrice;
      }
    }

    const gallonCost = quantity * unitPrice;
    
    let addonsCost = 0;
    selectedAddons.forEach(addonId => {
      const addon = settings.addons.find(a => a.id === addonId && a.enabled);
      if (addon) addonsCost += addon.price;
    });

    const isFreeDelivery = settings.quantityRules.freeDeliveryMinGallons > 0 && quantity >= settings.quantityRules.freeDeliveryMinGallons;
    const deliveryCost = (fulfillmentType === 'delivery' && !isFreeDelivery) 
      ? settings.quantityRules.deliveryFee 
      : 0;

    return {
      unitPrice,
      gallonCost,
      addonsCost,
      deliveryCost,
      total: gallonCost + addonsCost + deliveryCost,
      container,
      service
    };
  };

  const pricing = calculateTotal();

  // Toggle addon
  const toggleAddon = (addonKey: string) => {
    if (selectedAddons.includes(addonKey)) {
      setSelectedAddons(selectedAddons.filter(k => k !== addonKey));
    } else {
      setSelectedAddons([...selectedAddons, addonKey]);
    }
  };

  // Toggle day for recurring schedule
  const toggleDay = (day: string) => {
    if (recurringDays.includes(day)) {
      if (recurringDays.length === 1) return; // Keep at least one day
      setRecurringDays(recurringDays.filter(d => d !== day));
    } else {
      setRecurringDays([...recurringDays, day]);
    }
  };

  // Handle Order Submit
  const handlePlaceOrder = async () => {
    if (quantity < 1) {
      alert("Please select at least 1 gallon.");
      return;
    }
    if (fulfillmentType === 'delivery' && !address.trim()) {
      alert("Please provide your delivery address in Step 2.");
      setStep(2);
      return;
    }

    setIsSubmitting(true);
    try {
      const custId = user?.id !== undefined && user?.id !== null ? String(user.id) : (user?.username || 'customer');
      const newOrder: WaterOrder = {
        storeId: user?.storeId || 'DEMO-STORE-1',
        customerId: custId,
        customerName: user?.name || 'Juan Dela Cruz (Suki Customer)',
        contactPhone: contactPhone || (user as any)?.contact || (user as any)?.phone || '0917-293-8491',
        type: fulfillmentType,
        gallonType,
        orderOption,
        addOns: selectedAddons,
        quantity,
        totalAmount: pricing.total,
        paymentMethod,
        paymentRef: paymentRef || undefined,
        scheduleType,
        scheduledDate: scheduleType === 'specific_date' ? scheduledDate : undefined,
        recurringDays: scheduleType === 'recurring_days' ? recurringDays : undefined,
        timeSlot,
        address: fulfillmentType === 'delivery' ? address : undefined,
        landmark: landmark || undefined,
        lat: fulfillmentType === 'delivery' ? coordinates.lat : undefined,
        lng: fulfillmentType === 'delivery' ? coordinates.lng : undefined,
        notes: notes || undefined,
        status: 'pending',
        createdAt: Date.now()
      };

      const insertedId = await db.waterOrders.add(newOrder);
      await loadOrders();
      setIsSubmitting(false);

      // Open live tracking immediately for the new order
      setTrackingOrder({ ...newOrder, id: insertedId });
      
      // Reset form to step 1
      setStep(1);
      setQuantity(2);
      setAddress('');
      setLandmark('');
      setNotes('');
      alert("Water request submitted successfully! You can track live updates in the tracker.");
    } catch (err) {
      console.error(err);
      setIsSubmitting(false);
      alert("Failed to submit water order. Please try again.");
    }
  };

  const handleCancelOrder = async (orderId: number) => {
    await db.waterOrders.update(orderId, { status: 'cancelled' });
    await loadOrders();
  };

  const filteredOrders = orders.filter(o => {
    if (activeTab === 'active') return o.status === 'pending' || o.status === 'confirmed' || o.status === 'washing_refilling' || o.status === 'out_for_delivery' || o.status === 'ready_for_pickup';
    if (activeTab === 'completed') return o.status === 'delivered';
    return true;
  });

  const todayStr = new Date().toISOString().split('T')[0];
  const todayDayName = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'][new Date().getDay()];
  const todayCount = orders.filter(o => o.status !== 'cancelled' && (o.scheduledDate === todayStr || (o.scheduleType === 'recurring_days' && o.recurringDays?.includes(todayDayName)))).length;

  return (
    <div className="space-y-6 pb-24 h-full overflow-y-auto custom-scrollbar">
      {/* Header Banner */}
      <div className="bg-gradient-to-r from-blue-700 via-blue-600 to-indigo-700 rounded-3xl p-6 md:p-8 text-white shadow-xl relative overflow-hidden">
        <div className="relative z-10 max-w-2xl">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/20 backdrop-blur-md text-xs font-bold uppercase tracking-wider mb-3">
            <Sparkles size={14} className="text-yellow-300" /> Pure 16-Stage Mineral & Alkaline Water
          </div>
          <h1 className="text-2xl md:text-3xl font-black tracking-tight flex items-center gap-3">
            <Droplets className="text-cyan-300" size={32} />
            Water Refilling & Delivery Portal
          </h1>
          <p className="text-blue-100 text-sm md:text-base mt-2">
            Schedule door-to-door gallon deliveries, select specific dates or recurring weekly days, pinpoint your exact house on Leaflet, and track real-time delivery status.
          </p>
        </div>

        {/* Decorative Water Rings */}
        <div className="absolute -right-12 -bottom-12 w-64 h-64 rounded-full border-8 border-white/10 pointer-events-none" />
        <div className="absolute right-16 -top-12 w-48 h-48 rounded-full border-8 border-white/10 pointer-events-none" />
      </div>

      {/* SUB-NAVIGATION TABS */}
      <div className="flex items-center gap-2 border-b border-gray-200 dark:border-gray-800 pb-2 overflow-x-auto custom-scrollbar">
        <button
          type="button"
          onClick={() => setCustomerSubTab('order')}
          className={`px-5 py-2.5 rounded-2xl font-black text-xs md:text-sm flex items-center gap-2 transition-all whitespace-nowrap cursor-pointer ${
            customerSubTab === 'order'
              ? 'bg-blue-600 text-white shadow-md'
              : 'bg-white dark:bg-gray-800 text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 border border-gray-200 dark:border-gray-700'
          }`}
        >
          <Droplets size={16} />
          <span>Refill & Order Wizard</span>
        </button>

        <button
          type="button"
          onClick={() => setCustomerSubTab('schedules')}
          className={`px-5 py-2.5 rounded-2xl font-black text-xs md:text-sm flex items-center gap-2 transition-all whitespace-nowrap cursor-pointer ${
            customerSubTab === 'schedules'
              ? 'bg-blue-600 text-white shadow-md'
              : 'bg-white dark:bg-gray-800 text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 border border-gray-200 dark:border-gray-700'
          }`}
        >
          <CalendarDays size={16} />
          <span>My Delivery Schedules</span>
          {todayCount > 0 && (
            <span className="px-2 py-0.5 rounded-full bg-emerald-500 text-white text-[10px] font-black animate-pulse">
              {todayCount} Today
            </span>
          )}
        </button>

        <button
          type="button"
          onClick={() => setCustomerSubTab('history')}
          className={`px-5 py-2.5 rounded-2xl font-black text-xs md:text-sm flex items-center gap-2 transition-all whitespace-nowrap cursor-pointer ${
            customerSubTab === 'history'
              ? 'bg-blue-600 text-white shadow-md'
              : 'bg-white dark:bg-gray-800 text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 border border-gray-200 dark:border-gray-700'
          }`}
        >
          <Clock size={16} />
          <span>Order History & Tracking</span>
          {orders.length > 0 && (
            <span className="px-2 py-0.5 rounded-full bg-gray-200 dark:bg-gray-700 text-gray-800 dark:text-gray-200 text-[10px] font-bold">
              {orders.length}
            </span>
          )}
        </button>
      </div>

      {/* VIEW 1: MY SCHEDULES SUB-PAGE */}
      {customerSubTab === 'schedules' && (
        <CustomerScheduleView
          user={user}
          orders={orders}
          settings={settings}
          onTrackOrder={(o) => setTrackingOrder(o)}
          onNewOrderToday={() => {
            setScheduledDate(todayStr);
            setScheduleType('specific_date');
            setCustomerSubTab('order');
            setStep(1);
          }}
          onRefreshOrders={loadOrders}
          db={db}
        />
      )}

      {/* VIEW 2 & 3: MAIN GRID (ORDER WIZARD / HISTORY) */}
      {customerSubTab !== 'schedules' && (
      <div className="grid lg:grid-cols-12 gap-8">
        
        {/* LEFT COLUMN: MULTI-STEP ORDERING WIZARD */}
        <div className="lg:col-span-7 bg-white dark:bg-gray-800 rounded-3xl p-6 md:p-8 shadow-sm border border-gray-200/80 dark:border-gray-700">
          {/* Step Progress Navigation */}
          <div className="mb-8">
            <div className="flex items-center justify-between relative">
              {/* Connecting Line */}
              <div className="absolute top-1/2 left-6 right-6 -translate-y-1/2 h-1 bg-gray-200 dark:bg-gray-700 -z-0">
                <div 
                  className="h-full bg-blue-600 transition-all duration-300"
                  style={{ width: `${((step - 1) / 3) * 100}%` }}
                />
              </div>

              {[
                { s: 1, title: 'Gallons' },
                { s: 2, title: 'Location' },
                { s: 3, title: 'Schedule' },
                { s: 4, title: 'Review' },
              ].map((st) => (
                <button
                  key={st.s}
                  type="button"
                  onClick={() => setStep(st.s as any)}
                  className={`flex flex-col items-center gap-1.5 relative z-10 group focus:outline-none`}
                >
                  <div className={`w-9 h-9 rounded-full flex items-center justify-center font-black text-xs transition-all ${
                    step === st.s
                      ? 'bg-blue-600 text-white ring-4 ring-blue-100 dark:ring-blue-900/60 shadow-lg scale-110'
                      : step > st.s
                      ? 'bg-blue-600 text-white'
                      : 'bg-white dark:bg-gray-800 border-2 border-gray-300 dark:border-gray-600 text-gray-400 group-hover:border-blue-400'
                  }`}>
                    {step > st.s ? <Check size={14} strokeWidth={3} /> : st.s}
                  </div>
                  <span className={`text-[11px] font-bold whitespace-nowrap ${
                    step === st.s ? 'text-blue-600 dark:text-blue-400' : 'text-gray-500'
                  }`}>
                    {st.title}
                  </span>
                </button>
              ))}
            </div>
          </div>

          {/* STEP 1: CONTAINER & QUANTITY */}
          {step === 1 && (
            <div className="space-y-6 animate-in fade-in">
              <div>
                <h2 className="text-lg font-black text-gray-900 dark:text-white flex items-center gap-2">
                  <span className="w-6 h-6 rounded-lg bg-blue-100 text-blue-600 dark:bg-blue-900/40 dark:text-blue-400 flex items-center justify-center text-xs">1</span>
                  Select Gallon & Service Type
                </h2>
                <p className="text-xs text-gray-500 mt-0.5">Choose container format, refill option, and quantity.</p>
              </div>

              {/* Gallon Container Selection */}
              <div>
                <label className="block text-xs font-bold text-gray-500 uppercase mb-2">Container Format</label>
                <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {settings.containers.filter(c => c.enabled).map(c => {
                    const isSelected = gallonType === c.id;
                    return (
                      <div
                        key={c.id}
                        onClick={() => setGallonType(c.id)}
                        className={`p-4 rounded-2xl border-2 cursor-pointer transition-all flex flex-col justify-between gap-2 ${
                          isSelected 
                            ? 'border-blue-500 bg-blue-50/60 dark:bg-blue-950/40 text-blue-900 dark:text-blue-200 shadow-sm' 
                            : 'border-gray-200 dark:border-gray-700 hover:border-gray-300 dark:hover:border-gray-600'
                        }`}
                      >
                        <div className="flex items-start gap-3">
                          <div className="w-10 h-10 rounded-xl bg-blue-100 dark:bg-blue-900/50 text-blue-600 dark:text-blue-300 flex items-center justify-center shrink-0">
                            {c.iconType === 'slim' ? <Droplets size={22} /> : c.iconType === 'round' ? <Layers size={22} /> : <Boxes size={22} />}
                          </div>
                          <div>
                            <span className="text-[10px] font-black uppercase tracking-wider text-blue-600 dark:text-blue-400">{c.capacity}</span>
                            <h4 className="font-bold text-sm leading-tight">{c.name}</h4>
                          </div>
                        </div>
                        <p className="text-xs text-gray-500 dark:text-gray-400 line-clamp-2">{c.description}</p>
                        <div className="pt-2 border-t border-gray-100 dark:border-gray-800 flex justify-between items-center text-xs">
                          <span className="text-gray-400 text-[10px]">New Container</span>
                          <span className="font-black text-blue-600 dark:text-blue-400">₱{c.newContainerPrice}.00</span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Service Option */}
              <div>
                <label className="block text-xs font-bold text-gray-500 uppercase mb-2">Service Option</label>
                <div className="grid sm:grid-cols-2 gap-3">
                  {settings.serviceOptions.filter(s => s.enabled).map(s => {
                    const isSelected = orderOption === s.id;
                    const container = settings.containers.find(c => c.id === gallonType) || settings.containers[0];
                    let priceTag = `₱${settings.quantityRules.baseRefillPrice}.00 / gallon`;
                    if (s.priceType === 'container_plus_water') {
                      priceTag = `₱${container ? container.newContainerPrice : 260}.00 / bottle`;
                    } else if (s.priceType === 'deposit') {
                      priceTag = `₱${settings.quantityRules.baseRefillPrice}.00 + ₱${s.fixedPrice || 150} dep`;
                    } else if (s.priceType === 'fixed_price') {
                      priceTag = `₱${s.fixedPrice || 0}.00 flat`;
                    }

                    return (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() => setOrderOption(s.id)}
                        className={`p-4 rounded-2xl border text-left transition-all flex flex-col justify-between gap-1.5 ${
                          isSelected
                            ? 'border-blue-500 bg-blue-50 dark:bg-blue-950/40 text-blue-800 dark:text-blue-200 font-bold shadow-sm'
                            : 'border-gray-200 dark:border-gray-700 text-gray-700 dark:text-gray-300 hover:border-gray-300'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="text-sm font-bold">{s.name}</div>
                          {s.badge && (
                            <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded-full bg-blue-100 dark:bg-blue-900/60 text-blue-700 dark:text-blue-300">
                              {s.badge}
                            </span>
                          )}
                        </div>
                        <div className="text-xs text-blue-600 dark:text-blue-400 font-black">{priceTag}</div>
                        <div className="text-[11px] text-gray-500">{s.description}</div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Quantity Counter */}
              <div>
                <label className="block text-xs font-bold text-gray-500 uppercase mb-2">Gallon Quantity</label>
                <div className="flex flex-wrap items-center gap-4">
                  <div className="flex items-center gap-3 bg-gray-100 dark:bg-gray-900 p-1.5 rounded-2xl border border-gray-200 dark:border-gray-700">
                    <button
                      type="button"
                      onClick={() => setQuantity(Math.max(settings.quantityRules.minQuantity || 1, quantity - 1))}
                      className="w-10 h-10 rounded-xl bg-white dark:bg-gray-800 shadow-sm flex items-center justify-center font-black text-gray-700 dark:text-gray-200 active:scale-95 transition-all"
                    >
                      <Minus size={16} />
                    </button>
                    <span className="text-xl font-black text-gray-900 dark:text-white px-3 min-w-8 text-center">{quantity}</span>
                    <button
                      type="button"
                      onClick={() => setQuantity(Math.min(settings.quantityRules.maxQuantity || 50, quantity + 1))}
                      className="w-10 h-10 rounded-xl bg-blue-600 text-white shadow-md flex items-center justify-center font-black active:scale-95 transition-all"
                    >
                      <Plus size={16} />
                    </button>
                  </div>

                  {/* Quick presets pills */}
                  <div className="flex flex-wrap items-center gap-2">
                    {settings.quantityRules.quickPresets.map(qty => (
                      <button
                        key={qty}
                        type="button"
                        onClick={() => setQuantity(qty)}
                        className={`px-3 py-2 rounded-xl text-xs font-bold transition-all ${
                          quantity === qty 
                            ? 'bg-blue-600 text-white shadow-sm scale-105' 
                            : 'bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-400 hover:bg-gray-200'
                        }`}
                      >
                        {qty} {qty === 1 ? 'gal' : 'gals'}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Addons & Accessories */}
              <div>
                <label className="block text-xs font-bold text-gray-500 uppercase mb-2">Add-ons & Station Accessories</label>
                <div className="grid sm:grid-cols-2 gap-2.5">
                  {settings.addons.filter(a => a.enabled).map(item => {
                    const isChecked = selectedAddons.includes(item.id);
                    return (
                      <div
                        key={item.id}
                        onClick={() => toggleAddon(item.id)}
                        className={`p-3 rounded-2xl border cursor-pointer flex items-center justify-between text-xs transition-all ${
                          isChecked
                            ? 'border-blue-500 bg-blue-50/60 dark:bg-blue-950/30 font-bold text-blue-900 dark:text-blue-200'
                            : 'border-gray-200 dark:border-gray-700 text-gray-700 dark:text-gray-300 hover:border-gray-300'
                        }`}
                      >
                        <div className="flex items-center gap-2.5">
                          <div className={`w-4 h-4 rounded-md flex items-center justify-center border ${
                            isChecked ? 'bg-blue-600 border-blue-600 text-white' : 'border-gray-300 dark:border-gray-600'
                          }`}>
                            {isChecked && <Check size={12} strokeWidth={3} />}
                          </div>
                          <div>
                            <span className="block leading-snug">{item.name}</span>
                            <span className="text-[10px] text-gray-400 font-normal">{item.description}</span>
                          </div>
                        </div>
                        <span className="font-extrabold text-blue-600 dark:text-blue-400 shrink-0 ml-2">
                          {item.price === 0 ? 'FREE' : `+₱${item.price}`}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Step 1 Auto-Compute Live Summary Bar */}
              <div className="p-4 rounded-2xl bg-gradient-to-r from-blue-50/90 to-indigo-50/90 dark:from-blue-950/40 dark:to-indigo-950/40 border border-blue-100 dark:border-blue-900/40 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-sm">
                <div className="space-y-0.5">
                  <div className="flex items-center gap-2 text-xs font-bold text-blue-900 dark:text-blue-300 uppercase tracking-wide">
                    <Calculator size={14} className="text-blue-600 dark:text-blue-400" />
                    <span>Auto-Computed Gallon Subtotal</span>
                  </div>
                  <p className="text-xs text-gray-600 dark:text-gray-400">
                    {quantity}x {pricing.container?.name || 'Gallons'} @ ₱{pricing.unitPrice}.00
                    {pricing.addonsCost > 0 ? ` + ₱${pricing.addonsCost.toFixed(2)} accessories` : ''}
                  </p>
                </div>
                <div className="flex items-baseline gap-1.5 sm:text-right shrink-0">
                  <span className="text-xs text-gray-500 font-medium">Estimated:</span>
                  <span className="text-xl font-black text-blue-600 dark:text-blue-400">₱{(pricing.gallonCost + pricing.addonsCost).toFixed(2)}</span>
                </div>
              </div>

              <div className="pt-4 flex justify-end">
                <button
                  type="button"
                  onClick={() => setStep(2)}
                  className="px-6 py-3 rounded-2xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-sm shadow-md flex items-center gap-2 transition-all active:scale-95"
                >
                  Next: Pinpoint Location <ArrowRight size={16} />
                </button>
              </div>
            </div>
          )}

          {/* STEP 2: FULFILLMENT & LEAFLET PINPOINT */}
          {step === 2 && (
            <div className="space-y-6 animate-in fade-in">
              <div>
                <h2 className="text-lg font-black text-gray-900 dark:text-white flex items-center gap-2">
                  <span className="w-6 h-6 rounded-lg bg-blue-100 text-blue-600 dark:bg-blue-900/40 dark:text-blue-400 flex items-center justify-center text-xs">2</span>
                  Delivery Mode & Leaflet Map Pinpoint
                </h2>
                <p className="text-xs text-gray-500 mt-0.5">Drop a pin on your doorstep for our delivery riders.</p>
              </div>

              {/* Delivery vs Pick-up */}
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setFulfillmentType('delivery')}
                  className={`p-4 rounded-2xl border-2 flex items-center justify-center gap-2 font-bold text-sm transition-all ${
                    fulfillmentType === 'delivery'
                      ? 'border-blue-500 bg-blue-50 text-blue-700 dark:bg-blue-950/40 dark:text-blue-300'
                      : 'border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-400'
                  }`}
                >
                  <Truck size={18} /> Doorstep Delivery
                </button>

                <button
                  type="button"
                  onClick={() => setFulfillmentType('pickup')}
                  className={`p-4 rounded-2xl border-2 flex items-center justify-center gap-2 font-bold text-sm transition-all ${
                    fulfillmentType === 'pickup'
                      ? 'border-blue-500 bg-blue-50 text-blue-700 dark:bg-blue-950/40 dark:text-blue-300'
                      : 'border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-400'
                  }`}
                >
                  <Store size={18} /> Store Pick-up
                </button>
              </div>

              {fulfillmentType === 'delivery' ? (
                <div className="space-y-4">
                  <div>
                    <label className="block text-xs font-bold text-gray-500 uppercase mb-2 flex items-center justify-between">
                      <span>Pinpoint Your Exact House / Gate on Leaflet</span>
                      <span className="text-blue-600 text-[11px] font-semibold">Drag pin or click map</span>
                    </label>
                    <LeafletLocationPicker
                      initialLat={coordinates.lat}
                      initialLng={coordinates.lng}
                      onLocationSelect={(loc) => {
                        setCoordinates({ lat: loc.lat, lng: loc.lng });
                        if (loc.addressSuggestion && !address) {
                          setAddress(loc.addressSuggestion);
                        }
                      }}
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-gray-500 uppercase mb-2">Street Address / House & Unit # *</label>
                    <textarea
                      required
                      rows={2}
                      value={address}
                      onChange={e => setAddress(e.target.value)}
                      placeholder="e.g. Block 14 Lot 8, Mahogany St., Villa Verde Subd."
                      className="w-full bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-2xl px-4 py-3 text-sm font-medium outline-none focus:ring-2 focus:ring-blue-500 resize-none"
                    />
                  </div>

                  <div className="grid sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-gray-500 uppercase mb-2">Landmark / House Color</label>
                      <input
                        type="text"
                        value={landmark}
                        onChange={e => setLandmark(e.target.value)}
                        placeholder="e.g. Green gate beside sari-sari store"
                        className="w-full bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-xl px-4 py-2.5 text-sm font-medium outline-none focus:ring-2 focus:ring-blue-500"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-gray-500 uppercase mb-2">Contact Mobile Number *</label>
                      <input
                        type="tel"
                        required
                        value={contactPhone}
                        onChange={e => setContactPhone(e.target.value)}
                        placeholder="09XX-XXX-XXXX"
                        className="w-full bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-xl px-4 py-2.5 text-sm font-medium outline-none focus:ring-2 focus:ring-blue-500"
                      />
                    </div>
                  </div>
                </div>
              ) : (
                <div className="p-5 rounded-2xl bg-blue-50 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-900/40 space-y-3">
                  <div className="flex items-center gap-2 text-blue-900 dark:text-blue-200 font-bold text-sm">
                    <Store size={18} /> Station Pick-up Details
                  </div>
                  <p className="text-xs text-gray-600 dark:text-gray-300">
                    Your gallons will be refilled, sanitarily sealed, and ready at the store counter.
                  </p>
                  <div className="p-3 bg-white dark:bg-gray-900 rounded-xl text-xs space-y-1">
                    <p className="font-bold text-gray-900 dark:text-white">{DEFAULT_STATION_COORDS.name}</p>
                    <p className="text-gray-500">{DEFAULT_STATION_COORDS.address}</p>
                    <p className="text-blue-600 font-semibold">Counter Hours: 7:00 AM – 8:00 PM Daily</p>
                  </div>
                </div>
              )}

              {/* Step 2 Auto-Compute Live Breakdown */}
              <div className="p-4 rounded-2xl bg-gradient-to-r from-blue-50/90 to-indigo-50/90 dark:from-blue-950/40 dark:to-indigo-950/40 border border-blue-100 dark:border-blue-900/40 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-sm">
                <div className="space-y-0.5">
                  <div className="flex items-center gap-2 text-xs font-bold text-blue-900 dark:text-blue-300 uppercase tracking-wide">
                    <Calculator size={14} className="text-blue-600 dark:text-blue-400" />
                    <span>Auto-Computed Pricing</span>
                  </div>
                  <p className="text-xs text-gray-600 dark:text-gray-400">
                    {quantity}x Gallons (₱{pricing.gallonCost.toFixed(2)}) • Delivery:{' '}
                    {fulfillmentType === 'delivery' 
                      ? (pricing.deliveryCost === 0 ? 'FREE Promo' : `+₱${pricing.deliveryCost}.00`) 
                      : 'Store Pick-up (₱0)'}
                  </p>
                </div>
                <div className="flex items-baseline gap-1.5 sm:text-right shrink-0">
                  <span className="text-xs text-gray-500 font-medium">Running Total:</span>
                  <span className="text-xl font-black text-blue-600 dark:text-blue-400">₱{pricing.total.toFixed(2)}</span>
                </div>
              </div>

              <div className="pt-4 flex justify-between">
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className="px-5 py-2.5 rounded-2xl bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 text-gray-700 dark:text-gray-200 font-bold text-sm transition-all"
                >
                  Back
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (fulfillmentType === 'delivery' && !address.trim()) {
                      alert('Please enter your delivery street address.');
                      return;
                    }
                    setStep(3);
                  }}
                  className="px-6 py-3 rounded-2xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-sm shadow-md flex items-center gap-2 transition-all active:scale-95"
                >
                  Next: Choose Schedule <ArrowRight size={16} />
                </button>
              </div>
            </div>
          )}

          {/* STEP 3: SCHEDULING & DAYS OF THE WEEK */}
          {step === 3 && (
            <div className="space-y-6 animate-in fade-in">
              <div>
                <h2 className="text-lg font-black text-gray-900 dark:text-white flex items-center gap-2">
                  <span className="w-6 h-6 rounded-lg bg-blue-100 text-blue-600 dark:bg-blue-900/40 dark:text-blue-400 flex items-center justify-center text-xs">3</span>
                  Delivery Scheduling & Frequency
                </h2>
                <p className="text-xs text-gray-500 mt-0.5">Select a specific calendar date or choose weekly recurring delivery days.</p>
              </div>

              {/* Schedule Type Selection */}
              <div>
                <label className="block text-xs font-bold text-gray-500 uppercase mb-2">Schedule Option</label>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setScheduleType('specific_date')}
                    className={`p-4 rounded-2xl border-2 text-left transition-all ${
                      scheduleType === 'specific_date'
                        ? 'border-blue-500 bg-blue-50 dark:bg-blue-950/40 text-blue-800 dark:text-blue-200 font-bold'
                        : 'border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-400'
                    }`}
                  >
                    <div className="flex items-center gap-2 text-sm font-bold mb-1">
                      <Calendar size={16} /> Specific Date
                    </div>
                    <div className="text-[11px] text-gray-500">Pick an exact delivery day</div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setScheduleType('recurring_days')}
                    className={`p-4 rounded-2xl border-2 text-left transition-all ${
                      scheduleType === 'recurring_days'
                        ? 'border-blue-500 bg-blue-50 dark:bg-blue-950/40 text-blue-800 dark:text-blue-200 font-bold'
                        : 'border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-400'
                    }`}
                  >
                    <div className="flex items-center gap-2 text-sm font-bold mb-1">
                      <Repeat size={16} /> Days of the Week
                    </div>
                    <div className="text-[11px] text-gray-500">Recurring Suki auto-refill</div>
                  </button>
                </div>
              </div>

              {/* Specific Date Picker & Quick Presets */}
              {scheduleType === 'specific_date' ? (
                <div className="space-y-3">
                  <label className="block text-xs font-bold text-gray-500 uppercase">Select Target Date</label>
                  
                  {/* Quick date presets */}
                  <div className="flex items-center gap-2 overflow-x-auto pb-1 custom-scrollbar">
                    {[
                      { label: 'Today', days: 0 },
                      { label: 'Tomorrow', days: 1 },
                      { label: 'In 2 Days', days: 2 },
                      { label: 'This Weekend', days: 3 },
                    ].map((preset, idx) => {
                      const d = new Date();
                      d.setDate(d.getDate() + preset.days);
                      const dStr = d.toISOString().split('T')[0];
                      const isSelected = scheduledDate === dStr;
                      return (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => setScheduledDate(dStr)}
                          className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all shrink-0 ${
                            isSelected 
                              ? 'bg-blue-600 text-white shadow-sm' 
                              : 'bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300 hover:bg-gray-200'
                          }`}
                        >
                          {preset.label}
                        </button>
                      );
                    })}
                  </div>

                  <input
                    type="date"
                    required
                    min={new Date().toISOString().split('T')[0]}
                    value={scheduledDate}
                    onChange={e => setScheduledDate(e.target.value)}
                    className="w-full bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-2xl px-4 py-3 font-semibold text-sm outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              ) : (
                /* Recurring Days of the Week Selection */
                <div className="space-y-4">
                  <div>
                    <label className="block text-xs font-bold text-gray-500 uppercase mb-2">Choose Day(s) of the Week</label>
                    <div className="grid grid-cols-7 gap-1.5 sm:gap-2">
                      {['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'].map(day => {
                        const isSelected = recurringDays.includes(day);
                        return (
                          <button
                            key={day}
                            type="button"
                            onClick={() => toggleDay(day)}
                            className={`p-2.5 sm:p-3 rounded-2xl text-center transition-all ${
                              isSelected
                                ? 'bg-blue-600 text-white font-black shadow-md scale-105'
                                : 'bg-gray-100 dark:bg-gray-900 text-gray-600 dark:text-gray-400 hover:bg-gray-200 font-semibold'
                            }`}
                          >
                            <span className="block text-xs uppercase">{day.substring(0, 3)}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="p-3.5 rounded-2xl bg-blue-50/60 dark:bg-blue-950/30 border border-blue-100 dark:border-blue-900/40 text-xs text-blue-800 dark:text-blue-300 flex items-center gap-2">
                    <Repeat size={16} className="shrink-0" />
                    <span>
                      <b>Active Suki Plan:</b> Refill will be scheduled every <b>{recurringDays.join(' & ')}</b> automatically.
                    </span>
                  </div>
                </div>
              )}

              {/* Time Window Preference */}
              <div>
                <label className="block text-xs font-bold text-gray-500 uppercase mb-2">Preferred Delivery Time Window</label>
                <div className="grid sm:grid-cols-2 gap-2.5">
                  {(settings.timeSlots && settings.timeSlots.length > 0 
                    ? settings.timeSlots 
                    : ['Morning (8:00 AM - 12:00 PM)', 'Afternoon (1:00 PM - 5:00 PM)', 'Evening (5:00 PM - 7:30 PM)', 'Anytime / Priority Rush']
                  ).map((tw) => (
                    <button
                      key={tw}
                      type="button"
                      onClick={() => setTimeSlot(tw)}
                      className={`p-3 rounded-2xl border text-left transition-all ${
                        timeSlot === tw
                          ? 'border-blue-500 bg-blue-50 dark:bg-blue-950/40 text-blue-900 dark:text-blue-200 font-bold shadow-sm'
                          : 'border-gray-200 dark:border-gray-700 text-gray-700 dark:text-gray-300 hover:border-gray-300'
                      }`}
                    >
                      <div className="text-xs font-bold flex items-center gap-1.5">
                        <Clock size={14} className="text-blue-600 dark:text-blue-400" />
                        {tw}
                      </div>
                    </button>
                  ))}
                </div>
              </div>

              {/* Step 3 Auto-Compute Live Breakdown */}
              <div className="p-4 rounded-2xl bg-gradient-to-r from-blue-50/90 to-indigo-50/90 dark:from-blue-950/40 dark:to-indigo-950/40 border border-blue-100 dark:border-blue-900/40 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-sm">
                <div className="space-y-0.5">
                  <div className="flex items-center gap-2 text-xs font-bold text-blue-900 dark:text-blue-300 uppercase tracking-wide">
                    <Calculator size={14} className="text-blue-600 dark:text-blue-400" />
                    <span>Auto-Computed Pricing Summary</span>
                  </div>
                  <p className="text-xs text-gray-600 dark:text-gray-400">
                    {quantity}x Gallons • {timeSlot} • Total: <strong className="text-blue-600 dark:text-blue-400 font-extrabold">₱{pricing.total.toFixed(2)}</strong>
                  </p>
                </div>
                <div className="flex items-baseline gap-1.5 sm:text-right shrink-0">
                  <span className="text-xs text-gray-500 font-medium">Total:</span>
                  <span className="text-xl font-black text-blue-600 dark:text-blue-400">₱{pricing.total.toFixed(2)}</span>
                </div>
              </div>

              <div className="pt-4 flex justify-between">
                <button
                  type="button"
                  onClick={() => setStep(2)}
                  className="px-5 py-2.5 rounded-2xl bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 text-gray-700 dark:text-gray-200 font-bold text-sm transition-all"
                >
                  Back
                </button>
                <button
                  type="button"
                  onClick={() => setStep(4)}
                  className="px-6 py-3 rounded-2xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-sm shadow-md flex items-center gap-2 transition-all active:scale-95"
                >
                  Next: Review & Payment <ArrowRight size={16} />
                </button>
              </div>
            </div>
          )}

          {/* STEP 4: REVIEW, PAYMENT & CONFIRMATION */}
          {step === 4 && (
            <div className="space-y-6 animate-in fade-in">
              <div>
                <h2 className="text-lg font-black text-gray-900 dark:text-white flex items-center gap-2">
                  <span className="w-6 h-6 rounded-lg bg-blue-100 text-blue-600 dark:bg-blue-900/40 dark:text-blue-400 flex items-center justify-center text-xs">4</span>
                  Order Review & Payment
                </h2>
                <p className="text-xs text-gray-500 mt-0.5">Check order details and confirm your water refill request.</p>
              </div>

              {/* Summary Card */}
              <div className="p-5 rounded-2xl bg-gray-50 dark:bg-gray-900/60 border border-gray-200/80 dark:border-gray-800 space-y-3 text-xs">
                <div className="flex justify-between items-center pb-2 border-b border-gray-200 dark:border-gray-800">
                  <span className="font-bold text-sm text-gray-900 dark:text-white">
                    {quantity}x {pricing.container?.name || 'Gallon Water'}
                  </span>
                  <span className="font-bold text-blue-600 text-sm">₱{pricing.gallonCost.toFixed(2)}</span>
                </div>

                <div className="space-y-1.5 text-gray-600 dark:text-gray-300">
                  <div className="flex justify-between">
                    <span>Service Type:</span>
                    <span className="font-semibold text-gray-900 dark:text-white">{pricing.service?.name || orderOption}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span>Fulfillment:</span>
                    <span className="font-semibold text-gray-900 dark:text-white flex items-center gap-1">
                      {fulfillmentType === 'delivery' ? <Truck size={14} className="text-blue-500" /> : <Store size={14} className="text-blue-500" />}
                      {fulfillmentType === 'delivery' ? 'Doorstep Delivery' : 'Store Pick-up'}
                    </span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span>Schedule:</span>
                    <span className="font-semibold text-gray-900 dark:text-white flex items-center gap-1">
                      {scheduleType === 'recurring_days' ? (
                        <>
                          <Repeat size={13} className="text-blue-500" />
                          Every {recurringDays.join(', ')}
                        </>
                      ) : (
                        <>
                          <Calendar size={13} className="text-blue-500" />
                          {scheduledDate}
                        </>
                      )}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span>Time Window:</span>
                    <span className="font-semibold text-gray-900 dark:text-white">{timeSlot}</span>
                  </div>
                  {fulfillmentType === 'delivery' && (
                    <div className="flex justify-between">
                      <span>Delivery Fee:</span>
                      <span className="font-semibold text-gray-900 dark:text-white">
                        {pricing.deliveryCost === 0 
                          ? `FREE (${settings.quantityRules.freeDeliveryMinGallons}+ Gallons Promo)` 
                          : `₱${pricing.deliveryCost}.00`}
                      </span>
                    </div>
                  )}
                  {pricing.addonsCost > 0 && (
                    <div className="flex justify-between">
                      <span>Add-ons ({selectedAddons.length}):</span>
                      <span className="font-semibold text-gray-900 dark:text-white">+₱{pricing.addonsCost.toFixed(2)}</span>
                    </div>
                  )}
                </div>

                <div className="pt-2 border-t border-gray-200 dark:border-gray-800 flex justify-between items-center text-sm font-black">
                  <span className="text-gray-900 dark:text-white">Total Amount Due:</span>
                  <span className="text-lg text-blue-600 dark:text-blue-400">₱{pricing.total.toFixed(2)}</span>
                </div>
              </div>

              {/* Payment Method */}
              <div>
                <label className="block text-xs font-bold text-gray-500 uppercase mb-2">Payment Method</label>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {[
                    { id: 'cod', label: 'Cash on Delivery', icon: Banknote },
                    { id: 'gcash', label: 'GCash QR', icon: QrCode },
                    { id: 'maya', label: 'Maya Pay', icon: CreditCard },
                    { id: 'utang', label: 'Store Utang', icon: FileText },
                  ].map(pm => {
                    const IconComp = pm.icon;
                    return (
                      <button
                        key={pm.id}
                        type="button"
                        onClick={() => setPaymentMethod(pm.id as any)}
                        className={`p-3 rounded-2xl border text-center transition-all flex flex-col items-center justify-center gap-1.5 ${
                          paymentMethod === pm.id
                            ? 'border-blue-500 bg-blue-50 dark:bg-blue-950/40 text-blue-900 dark:text-blue-200 font-bold shadow-sm'
                            : 'border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-400 hover:border-gray-300'
                        }`}
                      >
                        <div className="p-1.5 rounded-xl bg-white dark:bg-gray-800 shadow-sm border border-gray-100 dark:border-gray-700 text-blue-600 dark:text-blue-400">
                          <IconComp size={18} />
                        </div>
                        <div className="text-xs font-bold">{pm.label}</div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* GCash / Maya Reference Input if cashless */}
              {(paymentMethod === 'gcash' || paymentMethod === 'maya') && (
                <div className="p-4 rounded-2xl bg-blue-50/50 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-900/40 space-y-2">
                  <div className="flex items-center gap-2 text-xs font-bold text-blue-800 dark:text-blue-300">
                    <QrCode size={16} /> Scan {paymentMethod === 'gcash' ? 'GCash' : 'Maya'} QR upon Delivery or Enter Ref #
                  </div>
                  <input
                    type="text"
                    value={paymentRef}
                    onChange={e => setPaymentRef(e.target.value)}
                    placeholder="e.g. Reference No. 902184920 (Optional)"
                    className="w-full bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-xl px-4 py-2 text-xs outline-none focus:ring-2 focus:ring-blue-500 font-mono"
                  />
                </div>
              )}

              {/* Rider Note */}
              <div>
                <label className="block text-xs font-bold text-gray-500 uppercase mb-2">Notes for Rider / Station (Optional)</label>
                <input
                  type="text"
                  value={notes}
                  onChange={e => setNotes(e.target.value)}
                  placeholder="e.g. Please ring doorbell twice, leave at front porch"
                  className="w-full bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-xl px-4 py-2.5 text-xs outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div className="pt-4 flex justify-between">
                <button
                  type="button"
                  onClick={() => setStep(3)}
                  className="px-5 py-2.5 rounded-2xl bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 text-gray-700 dark:text-gray-200 font-bold text-sm transition-all"
                >
                  Back
                </button>
                <button
                  type="button"
                  disabled={isSubmitting}
                  onClick={handlePlaceOrder}
                  className="px-8 py-3.5 rounded-2xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white font-extrabold text-sm shadow-xl flex items-center gap-2 transition-all active:scale-95 disabled:opacity-50"
                >
                  <Droplets size={18} />
                  {isSubmitting ? 'Submitting Request...' : 'Confirm & Place Water Order'}
                </button>
              </div>
            </div>
          )}
        </div>

        {/* RIGHT COLUMN: ORDERS HUB & REAL-TIME TRACKING */}
        <div className="lg:col-span-5 flex flex-col space-y-6">
          <div className="bg-white dark:bg-gray-800 rounded-3xl p-6 shadow-sm border border-gray-200/80 dark:border-gray-700 flex flex-col flex-1">
            <div className="flex justify-between items-center mb-4">
              <div>
                <h3 className="font-black text-lg text-gray-900 dark:text-white flex items-center gap-2">
                  <Clock className="text-blue-600" size={20} />
                  My Water Orders
                </h3>
                <p className="text-xs text-gray-500">Track and manage your gallon refills</p>
              </div>

              {/* Status Filter */}
              <div className="flex items-center gap-1 bg-gray-100 dark:bg-gray-900 p-1 rounded-xl">
                {(['all', 'active', 'completed'] as const).map(tab => (
                  <button
                    key={tab}
                    onClick={() => setActiveTab(tab)}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-bold capitalize transition-all ${
                      activeTab === tab 
                        ? 'bg-white dark:bg-gray-800 text-blue-600 dark:text-blue-400 shadow-sm' 
                        : 'text-gray-500 hover:text-gray-900'
                    }`}
                  >
                    {tab}
                  </button>
                ))}
              </div>
            </div>

            {/* Orders List */}
            <div className="space-y-4 overflow-y-auto custom-scrollbar flex-1 max-h-[600px] pr-1">
              {filteredOrders.length > 0 ? (
                filteredOrders.map(o => (
                  <div 
                    key={o.id}
                    className="p-5 rounded-2xl bg-gray-50/80 dark:bg-gray-900/50 border border-gray-200/70 dark:border-gray-800 space-y-3 hover:border-blue-300 dark:hover:border-blue-800 transition-colors"
                  >
                    <div className="flex justify-between items-start">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-black text-base text-gray-900 dark:text-white">
                            {o.quantity} {o.quantity > 1 ? 'Gallons' : 'Gallon'}
                          </span>
                          <span className="text-[11px] text-gray-500 font-semibold">
                            ({o.gallonType === 'slim_faucet' ? 'Slim w/ Tap' : 'Round 5-Gal'})
                          </span>
                        </div>
                        <p className="text-xs text-gray-500 mt-0.5 flex items-center gap-1">
                          {o.scheduleType === 'recurring_days' && o.recurringDays ? (
                            <>
                              <Repeat size={12} className="text-blue-500 shrink-0" />
                              <span>Every {o.recurringDays.join(', ')}</span>
                            </>
                          ) : (
                            <>
                              <Calendar size={12} className="text-blue-500 shrink-0" />
                              <span>{o.scheduledDate ? new Date(o.scheduledDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric', weekday: 'short' }) : 'Today'}</span>
                            </>
                          )}
                        </p>
                      </div>

                      {/* Status badge */}
                      <span className={`text-[10px] font-black px-2.5 py-1 rounded-full uppercase tracking-wider ${
                        o.status === 'pending' ? 'bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300' :
                        o.status === 'confirmed' ? 'bg-blue-100 text-blue-800 dark:bg-blue-900/40 dark:text-blue-300' :
                        o.status === 'washing_refilling' ? 'bg-indigo-100 text-indigo-800 dark:bg-indigo-900/40 dark:text-indigo-300 animate-pulse' :
                        o.status === 'out_for_delivery' || o.status === 'ready_for_pickup' ? 'bg-purple-100 text-purple-800 dark:bg-purple-900/40 dark:text-purple-300 animate-bounce' :
                        o.status === 'delivered' ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300' :
                        'bg-red-100 text-red-800 dark:bg-red-900/40 dark:text-red-300'
                      }`}>
                        {o.status.replace(/_/g, ' ')}
                      </span>
                    </div>

                    {o.address && (
                      <div className="flex items-start gap-1.5 text-xs text-gray-600 dark:text-gray-400 bg-white/60 dark:bg-gray-800/60 p-2 rounded-xl">
                        <MapPin size={14} className="text-red-500 shrink-0 mt-0.5" />
                        <span className="truncate">{o.address}</span>
                      </div>
                    )}

                    <div className="flex items-center justify-between pt-2 border-t border-gray-200 dark:border-gray-800">
                      <span className="font-extrabold text-xs text-gray-700 dark:text-gray-300">
                        ₱{(o.totalAmount || o.quantity * 35).toFixed(2)}
                      </span>

                      <button
                        type="button"
                        onClick={() => setTrackingOrder(o)}
                        className="px-3.5 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold shadow-sm flex items-center gap-1.5 transition-all active:scale-95"
                      >
                        <Navigation size={12} /> Track Order
                      </button>
                    </div>
                  </div>
                ))
              ) : (
                <div className="text-center py-12 text-gray-400">
                  <Droplets size={36} className="mx-auto mb-2 opacity-40 text-blue-500" />
                  <p className="text-sm font-semibold">No water orders in this tab</p>
                  <p className="text-xs text-gray-500 mt-1">Use the wizard on the left to schedule a delivery!</p>
                </div>
              )}
            </div>
          </div>
        </div>

      </div>
      )}

      {/* TRACKING MODAL */}
      {trackingOrder && (
        <OrderTrackerModal
          order={trackingOrder}
          onClose={() => setTrackingOrder(null)}
          onCancelOrder={handleCancelOrder}
          db={db}
        />
      )}
    </div>
  );
};

