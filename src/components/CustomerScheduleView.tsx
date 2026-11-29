import React, { useState, useMemo } from 'react';
import { 
  Calendar, Clock, Droplets, Truck, Store, MapPin, Phone, 
  Repeat, Zap, FastForward, CheckCircle, ChevronRight, 
  AlertCircle, Sparkles, X, Info, PhoneCall, Smartphone
} from 'lucide-react';
import { WaterOrder, User as UserType, WaterStationSettings } from '../types';
import { DEFAULT_STATION_COORDS } from './WaterStationSettingsView';

interface CustomerScheduleViewProps {
  user: UserType;
  orders: WaterOrder[];
  settings: WaterStationSettings;
  onTrackOrder: (order: WaterOrder) => void;
  onNewOrderToday: () => void;
  onRefreshOrders: () => Promise<void>;
  db: any;
}

export const CustomerScheduleView: React.FC<CustomerScheduleViewProps> = ({
  user,
  orders,
  settings,
  onTrackOrder,
  onNewOrderToday,
  onRefreshOrders,
  db
}) => {
  const [advanceTargetOrder, setAdvanceTargetOrder] = useState<WaterOrder | null>(null);
  const [advanceNote, setAdvanceNote] = useState('');
  const [isAdvancing, setIsAdvancing] = useState(false);

  const today = new Date();
  const todayStr = today.toISOString().split('T')[0];
  const dayNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const todayDayName = dayNames[today.getDay()];
  const formattedTodayDate = today.toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'short',
    day: 'numeric',
    year: 'numeric'
  });

  // Filter orders that are scheduled for TODAY
  const todayDeliveries = useMemo(() => {
    return orders.filter(o => {
      if (o.status === 'cancelled' || o.status === 'delivered') return false;
      if (o.scheduledDate === todayStr) return true;
      if (o.scheduleType === 'recurring_days' && o.recurringDays?.includes(todayDayName)) return true;
      return false;
    });
  }, [orders, todayStr, todayDayName]);

  // Active recurring and future scheduled orders
  const upcomingSchedules = useMemo(() => {
    return orders.filter(o => {
      if (o.status === 'cancelled' || o.status === 'delivered') return false;
      if (o.scheduleType === 'recurring_days') return true;
      if (o.scheduledDate && o.scheduledDate > todayStr) return true;
      return false;
    });
  }, [orders, todayStr]);

  // Weekly 7-day schedule map
  const daysOfWeek = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

  const getDeliveriesForDay = (dayName: string) => {
    return orders.filter(o => {
      if (o.status === 'cancelled') return false;
      if (o.scheduleType === 'recurring_days' && o.recurringDays?.includes(dayName)) return true;
      return false;
    });
  };

  // Advance delivery to today
  const handleConfirmAdvance = async () => {
    if (!advanceTargetOrder) return;
    setIsAdvancing(true);
    try {
      const origSchedule = advanceTargetOrder.scheduleType === 'recurring_days'
        ? `Recurring (${advanceTargetOrder.recurringDays?.join(', ')})`
        : advanceTargetOrder.scheduledDate || 'Upcoming';

      const advancedOrder: WaterOrder = {
        ...advanceTargetOrder,
        id: undefined, // Create new active delivery instance
        status: 'pending',
        scheduledDate: todayStr,
        scheduleType: 'specific_date',
        isAdvancedDelivery: true,
        advancedFromDate: origSchedule,
        notes: advanceNote 
          ? `${advanceTargetOrder.notes ? advanceTargetOrder.notes + ' • ' : ''}[ADVANCED TO TODAY]: ${advanceNote}`
          : advanceTargetOrder.notes,
        createdAt: Date.now()
      };

      const newId = await db.waterOrders.add(advancedOrder);
      await onRefreshOrders();
      setIsAdvancing(false);
      setAdvanceTargetOrder(null);
      setAdvanceNote('');

      // Open tracker immediately for the new advanced order
      const created = await db.waterOrders.get(newId);
      if (created) {
        onTrackOrder(created);
      }
    } catch (err) {
      console.error(err);
      setIsAdvancing(false);
      alert('Failed to advance delivery. Please try again.');
    }
  };

  const stationPhone = settings?.contactPhone || DEFAULT_STATION_COORDS.phone;
  const emergencyPhone = settings?.emergencyPhone || DEFAULT_STATION_COORDS.emergencyPhone;

  return (
    <div className="space-y-6">
      {/* 1. TODAY'S DELIVERY HIGHLIGHT CARD */}
      <div className="rounded-3xl p-6 bg-gradient-to-br from-blue-900 via-indigo-900 to-blue-950 text-white shadow-xl border border-blue-800 relative overflow-hidden">
        <div className="relative z-10 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-500/30 text-blue-200 border border-blue-400/30 text-xs font-black uppercase tracking-wider">
              <Calendar size={14} className="text-cyan-300" />
              {formattedTodayDate}
            </div>

            {todayDeliveries.length > 0 && (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 text-xs font-extrabold animate-pulse">
                <span className="w-2 h-2 rounded-full bg-emerald-400" />
                {todayDeliveries.length} Delivery Scheduled Today
              </span>
            )}
          </div>

          <div>
            <h2 className="text-xl md:text-2xl font-black text-white flex items-center gap-2.5">
              <Droplets className="text-cyan-400" size={26} />
              Today's Water Delivery Status
            </h2>
            <p className="text-blue-200 text-xs md:text-sm mt-1">
              Check your assigned rider, track live delivery progression, or advance your upcoming refills.
            </p>
          </div>

          {todayDeliveries.length > 0 ? (
            <div className="space-y-3 pt-2">
              {todayDeliveries.map(del => (
                <div 
                  key={del.id}
                  className="p-4 sm:p-5 rounded-2xl bg-white/10 backdrop-blur-md border border-white/20 space-y-3"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-lg font-black text-white">
                          {del.quantity} {del.quantity > 1 ? 'Gallons' : 'Gallon'}
                        </span>
                        <span className="text-xs text-blue-200">
                          ({del.gallonType === 'slim_faucet' ? 'Slim w/ Faucet' : 'Round 5-Gal'})
                        </span>
                        {del.isAdvancedDelivery && (
                          <span className="px-2 py-0.5 rounded-full bg-amber-400 text-gray-900 text-[10px] font-black uppercase tracking-wide flex items-center gap-1">
                            <Zap size={11} /> Advanced to Today
                          </span>
                        )}
                        <span className={`text-[10px] font-black px-2.5 py-1 rounded-full uppercase tracking-wider ${
                          del.status === 'pending' ? 'bg-amber-400/30 text-amber-200 border border-amber-400/40' :
                          del.status === 'confirmed' ? 'bg-blue-400/30 text-blue-200 border border-blue-400/40' :
                          del.status === 'washing_refilling' ? 'bg-indigo-400/30 text-indigo-200 border border-indigo-400/40 animate-pulse' :
                          del.status === 'out_for_delivery' ? 'bg-purple-400/30 text-purple-200 border border-purple-400/40 animate-bounce' :
                          'bg-emerald-400/30 text-emerald-200 border border-emerald-400/40'
                        }`}>
                          {del.status.replace(/_/g, ' ')}
                        </span>
                      </div>

                      <p className="text-xs text-blue-200 mt-1 flex items-center gap-1.5 flex-wrap">
                        <Clock size={13} className="text-cyan-300" />
                        <span>Time Slot: {del.timeSlot || 'Anytime Today'}</span>
                        <span>•</span>
                        <span>Total: ₱{(del.totalAmount || del.quantity * 35).toFixed(2)}</span>
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => onTrackOrder(del)}
                      className="px-5 py-2.5 rounded-2xl bg-cyan-500 hover:bg-cyan-400 text-gray-950 font-black text-xs shadow-lg flex items-center justify-center gap-1.5 transition-all active:scale-95 cursor-pointer self-start sm:self-auto shrink-0"
                    >
                      <Truck size={15} /> Track Delivery Map
                    </button>
                  </div>

                  {/* Rider / Station contact strip */}
                  <div className="pt-2 border-t border-white/10 flex flex-wrap items-center justify-between gap-2 text-xs">
                    <div className="flex items-center gap-2 text-blue-100">
                      <Truck size={14} className="text-cyan-300" />
                      <span>
                        {del.riderName 
                          ? `Assigned Rider: ${del.riderName} (${del.riderPhone || 'Station Dispatch'})` 
                          : 'Rider: Assigning upon purification batch...'}
                      </span>
                    </div>

                    {del.riderPhone ? (
                      <a 
                        href={`tel:${del.riderPhone}`}
                        className="inline-flex items-center gap-1 px-3 py-1 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-white font-bold text-[11px] transition-colors"
                      >
                        <Phone size={11} /> Call Rider ({del.riderPhone})
                      </a>
                    ) : (
                      <a 
                        href={`tel:${stationPhone}`}
                        className="inline-flex items-center gap-1 px-3 py-1 rounded-xl bg-white/15 hover:bg-white/25 text-white font-bold text-[11px] transition-colors"
                      >
                        <Phone size={11} /> Call Station ({stationPhone})
                      </a>
                    )}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="p-5 rounded-2xl bg-white/5 border border-white/10 flex flex-col sm:flex-row items-center justify-between gap-4">
              <div className="space-y-1 text-center sm:text-left">
                <p className="font-bold text-white text-sm">No scheduled deliveries for today ({todayDayName})</p>
                <p className="text-xs text-blue-200">
                  You can place a quick order now or advance one of your upcoming scheduled refills below.
                </p>
              </div>

              <button
                type="button"
                onClick={onNewOrderToday}
                className="px-6 py-2.5 rounded-2xl bg-gradient-to-r from-cyan-400 to-blue-500 hover:from-cyan-300 hover:to-blue-400 text-gray-950 font-black text-xs shadow-md flex items-center gap-2 transition-all active:scale-95 shrink-0 cursor-pointer"
              >
                <Droplets size={16} /> Order Water for Today
              </button>
            </div>
          )}
        </div>
      </div>

      {/* 2. 7-DAY WEEKLY SCHEDULE MATRIX (Monday to Sunday) */}
      <div className="bg-white dark:bg-gray-800 rounded-3xl p-6 shadow-sm border border-gray-200/80 dark:border-gray-700 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h3 className="font-black text-lg text-gray-900 dark:text-white flex items-center gap-2">
              <Repeat className="text-blue-600" size={20} />
              Weekly Refill Cadence (Suki Plans)
            </h3>
            <p className="text-xs text-gray-500">
              Overview of your weekly recurring water refill days
            </p>
          </div>
          <span className="text-xs font-bold text-blue-600 bg-blue-50 dark:bg-blue-950/40 px-3 py-1 rounded-full border border-blue-200 dark:border-blue-900 self-start sm:self-auto">
            Today: {todayDayName}
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3 pt-2">
          {daysOfWeek.map(day => {
            const isToday = day === todayDayName;
            const dayDeliveries = getDeliveriesForDay(day);
            const hasDelivery = dayDeliveries.length > 0;

            return (
              <div 
                key={day}
                className={`p-3.5 rounded-2xl border flex flex-col justify-between min-h-[110px] transition-all ${
                  isToday 
                    ? 'border-blue-500 bg-blue-50/80 dark:bg-blue-950/40 shadow-sm ring-2 ring-blue-500/20' 
                    : hasDelivery
                    ? 'border-indigo-200 dark:border-indigo-900/60 bg-indigo-50/30 dark:bg-indigo-950/20'
                    : 'border-gray-200 dark:border-gray-800 bg-gray-50/50 dark:bg-gray-900/30'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between">
                    <span className={`text-xs font-black ${isToday ? 'text-blue-600 dark:text-cyan-400' : 'text-gray-700 dark:text-gray-300'}`}>
                      {day.slice(0, 3)}
                    </span>
                    {isToday && (
                      <span className="w-2 h-2 rounded-full bg-blue-600 dark:bg-cyan-400 animate-ping" />
                    )}
                  </div>
                  <p className="text-[10px] text-gray-400 font-medium mt-0.5">{day}</p>
                </div>

                <div className="mt-2">
                  {hasDelivery ? (
                    <div className="space-y-1">
                      {dayDeliveries.map(d => (
                        <div key={d.id} className="p-1.5 rounded-xl bg-blue-600 text-white text-[10px] font-bold flex items-center justify-between shadow-xs">
                          <span>{d.quantity} Gal</span>
                          <Droplets size={10} />
                        </div>
                      ))}
                    </div>
                  ) : (
                    <span className="text-[10px] text-gray-400 font-medium">No refill</span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* 3. UPCOMING SCHEDULES LIST & ADVANCE DELIVERY ACTION */}
      <div className="bg-white dark:bg-gray-800 rounded-3xl p-6 shadow-sm border border-gray-200/80 dark:border-gray-700 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h3 className="font-black text-lg text-gray-900 dark:text-white flex items-center gap-2">
              <FastForward className="text-amber-500" size={20} />
              Upcoming Scheduled Deliveries
            </h3>
            <p className="text-xs text-gray-500">
              Need water sooner? Click <b>"Advance to Today"</b> to request your next batch delivered right now!
            </p>
          </div>
        </div>

        {upcomingSchedules.length > 0 ? (
          <div className="space-y-3 pt-2">
            {upcomingSchedules.map(sched => (
              <div 
                key={sched.id}
                className="p-5 rounded-2xl bg-gray-50/80 dark:bg-gray-900/50 border border-gray-200/80 dark:border-gray-800 flex flex-col md:flex-row md:items-center justify-between gap-4 hover:border-blue-300 dark:hover:border-blue-800 transition-colors"
              >
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-base font-black text-gray-900 dark:text-white">
                      {sched.quantity} {sched.quantity > 1 ? 'Gallons' : 'Gallon'}
                    </span>
                    <span className="text-xs text-gray-500 font-medium">
                      ({sched.gallonType === 'slim_faucet' ? 'Slim w/ Faucet' : 'Round 5-Gal'})
                    </span>
                    <span className="px-2.5 py-0.5 rounded-full bg-blue-100 dark:bg-blue-950/60 text-blue-800 dark:text-blue-300 text-[10px] font-black uppercase tracking-wider">
                      {sched.scheduleType === 'recurring_days' ? 'Recurring Weekly' : 'Single Delivery'}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-3 text-xs text-gray-600 dark:text-gray-300">
                    <span className="font-bold flex items-center gap-1 text-blue-600 dark:text-blue-400">
                      {sched.scheduleType === 'recurring_days' ? (
                        <>
                          <Repeat size={13} />
                          Every {sched.recurringDays?.join(', ')} ({sched.timeSlot || 'Anytime'})
                        </>
                      ) : (
                        <>
                          <Calendar size={13} />
                          {sched.scheduledDate ? new Date(sched.scheduledDate).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' }) : 'Future'} ({sched.timeSlot || 'Anytime'})
                        </>
                      )}
                    </span>
                    <span>•</span>
                    <span>Total: <b>₱{(sched.totalAmount || sched.quantity * 35).toFixed(2)}</b> ({sched.paymentMethod?.toUpperCase() || 'COD'})</span>
                  </div>

                  {sched.address && (
                    <div className="flex items-center gap-1.5 text-xs text-gray-500">
                      <MapPin size={13} className="text-red-500 shrink-0" />
                      <span className="truncate max-w-md">{sched.address}</span>
                    </div>
                  )}
                </div>

                {/* Advance Delivery Quick Action */}
                <div className="flex items-center gap-2 shrink-0 self-start md:self-auto">
                  <button
                    type="button"
                    onClick={() => {
                      setAdvanceTargetOrder(sched);
                      setAdvanceNote('');
                    }}
                    className="px-4 py-2.5 rounded-2xl bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600 text-white font-extrabold text-xs shadow-md flex items-center gap-1.5 transition-all active:scale-95 cursor-pointer"
                  >
                    <Zap size={14} /> Advance Delivery to Today
                  </button>

                  <button
                    type="button"
                    onClick={() => onTrackOrder(sched)}
                    className="px-3.5 py-2.5 rounded-2xl bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 dark:hover:bg-gray-600 text-gray-700 dark:text-gray-200 font-bold text-xs transition-colors"
                  >
                    Details
                  </button>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="text-center py-10 text-gray-400">
            <Calendar size={32} className="mx-auto mb-2 opacity-40 text-blue-500" />
            <p className="text-sm font-semibold">No upcoming scheduled deliveries</p>
            <p className="text-xs text-gray-500 mt-1">Set up a recurring weekly refill plan in the Order Wizard!</p>
          </div>
        )}
      </div>

      {/* 4. STATION DIRECT HOTLINES */}
      <div className="grid sm:grid-cols-2 gap-4">
        <div className="p-5 rounded-3xl bg-blue-50/70 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-900/50 space-y-2">
          <div className="flex items-center gap-2 text-xs font-black text-blue-800 dark:text-blue-300 uppercase tracking-wider">
            <Store size={15} /> Station Hotline
          </div>
          <p className="font-bold text-gray-900 dark:text-white text-sm">{settings.stationName || DEFAULT_STATION_COORDS.name}</p>
          <p className="text-xs text-gray-500">{settings.stationAddress || DEFAULT_STATION_COORDS.address}</p>
          <div className="pt-1">
            <a 
              href={`tel:${stationPhone}`}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs shadow-sm transition-all"
            >
              <PhoneCall size={13} /> Call Station ({stationPhone})
            </a>
          </div>
        </div>

        <div className="p-5 rounded-3xl bg-amber-50/70 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900/50 space-y-2">
          <div className="flex items-center gap-2 text-xs font-black text-amber-800 dark:text-amber-300 uppercase tracking-wider">
            <AlertCircle size={15} /> Urgent / Emergency Hotline
          </div>
          <p className="font-bold text-gray-900 dark:text-white text-sm">Priority Dispatch Desk</p>
          <p className="text-xs text-gray-500">Need urgent water supply for events or emergencies?</p>
          <div className="pt-1">
            <a 
              href={`tel:${emergencyPhone}`}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs shadow-sm transition-all"
            >
              <PhoneCall size={13} /> Call Urgent Line ({emergencyPhone})
            </a>
          </div>
        </div>
      </div>

      {/* ADVANCE DELIVERY MODAL */}
      {advanceTargetOrder && (
        <div className="fixed inset-0 z-[9999] overflow-y-auto custom-scrollbar flex min-h-full items-center justify-center p-3 sm:p-5 md:p-6 animate-in fade-in duration-200">
          <div className="fixed inset-0 bg-slate-950/75 dark:bg-black/85 backdrop-blur-md transition-opacity" onClick={() => setAdvanceTargetOrder(null)} />
          <div className="relative w-full max-w-lg max-h-[calc(100vh-2.5rem)] sm:max-h-[calc(100vh-3.5rem)] bg-white dark:bg-gray-900 rounded-3xl shadow-2xl border border-gray-100/90 dark:border-gray-800 p-6 space-y-5 my-auto z-10 overflow-y-auto custom-scrollbar animate-in zoom-in-95 duration-150">
            <div className="flex justify-between items-center">
              <div className="flex items-center gap-2">
                <div className="p-2 rounded-xl bg-amber-100 dark:bg-amber-950/50 text-amber-600">
                  <Zap size={22} />
                </div>
                <div>
                  <h3 className="font-black text-lg text-gray-900 dark:text-white">Advance Water Delivery</h3>
                  <p className="text-xs text-gray-500">Deliver this upcoming refill TODAY</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setAdvanceTargetOrder(null)}
                className="w-8 h-8 rounded-full bg-gray-100 dark:bg-gray-800 hover:bg-gray-200 flex items-center justify-center text-gray-500"
              >
                <X size={16} />
              </button>
            </div>

            <div className="p-4 rounded-2xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900/40 space-y-2 text-xs">
              <div className="flex justify-between">
                <span className="text-gray-600 dark:text-gray-400">Order Quantity:</span>
                <span className="font-bold text-gray-900 dark:text-white">
                  {advanceTargetOrder.quantity} Gallons ({advanceTargetOrder.gallonType === 'slim_faucet' ? 'Slim w/ Faucet' : 'Round 5-Gal'})
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600 dark:text-gray-400">Original Scheduled Cadence:</span>
                <span className="font-bold text-gray-900 dark:text-white">
                  {advanceTargetOrder.scheduleType === 'recurring_days' 
                    ? `Every ${advanceTargetOrder.recurringDays?.join(', ')}` 
                    : advanceTargetOrder.scheduledDate || 'Upcoming'}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600 dark:text-gray-400">New Target Delivery Date:</span>
                <span className="font-black text-amber-700 dark:text-amber-300">
                  TODAY ({formattedTodayDate})
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600 dark:text-gray-400">Total Price:</span>
                <span className="font-bold text-gray-900 dark:text-white">
                  ₱{(advanceTargetOrder.totalAmount || advanceTargetOrder.quantity * 35).toFixed(2)}
                </span>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-700 dark:text-gray-300 uppercase mb-2">
                Special Delivery Notes for Station / Rider (Optional)
              </label>
              <input
                type="text"
                value={advanceNote}
                onChange={e => setAdvanceNote(e.target.value)}
                placeholder="e.g. Urgent! We ran out of drinking water."
                className="w-full bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl px-4 py-2.5 text-xs outline-none focus:ring-2 focus:ring-amber-500"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setAdvanceTargetOrder(null)}
                className="px-4 py-2.5 rounded-xl bg-gray-100 dark:bg-gray-800 hover:bg-gray-200 text-gray-700 dark:text-gray-300 text-xs font-bold transition-colors"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isAdvancing}
                onClick={handleConfirmAdvance}
                className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600 text-white font-extrabold text-xs shadow-lg flex items-center gap-1.5 transition-all active:scale-95 disabled:opacity-50 cursor-pointer"
              >
                <Zap size={14} />
                {isAdvancing ? 'Submitting Urgent Order...' : 'Confirm & Request Delivery for Today'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
