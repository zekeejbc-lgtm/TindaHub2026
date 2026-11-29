import React, { useState, useEffect, useMemo, useContext } from 'react';
import { 
  Receipt, Search, Calendar, Filter, ChevronLeft, ChevronRight, 
  ChevronsLeft, ChevronsRight, Eye, Download, Printer, RefreshCw, 
  CreditCard, Banknote, Smartphone, User, ArrowUpDown, ArrowUp, ArrowDown,
  ShoppingBag, CheckCircle2, DollarSign, TrendingUp, Sparkles, X, FileSpreadsheet
} from 'lucide-react';
import { SalesTransaction } from '../types';
import { db } from '../services/db';
import { ThemeContext, THEME_COLORS } from '../context/ThemeContext';
import { Modal } from './ui/Modal';
import { Badge } from './ui/Badge';
import { Button } from './ui/Button';

interface TransactionHistoryTableProps {
  storeId?: string;
  userRole?: string;
  embedded?: boolean;
  maxHeight?: string;
  onRefreshParent?: () => void;
}

export const TransactionHistoryTable: React.FC<TransactionHistoryTableProps> = ({
  storeId,
  userRole = 'owner',
  embedded = false,
  maxHeight = 'max-h-[500px]',
  onRefreshParent
}) => {
  const { color } = useContext(ThemeContext)!;
  const theme = THEME_COLORS[color];

  const [transactions, setTransactions] = useState<SalesTransaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [paymentFilter, setPaymentFilter] = useState<'all' | 'cash' | 'online' | 'utang' | 'debt_payment'>('all');
  const [dateFilter, setDateFilter] = useState<'all' | 'today' | 'yesterday' | '7days' | '30days' | 'custom'>('all');
  const [customStartDate, setCustomStartDate] = useState('');
  const [customEndDate, setCustomEndDate] = useState('');
  
  // Sorting
  const [sortField, setSortField] = useState<'date' | 'total' | 'profit' | 'items'>('date');
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('desc');

  // Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState<number>(10);
  const [jumpPageInput, setJumpPageInput] = useState('');

  // Selected Transaction Modal
  const [selectedTx, setSelectedTx] = useState<SalesTransaction | null>(null);
  const [isReceiptModalOpen, setIsReceiptModalOpen] = useState(false);
  const [copiedReceipt, setCopiedReceipt] = useState(false);

  const isOwnerOrAdmin = ['superadmin', 'co-admin', 'owner', 'manager'].includes(userRole);

  const fetchTransactions = async () => {
    setLoading(true);
    try {
      let txs: SalesTransaction[] = [];
      if (storeId) {
        txs = await db.sales.where('storeId').equals(storeId).toArray();
      } else {
        txs = await db.sales.toArray();
      }

      // If empty and we have a store, provide a helper to seed demo data
      setTransactions(txs);
    } catch (err) {
      console.error('Error fetching sales transactions:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTransactions();
  }, [storeId]);

  // Seed sample transactions if empty for instant testing
  const seedDemoTransactions = async () => {
    if (!storeId && !transactions.length) return;
    const targetStore = storeId || 'store_demo_1';
    
    const sampleProducts = [
      { name: 'Lucky Me Instant Pancit Canton Kalamansi', price: 18, cost: 13 },
      { name: 'Coca-Cola Mismo 290ml', price: 20, cost: 15 },
      { name: 'Bear Brand Fortified Milk 33g', price: 16, cost: 12 },
      { name: 'Surf Blossom Fresh Detergent Powder 60g', price: 12, cost: 8.5 },
      { name: 'San Miguel Pale Pilsen 330ml Can', price: 55, cost: 42 },
      { name: 'Kopiko Blanca 3-in-1 Coffee Twin Pack', price: 15, cost: 11 },
      { name: 'Gardenia Classic White Bread 400g', price: 65, cost: 52 },
      { name: 'Purefoods Corned Beef 150g', price: 42, cost: 32 },
      { name: 'Piattos Cheese Flavored Potato Chips 85g', price: 38, cost: 28 },
      { name: 'Nissin Cup Noodles Seafood 40g', price: 26, cost: 19 },
      { name: 'Nature Spring Purified Water 500ml', price: 15, cost: 9 },
      { name: 'Silka Papaya Whitening Soap 90g', price: 32, cost: 23 },
    ];

    const modes: ('cash' | 'online' | 'utang' | 'debt_payment')[] = ['cash', 'online', 'utang', 'cash', 'cash', 'online'];
    const onlineMethods = ['GCash Express', 'Maya QR', 'Bank Transfer (BDO)'];

    const newTxs: SalesTransaction[] = [];
    const now = Date.now();

    for (let i = 1; i <= 28; i++) {
      const itemsCount = Math.floor(Math.random() * 3) + 1;
      const txItems = [];
      let total = 0;
      let totalCost = 0;

      for (let j = 0; j < itemsCount; j++) {
        const prod = sampleProducts[Math.floor(Math.random() * sampleProducts.length)];
        const qty = Math.floor(Math.random() * 3) + 1;
        txItems.push({
          productId: 100 + j,
          name: prod.name,
          qty,
          price: prod.price,
          cost: prod.cost
        });
        total += prod.price * qty;
        totalCost += prod.cost * qty;
      }

      const mode = modes[Math.floor(Math.random() * modes.length)];
      // Distribute across last 7 days
      const txDate = now - (i * 3600 * 1000 * (i % 5 === 0 ? 12 : 3));

      const tx: SalesTransaction = {
        storeId: targetStore,
        date: txDate,
        items: txItems,
        total,
        profit: total - totalCost,
        paymentMode: mode,
        synced: 1,
        paymentDetails: mode === 'online' ? {
          methodName: onlineMethods[Math.floor(Math.random() * onlineMethods.length)],
          refNumber: `REF${Math.floor(10000000 + Math.random() * 90000000)}`,
          transactionFee: 5
        } : mode === 'cash' ? {
          amountReceived: Math.ceil(total / 50) * 50
        } : {
          debtorId: 1
        }
      };

      newTxs.push(tx);
    }

    await db.sales.bulkAdd(newTxs);
    await fetchTransactions();
    if (onRefreshParent) onRefreshParent();
  };

  // Filtered & Sorted Transactions
  const filteredTransactions = useMemo(() => {
    let result = [...transactions];

    // Search query filter
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      result = result.filter(tx => {
        const matchId = tx.id ? tx.id.toString().includes(q) : false;
        const matchRef = tx.paymentDetails?.refNumber?.toLowerCase().includes(q);
        const matchMethod = tx.paymentDetails?.methodName?.toLowerCase().includes(q);
        const matchItems = tx.items?.some(it => it.name.toLowerCase().includes(q));
        return matchId || matchRef || matchMethod || matchItems;
      });
    }

    // Payment mode filter
    if (paymentFilter !== 'all') {
      result = result.filter(tx => tx.paymentMode === paymentFilter);
    }

    // Date filter
    if (dateFilter !== 'all') {
      const now = new Date();
      const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
      const startOfYesterday = startOfToday - 86400000;
      const startOf7Days = startOfToday - (7 * 86400000);
      const startOf30Days = startOfToday - (30 * 86400000);

      result = result.filter(tx => {
        const txTime = tx.date;
        if (dateFilter === 'today') return txTime >= startOfToday;
        if (dateFilter === 'yesterday') return txTime >= startOfYesterday && txTime < startOfToday;
        if (dateFilter === '7days') return txTime >= startOf7Days;
        if (dateFilter === '30days') return txTime >= startOf30Days;
        if (dateFilter === 'custom') {
          const start = customStartDate ? new Date(customStartDate).getTime() : 0;
          const end = customEndDate ? new Date(customEndDate).setHours(23, 59, 59, 999) : Infinity;
          return txTime >= start && txTime <= end;
        }
        return true;
      });
    }

    // Sorting
    result.sort((a, b) => {
      let valA: number = 0;
      let valB: number = 0;

      if (sortField === 'date') {
        valA = a.date;
        valB = b.date;
      } else if (sortField === 'total') {
        valA = a.total;
        valB = b.total;
      } else if (sortField === 'profit') {
        valA = a.profit || 0;
        valB = b.profit || 0;
      } else if (sortField === 'items') {
        valA = a.items?.reduce((sum, i) => sum + i.qty, 0) || 0;
        valB = b.items?.reduce((sum, i) => sum + i.qty, 0) || 0;
      }

      if (sortDirection === 'asc') {
        return valA > valB ? 1 : -1;
      } else {
        return valA < valB ? 1 : -1;
      }
    });

    return result;
  }, [transactions, searchQuery, paymentFilter, dateFilter, customStartDate, customEndDate, sortField, sortDirection]);

  // Pagination Math
  const totalRecords = filteredTransactions.length;
  const totalPages = Math.max(1, Math.ceil(totalRecords / pageSize));

  // Reset page when filters change
  useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery, paymentFilter, dateFilter, customStartDate, customEndDate, pageSize]);

  const paginatedTransactions = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredTransactions.slice(start, start + pageSize);
  }, [filteredTransactions, currentPage, pageSize]);

  // Aggregate Metrics for currently filtered set
  const metrics = useMemo(() => {
    const totalSales = filteredTransactions.reduce((acc, t) => acc + (t.total || 0), 0);
    const totalProfit = filteredTransactions.reduce((acc, t) => acc + (t.profit || 0), 0);
    const totalItems = filteredTransactions.reduce((acc, t) => acc + (t.items?.reduce((s, i) => s + i.qty, 0) || 0), 0);
    const avgTicket = filteredTransactions.length > 0 ? totalSales / filteredTransactions.length : 0;

    return { totalSales, totalProfit, totalItems, avgTicket, count: filteredTransactions.length };
  }, [filteredTransactions]);

  const handleSort = (field: 'date' | 'total' | 'profit' | 'items') => {
    if (sortField === field) {
      setSortDirection(prev => prev === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortDirection('desc');
    }
  };

  const handleJumpPage = (e: React.FormEvent) => {
    e.preventDefault();
    const p = parseInt(jumpPageInput, 10);
    if (!isNaN(p) && p >= 1 && p <= totalPages) {
      setCurrentPage(p);
      setJumpPageInput('');
    }
  };

  const getPaymentBadge = (mode: string, details?: any) => {
    switch (mode) {
      case 'cash':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-bold bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800/60">
            <Banknote size={13} /> Cash
          </span>
        );
      case 'online':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-bold bg-blue-100 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800/60">
            <Smartphone size={13} /> {details?.methodName || 'Online/E-Wallet'}
          </span>
        );
      case 'utang':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-bold bg-amber-100 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-800/60">
            <CreditCard size={13} /> Utang / Credit
          </span>
        );
      case 'debt_payment':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-bold bg-purple-100 dark:bg-purple-950/60 text-purple-700 dark:text-purple-300 border border-purple-200 dark:border-purple-800/60">
            <DollarSign size={13} /> Debt Payment
          </span>
        );
      default:
        return <Badge variant="neutral">{mode}</Badge>;
    }
  };

  const exportCSV = () => {
    if (filteredTransactions.length === 0) return;
    const headers = ['ID', 'Date', 'Time', 'Items Count', 'Total (PHP)', 'Profit (PHP)', 'Payment Mode', 'Reference / Details'];
    const rows = filteredTransactions.map(tx => [
      tx.id || '',
      new Date(tx.date).toLocaleDateString('en-PH'),
      new Date(tx.date).toLocaleTimeString('en-PH'),
      tx.items?.reduce((s, i) => s + i.qty, 0) || 0,
      tx.total.toFixed(2),
      (tx.profit || 0).toFixed(2),
      tx.paymentMode,
      tx.paymentDetails?.refNumber || tx.paymentDetails?.methodName || ''
    ]);

    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map(e => e.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `Transactions_Export_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const copyReceiptText = (tx: SalesTransaction) => {
    const text = [
      `================================`,
      `   TINDAHUB OFFICIAL RECEIPT   `,
      `================================`,
      `Tx ID: #${tx.id || 'N/A'}`,
      `Date: ${new Date(tx.date).toLocaleString('en-PH')}`,
      `Payment Mode: ${tx.paymentMode.toUpperCase()}`,
      tx.paymentDetails?.refNumber ? `Reference: ${tx.paymentDetails.refNumber}` : '',
      `--------------------------------`,
      `ITEMS:`,
      ...(tx.items?.map(it => `${it.qty}x ${it.name} @ ₱${it.price.toFixed(2)} = ₱${(it.qty * it.price).toFixed(2)}`) || []),
      `--------------------------------`,
      `TOTAL AMOUNT: ₱${tx.total.toFixed(2)}`,
      tx.paymentDetails?.amountReceived ? `CASH TENDERED: ₱${tx.paymentDetails.amountReceived.toFixed(2)}` : '',
      tx.paymentDetails?.amountReceived ? `CHANGE: ₱${(tx.paymentDetails.amountReceived - tx.total).toFixed(2)}` : '',
      `================================`,
      `    Thank you for shopping!    `
    ].filter(Boolean).join('\n');

    navigator.clipboard.writeText(text);
    setCopiedReceipt(true);
    setTimeout(() => setCopiedReceipt(false), 2000);
  };

  return (
    <div className={`space-y-4 ${embedded ? '' : 'w-full'}`}>
      
      {/* 1. Header & Summary Stats */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl sm:text-2xl font-black text-gray-900 dark:text-white flex items-center gap-2.5">
            <Receipt className="text-indigo-600 dark:text-indigo-400" size={26} />
            Transaction History & Sales Ledger
          </h2>
          <p className="text-xs sm:text-sm text-gray-500 dark:text-gray-400">
            Scroll within the table below with multi-page navigation and instant filters.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {transactions.length === 0 && (
            <Button 
              size="sm" 
              variant="outline" 
              onClick={seedDemoTransactions}
              className="text-xs flex items-center gap-1.5 border-dashed border-indigo-300 dark:border-indigo-700 text-indigo-600 dark:text-indigo-400"
            >
              <Sparkles size={14} /> Add Demo Data
            </Button>
          )}

          <Button 
            size="sm" 
            variant="outline" 
            onClick={fetchTransactions} 
            className="text-xs flex items-center gap-1"
            title="Refresh database records"
          >
            <RefreshCw size={14} className={loading ? 'animate-spin' : ''} /> Refresh
          </Button>

          <Button 
            size="sm" 
            variant="outline" 
            onClick={exportCSV} 
            disabled={filteredTransactions.length === 0}
            className="text-xs flex items-center gap-1.5"
            title="Export filtered transactions to CSV"
          >
            <Download size={14} /> Export CSV
          </Button>
        </div>
      </div>

      {/* 2. Top Summary KPI Chips */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="p-3.5 bg-white dark:bg-gray-800 rounded-2xl border border-gray-100 dark:border-gray-700 shadow-xs">
          <span className="text-[11px] font-bold text-gray-400 uppercase tracking-wider block">Total Sales</span>
          <div className="text-lg sm:text-xl font-black text-gray-900 dark:text-white font-mono mt-0.5">
            ₱{metrics.totalSales.toLocaleString('en-PH', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </div>
          <span className="text-[10px] text-gray-400 font-medium">In selected filter</span>
        </div>

        {isOwnerOrAdmin && (
          <div className="p-3.5 bg-white dark:bg-gray-800 rounded-2xl border border-gray-100 dark:border-gray-700 shadow-xs">
            <span className="text-[11px] font-bold text-emerald-500 uppercase tracking-wider block">Net Profit</span>
            <div className="text-lg sm:text-xl font-black text-emerald-600 dark:text-emerald-400 font-mono mt-0.5">
              ₱{metrics.totalProfit.toLocaleString('en-PH', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </div>
            <span className="text-[10px] text-gray-400 font-medium">Gross margin</span>
          </div>
        )}

        <div className="p-3.5 bg-white dark:bg-gray-800 rounded-2xl border border-gray-100 dark:border-gray-700 shadow-xs">
          <span className="text-[11px] font-bold text-indigo-500 uppercase tracking-wider block">Transactions</span>
          <div className="text-lg sm:text-xl font-black text-indigo-600 dark:text-indigo-400 font-mono mt-0.5">
            {metrics.count} <span className="text-xs font-normal text-gray-400">txs</span>
          </div>
          <span className="text-[10px] text-gray-400 font-medium">{metrics.totalItems} items sold</span>
        </div>

        <div className="p-3.5 bg-white dark:bg-gray-800 rounded-2xl border border-gray-100 dark:border-gray-700 shadow-xs">
          <span className="text-[11px] font-bold text-purple-500 uppercase tracking-wider block">Average Ticket</span>
          <div className="text-lg sm:text-xl font-black text-purple-600 dark:text-purple-400 font-mono mt-0.5">
            ₱{metrics.avgTicket.toLocaleString('en-PH', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </div>
          <span className="text-[10px] text-gray-400 font-medium">Per checkout</span>
        </div>
      </div>

      {/* 3. Search & Filter Bar */}
      <div className="bg-white dark:bg-gray-800 p-4 rounded-2xl border border-gray-100 dark:border-gray-700 shadow-xs space-y-3">
        <div className="flex flex-col md:flex-row gap-3 items-center justify-between">
          
          {/* Search Box */}
          <div className="relative w-full md:w-80">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search ID, product name, ref #..."
              className="w-full pl-9 pr-8 py-2 rounded-xl text-xs sm:text-sm bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-700 focus:outline-hidden focus:ring-2 focus:ring-indigo-500 text-gray-900 dark:text-white"
            />
            {searchQuery && (
              <button 
                onClick={() => setSearchQuery('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-200"
              >
                <X size={14} />
              </button>
            )}
          </div>

          {/* Date Filter Pills */}
          <div className="flex items-center gap-1.5 overflow-x-auto custom-scrollbar w-full md:w-auto pb-1 md:pb-0">
            {(['all', 'today', 'yesterday', '7days', '30days', 'custom'] as const).map(df => (
              <button
                key={df}
                onClick={() => setDateFilter(df)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all shrink-0 cursor-pointer ${
                  dateFilter === df
                    ? 'bg-indigo-600 text-white shadow-xs'
                    : 'bg-gray-100 dark:bg-gray-700/60 text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-700'
                }`}
              >
                {df === 'all' && 'All Time'}
                {df === 'today' && 'Today'}
                {df === 'yesterday' && 'Yesterday'}
                {df === '7days' && 'Last 7 Days'}
                {df === '30days' && 'Last 30 Days'}
                {df === 'custom' && 'Custom Range'}
              </button>
            ))}
          </div>
        </div>

        {/* Custom Date Inputs & Payment Mode Filter row */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2 border-t border-gray-100 dark:border-gray-700/60">
          
          {/* Payment Mode Pills */}
          <div className="flex items-center gap-1.5 overflow-x-auto custom-scrollbar pb-1 sm:pb-0">
            <span className="text-xs font-bold text-gray-400 mr-1 flex items-center gap-1">
              <Filter size={12} /> Payment:
            </span>
            {(['all', 'cash', 'online', 'utang', 'debt_payment'] as const).map(pf => (
              <button
                key={pf}
                onClick={() => setPaymentFilter(pf)}
                className={`px-2.5 py-1 rounded-lg text-xs font-medium transition-all shrink-0 cursor-pointer ${
                  paymentFilter === pf
                    ? 'bg-slate-900 dark:bg-white text-white dark:text-gray-900 font-bold shadow-xs'
                    : 'bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800'
                }`}
              >
                {pf === 'all' && 'All Modes'}
                {pf === 'cash' && 'Cash'}
                {pf === 'online' && 'E-Wallet / Online'}
                {pf === 'utang' && 'Utang'}
                {pf === 'debt_payment' && 'Debt Repay'}
              </button>
            ))}
          </div>

          {/* Custom Date inputs if selected */}
          {dateFilter === 'custom' && (
            <div className="flex items-center gap-2 text-xs">
              <input
                type="date"
                value={customStartDate}
                onChange={(e) => setCustomStartDate(e.target.value)}
                className="px-2 py-1 bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-lg text-gray-800 dark:text-gray-200"
              />
              <span className="text-gray-400">to</span>
              <input
                type="date"
                value={customEndDate}
                onChange={(e) => setCustomEndDate(e.target.value)}
                className="px-2 py-1 bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-lg text-gray-800 dark:text-gray-200"
              />
            </div>
          )}

          {/* Rows per page selector */}
          <div className="flex items-center gap-2 text-xs text-gray-500 dark:text-gray-400 self-end sm:self-auto">
            <span>Rows:</span>
            <select
              value={pageSize}
              onChange={(e) => setPageSize(Number(e.target.value))}
              className="bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-lg px-2 py-1 font-bold text-gray-700 dark:text-gray-300 focus:outline-hidden"
            >
              <option value={10}>10 per page</option>
              <option value={20}>20 per page</option>
              <option value={50}>50 per page</option>
              <option value={100}>100 per page</option>
            </select>
          </div>
        </div>
      </div>

      {/* 4. THE TRANSACTION TABLE WITH INTERNAL ISOLATED SCROLL CONTAINER */}
      <div className="bg-white dark:bg-gray-800 rounded-3xl border border-gray-200 dark:border-gray-700 shadow-sm overflow-hidden flex flex-col">
        
        {/* Table View Container with constrained max height and internal scroll */}
        <div className={`${maxHeight} overflow-y-auto custom-scrollbar overflow-x-auto relative`}>
          <table className="w-full text-left border-collapse text-xs sm:text-sm">
            
            {/* Sticky Table Header */}
            <thead className="sticky top-0 z-20 bg-gray-100/95 dark:bg-gray-850/95 backdrop-blur-md text-gray-600 dark:text-gray-300 font-bold uppercase tracking-wider text-[11px] border-b border-gray-200 dark:border-gray-700 shadow-xs">
              <tr>
                <th className="py-3.5 px-4">
                  <button 
                    onClick={() => handleSort('date')}
                    className="flex items-center gap-1 hover:text-indigo-600 transition-colors cursor-pointer"
                  >
                    <span>Date & Time</span>
                    {sortField === 'date' ? (
                      sortDirection === 'asc' ? <ArrowUp size={12} /> : <ArrowDown size={12} />
                    ) : <ArrowUpDown size={12} className="opacity-40" />}
                  </button>
                </th>

                <th className="py-3.5 px-4">Tx ID</th>

                <th className="py-3.5 px-4">
                  <button 
                    onClick={() => handleSort('items')}
                    className="flex items-center gap-1 hover:text-indigo-600 transition-colors cursor-pointer"
                  >
                    <span>Items Summary</span>
                    {sortField === 'items' ? (
                      sortDirection === 'asc' ? <ArrowUp size={12} /> : <ArrowDown size={12} />
                    ) : <ArrowUpDown size={12} className="opacity-40" />}
                  </button>
                </th>

                <th className="py-3.5 px-4">Payment Method</th>

                <th className="py-3.5 px-4 text-right">
                  <button 
                    onClick={() => handleSort('total')}
                    className="flex items-center gap-1 ml-auto hover:text-indigo-600 transition-colors cursor-pointer"
                  >
                    <span>Total Amount</span>
                    {sortField === 'total' ? (
                      sortDirection === 'asc' ? <ArrowUp size={12} /> : <ArrowDown size={12} />
                    ) : <ArrowUpDown size={12} className="opacity-40" />}
                  </button>
                </th>

                {isOwnerOrAdmin && (
                  <th className="py-3.5 px-4 text-right">
                    <button 
                      onClick={() => handleSort('profit')}
                      className="flex items-center gap-1 ml-auto hover:text-indigo-600 transition-colors cursor-pointer"
                    >
                      <span>Profit</span>
                      {sortField === 'profit' ? (
                        sortDirection === 'asc' ? <ArrowUp size={12} /> : <ArrowDown size={12} />
                      ) : <ArrowUpDown size={12} className="opacity-40" />}
                    </button>
                  </th>
                )}

                <th className="py-3.5 px-4 text-center">Action</th>
              </tr>
            </thead>

            {/* Table Body */}
            <tbody className="divide-y divide-gray-100 dark:divide-gray-700/60 font-medium text-gray-800 dark:text-gray-200">
              {loading ? (
                <tr>
                  <td colSpan={isOwnerOrAdmin ? 7 : 6} className="py-16 text-center text-gray-400">
                    <RefreshCw className="animate-spin mx-auto mb-2 text-indigo-500" size={24} />
                    <p className="text-xs">Loading transaction records...</p>
                  </td>
                </tr>
              ) : paginatedTransactions.length === 0 ? (
                <tr>
                  <td colSpan={isOwnerOrAdmin ? 7 : 6} className="py-16 text-center text-gray-400">
                    <Receipt size={36} className="mx-auto mb-2 opacity-30 text-gray-400" />
                    <p className="font-bold text-sm text-gray-600 dark:text-gray-300">No transactions found</p>
                    <p className="text-xs text-gray-400 mt-1">
                      Try adjusting your search keywords, payment mode, or date filters.
                    </p>
                    {transactions.length === 0 && (
                      <button 
                        onClick={seedDemoTransactions}
                        className="mt-3 px-4 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs shadow-xs cursor-pointer inline-flex items-center gap-1"
                      >
                        <Sparkles size={13} /> Generate Demo Transactions
                      </button>
                    )}
                  </td>
                </tr>
              ) : (
                paginatedTransactions.map((tx) => {
                  const itemsCount = tx.items?.reduce((acc, it) => acc + it.qty, 0) || 0;
                  const itemSummaryText = tx.items?.map(it => `${it.qty}x ${it.name}`).join(', ') || 'No items listed';

                  return (
                    <tr 
                      key={tx.id || `${tx.date}-${tx.total}`}
                      className="hover:bg-indigo-50/50 dark:hover:bg-gray-750 transition-colors group cursor-pointer"
                      onClick={() => {
                        setSelectedTx(tx);
                        setIsReceiptModalOpen(true);
                      }}
                    >
                      {/* Date & Time */}
                      <td className="py-3 px-4 whitespace-nowrap">
                        <div className="font-bold text-gray-900 dark:text-white">
                          {new Date(tx.date).toLocaleDateString('en-PH', { month: 'short', day: 'numeric', year: 'numeric' })}
                        </div>
                        <div className="text-[11px] text-gray-400 font-mono">
                          {new Date(tx.date).toLocaleTimeString('en-PH', { hour: '2-digit', minute: '2-digit' })}
                        </div>
                      </td>

                      {/* Transaction ID */}
                      <td className="py-3 px-4 whitespace-nowrap font-mono text-xs text-indigo-600 dark:text-indigo-400 font-bold">
                        #{tx.id ? tx.id.toString().padStart(5, '0') : 'REC'}
                      </td>

                      {/* Items Summary */}
                      <td className="py-3 px-4 max-w-xs sm:max-w-md">
                        <div className="flex items-center gap-1.5">
                          <span className="font-bold text-gray-900 dark:text-white shrink-0">
                            {itemsCount} {itemsCount === 1 ? 'item' : 'items'}
                          </span>
                          <span className="text-gray-400 text-xs truncate" title={itemSummaryText}>
                            ({itemSummaryText})
                          </span>
                        </div>
                        {tx.paymentDetails?.refNumber && (
                          <div className="text-[10px] text-blue-500 font-mono">
                            Ref: {tx.paymentDetails.refNumber}
                          </div>
                        )}
                      </td>

                      {/* Payment Mode */}
                      <td className="py-3 px-4 whitespace-nowrap">
                        {getPaymentBadge(tx.paymentMode, tx.paymentDetails)}
                      </td>

                      {/* Total Amount */}
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <span className="font-black text-gray-900 dark:text-white font-mono text-sm sm:text-base">
                          ₱{tx.total.toLocaleString('en-PH', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                        </span>
                      </td>

                      {/* Profit (Owners/Admins only) */}
                      {isOwnerOrAdmin && (
                        <td className="py-3 px-4 text-right whitespace-nowrap">
                          <span className="font-bold text-emerald-600 dark:text-emerald-400 font-mono text-xs sm:text-sm">
                            +₱{(tx.profit || 0).toLocaleString('en-PH', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                          </span>
                        </td>
                      )}

                      {/* View Action */}
                      <td className="py-3 px-4 text-center whitespace-nowrap" onClick={(e) => e.stopPropagation()}>
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedTx(tx);
                            setIsReceiptModalOpen(true);
                          }}
                          className="px-2.5 py-1 rounded-lg bg-gray-100 hover:bg-indigo-100 dark:bg-gray-700 dark:hover:bg-indigo-900/60 text-gray-700 dark:text-gray-300 hover:text-indigo-600 dark:hover:text-indigo-300 transition-colors text-xs font-bold flex items-center gap-1 mx-auto cursor-pointer"
                        >
                          <Eye size={13} /> View
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* 5. Sticky / Fixed Pagination Controls Footer */}
        <div className="p-4 border-t border-gray-200 dark:border-gray-700 bg-gray-50/90 dark:bg-gray-850/90 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs">
          
          {/* Summary status */}
          <div className="text-gray-500 dark:text-gray-400 font-medium">
            Showing <strong className="text-gray-900 dark:text-white">{totalRecords > 0 ? (currentPage - 1) * pageSize + 1 : 0}</strong> to{' '}
            <strong className="text-gray-900 dark:text-white">{Math.min(currentPage * pageSize, totalRecords)}</strong> of{' '}
            <strong className="text-gray-900 dark:text-white">{totalRecords}</strong> transactions
          </div>

          {/* Page Buttons & Navigation */}
          <div className="flex items-center gap-1.5 flex-wrap justify-center">
            
            {/* First Page */}
            <button
              type="button"
              onClick={() => setCurrentPage(1)}
              disabled={currentPage === 1}
              className="p-1.5 rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 disabled:opacity-30 disabled:cursor-not-allowed hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors cursor-pointer"
              title="First Page"
            >
              <ChevronsLeft size={16} />
            </button>

            {/* Previous Page */}
            <button
              type="button"
              onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
              disabled={currentPage === 1}
              className="p-1.5 rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 disabled:opacity-30 disabled:cursor-not-allowed hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors cursor-pointer"
              title="Previous Page"
            >
              <ChevronLeft size={16} />
            </button>

            {/* Numbered Page Buttons */}
            {Array.from({ length: totalPages }, (_, i) => i + 1)
              .filter(p => p === 1 || p === totalPages || Math.abs(p - currentPage) <= 1)
              .map((p, idx, arr) => {
                const prev = arr[idx - 1];
                const showEllipsis = prev && p - prev > 1;

                return (
                  <React.Fragment key={p}>
                    {showEllipsis && <span className="px-1 text-gray-400">...</span>}
                    <button
                      type="button"
                      onClick={() => setCurrentPage(p)}
                      className={`min-w-8 h-8 px-2 rounded-lg font-bold transition-all cursor-pointer ${
                        currentPage === p
                          ? 'bg-indigo-600 text-white shadow-xs'
                          : 'border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700'
                      }`}
                    >
                      {p}
                    </button>
                  </React.Fragment>
                );
              })}

            {/* Next Page */}
            <button
              type="button"
              onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
              disabled={currentPage === totalPages}
              className="p-1.5 rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 disabled:opacity-30 disabled:cursor-not-allowed hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors cursor-pointer"
              title="Next Page"
            >
              <ChevronRight size={16} />
            </button>

            {/* Last Page */}
            <button
              type="button"
              onClick={() => setCurrentPage(totalPages)}
              disabled={currentPage === totalPages}
              className="p-1.5 rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 disabled:opacity-30 disabled:cursor-not-allowed hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors cursor-pointer"
              title="Last Page"
            >
              <ChevronsRight size={16} />
            </button>

            {/* Jump to Page Form */}
            {totalPages > 3 && (
              <form onSubmit={handleJumpPage} className="flex items-center gap-1 ml-2">
                <span className="text-gray-400">Go:</span>
                <input
                  type="number"
                  min={1}
                  max={totalPages}
                  value={jumpPageInput}
                  onChange={(e) => setJumpPageInput(e.target.value)}
                  placeholder={currentPage.toString()}
                  className="w-12 px-1.5 py-1 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg text-center font-bold text-gray-800 dark:text-gray-200 focus:outline-hidden"
                />
              </form>
            )}
          </div>
        </div>
      </div>

      {/* 6. STANDARDIZED MODAL FOR TRANSACTION DETAILS & RECEIPT BREAKDOWN */}
      <Modal
        isOpen={isReceiptModalOpen && !!selectedTx}
        onClose={() => setIsReceiptModalOpen(false)}
        title={`Transaction Details #${selectedTx?.id ? selectedTx.id.toString().padStart(5, '0') : 'N/A'}`}
        subtitle={selectedTx ? new Date(selectedTx.date).toLocaleString('en-PH', { dateStyle: 'full', timeStyle: 'medium' }) : ''}
        maxWidth="max-w-lg"
        footer={
          <div className="flex items-center justify-between w-full">
            <button
              type="button"
              onClick={() => selectedTx && copyReceiptText(selectedTx)}
              className="px-3.5 py-2 rounded-xl bg-gray-100 hover:bg-gray-200 dark:bg-gray-700 dark:hover:bg-gray-600 text-gray-700 dark:text-gray-200 font-bold text-xs flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              {copiedReceipt ? <CheckCircle2 size={14} className="text-emerald-500" /> : <Printer size={14} />}
              <span>{copiedReceipt ? 'Copied Receipt!' : 'Copy / Print Receipt'}</span>
            </button>

            <Button
              variant="primary"
              size="sm"
              onClick={() => setIsReceiptModalOpen(false)}
            >
              Close
            </Button>
          </div>
        }
      >
        {selectedTx && (
          <div className="space-y-4">
            
            {/* Status & Payment Overview Card */}
            <div className="p-4 bg-gray-50 dark:bg-gray-850 rounded-2xl border border-gray-200 dark:border-gray-700 space-y-2">
              <div className="flex justify-between items-center">
                <span className="text-xs text-gray-500 dark:text-gray-400">Payment Status:</span>
                <span className="px-2.5 py-0.5 rounded-full text-xs font-black bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300">
                  COMPLETED
                </span>
              </div>

              <div className="flex justify-between items-center">
                <span className="text-xs text-gray-500 dark:text-gray-400">Payment Mode:</span>
                <div>{getPaymentBadge(selectedTx.paymentMode, selectedTx.paymentDetails)}</div>
              </div>

              {selectedTx.paymentDetails?.refNumber && (
                <div className="flex justify-between items-center text-xs">
                  <span className="text-gray-500 dark:text-gray-400">Reference No:</span>
                  <span className="font-mono font-bold text-blue-600 dark:text-blue-400">{selectedTx.paymentDetails.refNumber}</span>
                </div>
              )}

              {selectedTx.paymentDetails?.amountReceived && selectedTx.paymentMode === 'cash' && (
                <>
                  <div className="flex justify-between items-center text-xs">
                    <span className="text-gray-500 dark:text-gray-400">Cash Received:</span>
                    <span className="font-mono font-bold text-gray-900 dark:text-white">
                      ₱{selectedTx.paymentDetails.amountReceived.toFixed(2)}
                    </span>
                  </div>
                  <div className="flex justify-between items-center text-xs">
                    <span className="text-gray-500 dark:text-gray-400">Change Returned:</span>
                    <span className="font-mono font-bold text-emerald-600">
                      ₱{Math.max(0, selectedTx.paymentDetails.amountReceived - selectedTx.total).toFixed(2)}
                    </span>
                  </div>
                </>
              )}
            </div>

            {/* Itemized Basket Breakdown */}
            <div>
              <h4 className="text-xs font-bold uppercase tracking-wider text-gray-400 mb-2">Purchased Items</h4>
              <div className="max-h-52 overflow-y-auto custom-scrollbar border border-gray-100 dark:border-gray-700 rounded-2xl divide-y divide-gray-100 dark:divide-gray-700/60">
                {selectedTx.items?.map((item, idx) => (
                  <div key={idx} className="p-3 flex items-center justify-between text-xs bg-white dark:bg-gray-800">
                    <div className="min-w-0 pr-2">
                      <div className="font-bold text-gray-900 dark:text-white truncate">{item.name}</div>
                      <div className="text-[11px] text-gray-400">
                        {item.qty} pcs @ ₱{item.price.toFixed(2)}
                        {isOwnerOrAdmin && item.cost && (
                          <span className="text-gray-400 ml-2">(Cost: ₱{item.cost.toFixed(2)})</span>
                        )}
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <div className="font-black text-gray-900 dark:text-white font-mono">
                        ₱{(item.qty * item.price).toFixed(2)}
                      </div>
                      {isOwnerOrAdmin && item.cost && (
                        <div className="text-[10px] text-emerald-500 font-mono">
                          +₱{((item.price - item.cost) * item.qty).toFixed(2)}
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Total Grand Math */}
            <div className="p-4 bg-indigo-50/50 dark:bg-indigo-950/30 rounded-2xl border border-indigo-100 dark:border-indigo-900 space-y-1.5">
              <div className="flex justify-between items-center text-xs text-gray-600 dark:text-gray-300">
                <span>Subtotal Items:</span>
                <span className="font-mono">₱{selectedTx.total.toFixed(2)}</span>
              </div>

              {selectedTx.paymentDetails?.transactionFee && (
                <div className="flex justify-between items-center text-xs text-gray-600 dark:text-gray-300">
                  <span>Convenience / Online Fee:</span>
                  <span className="font-mono text-blue-600">+₱{selectedTx.paymentDetails.transactionFee.toFixed(2)}</span>
                </div>
              )}

              <div className="pt-2 border-t border-indigo-200 dark:border-indigo-800 flex justify-between items-center">
                <span className="text-sm font-black text-gray-900 dark:text-white">Grand Total:</span>
                <span className="text-xl font-black text-indigo-600 dark:text-indigo-400 font-mono">
                  ₱{selectedTx.total.toFixed(2)}
                </span>
              </div>

              {isOwnerOrAdmin && (
                <div className="flex justify-between items-center text-xs text-emerald-600 dark:text-emerald-400 pt-1 font-bold">
                  <span>Estimated Gross Profit:</span>
                  <span className="font-mono">+₱{(selectedTx.profit || 0).toFixed(2)}</span>
                </div>
              )}
            </div>

          </div>
        )}
      </Modal>

    </div>
  );
};
