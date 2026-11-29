import React, { useState, useEffect, useMemo } from 'react';
import { createPortal } from 'react-dom';
import { 
  Wallet, DollarSign, ArrowUpRight, ArrowDownLeft, QrCode, Copy, CheckCircle, 
  AlertCircle, Search, Filter, Download, Printer, Share2, Plus, RefreshCw, 
  CreditCard, Smartphone, Building2, User, UserCheck, ShieldCheck, Clock, 
  Calendar, Check, X, ChevronRight, ChevronLeft, Eye, EyeOff, FileText, ArrowRight, Sparkles,
  HelpCircle, Receipt, Percent, ArrowLeftRight, ExternalLink, Send, ChevronDown, UserPlus, Info,
  Lock, Unlock, ShieldAlert, Landmark, SlidersHorizontal, Calculator, Coins, TrendingUp, CheckCircle2,
  Users
} from 'lucide-react';
import { Modal } from '../components/ui/Modal';
import { ModuleStaffSection } from '../components/staff/ModuleStaffSection';

interface CashoutPageProps {
  user: any;
  db: any;
  onNavigate?: (view: string) => void;
  initialMode?: 'customer' | 'table';
}

export const CashoutPage: React.FC<CashoutPageProps> = ({
  user,
  db,
  onNavigate,
  initialMode = 'table'
}) => {
  const storeId = user.storeId || 'DEMO-STORE-1';
  const isOwner = user.role === 'owner' || user.role === 'superadmin';

  // ----------------------------------------------------
  // STORE DATA (Payment Methods, Customers, Transactions)
  // ----------------------------------------------------
  const [paymentMethods, setPaymentMethods] = useState<any[]>([]);
  const [customerAccounts, setCustomerAccounts] = useState<any[]>([]);
  const [cashoutRecords, setCashoutRecords] = useState<any[]>([]);
  const [allTransactions, setAllTransactions] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [copiedText, setCopiedText] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // ----------------------------------------------------
  // MODAL STATES (Streamlined 3-Step Customer Cashout Wizard)
  // ----------------------------------------------------
  const [isWizardModalOpen, setIsWizardModalOpen] = useState<boolean>(initialMode === 'customer');
  const [wizardStep, setWizardStep] = useState<number>(1); // 1 = Amount & QR, 2 = Verification & Change, 3 = Receipt
  const [whoWillCashout, setWhoWillCashout] = useState<'customer'>('customer');

  // Row Details Modal
  const [selectedRecordForDetail, setSelectedRecordForDetail] = useState<any | null>(null);

  // Online Bank Balance Audit & Float Calibration Modals
  const [selectedBankForAudit, setSelectedBankForAudit] = useState<any | null>(null);
  const [isCalibrateModalOpen, setIsCalibrateModalOpen] = useState<boolean>(false);
  const [calibrateTargetMethod, setCalibrateTargetMethod] = useState<any | null>(null);
  const [calibrateNewBalance, setCalibrateNewBalance] = useState<string>('');
  const [restrictionModalOpen, setRestrictionModalOpen] = useState<boolean>(false);
  const [isStaffModalOpen, setIsStaffModalOpen] = useState<boolean>(false);
  
  // Privacy & Balance Truncate/Mask Toggle
  const [hideEstimatedValues, setHideEstimatedValues] = useState<boolean>(() => {
    const saved = localStorage.getItem('sari_hide_estimated_balances');
    return saved === 'true';
  });

  const toggleHideEstimatedValues = () => {
    setHideEstimatedValues(prev => {
      const next = !prev;
      localStorage.setItem('sari_hide_estimated_balances', String(next));
      return next;
    });
  };

  // ----------------------------------------------------
  // CUSTOMER CASHOUT STATE
  // ----------------------------------------------------
  const [customerAmount, setCustomerAmount] = useState<string>('500');
  const [customFeeOverride, setCustomFeeOverride] = useState<string>('');
  const [selectedMethodId, setSelectedMethodId] = useState<number | string>('');
  
  // Verification Step
  const [isTransferVerified, setIsTransferVerified] = useState<boolean>(false);
  const [refNumber, setRefNumber] = useState<string>('');
  const [moneyReceived, setMoneyReceived] = useState<string>('');

  // Digital Receipt & Customer Account Link
  const [hasCustomerAccount, setHasCustomerAccount] = useState<'yes' | 'no' | 'guest'>('guest');
  const [selectedCustomerId, setSelectedCustomerId] = useState<string>('');
  const [guestCustomerName, setGuestCustomerName] = useState<string>('');
  const [guestCustomerPhone, setGuestCustomerPhone] = useState<string>('');

  // ----------------------------------------------------
  // OWNER CASHOUT (DIRECT WITHDRAWAL) STATE
  // ----------------------------------------------------
  const [ownerAmount, setOwnerAmount] = useState<string>('1000');
  const [ownerSource, setOwnerSource] = useState<'cash_drawer' | 'gcash' | 'maya' | 'bank'>('cash_drawer');
  const [ownerPurpose, setOwnerPurpose] = useState<string>('Owner Profit Draw');
  const [ownerRefNumber, setOwnerRefNumber] = useState<string>('');
  const [ownerNotes, setOwnerNotes] = useState<string>('');

  // Success Receipt State
  const [completedTransaction, setCompletedTransaction] = useState<any | null>(null);

  // ----------------------------------------------------
  // TABLE FILTER, SEARCH & PAGINATION
  // ----------------------------------------------------
  const [tableSearch, setTableSearch] = useState<string>('');
  const [tableFilterType, setTableFilterType] = useState<'all' | 'customer' | 'owner'>('all');
  const [tableDateFilter, setTableDateFilter] = useState<'all' | 'today' | 'week' | 'month'>('all');
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [itemsPerPage, setItemsPerPage] = useState<number>(8);

  // Load all required data from Dexie
  const loadData = async () => {
    try {
      setIsLoading(true);
      const [methods, usersList, debtorsList, cashouts, txns] = await Promise.all([
        db.paymentMethods.where('storeId').equals(storeId).toArray(),
        db.users.toArray(),
        db.debtors.where('storeId').equals(storeId).toArray(),
        db.onlineCashouts.where('storeId').equals(storeId).toArray(),
        db.transactions.where('storeId').equals(storeId).toArray()
      ]);

      setAllTransactions(txns);

      // Ensure default payment methods if none exist
      if (methods.length === 0) {
        const defaultMethods = [
          {
            storeId,
            name: 'GCash',
            accountName: user.name || 'Store Owner',
            accountNumber: '0917-123-4567',
            initialBalance: 5000,
            qrCodeUrl: 'https://api.qrserver.com/v1/create-qr-code/?size=300x300&data=09171234567-GCash-StoreOwner'
          },
          {
            storeId,
            name: 'Maya',
            accountName: user.name || 'Store Owner',
            accountNumber: '0917-123-4567',
            initialBalance: 3500,
            qrCodeUrl: 'https://api.qrserver.com/v1/create-qr-code/?size=300x300&data=09171234567-Maya-StoreOwner'
          },
          {
            storeId,
            name: 'GoTyme Bank',
            accountName: user.name || 'Store Owner',
            accountNumber: '1234-5678-9012',
            initialBalance: 10000,
            qrCodeUrl: 'https://api.qrserver.com/v1/create-qr-code/?size=300x300&data=123456789012-GoTyme-StoreOwner'
          }
        ];
        await db.paymentMethods.bulkAdd(defaultMethods);
        const refetchedMethods = await db.paymentMethods.where('storeId').equals(storeId).toArray();
        setPaymentMethods(refetchedMethods);
        if (refetchedMethods.length > 0) setSelectedMethodId(refetchedMethods[0].id || '');
      } else {
        setPaymentMethods(methods);
        if (methods.length > 0) setSelectedMethodId(methods[0].id || '');
      }

      // Combine users and suki debtors for quick customer search
      const customerMap = new Map<string, any>();
      usersList.forEach(u => {
        if (u.role === 'customer' || u.storeId === storeId) {
          customerMap.set(`user-${u.id}`, {
            id: `user-${u.id}`,
            name: u.name || u.username,
            phone: u.contact || u.username,
            type: 'Registered App Customer'
          });
        }
      });

      debtorsList.forEach(d => {
        customerMap.set(`debtor-${d.id}`, {
          id: `debtor-${d.id}`,
          name: d.name,
          phone: d.contact || 'No phone',
          type: 'Suki / Store Ledger Account'
        });
      });

      setCustomerAccounts(Array.from(customerMap.values()));

      // Combine onlineCashouts & Cashout transactions for the unified Cashflow Table
      const mergedList = [...cashouts];
      
      txns.forEach(t => {
        if (t.paymentMode === 'online' && t.paymentDetails?.cashoutType) {
          if (!mergedList.some(c => c.transactionId === t.id || c.referenceNo === t.paymentDetails?.refNumber)) {
            mergedList.push({
              id: `txn-${t.id}`,
              storeId: t.storeId,
              provider: t.paymentDetails?.methodName || 'GCash',
              type: t.paymentDetails.cashoutType === 'owner' ? 'owner_draw' : 'customer_cashout',
              cashoutType: t.paymentDetails.cashoutType,
              amount: t.paymentDetails.requestedAmount || t.total,
              fee: t.paymentDetails.transactionFee || 0,
              moneyReceived: t.paymentDetails.amountReceived || t.total,
              changeGiven: t.paymentDetails.changeGiven || 0,
              totalPhysicalCashGiven: (t.paymentDetails.requestedAmount || t.total) + (t.paymentDetails.changeGiven || 0),
              referenceNo: t.paymentDetails.refNumber || 'N/A',
              customerName: t.paymentDetails.customerName || 'Customer',
              customerPhone: t.paymentDetails.customerPhone,
              requestedBy: t.paymentDetails.cashierName || user.name,
              status: 'approved',
              timestamp: t.date,
              date: new Date(t.date).toISOString()
            });
          }
        }
      });

      // Sort newest first
      setCashoutRecords(mergedList.sort((a, b) => (b.timestamp || 0) - (a.timestamp || 0)));
    } catch (err) {
      console.error('Error loading cashout view data:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [storeId]);

  // Selected Payment Method Object
  const activeMethod = useMemo(() => {
    return paymentMethods.find(m => String(m.id) === String(selectedMethodId)) || paymentMethods[0] || null;
  }, [paymentMethods, selectedMethodId]);

  // ----------------------------------------------------
  // AUTOMATIC CASHOUT FEE CALCULATION
  // ----------------------------------------------------
  // Standard Philippine Sari-Sari Store Cashout Fee Formula:
  // ₱1 - ₱500: ₱10
  // ₱501 - ₱1,000: ₱20
  // ₱1,001 - ₱2,000: ₱35
  // ₱2,001 - ₱3,000: ₱50
  // ₱3,001 - ₱5,000: ₱75
  // Above ₱5,000: ₱20 per ₱1,000 (2%)
  const autoComputedFee = useMemo(() => {
    const amt = parseFloat(customerAmount) || 0;
    if (amt <= 0) return 0;
    if (amt <= 500) return 10;
    if (amt <= 1000) return 20;
    if (amt <= 2000) return 35;
    if (amt <= 3000) return 50;
    if (amt <= 5000) return 75;
    return Math.ceil(amt / 1000) * 18;
  }, [customerAmount]);

  const effectiveFee = useMemo(() => {
    if (customFeeOverride !== '' && !isNaN(parseFloat(customFeeOverride))) {
      return Math.max(0, parseFloat(customFeeOverride));
    }
    return autoComputedFee;
  }, [autoComputedFee, customFeeOverride]);

  // Total Expected Amount Customer Must Send = Requested Cash + Fee
  const requestedCashNum = parseFloat(customerAmount) || 0;
  const expectedTotalToSend = requestedCashNum + effectiveFee;

  // Auto-sync money received when expected total updates
  useEffect(() => {
    if (expectedTotalToSend > 0 && (!moneyReceived || parseFloat(moneyReceived) === 0)) {
      setMoneyReceived(expectedTotalToSend.toString());
    }
  }, [expectedTotalToSend]);

  // Actual Money Received from customer
  const actualMoneyReceivedNum = parseFloat(moneyReceived) || 0;

  // Extra Money / Change Calculation
  const extraReceived = Math.max(0, actualMoneyReceivedNum - expectedTotalToSend);
  const totalPhysicalCashToHandOver = requestedCashNum + extraReceived;
  const isUnderpaid = actualMoneyReceivedNum > 0 && actualMoneyReceivedNum < expectedTotalToSend;
  const underpaidAmount = expectedTotalToSend - actualMoneyReceivedNum;

  // Toast helper
  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  const copyToClipboard = (text: string, label: string) => {
    navigator.clipboard.writeText(text);
    setCopiedText(label);
    showToast(`Copied ${label} to clipboard!`);
    setTimeout(() => setCopiedText(null), 2000);
  };

  // Reset Wizard Helper
  const openNewCashoutWizard = () => {
    setWhoWillCashout('customer');
    setWizardStep(1);
    setIsTransferVerified(false);
    setRefNumber('');
    setMoneyReceived('');
    setCustomFeeOverride('');
    setCompletedTransaction(null);
    setIsWizardModalOpen(true);
  };

  // ----------------------------------------------------
  // ESTIMATED ONLINE BANK & E-WALLET BALANCE ENGINE
  // ----------------------------------------------------
  // Cashiers and owners can see the live estimated balance each digital bank holds:
  // Estimated = Initial/Calibrated Float + Total Inflow (Customer Cashouts & POS Online Sales) - Total Outflow (Owner Draws)
  const onlineBankEstimates = useMemo(() => {
    return paymentMethods.map(m => {
      const nameLower = (m.name || '').toLowerCase();
      
      // 1. Inflows from Cashouts
      let cashoutInflows = 0;
      let cashoutCount = 0;
      cashoutRecords.forEach(r => {
        const prov = (r.provider || '').toLowerCase();
        if ((r.type === 'customer_cashout' || r.cashoutType === 'customer') && (prov.includes(nameLower) || nameLower.includes(prov))) {
          cashoutInflows += (r.moneyReceived || (r.amount + (r.fee || 0)));
          cashoutCount++;
        }
      });

      // 2. Inflows from POS Sales marked online with this method (avoid double counting)
      let posOnlineInflows = 0;
      let posOnlineCount = 0;
      allTransactions.forEach(t => {
        if (t.paymentMode === 'online' && !t.paymentDetails?.cashoutType) {
          const methodName = (t.paymentDetails?.methodName || '').toLowerCase();
          if (methodName.includes(nameLower) || nameLower.includes(methodName)) {
            posOnlineInflows += (t.total || 0);
            posOnlineCount++;
          }
        }
      });

      // 3. Outflows from Owner Draws on this account
      let ownerOutflows = 0;
      let drawCount = 0;
      cashoutRecords.forEach(r => {
        const prov = (r.provider || '').toLowerCase();
        if ((r.type === 'owner_draw' || r.cashoutType === 'owner') && (prov.includes(nameLower) || nameLower.includes(prov))) {
          ownerOutflows += (r.amount || 0);
          drawCount++;
        }
      });

      const initialFloat = Number(m.initialBalance ?? (nameLower.includes('gcash') ? 5000 : nameLower.includes('maya') ? 3500 : 10000));
      const totalInflows = cashoutInflows + posOnlineInflows;
      const estimatedBalance = initialFloat + totalInflows - ownerOutflows;

      return {
        id: m.id,
        name: m.name,
        accountName: m.accountName,
        accountNumber: m.accountNumber,
        qrCodeUrl: m.qrCodeUrl,
        initialFloat,
        cashoutInflows,
        cashoutCount,
        posOnlineInflows,
        posOnlineCount,
        totalInflows,
        ownerOutflows,
        drawCount,
        estimatedBalance,
        totalTxnCount: cashoutCount + posOnlineCount + drawCount
      };
    });
  }, [paymentMethods, cashoutRecords, allTransactions]);

  // Total Combined Estimated Funds across all digital accounts
  const totalEstimatedOnlineFunds = useMemo(() => {
    return onlineBankEstimates.reduce((sum, item) => sum + item.estimatedBalance, 0);
  }, [onlineBankEstimates]);

  // Current active method estimate in wizard
  const currentSelectedEstimate = useMemo(() => {
    if (!activeMethod) return null;
    return onlineBankEstimates.find(e => String(e.id) === String(activeMethod.id)) || null;
  }, [onlineBankEstimates, activeMethod]);

  // Handle Calibrating / Setting starting float (Owner feature)
  const handleCalibrateStartingBalance = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isOwner) {
      setRestrictionModalOpen(true);
      return;
    }
    const newBal = parseFloat(calibrateNewBalance);
    if (isNaN(newBal) || newBal < 0 || !calibrateTargetMethod) {
      alert("Please enter a valid balance amount.");
      return;
    }

    try {
      // Calculate what initialBalance should be set to so that the calculated estimatedBalance equals newBal
      // estimatedBalance = initialFloat + totalInflows - ownerOutflows
      // => initialFloat = newBal - totalInflows + ownerOutflows
      const currentStats = onlineBankEstimates.find(e => String(e.id) === String(calibrateTargetMethod.id));
      const totalInflows = currentStats ? currentStats.totalInflows : 0;
      const ownerOutflows = currentStats ? currentStats.ownerOutflows : 0;
      const adjustedInitialFloat = newBal - totalInflows + ownerOutflows;

      await db.paymentMethods.update(calibrateTargetMethod.id, {
        initialBalance: adjustedInitialFloat
      });

      setIsCalibrateModalOpen(false);
      setCalibrateTargetMethod(null);
      setCalibrateNewBalance('');
      await loadData();
      showToast(`${calibrateTargetMethod.name} balance calibrated to ₱${newBal.toLocaleString()}`);
    } catch (err) {
      console.error("Failed to calibrate float:", err);
      alert("Failed to update starting float.");
    }
  };

  // ----------------------------------------------------
  // SUBMIT: STORE OWNER DIRECT CASHOUT
  // ----------------------------------------------------
  const handleOwnerDirectCashout = async (e: React.FormEvent) => {
    e.preventDefault();
    
    // Security check: Only Store Owners may withdraw funds
    if (!isOwner) {
      setRestrictionModalOpen(true);
      return;
    }

    const amt = parseFloat(ownerAmount);
    if (!amt || amt <= 0) {
      alert("Please enter a valid withdrawal amount.");
      return;
    }

    try {
      const generatedRef = ownerRefNumber || `OWN-WD-${Date.now().toString().slice(-6)}`;
      const now = Date.now();

      const newRecord = {
        storeId,
        provider: ownerSource === 'cash_drawer' ? 'Physical Cash Drawer' : ownerSource.toUpperCase(),
        type: 'owner_draw',
        cashoutType: 'owner',
        amount: amt,
        fee: 0,
        moneyReceived: amt,
        changeGiven: 0,
        totalPhysicalCashGiven: amt,
        netAmount: amt,
        destinationAccount: ownerPurpose,
        destinationName: user.name,
        referenceNo: generatedRef,
        notes: ownerNotes || `Direct Owner Draw: ${ownerPurpose}`,
        requestedBy: user.name,
        requestedByRole: user.role,
        status: 'approved',
        approvedBy: user.name,
        timestamp: now,
        date: new Date(now).toISOString()
      };

      // Add to onlineCashouts
      const cashoutId = await db.onlineCashouts.add(newRecord);

      // Also record in transactions
      await db.transactions.add({
        storeId,
        date: now,
        items: [{ productId: 0, name: `Owner Cashout: ${ownerPurpose}`, qty: 1, price: -amt, cost: amt }],
        total: amt,
        profit: 0,
        paymentMode: 'cash',
        paymentDetails: {
          cashoutType: 'owner',
          methodName: ownerSource,
          refNumber: generatedRef,
          amountPaid: amt,
          customerName: user.name,
          cashierName: user.name
        },
        synced: 0
      });

      // Advance to completed step in modal
      setCompletedTransaction({
        ...newRecord,
        id: cashoutId,
        mode: 'owner'
      });
      setWizardStep(4);

      await loadData();
      showToast("Store Owner Cashout recorded successfully!");
    } catch (err) {
      console.error(err);
      alert("Failed to record owner cashout.");
    }
  };

  // ----------------------------------------------------
  // SUBMIT: CUSTOMER CASHOUT
  // ----------------------------------------------------
  const handleCustomerCashoutSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (requestedCashNum <= 0) {
      alert("Please enter a valid customer cashout amount.");
      return;
    }

    if (!isTransferVerified) {
      alert("Please verify that you have received the customer's transfer on your phone/app before dispensing physical cash.");
      return;
    }

    if (!refNumber.trim()) {
      alert("Please enter the Reference # from GCash / Maya / Bank.");
      return;
    }

    if (isUnderpaid) {
      if (!confirm(`Warning: The customer only sent ₱${actualMoneyReceivedNum.toLocaleString()} (Expected ₱${expectedTotalToSend.toLocaleString()}). Proceed anyway?`)) {
        return;
      }
    }

    try {
      const now = Date.now();
      const generatedRef = refNumber.trim() || `CSH-${Math.floor(100000 + Math.random() * 900000)}`;

      // Resolve Customer Info
      let customerName = 'Walk-In Customer';
      let customerPhone = '';
      let customerAccountObj: any = null;

      if (hasCustomerAccount === 'yes' && selectedCustomerId) {
        customerAccountObj = customerAccounts.find(c => c.id === selectedCustomerId);
        if (customerAccountObj) {
          customerName = customerAccountObj.name;
          customerPhone = customerAccountObj.phone;
        }
      } else if (hasCustomerAccount === 'no') {
        customerName = guestCustomerName || 'Customer';
        customerPhone = guestCustomerPhone;
      }

      const cashoutEntry = {
        storeId,
        provider: activeMethod?.name || 'GCash',
        type: 'customer_cashout',
        cashoutType: 'customer',
        amount: requestedCashNum,
        fee: effectiveFee,
        expectedTotal: expectedTotalToSend,
        moneyReceived: actualMoneyReceivedNum,
        changeGiven: extraReceived,
        totalPhysicalCashGiven: totalPhysicalCashToHandOver,
        referenceNo: generatedRef,
        destinationAccount: activeMethod?.accountNumber || 'E-Wallet',
        destinationName: activeMethod?.accountName || user.name,
        customerName,
        customerPhone,
        customerId: selectedCustomerId || null,
        hasDigitalReceipt: hasCustomerAccount !== 'guest',
        requestedBy: user.name,
        requestedByRole: user.role,
        status: 'approved',
        approvedBy: user.name,
        timestamp: now,
        date: new Date(now).toISOString()
      };

      // 1. Record in onlineCashouts
      const cashoutId = await db.onlineCashouts.add(cashoutEntry);

      // 2. Record in Sales Transactions table so store profit & cashflow are automatically tracked
      const txnId = await db.transactions.add({
        storeId,
        date: now,
        items: [{
          productId: 0,
          name: `E-Wallet Cashout Service (${activeMethod?.name || 'GCash'})`,
          qty: 1,
          price: effectiveFee, // The fee is the store's earned income/profit!
          cost: 0
        }],
        total: effectiveFee,
        profit: effectiveFee,
        paymentMode: 'online',
        paymentDetails: {
          cashoutType: 'customer',
          methodName: activeMethod?.name || 'GCash',
          refNumber: generatedRef,
          requestedAmount: requestedCashNum,
          transactionFee: effectiveFee,
          amountReceived: actualMoneyReceivedNum,
          changeGiven: extraReceived,
          customerName,
          customerPhone,
          cashierName: user.name
        },
        synced: 0
      });

      // Show receipt step
      setCompletedTransaction({
        ...cashoutEntry,
        id: cashoutId,
        transactionId: txnId,
        mode: 'customer'
      });
      setWizardStep(3);

      await loadData();
      showToast("Customer Cashout successfully processed and logged to Cashflow!");
    } catch (err) {
      console.error(err);
      alert("Failed to process customer cashout.");
    }
  };

  // ----------------------------------------------------
  // CASHFLOW TABLE METRICS & FILTERING
  // ----------------------------------------------------
  const summaryMetrics = useMemo(() => {
    let totalInflow = 0; // Total digital money received
    let totalCashOutflow = 0; // Total physical cash handed to customers
    let totalFeesProfit = 0; // Total store profit from fees
    let totalOwnerDraws = 0; // Total owner withdrawals

    cashoutRecords.forEach(r => {
      if (r.type === 'customer_cashout' || r.cashoutType === 'customer') {
        totalInflow += (r.moneyReceived || (r.amount + (r.fee || 0)));
        totalCashOutflow += (r.totalPhysicalCashGiven || (r.amount + (r.changeGiven || 0)));
        totalFeesProfit += (r.fee || 0);
      } else if (r.type === 'owner_draw' || r.cashoutType === 'owner') {
        totalOwnerDraws += (r.amount || 0);
      }
    });

    return {
      totalInflow,
      totalCashOutflow,
      totalFeesProfit,
      totalOwnerDraws,
      count: cashoutRecords.length
    };
  }, [cashoutRecords]);

  // Filtered Cashflow Table Rows
  const filteredCashflowRows = useMemo(() => {
    const now = Date.now();
    const dayMs = 24 * 60 * 60 * 1000;

    return cashoutRecords.filter(r => {
      // Type Filter
      if (tableFilterType === 'customer' && r.type !== 'customer_cashout' && r.cashoutType !== 'customer') return false;
      if (tableFilterType === 'owner' && r.type !== 'owner_draw' && r.cashoutType !== 'owner') return false;

      // Date Filter
      if (tableDateFilter === 'today') {
        const startOfDay = new Date();
        startOfDay.setHours(0, 0, 0, 0);
        if ((r.timestamp || 0) < startOfDay.getTime()) return false;
      } else if (tableDateFilter === 'week') {
        if ((r.timestamp || 0) < now - (7 * dayMs)) return false;
      } else if (tableDateFilter === 'month') {
        if ((r.timestamp || 0) < now - (30 * dayMs)) return false;
      }

      // Search
      if (tableSearch.trim()) {
        const q = tableSearch.toLowerCase();
        const refMatch = (r.referenceNo || '').toLowerCase().includes(q);
        const nameMatch = (r.customerName || r.requestedBy || '').toLowerCase().includes(q);
        const providerMatch = (r.provider || '').toLowerCase().includes(q);
        const phoneMatch = (r.customerPhone || '').toLowerCase().includes(q);
        if (!refMatch && !nameMatch && !providerMatch && !phoneMatch) return false;
      }

      return true;
    });
  }, [cashoutRecords, tableFilterType, tableDateFilter, tableSearch]);

  // Pagination Math
  const totalPages = Math.max(1, Math.ceil(filteredCashflowRows.length / itemsPerPage));
  const paginatedRows = useMemo(() => {
    const start = (currentPage - 1) * itemsPerPage;
    return filteredCashflowRows.slice(start, start + itemsPerPage);
  }, [filteredCashflowRows, currentPage, itemsPerPage]);

  useEffect(() => {
    setCurrentPage(1);
  }, [tableSearch, tableFilterType, tableDateFilter, itemsPerPage]);

  return (
    <div className="space-y-6 pb-16 h-full overflow-y-auto custom-scrollbar">
      
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed top-6 right-6 z-[10000] bg-gray-900 dark:bg-white text-white dark:text-gray-900 px-5 py-3 rounded-2xl shadow-2xl flex items-center gap-3 border border-gray-700 animate-in slide-in-from-top-4">
          <CheckCircle size={18} className="text-emerald-400 dark:text-emerald-600 shrink-0" />
          <span className="text-xs font-bold">{toastMessage}</span>
        </div>
      )}

      {/* TOP HERO HEADER & PRIMARY ACTION */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-white dark:bg-gray-800 p-6 rounded-3xl border border-gray-200/80 dark:border-gray-700/80 shadow-xs">
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-indigo-100 dark:bg-indigo-950/60 flex items-center justify-center text-indigo-600 dark:text-indigo-400 border border-indigo-200 dark:border-indigo-800 shrink-0">
            <Wallet size={28} />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-xl sm:text-2xl font-black text-gray-900 dark:text-white tracking-tight">
                Cashout & Cashflow Center
              </h1>
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-indigo-50 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800">
                <Sparkles size={11} /> Auto Fee & Change Engine
              </span>
            </div>
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-1 max-w-2xl">
              Process customer E-Wallet cashouts (GCash, Maya, Bank), record direct owner withdrawals, and audit all transactions with internal pagination and receipt modals.
            </p>
          </div>
        </div>

        {/* Action Buttons to open the Wide Stepped Modal */}
        <div className="flex flex-wrap items-center gap-2.5 w-full md:w-auto">
          {isOwner && (
            <button
              type="button"
              onClick={() => setIsStaffModalOpen(true)}
              className="px-4 py-3 rounded-2xl bg-indigo-50 hover:bg-indigo-100 dark:bg-indigo-950/60 dark:hover:bg-indigo-900/60 text-indigo-700 dark:text-indigo-300 font-black text-xs flex items-center justify-center gap-2 border border-indigo-200 dark:border-indigo-800 transition-all cursor-pointer shadow-xs"
              title="Assign & Manage Cashout Counter Staff"
            >
              <Users size={16} className="text-indigo-600 dark:text-indigo-400" />
              <span>Cashout Staff</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => openNewCashoutWizard()}
            className="flex-1 sm:flex-initial px-5 py-3 rounded-2xl bg-indigo-600 hover:bg-indigo-700 text-white font-black text-xs flex items-center justify-center gap-2 shadow-lg shadow-indigo-600/20 active:scale-98 transition-all cursor-pointer"
          >
            <Plus size={16} />
            <span>New Customer Cashout</span>
          </button>
        </div>
      </div>

      {/* ==================================================== */}
      {/* ESTIMATED ONLINE BANK & E-WALLET BALANCES SECTION */}
      {/* (Accessible to Cashiers & Owners for real-time audit) */}
      {/* ==================================================== */}
      <div className="bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-900 text-white rounded-3xl p-5 sm:p-6 shadow-xl border border-indigo-500/20 relative overflow-hidden">
        {/* Glow ambient decoration */}
        <div className="absolute -right-20 -top-20 w-60 h-60 bg-indigo-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -left-20 -bottom-20 w-60 h-60 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10 space-y-5">
          
          {/* Header Row */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-white/10">
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <span className="flex h-2.5 w-2.5 relative">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500"></span>
                </span>
                <h2 className="text-base sm:text-lg font-black tracking-tight flex items-center gap-2 text-white">
                  <Landmark size={20} className="text-emerald-400" />
                  Estimated Online Bank & E-Wallet Balances
                </h2>
              </div>
              <p className="text-xs text-slate-300 mt-1 max-w-2xl">
                Real-time estimated balance for each online merchant account (GCash, Maya, Bank) calculated from opening float, cashout customer inflows, and recorded owner withdrawals.
              </p>
            </div>

            <div className="flex items-center gap-2.5 shrink-0 flex-wrap">
              {/* Privacy & Truncate Toggle Button */}
              <button
                type="button"
                onClick={toggleHideEstimatedValues}
                className="px-3.5 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 active:scale-95 text-white border border-white/15 text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer shadow-xs"
                title={hideEstimatedValues ? "Unhide estimated balances" : "Hide / mask estimated balances"}
              >
                {hideEstimatedValues ? (
                  <>
                    <EyeOff size={14} className="text-amber-400" />
                    <span>Unhide Balances</span>
                  </>
                ) : (
                  <>
                    <Eye size={14} className="text-emerald-400" />
                    <span>Hide Balances</span>
                  </>
                )}
              </button>

              {isOwner ? (
                <span className="px-3 py-1 rounded-full bg-purple-500/20 text-purple-300 border border-purple-500/30 text-xs font-bold flex items-center gap-1.5">
                  <Building2 size={13} />
                  Owner Float Master
                </span>
              ) : (
                <span className="px-3 py-1 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 text-xs font-bold flex items-center gap-1.5">
                  <ShieldCheck size={13} />
                  Cashier Bank Balance Monitor
                </span>
              )}
            </div>
          </div>

          {/* Cards Grid: Total Float + Each Bank Method */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
            
            {/* Total Online Reserves Card */}
            <div className="p-4 rounded-2xl bg-white/10 backdrop-blur-md border border-white/15 flex flex-col justify-between space-y-3">
              <div>
                <div className="flex items-center justify-between text-xs text-slate-300 font-bold">
                  <span className="flex items-center gap-1.5">
                    <TrendingUp size={14} className="text-emerald-400" /> Total Online Funds
                  </span>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-emerald-500/20 text-emerald-300">
                    ALL BANKS
                  </span>
                </div>
                <div className="text-2xl sm:text-3xl font-black text-white mt-2 tracking-tight">
                  {hideEstimatedValues ? (
                    <span className="text-slate-400 font-mono tracking-widest text-xl sm:text-2xl">₱ ••••••••</span>
                  ) : (
                    `₱${totalEstimatedOnlineFunds.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
                  )}
                </div>
                <p className="text-[11px] text-slate-300 mt-0.5">
                  Combined estimated digital reserves
                </p>
              </div>

              <div className="pt-2 border-t border-white/10 flex items-center justify-between text-[11px] text-slate-300 font-mono">
                <span>Active Channels:</span>
                <strong className="text-white">{onlineBankEstimates.length} Accounts</strong>
              </div>
            </div>

            {/* Individual Method Cards */}
            {onlineBankEstimates.map(est => {
              const isGCash = est.name.toLowerCase().includes('gcash');
              const isMaya = est.name.toLowerCase().includes('maya');
              const isBank = !isGCash && !isMaya;

              return (
                <div 
                  key={est.id} 
                  className="p-4 rounded-2xl bg-white/5 hover:bg-white/10 transition-colors border border-white/10 flex flex-col justify-between space-y-3"
                >
                  <div>
                    {/* Brand header */}
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2 min-w-0">
                        <div className={`w-7 h-7 rounded-xl flex items-center justify-center font-black text-xs shrink-0 ${
                          isGCash 
                            ? 'bg-blue-500 text-white' 
                            : isMaya 
                            ? 'bg-teal-500 text-slate-950' 
                            : 'bg-indigo-500 text-white'
                        }`}>
                          {est.name.slice(0, 2).toUpperCase()}
                        </div>
                        <div className="min-w-0">
                          <h4 className="font-extrabold text-sm text-white truncate">{est.name}</h4>
                          <span className="text-[10px] text-slate-400 font-mono block truncate">{est.accountNumber}</span>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => setSelectedBankForAudit(est)}
                        className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-slate-300 hover:text-white transition-colors cursor-pointer"
                        title="View Detailed Math Breakdown"
                      >
                        <Eye size={13} />
                      </button>
                    </div>

                    {/* Estimated Live Balance */}
                    <div className="mt-3">
                      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                        Estimated Bank Balance
                      </span>
                      <div className="text-xl sm:text-2xl font-black text-emerald-400 tracking-tight">
                        {hideEstimatedValues ? (
                          <span className="text-emerald-300/70 font-mono tracking-widest text-lg sm:text-xl">₱ •••••••</span>
                        ) : (
                          `₱${est.estimatedBalance.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Flow breakdown mini indicators */}
                  <div className="space-y-1.5 pt-2 border-t border-white/10 text-[11px]">
                    <div className="flex justify-between text-slate-300">
                      <span className="flex items-center gap-1 text-emerald-300">
                        <ArrowDownLeft size={12} /> Inflows:
                      </span>
                      <span className="font-mono font-bold text-emerald-300">
                        {hideEstimatedValues ? '+₱ •••' : `+₱${est.totalInflows.toLocaleString(undefined, { minimumFractionDigits: 0, maximumFractionDigits: 0 })}`}
                      </span>
                    </div>

                    <div className="flex justify-between text-slate-300">
                      <span className="flex items-center gap-1 text-purple-300">
                        <ArrowUpRight size={12} /> Owner Draws:
                      </span>
                      <span className="font-mono font-bold text-purple-300">
                        {hideEstimatedValues ? '-₱ •••' : `-₱${est.ownerOutflows.toLocaleString(undefined, { minimumFractionDigits: 0, maximumFractionDigits: 0 })}`}
                      </span>
                    </div>

                    {/* Action button: Calibrate for owner or Audit for cashier */}
                    <div className="pt-1 flex items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => setSelectedBankForAudit(est)}
                        className="text-[10px] font-bold text-indigo-300 hover:text-white underline cursor-pointer"
                      >
                        Audit Breakdown
                      </button>

                      {isOwner && (
                        <button
                          type="button"
                          onClick={() => {
                            setCalibrateTargetMethod(est);
                            setCalibrateNewBalance(est.estimatedBalance.toString());
                            setIsCalibrateModalOpen(true);
                          }}
                          className="px-2 py-0.5 rounded-md bg-white/10 hover:bg-white/20 text-[10px] font-bold text-slate-200 hover:text-white flex items-center gap-1 cursor-pointer"
                          title="Calibrate starting float if actual app balance differs"
                        >
                          <SlidersHorizontal size={10} />
                          <span>Calibrate</span>
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}

          </div>

          {/* Cashier Tip notice */}
          <div className="flex items-center gap-2 p-3 bg-white/5 rounded-2xl border border-white/10 text-xs text-slate-300">
            <Info size={16} className="text-emerald-400 shrink-0" />
            <span>
              <strong>Cashier Verification Tip:</strong> The numbers above reflect the expected funds in the store's e-wallets. When a customer sends money, always verify the SMS or app notification on the store phone before giving physical cash.
            </span>
          </div>

        </div>
      </div>

      {/* KPI METRIC CARDS */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
        <div className="p-4 bg-white dark:bg-gray-800 rounded-3xl border border-gray-200/80 dark:border-gray-700 shadow-xs space-y-1">
          <div className="flex items-center justify-between text-xs text-gray-500 dark:text-gray-400 font-bold">
            <span className="flex items-center gap-1.5">
              <ArrowDownLeft size={14} className="text-emerald-500" /> E-Money Inflow
            </span>
            <span className="p-1 rounded-lg bg-emerald-50 dark:bg-emerald-950 text-emerald-600">
              <Smartphone size={14} />
            </span>
          </div>
          <div className="text-xl sm:text-2xl font-black text-gray-900 dark:text-white tracking-tight">
            ₱{summaryMetrics.totalInflow.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </div>
          <p className="text-[10px] text-gray-400">Total transferred from customers</p>
        </div>

        <div className="p-4 bg-white dark:bg-gray-800 rounded-3xl border border-gray-200/80 dark:border-gray-700 shadow-xs space-y-1">
          <div className="flex items-center justify-between text-xs text-gray-500 dark:text-gray-400 font-bold">
            <span className="flex items-center gap-1.5">
              <ArrowUpRight size={14} className="text-amber-500" /> Cash Dispensed
            </span>
            <span className="p-1 rounded-lg bg-amber-50 dark:bg-amber-950 text-amber-600">
              <DollarSign size={14} />
            </span>
          </div>
          <div className="text-xl sm:text-2xl font-black text-gray-900 dark:text-white tracking-tight">
            ₱{summaryMetrics.totalCashOutflow.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </div>
          <p className="text-[10px] text-gray-400">Physical cash given out</p>
        </div>

        <div className="p-4 bg-gradient-to-br from-indigo-50/80 to-blue-50/80 dark:from-indigo-950/40 dark:to-blue-950/40 rounded-3xl border border-indigo-200/80 dark:border-indigo-800 shadow-xs space-y-1">
          <div className="flex items-center justify-between text-xs text-indigo-700 dark:text-indigo-300 font-bold">
            <span className="flex items-center gap-1.5">
              <Sparkles size={14} className="text-indigo-600" /> Fee Profit
            </span>
            <span className="p-1 rounded-lg bg-indigo-100 dark:bg-indigo-900 text-indigo-600 dark:text-indigo-300 font-black text-[10px]">
              PROFIT
            </span>
          </div>
          <div className="text-xl sm:text-2xl font-black text-indigo-600 dark:text-indigo-400 tracking-tight">
            ₱{summaryMetrics.totalFeesProfit.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </div>
          <p className="text-[10px] text-indigo-500 dark:text-indigo-300">Pure income earned by store</p>
        </div>

        <div className="p-4 bg-white dark:bg-gray-800 rounded-3xl border border-gray-200/80 dark:border-gray-700 shadow-xs space-y-1">
          <div className="flex items-center justify-between text-xs text-gray-500 dark:text-gray-400 font-bold">
            <span className="flex items-center gap-1.5">
              <Building2 size={14} className="text-purple-500" /> Owner Draws
            </span>
            <span className="p-1 rounded-lg bg-purple-50 dark:bg-purple-950 text-purple-600">
              <UserCheck size={14} />
            </span>
          </div>
          <div className="text-xl sm:text-2xl font-black text-gray-900 dark:text-white tracking-tight">
            ₱{summaryMetrics.totalOwnerDraws.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </div>
          <p className="text-[10px] text-gray-400">Direct owner withdrawals</p>
        </div>
      </div>

      {/* ==================================================== */}
      {/* CASHFLOW LEDGER HISTORY TABLE (INTERNAL SCROLL + PAGINATION) */}
      {/* ==================================================== */}
      <div className="bg-white dark:bg-gray-800 rounded-3xl border border-gray-200/80 dark:border-gray-700 shadow-xs overflow-hidden flex flex-col">
        
        {/* Table Toolbar: Search & Filters */}
        <div className="p-5 border-b border-gray-100 dark:border-gray-700/80 flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4">
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-base font-black text-gray-900 dark:text-white">
                Cashflow & Cashout History Ledger
              </h2>
              <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300">
                {filteredCashflowRows.length} Records
              </span>
            </div>
            <p className="text-xs text-gray-400 mt-0.5">
              Click on any row to view complete transaction details, cashier signature & digital receipt
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 w-full lg:w-auto">
            {/* Search Input */}
            <div className="relative flex-1 sm:w-64">
              <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
              <input
                type="text"
                placeholder="Search ref #, customer, cashier..."
                value={tableSearch}
                onChange={e => setTableSearch(e.target.value)}
                className="w-full pl-9 pr-3 py-2 bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-xl text-xs text-gray-900 dark:text-white outline-none focus:ring-2 focus:ring-indigo-500"
              />
              {tableSearch && (
                <button
                  type="button"
                  onClick={() => setTableSearch('')}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 cursor-pointer"
                >
                  <X size={13} />
                </button>
              )}
            </div>

            {/* Type Filter */}
            <select
              value={tableFilterType}
              onChange={e => setTableFilterType(e.target.value as any)}
              className="px-3 py-2 bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-xl text-xs font-bold text-gray-700 dark:text-gray-300 outline-none focus:ring-2 focus:ring-indigo-500 cursor-pointer"
            >
              <option value="all">All Types</option>
              <option value="customer">Customer Cashouts</option>
              <option value="owner">Owner Withdrawals</option>
            </select>

            {/* Date Filter */}
            <select
              value={tableDateFilter}
              onChange={e => setTableDateFilter(e.target.value as any)}
              className="px-3 py-2 bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-xl text-xs font-bold text-gray-700 dark:text-gray-300 outline-none focus:ring-2 focus:ring-indigo-500 cursor-pointer"
            >
              <option value="all">All Dates</option>
              <option value="today">Today</option>
              <option value="week">Past 7 Days</option>
              <option value="month">Past 30 Days</option>
            </select>
          </div>
        </div>

        {/* TABLE WRAPPER: SCROLLABLE WITHIN TABLE ONLY */}
        <div className="overflow-x-auto overflow-y-auto max-h-[520px] custom-scrollbar">
          <table className="w-full text-left border-collapse text-xs">
            <thead className="bg-gray-50/90 dark:bg-gray-900/90 sticky top-0 z-10 backdrop-blur-xs border-b border-gray-200 dark:border-gray-700">
              <tr className="text-[11px] font-black uppercase tracking-wider text-gray-500 dark:text-gray-400">
                <th className="py-3 px-4">Date & Time</th>
                <th className="py-3 px-4">Type</th>
                <th className="py-3 px-4">Recorded By (Cashier/Owner)</th>
                <th className="py-3 px-4">Party / Customer</th>
                <th className="py-3 px-4">Channel / Method</th>
                <th className="py-3 px-4 text-right">Cash Dispensed</th>
                <th className="py-3 px-4 text-right">Fee (Profit)</th>
                <th className="py-3 px-4 text-right">Total Received</th>
                <th className="py-3 px-4 text-right">Change Given</th>
                <th className="py-3 px-4 text-center">Reference #</th>
                <th className="py-3 px-4 text-center">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-gray-800 text-gray-700 dark:text-gray-300 font-medium">
              {paginatedRows.length === 0 ? (
                <tr>
                  <td colSpan={11} className="py-12 text-center text-gray-400 space-y-2">
                    <Wallet size={36} className="mx-auto opacity-30" />
                    <p className="text-sm font-bold text-gray-500 dark:text-gray-400">No cashflow records found.</p>
                    <p className="text-xs text-gray-400">Process your first customer cashout using the button above.</p>
                  </td>
                </tr>
              ) : (
                paginatedRows.map(row => {
                  const isCustomer = row.type === 'customer_cashout' || row.cashoutType === 'customer';
                  return (
                    <tr
                      key={row.id || row.referenceNo}
                      onClick={() => setSelectedRecordForDetail(row)}
                      className="hover:bg-indigo-50/40 dark:hover:bg-indigo-950/20 transition-colors cursor-pointer group"
                    >
                      {/* Date & Time */}
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <div className="font-bold text-gray-900 dark:text-white">
                          {new Date(row.timestamp || row.date).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}
                        </div>
                        <div className="text-[10px] text-gray-400 font-mono">
                          {new Date(row.timestamp || row.date).toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' })}
                        </div>
                      </td>

                      {/* Type Badge */}
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        {isCustomer ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-black bg-indigo-50 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800">
                            <User size={10} /> Customer Cashout
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-black bg-purple-50 dark:bg-purple-950 text-purple-700 dark:text-purple-300 border border-purple-200 dark:border-purple-800">
                            <Building2 size={10} /> Owner Draw
                          </span>
                        )}
                      </td>

                      {/* Who made the cashout */}
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <div className="font-extrabold text-gray-900 dark:text-white flex items-center gap-1.5">
                          <UserCheck size={13} className="text-indigo-500" />
                          <span>{row.requestedBy || user.name || 'Store Cashier'}</span>
                        </div>
                        <div className="text-[10px] text-gray-400">
                          {row.requestedByRole ? `${row.requestedByRole.toUpperCase()}` : 'CASHIER / STAFF'}
                        </div>
                      </td>

                      {/* Customer / Party */}
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <div className="font-extrabold text-gray-900 dark:text-white">
                          {isCustomer ? (row.customerName || 'Walk-In Customer') : (row.destinationAccount || 'Owner Funds')}
                        </div>
                        {row.customerPhone && (
                          <div className="text-[10px] text-gray-400 font-mono">
                            {row.customerPhone}
                          </div>
                        )}
                      </td>

                      {/* Provider / Channel */}
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <span className="inline-flex items-center gap-1 font-bold text-gray-800 dark:text-gray-200">
                          <Smartphone size={12} className="text-gray-400" />
                          {row.provider || 'GCash'}
                        </span>
                      </td>

                      {/* Amount Dispensed */}
                      <td className="py-3.5 px-4 text-right whitespace-nowrap">
                        <span className="font-black text-gray-900 dark:text-white">
                          ₱{(row.amount || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                        </span>
                      </td>

                      {/* Fee / Profit */}
                      <td className="py-3.5 px-4 text-right whitespace-nowrap">
                        {isCustomer ? (
                          <span className="font-black text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/60 px-2 py-0.5 rounded-lg">
                            +₱{(row.fee || 0).toFixed(2)}
                          </span>
                        ) : (
                          <span className="text-gray-400 text-[11px]">₱0.00</span>
                        )}
                      </td>

                      {/* Total Received */}
                      <td className="py-3.5 px-4 text-right whitespace-nowrap font-mono font-bold text-indigo-600 dark:text-indigo-400">
                        ₱{(row.moneyReceived || (row.amount + (row.fee || 0))).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </td>

                      {/* Change Given */}
                      <td className="py-3.5 px-4 text-right whitespace-nowrap">
                        {(row.changeGiven || 0) > 0 ? (
                          <span className="font-bold text-amber-600 dark:text-amber-400">
                            ₱{row.changeGiven.toFixed(2)}
                          </span>
                        ) : (
                          <span className="text-gray-400 text-[11px]">₱0.00</span>
                        )}
                      </td>

                      {/* Reference # */}
                      <td className="py-3.5 px-4 text-center whitespace-nowrap font-mono text-[11px] text-gray-600 dark:text-gray-400">
                        {row.referenceNo || 'N/A'}
                      </td>

                      {/* Action */}
                      <td className="py-3.5 px-4 text-center whitespace-nowrap">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedRecordForDetail(row);
                          }}
                          className="px-2.5 py-1 rounded-xl bg-gray-100 hover:bg-indigo-100 dark:bg-gray-700 dark:hover:bg-indigo-950 text-gray-700 dark:text-gray-300 hover:text-indigo-600 dark:hover:text-indigo-300 font-extrabold text-[11px] transition-all cursor-pointer"
                        >
                          Details
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* PAGINATION FOOTER */}
        <div className="p-4 border-t border-gray-100 dark:border-gray-700/80 bg-gray-50/50 dark:bg-gray-900/50 flex flex-col sm:flex-row justify-between items-center gap-3">
          <div className="flex items-center gap-2 text-xs text-gray-500">
            <span>Showing</span>
            <span className="font-bold text-gray-800 dark:text-gray-200">
              {filteredCashflowRows.length === 0 ? 0 : (currentPage - 1) * itemsPerPage + 1}
            </span>
            <span>to</span>
            <span className="font-bold text-gray-800 dark:text-gray-200">
              {Math.min(currentPage * itemsPerPage, filteredCashflowRows.length)}
            </span>
            <span>of</span>
            <span className="font-bold text-gray-800 dark:text-gray-200">{filteredCashflowRows.length} entries</span>

            <span className="mx-2 text-gray-300">|</span>

            <span>Per page:</span>
            <select
              value={itemsPerPage}
              onChange={e => setItemsPerPage(Number(e.target.value))}
              className="px-2 py-1 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg text-xs font-bold outline-none cursor-pointer"
            >
              <option value={5}>5</option>
              <option value={8}>8</option>
              <option value={15}>15</option>
              <option value={25}>25</option>
              <option value={50}>50</option>
            </select>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={currentPage <= 1}
              onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
              className="p-2 rounded-xl bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 disabled:opacity-40 text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 text-xs font-bold transition-all cursor-pointer disabled:cursor-not-allowed"
            >
              <ChevronLeft size={14} />
            </button>

            {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
              let pageNum = i + 1;
              if (totalPages > 5 && currentPage > 3) {
                pageNum = currentPage - 2 + i;
                if (pageNum > totalPages) pageNum = totalPages - (4 - i);
              }
              return (
                <button
                  key={pageNum}
                  type="button"
                  onClick={() => setCurrentPage(pageNum)}
                  className={`w-8 h-8 rounded-xl text-xs font-black transition-all cursor-pointer ${
                    currentPage === pageNum
                      ? 'bg-indigo-600 text-white shadow-xs'
                      : 'bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700'
                  }`}
                >
                  {pageNum}
                </button>
              );
            })}

            <button
              type="button"
              disabled={currentPage >= totalPages}
              onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
              className="p-2 rounded-xl bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 disabled:opacity-40 text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 text-xs font-bold transition-all cursor-pointer disabled:cursor-not-allowed"
            >
              <ChevronRight size={14} />
            </button>
          </div>
        </div>
      </div>

      {/* ==================================================== */}
      {/* 1. WIDE STEPPED CASHOUT WIZARD MODAL */}
      {/* ==================================================== */}
      {isWizardModalOpen && createPortal(
        <div className="fixed inset-0 z-[9999] overflow-y-auto custom-scrollbar flex min-h-full items-center justify-center p-3 sm:p-5 md:p-6 animate-in fade-in duration-200">
          <div className="fixed inset-0 bg-slate-950/75 dark:bg-black/85 backdrop-blur-md transition-opacity" onClick={() => setIsWizardModalOpen(false)} />
          <div className="relative w-full max-w-4xl max-h-[calc(100vh-2.5rem)] sm:max-h-[calc(100vh-3.5rem)] bg-white dark:bg-gray-800 rounded-3xl shadow-2xl border border-gray-100/90 dark:border-gray-700 flex flex-col my-auto z-10 overflow-hidden animate-in zoom-in-95 duration-150">
            
            {/* Modal Header */}
            <div className="p-6 border-b border-gray-100 dark:border-gray-700 flex items-center justify-between bg-gray-50/50 dark:bg-gray-850">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-indigo-100 dark:bg-indigo-950 text-indigo-600 dark:text-indigo-400 flex items-center justify-center font-black">
                  <Wallet size={20} />
                </div>
                <div>
                  <h2 className="text-lg font-black text-gray-900 dark:text-white">
                    Customer Cashout Wizard
                  </h2>
                  <p className="text-xs text-gray-500">
                    Step {wizardStep} of 3 • {
                      wizardStep === 1 ? 'Amount, Fee & QR Code' :
                      wizardStep === 2 ? 'Verification & Change' : 'Digital Receipt & Completion'
                    }
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setIsWizardModalOpen(false)}
                className="w-9 h-9 rounded-xl bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 dark:hover:bg-gray-600 text-gray-500 hover:text-gray-900 dark:hover:text-white flex items-center justify-center transition-colors cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            {/* Stepper Progress Indicator */}
            <div className="px-6 py-3 bg-white dark:bg-gray-800 border-b border-gray-100 dark:border-gray-700 flex items-center justify-between">
              <div className="flex items-center gap-2 flex-1 max-w-md">
                {[
                  { num: 1, label: 'Amount & QR' },
                  { num: 2, label: 'Verification & Change' },
                  { num: 3, label: 'Receipt' }
                ].map((s, idx) => (
                  <React.Fragment key={s.num}>
                    <div className="flex items-center gap-1.5">
                      <div className={`w-6 h-6 rounded-full flex items-center justify-center text-[11px] font-black ${
                        wizardStep === s.num
                          ? 'bg-indigo-600 text-white'
                          : wizardStep > s.num
                          ? 'bg-emerald-500 text-white'
                          : 'bg-gray-100 dark:bg-gray-700 text-gray-400'
                      }`}>
                        {wizardStep > s.num ? <Check size={12} /> : s.num}
                      </div>
                      <span className={`text-[11px] font-bold hidden sm:inline ${
                        wizardStep === s.num ? 'text-indigo-600 dark:text-indigo-400' : 'text-gray-400'
                      }`}>
                        {s.label}
                      </span>
                    </div>
                    {idx < 2 && (
                      <div className={`flex-1 h-0.5 rounded-full ${
                        wizardStep > s.num ? 'bg-emerald-500' : 'bg-gray-200 dark:bg-gray-700'
                      }`} />
                    )}
                  </React.Fragment>
                ))}
              </div>

              <div className="text-[11px] font-mono text-gray-400">
                Cashier: <strong className="text-gray-700 dark:text-gray-300">{user.name || 'Staff'}</strong>
              </div>
            </div>

            {/* Modal Body (Scrollable) */}
            <div className="p-6 overflow-y-auto custom-scrollbar flex-1 space-y-6">
              
              {/* STEP 1: AMOUNT, AUTO FEE & QR CODE */}
              {wizardStep === 1 && (
                <div className="space-y-6 animate-in fade-in">
                  
                  {/* Amount & Fee Calculator Grid */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                    
                    {/* Left: Input Cashout Amount */}
                    <div className="space-y-3">
                      <label className="text-xs font-black text-gray-700 dark:text-gray-300 flex items-center justify-between">
                        <span>1. Cash Requested by Customer *</span>
                        <span className="text-indigo-600 font-bold">Physical Cash to Give</span>
                      </label>
                      <div className="relative">
                        <span className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 font-black text-2xl">₱</span>
                        <input
                          type="number"
                          min="1"
                          step="any"
                          value={customerAmount}
                          onChange={e => setCustomerAmount(e.target.value)}
                          placeholder="500"
                          className="w-full pl-11 pr-4 py-3.5 bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-2xl font-black text-2xl text-gray-900 dark:text-white outline-none focus:ring-2 focus:ring-indigo-500"
                        />
                      </div>

                      {/* Presets */}
                      <div className="flex flex-wrap gap-1.5">
                        {['200', '500', '1000', '1500', '2000', '3000', '5000'].map(preset => (
                          <button
                            key={preset}
                            type="button"
                            onClick={() => setCustomerAmount(preset)}
                            className={`px-3 py-1.5 rounded-xl text-xs font-extrabold transition-all cursor-pointer ${
                              customerAmount === preset
                                ? 'bg-indigo-600 text-white shadow-xs'
                                : 'bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 hover:bg-indigo-100 hover:text-indigo-700'
                            }`}
                          >
                            ₱{preset}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Right: Cashout Fee Calculation */}
                    <div className="p-4 bg-indigo-50/60 dark:bg-indigo-950/40 rounded-2xl border border-indigo-100 dark:border-indigo-900 flex flex-col justify-between space-y-3">
                      <div>
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-black text-indigo-950 dark:text-indigo-200 flex items-center gap-1.5">
                            <Sparkles size={14} className="text-indigo-600" /> Cashout Service Fee
                          </span>
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-indigo-200 dark:bg-indigo-900 text-indigo-800 dark:text-indigo-200">
                            Auto Formula
                          </span>
                        </div>

                        <div className="mt-2 flex items-baseline gap-2">
                          <span className="text-3xl font-black text-indigo-600 dark:text-indigo-400">
                            ₱{effectiveFee.toFixed(2)}
                          </span>
                          <span className="text-xs text-gray-500 dark:text-gray-400 font-semibold">
                            (Store Earnings)
                          </span>
                        </div>
                      </div>

                      <div className="pt-2 border-t border-indigo-100 dark:border-indigo-900/60 flex items-center justify-between gap-2">
                        <span className="text-[11px] text-gray-500 dark:text-gray-400 font-medium">Custom fee override:</span>
                        <div className="relative w-28">
                          <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-gray-400 text-xs font-bold">₱</span>
                          <input
                            type="number"
                            placeholder={autoComputedFee.toString()}
                            value={customFeeOverride}
                            onChange={e => setCustomFeeOverride(e.target.value)}
                            className="w-full pl-6 pr-2 py-1 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl text-xs font-bold text-right outline-none focus:ring-2 focus:ring-indigo-500"
                          />
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Summary of Total Amount Customer Must Send */}
                  <div className="p-5 bg-gradient-to-r from-emerald-50 via-teal-50 to-indigo-50 dark:from-emerald-950/40 dark:via-teal-950/40 dark:to-indigo-950/40 border-2 border-emerald-300 dark:border-emerald-700 rounded-3xl flex flex-col sm:flex-row items-center justify-between gap-4">
                    <div className="space-y-1 text-center sm:text-left">
                      <span className="text-[10px] font-black uppercase tracking-wider text-emerald-800 dark:text-emerald-300 block">
                        Summary: Total Amount Customer Must Send
                      </span>
                      <div className="text-3xl sm:text-4xl font-black text-gray-900 dark:text-white tracking-tight">
                        ₱{expectedTotalToSend.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </div>
                      <p className="text-xs text-gray-600 dark:text-gray-300 font-medium">
                        Breakdown: <strong>₱{requestedCashNum.toLocaleString()}</strong> (Cash to give) + <strong>₱{effectiveFee.toLocaleString()}</strong> (Fee)
                      </p>
                    </div>

                    <div className="p-3 bg-white dark:bg-gray-800 rounded-2xl border border-emerald-200 dark:border-emerald-700 text-xs space-y-1 text-center sm:text-right shrink-0 shadow-2xs">
                      <div className="text-gray-500 dark:text-gray-400 font-bold">Must send exact:</div>
                      <div className="font-mono font-black text-emerald-600 dark:text-emerald-400 text-base">
                        ₱{expectedTotalToSend.toFixed(2)}
                      </div>
                    </div>
                  </div>

                  {/* Payment Channel Selector & QR Code Display */}
                  <div className="space-y-3 pt-2">
                    <label className="text-xs font-black text-gray-700 dark:text-gray-300">
                      2. Select Store Receiving Account & Show QR Code to Customer
                    </label>

                    {/* Method Selector Tabs */}
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                      {paymentMethods.map(m => (
                        <button
                          key={m.id}
                          type="button"
                          onClick={() => setSelectedMethodId(m.id)}
                          className={`p-3 rounded-2xl border-2 text-left transition-all cursor-pointer flex items-center gap-2.5 ${
                            String(selectedMethodId) === String(m.id)
                              ? 'border-indigo-600 bg-indigo-50/50 dark:bg-indigo-950/40 dark:border-indigo-400 shadow-xs'
                              : 'border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-750'
                          }`}
                        >
                          <div className="w-8 h-8 rounded-xl bg-indigo-100 dark:bg-indigo-900 text-indigo-600 dark:text-indigo-400 flex items-center justify-center font-bold text-xs shrink-0">
                            {m.name.slice(0, 2).toUpperCase()}
                          </div>
                          <div className="min-w-0">
                            <div className="font-black text-xs text-gray-900 dark:text-white truncate">{m.name}</div>
                            <div className="text-[10px] text-gray-400 truncate">{m.accountNumber}</div>
                          </div>
                        </button>
                      ))}
                    </div>

                    {/* QR Code & Account Box */}
                    {activeMethod && (
                      <div className="p-5 bg-gray-50 dark:bg-gray-900/60 rounded-3xl border border-gray-200 dark:border-gray-700 flex flex-col sm:flex-row items-center gap-6">
                        {/* QR Image */}
                        <div className="p-3 bg-white rounded-2xl shadow-sm border border-gray-200 shrink-0 text-center space-y-1">
                          <img
                            src={activeMethod.qrCodeUrl || `https://api.qrserver.com/v1/create-qr-code/?size=250x250&data=${encodeURIComponent(activeMethod.accountNumber + '-' + activeMethod.name)}`}
                            alt={`${activeMethod.name} QR Code`}
                            className="w-40 h-40 object-contain rounded-lg mx-auto"
                            referrerPolicy="no-referrer"
                          />
                          <span className="text-[10px] font-black text-gray-500 uppercase tracking-wider block">
                            Scan to Pay {activeMethod.name}
                          </span>
                        </div>

                        {/* Details */}
                        <div className="space-y-3 flex-1 w-full text-center sm:text-left">
                          <div>
                            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black bg-indigo-100 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300">
                              {activeMethod.name} Merchant / Store Details
                            </span>
                            <h4 className="text-base font-black text-gray-900 dark:text-white mt-1">
                              {activeMethod.accountName}
                            </h4>
                          </div>

                          <div className="space-y-1.5 font-mono text-xs">
                            <div className="flex items-center justify-between sm:justify-start gap-3 p-2 bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700">
                              <span className="text-gray-400 text-[11px]">Number:</span>
                              <strong className="text-gray-900 dark:text-white font-bold">{activeMethod.accountNumber}</strong>
                              <button
                                type="button"
                                onClick={() => copyToClipboard(activeMethod.accountNumber, "Account Number")}
                                className="ml-auto p-1 text-gray-400 hover:text-indigo-600 cursor-pointer"
                                title="Copy Number"
                              >
                                {copiedText === "Account Number" ? <Check size={14} className="text-emerald-500" /> : <Copy size={14} />}
                              </button>
                            </div>
                          </div>

                          {/* LIVE ESTIMATED BANK BALANCE CARD FOR CASHIERS */}
                          {currentSelectedEstimate && (
                            <div className="p-3 rounded-2xl bg-indigo-50 dark:bg-indigo-950/60 border border-indigo-200 dark:border-indigo-800 text-xs flex items-center justify-between">
                              <div>
                                <span className="text-[10px] font-bold text-indigo-800 dark:text-indigo-300 uppercase tracking-wider block">
                                  Current Estimated {activeMethod.name} Balance:
                                </span>
                                <span className="text-sm font-black text-indigo-700 dark:text-indigo-300 font-mono">
                                  {hideEstimatedValues ? '₱ •••••••' : `₱${currentSelectedEstimate.estimatedBalance.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`}
                                </span>
                              </div>
                              <div className="text-right">
                                <span className="text-[10px] text-gray-400 block">After this transfer:</span>
                                <span className="text-xs font-bold text-emerald-600 dark:text-emerald-400 font-mono">
                                  {hideEstimatedValues ? '₱ •••••••' : `₱${(currentSelectedEstimate.estimatedBalance + expectedTotalToSend).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`}
                                </span>
                              </div>
                            </div>
                          )}

                          <p className="text-xs text-gray-500 dark:text-gray-400">
                            Tell customer to scan this QR code or send exact <strong>₱{expectedTotalToSend.toFixed(2)}</strong>. Once transferred, click Next to verify.
                          </p>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* STEP 2: VERIFICATION, REFERENCE # & CHANGE CALCULATION */}
              {wizardStep === 2 && (
                <div className="space-y-6 animate-in fade-in">
                  
                  {/* Verification Checkbox */}
                  <div className="p-4 bg-amber-50 dark:bg-amber-950/40 border-2 border-amber-200 dark:border-amber-800 rounded-3xl space-y-2">
                    <label className="flex items-start gap-3 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={isTransferVerified}
                        onChange={e => setIsTransferVerified(e.target.checked)}
                        className="w-5 h-5 rounded-lg text-indigo-600 mt-0.5 cursor-pointer"
                      />
                      <div className="space-y-0.5">
                        <span className="font-black text-sm text-amber-900 dark:text-amber-200 block">
                          I confirm that the customer's transfer arrived in our {activeMethod?.name || 'E-Wallet'} *
                        </span>
                        <p className="text-xs text-amber-800/80 dark:text-amber-300/80">
                          Check your phone/SMS notifications or {activeMethod?.name} app before handing out physical cash drawer money.
                        </p>
                      </div>
                    </label>
                  </div>

                  {/* Reference # & Money Received Inputs */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    
                    {/* Reference # */}
                    <div className="space-y-1.5">
                      <label className="text-xs font-black text-gray-700 dark:text-gray-300">
                        {activeMethod?.name || 'E-Wallet'} Reference Number *
                      </label>
                      <input
                        type="text"
                        value={refNumber}
                        onChange={e => setRefNumber(e.target.value)}
                        placeholder="e.g. 1002 9382 9201"
                        required
                        className="w-full px-4 py-3 bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-2xl font-mono text-sm text-gray-900 dark:text-white outline-none focus:ring-2 focus:ring-indigo-500"
                      />
                      <p className="text-[10px] text-gray-400">Printed on customer's transfer receipt</p>
                    </div>

                    {/* Actual Money Received */}
                    <div className="space-y-1.5">
                      <label className="text-xs font-black text-gray-700 dark:text-gray-300 flex items-center justify-between">
                        <span>Actual Amount Customer Sent (₱) *</span>
                        <span className="text-indigo-600 font-bold">Expected: ₱{expectedTotalToSend.toFixed(2)}</span>
                      </label>
                      <div className="relative">
                        <span className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 font-black text-lg">₱</span>
                        <input
                          type="number"
                          step="any"
                          value={moneyReceived}
                          onChange={e => setMoneyReceived(e.target.value)}
                          placeholder={expectedTotalToSend.toString()}
                          required
                          className="w-full pl-9 pr-4 py-3 bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-2xl font-black text-lg text-gray-900 dark:text-white outline-none focus:ring-2 focus:ring-indigo-500"
                        />
                      </div>
                      <p className="text-[10px] text-gray-400">If customer sent extra, change will be calculated below</p>
                    </div>
                  </div>

                  {/* AUTO COMPUTE CHANGE / EXTRA RECEIVED BANNER */}
                  {actualMoneyReceivedNum > 0 && (
                    <div className={`p-5 rounded-3xl border-2 space-y-3 ${
                      extraReceived > 0 
                        ? 'bg-amber-50 dark:bg-amber-950/40 border-amber-300 dark:border-amber-700'
                        : isUnderpaid
                        ? 'bg-rose-50 dark:bg-rose-950/40 border-rose-300 dark:border-rose-700'
                        : 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-300 dark:border-emerald-700'
                    }`}>
                      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                        <div>
                          <span className="text-[10px] font-black uppercase tracking-wider text-gray-600 dark:text-gray-300">
                            Cash Dispense & Change Calculation
                          </span>
                          <div className="text-lg font-black text-gray-900 dark:text-white">
                            Total Physical Cash to Hand Over: <span className="text-indigo-600 dark:text-indigo-400 text-2xl font-black">₱{totalPhysicalCashToHandOver.toFixed(2)}</span>
                          </div>
                        </div>

                        {extraReceived > 0 && (
                          <div className="p-3 bg-white dark:bg-gray-800 rounded-2xl border border-amber-300 text-center sm:text-right shrink-0 shadow-2xs">
                            <span className="text-[10px] font-black uppercase text-amber-700 dark:text-amber-400 block">
                              Overpayment Change to Return
                            </span>
                            <span className="text-2xl font-black text-amber-600 dark:text-amber-400">
                              ₱{extraReceived.toFixed(2)}
                            </span>
                          </div>
                        )}

                        {isUnderpaid && (
                          <div className="p-3 bg-white dark:bg-gray-800 rounded-2xl border border-rose-300 text-center sm:text-right shrink-0 shadow-2xs">
                            <span className="text-[10px] font-black uppercase text-rose-700 dark:text-rose-400 block">
                              Underpaid Shortage
                            </span>
                            <span className="text-xl font-black text-rose-600">
                              -₱{underpaidAmount.toFixed(2)}
                            </span>
                          </div>
                        )}
                      </div>

                      <div className="text-xs text-gray-600 dark:text-gray-300 font-medium pt-1 border-t border-gray-200/60 dark:border-gray-700/60">
                        {extraReceived > 0 ? (
                          <span>Customer sent extra (₱{actualMoneyReceivedNum.toFixed(2)} vs ₱{expectedTotalToSend.toFixed(2)}). Hand them <strong>₱{requestedCashNum.toFixed(2)}</strong> requested cash + <strong>₱{extraReceived.toFixed(2)}</strong> change = <strong>₱{totalPhysicalCashToHandOver.toFixed(2)}</strong> total.</span>
                        ) : isUnderpaid ? (
                          <span className="text-rose-600 dark:text-rose-400 font-bold">Shortage of ₱{underpaidAmount.toFixed(2)}. Ask customer to send the remaining amount or adjust the cashout request.</span>
                        ) : (
                          <span className="text-emerald-700 dark:text-emerald-300 font-bold">Exact payment received! Hand customer exactly ₱{requestedCashNum.toFixed(2)} physical cash.</span>
                        )}
                      </div>
                    </div>
                  )}

                  {/* Digital Receipt / Customer Account */}
                  <div className="space-y-3 pt-2">
                    <label className="text-xs font-black text-gray-700 dark:text-gray-300">
                      Does the customer have an account to receive a digital receipt?
                    </label>

                    <div className="grid grid-cols-3 gap-2.5">
                      {[
                        { id: 'yes', label: 'Registered Suki / App Account', desc: 'Auto-link to customer history' },
                        { id: 'no', label: 'Guest Contact (SMS/WhatsApp)', desc: 'Type name & mobile number' },
                        { id: 'guest', label: 'Anonymous / Printed Only', desc: 'No account needed' }
                      ].map(opt => (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => setHasCustomerAccount(opt.id as any)}
                          className={`p-3 rounded-2xl border-2 text-left transition-all cursor-pointer ${
                            hasCustomerAccount === opt.id
                              ? 'border-indigo-600 bg-indigo-50/50 dark:bg-indigo-950/40 dark:border-indigo-400 shadow-xs'
                              : 'border-gray-200 dark:border-gray-700 hover:bg-gray-50'
                          }`}
                        >
                          <div className="font-extrabold text-xs text-gray-900 dark:text-white">{opt.label}</div>
                          <div className="text-[10px] text-gray-400 mt-0.5">{opt.desc}</div>
                        </button>
                      ))}
                    </div>

                    {/* Customer Selection Input */}
                    {hasCustomerAccount === 'yes' && (
                      <div className="space-y-1.5 animate-in fade-in">
                        <label className="text-xs font-black text-gray-700 dark:text-gray-300">
                          Select Customer Suki / Account
                        </label>
                        <select
                          value={selectedCustomerId}
                          onChange={e => setSelectedCustomerId(e.target.value)}
                          className="w-full px-4 py-3 bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-2xl font-bold text-sm text-gray-900 dark:text-white outline-none focus:ring-2 focus:ring-indigo-500"
                        >
                          <option value="">-- Choose registered customer --</option>
                          {customerAccounts.map(c => (
                            <option key={c.id} value={c.id}>
                              {c.name} ({c.phone || 'No phone'}) - {c.type}
                            </option>
                          ))}
                        </select>
                      </div>
                    )}

                    {hasCustomerAccount === 'no' && (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 animate-in fade-in">
                        <div className="space-y-1">
                          <label className="text-xs font-black text-gray-700 dark:text-gray-300">Customer Name</label>
                          <input
                            type="text"
                            value={guestCustomerName}
                            onChange={e => setGuestCustomerName(e.target.value)}
                            placeholder="e.g. Maria Clara"
                            className="w-full px-4 py-2.5 bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-xl text-xs text-gray-900 dark:text-white outline-none"
                          />
                        </div>
                        <div className="space-y-1">
                          <label className="text-xs font-black text-gray-700 dark:text-gray-300">Phone Number for Digital Receipt</label>
                          <input
                            type="tel"
                            value={guestCustomerPhone}
                            onChange={e => setGuestCustomerPhone(e.target.value)}
                            placeholder="e.g. 0917-123-4567"
                            className="w-full px-4 py-2.5 bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-xl text-xs text-gray-900 dark:text-white outline-none"
                          />
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* STEP 3: RECEIPT & COMPLETION */}
              {wizardStep === 3 && completedTransaction && (
                <div className="space-y-6 animate-in zoom-in-95 text-center max-w-lg mx-auto py-2">
                  
                  <div className="w-16 h-16 bg-emerald-100 dark:bg-emerald-950 text-emerald-600 dark:text-emerald-400 rounded-3xl flex items-center justify-center mx-auto shadow-lg shadow-emerald-500/20">
                    <CheckCircle size={36} />
                  </div>

                  <div className="space-y-1">
                    <h3 className="text-xl font-black text-gray-900 dark:text-white">
                      Cashout Successfully Logged!
                    </h3>
                    <p className="text-xs text-gray-500">
                      Recorded in the store Cashflow Table with Reference #{completedTransaction.referenceNo}
                    </p>
                  </div>

                  {/* Receipt Voucher Card */}
                  <div className="p-5 bg-gray-50 dark:bg-gray-900/80 rounded-3xl border border-gray-200 dark:border-gray-700 text-left space-y-3 font-mono text-xs">
                    <div className="flex justify-between items-center border-b border-gray-200 dark:border-gray-700 pb-2.5">
                      <span className="font-black text-gray-900 dark:text-white">STORE CASHOUT VOUCHER</span>
                      <span className="text-[11px] text-emerald-600 font-bold">COMPLETED</span>
                    </div>

                    <div className="space-y-1 text-gray-600 dark:text-gray-400">
                      <div className="flex justify-between">
                        <span>Ref Number:</span>
                        <strong className="text-gray-900 dark:text-white">{completedTransaction.referenceNo}</strong>
                      </div>
                      <div className="flex justify-between">
                        <span>Recorded By:</span>
                        <strong className="text-gray-900 dark:text-white">{completedTransaction.requestedBy} ({user.role})</strong>
                      </div>
                      <div className="flex justify-between">
                        <span>Customer / Party:</span>
                        <strong className="text-gray-900 dark:text-white">{completedTransaction.customerName || completedTransaction.destinationName}</strong>
                      </div>
                      <div className="flex justify-between">
                        <span>Channel / Provider:</span>
                        <strong className="text-gray-900 dark:text-white">{completedTransaction.provider}</strong>
                      </div>
                    </div>

                    <div className="border-t border-dashed border-gray-200 dark:border-gray-700 pt-2.5 space-y-1">
                      <div className="flex justify-between">
                        <span>Physical Cash Dispensed:</span>
                        <strong className="text-gray-900 dark:text-white">₱{(completedTransaction.amount || 0).toFixed(2)}</strong>
                      </div>
                      <div className="flex justify-between">
                        <span>Service Fee (Earned Profit):</span>
                        <strong className="text-emerald-600">₱{(completedTransaction.fee || 0).toFixed(2)}</strong>
                      </div>
                      <div className="flex justify-between">
                        <span>E-Money Received:</span>
                        <strong className="text-indigo-600">₱{(completedTransaction.moneyReceived || 0).toFixed(2)}</strong>
                      </div>
                      {(completedTransaction.changeGiven || 0) > 0 && (
                        <div className="flex justify-between text-amber-600">
                          <span>Overpayment Change Returned:</span>
                          <strong>₱{completedTransaction.changeGiven.toFixed(2)}</strong>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex flex-wrap items-center justify-center gap-3">
                    <button
                      type="button"
                      onClick={() => {
                        window.print();
                      }}
                      className="px-4 py-2.5 rounded-2xl bg-gray-100 hover:bg-gray-200 dark:bg-gray-700 dark:hover:bg-gray-600 text-gray-700 dark:text-gray-300 font-bold text-xs flex items-center gap-2 cursor-pointer"
                    >
                      <Printer size={15} />
                      <span>Print Receipt</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => copyToClipboard(
                        `Store Cashout Receipt\nRef: ${completedTransaction.referenceNo}\nAmount: ₱${completedTransaction.amount}\nFee: ₱${completedTransaction.fee}\nDate: ${new Date().toLocaleString()}`,
                        "Receipt Voucher"
                      )}
                      className="px-4 py-2.5 rounded-2xl bg-gray-100 hover:bg-gray-200 dark:bg-gray-700 dark:hover:bg-gray-600 text-gray-700 dark:text-gray-300 font-bold text-xs flex items-center gap-2 cursor-pointer"
                    >
                      <Share2 size={15} />
                      <span>Copy Receipt Text</span>
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Modal Footer (Controls) */}
            <div className="p-5 border-t border-gray-100 dark:border-gray-700/80 bg-gray-50/60 dark:bg-gray-850 flex items-center justify-between">
              {wizardStep === 1 && (
                <>
                  <button
                    type="button"
                    onClick={() => setIsWizardModalOpen(false)}
                    className="px-4 py-2.5 rounded-2xl bg-gray-100 hover:bg-gray-200 dark:bg-gray-700 text-gray-600 dark:text-gray-300 font-bold text-xs cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={() => setWizardStep(2)}
                    disabled={requestedCashNum <= 0}
                    className="px-6 py-2.5 rounded-2xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white font-black text-xs flex items-center gap-2 shadow-lg shadow-indigo-600/20 cursor-pointer"
                  >
                    <span>Customer Has Sent → Next</span>
                    <ChevronRight size={16} />
                  </button>
                </>
              )}

              {wizardStep === 2 && (
                <>
                  <button
                    type="button"
                    onClick={() => setWizardStep(1)}
                    className="px-4 py-2.5 rounded-2xl bg-gray-100 hover:bg-gray-200 dark:bg-gray-700 dark:hover:bg-gray-600 text-gray-700 dark:text-gray-300 font-bold text-xs flex items-center gap-1.5 cursor-pointer"
                  >
                    <ChevronLeft size={16} />
                    <span>Back</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleCustomerCashoutSubmit as any}
                    disabled={!isTransferVerified || !refNumber.trim()}
                    className="px-6 py-2.5 rounded-2xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-black text-xs flex items-center gap-2 shadow-lg shadow-emerald-600/20 cursor-pointer"
                  >
                    <CheckCircle size={16} />
                    <span>Dispense Cash & Record Cashflow</span>
                  </button>
                </>
              )}

              {wizardStep === 3 && (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      setIsWizardModalOpen(false);
                      setWizardStep(1);
                    }}
                    className="px-4 py-2.5 rounded-2xl bg-gray-100 hover:bg-gray-200 dark:bg-gray-700 text-gray-600 dark:text-gray-300 font-bold text-xs cursor-pointer"
                  >
                    Close & Return to Ledger
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      openNewCashoutWizard();
                    }}
                    className="px-6 py-2.5 rounded-2xl bg-indigo-600 hover:bg-indigo-700 text-white font-black text-xs flex items-center gap-2 shadow-lg cursor-pointer"
                  >
                    <span>New Cashout</span>
                  </button>
                </>
              )}
            </div>

          </div>
        </div>,
        document.body
      )}

      {/* ==================================================== */}
      {/* 2. ROW DETAILS MODAL (FULL TRANSACTION INFO) */}
      {/* ==================================================== */}
      {selectedRecordForDetail && createPortal(
        <div className="fixed inset-0 z-[9999] overflow-y-auto custom-scrollbar flex min-h-full items-center justify-center p-3 sm:p-5 md:p-6 animate-in fade-in duration-200">
          <div className="fixed inset-0 bg-slate-950/75 dark:bg-black/85 backdrop-blur-md transition-opacity" onClick={() => setSelectedRecordForDetail(null)} />
          <div className="relative w-full max-w-2xl max-h-[calc(100vh-2.5rem)] sm:max-h-[calc(100vh-3.5rem)] bg-white dark:bg-gray-800 rounded-3xl shadow-2xl border border-gray-100/90 dark:border-gray-700 flex flex-col my-auto z-10 overflow-hidden animate-in zoom-in-95 duration-150">
            
            {/* Header */}
            <div className="p-6 border-b border-gray-100 dark:border-gray-700 flex items-center justify-between bg-gray-50/50 dark:bg-gray-850">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-indigo-100 dark:bg-indigo-950 text-indigo-600 dark:text-indigo-400 flex items-center justify-center">
                  <FileText size={20} />
                </div>
                <div>
                  <h3 className="text-base font-black text-gray-900 dark:text-white">
                    Cashflow Record Details
                  </h3>
                  <p className="text-xs text-gray-500 font-mono">
                    Ref: {selectedRecordForDetail.referenceNo || selectedRecordForDetail.id}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setSelectedRecordForDetail(null)}
                className="w-9 h-9 rounded-xl bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 dark:hover:bg-gray-600 text-gray-500 hover:text-gray-900 dark:hover:text-white flex items-center justify-center transition-colors cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            {/* Content Body */}
            <div className="p-6 overflow-y-auto custom-scrollbar space-y-5">
              
              {/* Top Highlights Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                <div className="p-3 bg-gray-50 dark:bg-gray-900 rounded-2xl border border-gray-200/80 dark:border-gray-700">
                  <span className="text-[10px] uppercase font-black text-gray-400 block">Transaction Type</span>
                  <span className="font-extrabold text-xs text-gray-900 dark:text-white">
                    {selectedRecordForDetail.type === 'customer_cashout' || selectedRecordForDetail.cashoutType === 'customer' 
                      ? 'Customer Cashout' 
                      : 'Owner Withdrawal'}
                  </span>
                </div>

                <div className="p-3 bg-gray-50 dark:bg-gray-900 rounded-2xl border border-gray-200/80 dark:border-gray-700">
                  <span className="text-[10px] uppercase font-black text-gray-400 block">Date & Time</span>
                  <span className="font-extrabold text-xs text-gray-900 dark:text-white">
                    {new Date(selectedRecordForDetail.timestamp || selectedRecordForDetail.date).toLocaleString(undefined, {
                      month: 'short', day: 'numeric', year: 'numeric', hour: '2-digit', minute: '2-digit'
                    })}
                  </span>
                </div>

                <div className="p-3 bg-gray-50 dark:bg-gray-900 rounded-2xl border border-gray-200/80 dark:border-gray-700 col-span-2 sm:col-span-1">
                  <span className="text-[10px] uppercase font-black text-gray-400 block">Status</span>
                  <span className="inline-flex items-center gap-1 font-black text-xs text-emerald-600">
                    <CheckCircle size={13} /> Verified & Approved
                  </span>
                </div>
              </div>

              {/* PARTICIPANTS CARD: WHO MADE THE CASHOUT */}
              <div className="p-4 bg-indigo-50/50 dark:bg-indigo-950/30 rounded-2xl border border-indigo-100 dark:border-indigo-900 space-y-3">
                <div className="flex items-center gap-2 text-xs font-black text-indigo-900 dark:text-indigo-300">
                  <UserCheck size={16} className="text-indigo-600" />
                  <span>Cashout Operator & Recipient Info</span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <div>
                    <span className="text-gray-400 text-[11px] block">Recorded / Executed By (Cashier/Owner):</span>
                    <strong className="text-gray-900 dark:text-white text-sm">
                      {selectedRecordForDetail.requestedBy || user.name || 'Store Cashier'}
                    </strong>
                    <span className="text-[10px] text-indigo-600 dark:text-indigo-400 block">
                      Role: {selectedRecordForDetail.requestedByRole || user.role || 'Staff'}
                    </span>
                  </div>

                  <div>
                    <span className="text-gray-400 text-[11px] block">Customer / Party Name:</span>
                    <strong className="text-gray-900 dark:text-white text-sm">
                      {selectedRecordForDetail.customerName || selectedRecordForDetail.destinationName || 'Walk-In Customer'}
                    </strong>
                    {selectedRecordForDetail.customerPhone && (
                      <span className="text-[10px] text-gray-400 block font-mono">
                        Phone: {selectedRecordForDetail.customerPhone}
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {/* FINANCIAL BREAKDOWN */}
              <div className="p-5 bg-gray-50 dark:bg-gray-900/70 rounded-2xl border border-gray-200 dark:border-gray-700 space-y-2.5 font-mono text-xs">
                <div className="text-[11px] font-black uppercase text-gray-400 pb-1 border-b border-gray-200 dark:border-gray-700">
                  Financial Breakdown
                </div>

                <div className="flex justify-between text-gray-700 dark:text-gray-300">
                  <span>Physical Cash Requested:</span>
                  <strong className="text-gray-900 dark:text-white">₱{(selectedRecordForDetail.amount || 0).toFixed(2)}</strong>
                </div>

                <div className="flex justify-between text-gray-700 dark:text-gray-300">
                  <span>Store Service Fee (Earned Profit):</span>
                  <strong className="text-emerald-600">+₱{(selectedRecordForDetail.fee || 0).toFixed(2)}</strong>
                </div>

                <div className="flex justify-between text-gray-700 dark:text-gray-300">
                  <span>Total Amount Sent by Customer:</span>
                  <strong className="text-indigo-600">₱{(selectedRecordForDetail.moneyReceived || (selectedRecordForDetail.amount + (selectedRecordForDetail.fee || 0))).toFixed(2)}</strong>
                </div>

                {(selectedRecordForDetail.changeGiven || 0) > 0 && (
                  <div className="flex justify-between text-amber-600">
                    <span>Change Returned to Customer:</span>
                    <strong>₱{selectedRecordForDetail.changeGiven.toFixed(2)}</strong>
                  </div>
                )}

                <div className="pt-2 border-t border-dashed border-gray-200 dark:border-gray-700 flex justify-between font-black text-sm text-gray-900 dark:text-white">
                  <span>Total Physical Cash Dispensed:</span>
                  <span className="text-indigo-600">
                    ₱{((selectedRecordForDetail.totalPhysicalCashGiven) || (selectedRecordForDetail.amount + (selectedRecordForDetail.changeGiven || 0))).toFixed(2)}
                  </span>
                </div>
              </div>

              {selectedRecordForDetail.notes && (
                <div className="p-3 bg-gray-50 dark:bg-gray-900 rounded-xl text-xs text-gray-600 dark:text-gray-300">
                  <strong className="text-gray-900 dark:text-white">Notes:</strong> {selectedRecordForDetail.notes}
                </div>
              )}
            </div>

            {/* Footer */}
            <div className="p-5 border-t border-gray-100 dark:border-gray-700 bg-gray-50/50 dark:bg-gray-850 flex items-center justify-between">
              <button
                type="button"
                onClick={() => copyToClipboard(
                  `Ref: ${selectedRecordForDetail.referenceNo}\nAmount: ₱${selectedRecordForDetail.amount}\nFee: ₱${selectedRecordForDetail.fee || 0}\nOperator: ${selectedRecordForDetail.requestedBy}`,
                  "Record Summary"
                )}
                className="px-4 py-2 rounded-xl bg-gray-100 hover:bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-300 font-bold text-xs flex items-center gap-1.5 cursor-pointer"
              >
                <Copy size={14} />
                <span>Copy Summary</span>
              </button>

              <button
                type="button"
                onClick={() => setSelectedRecordForDetail(null)}
                className="px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs cursor-pointer"
              >
                Close
              </button>
            </div>

          </div>
        </div>,
        document.body
      )}

      {/* ==================================================== */}
      {/* 3. ACCESS RESTRICTION MODAL (FOR CASHIERS) */}
      {/* ==================================================== */}
      {restrictionModalOpen && createPortal(
        <div className="fixed inset-0 z-[99999] overflow-y-auto custom-scrollbar flex min-h-full items-center justify-center p-3 sm:p-5 animate-in fade-in duration-200">
          <div className="fixed inset-0 bg-slate-950/75 dark:bg-black/85 backdrop-blur-md transition-opacity" onClick={() => setRestrictionModalOpen(false)} />
          <div className="relative w-full max-w-md bg-white dark:bg-gray-800 rounded-3xl shadow-2xl border border-amber-200 dark:border-amber-900/60 p-6 text-center space-y-4 my-auto z-10 animate-in zoom-in-95 duration-150">
            <div className="w-16 h-16 rounded-3xl bg-amber-100 dark:bg-amber-950/80 text-amber-600 dark:text-amber-400 flex items-center justify-center mx-auto shadow-lg shadow-amber-500/10">
              <Lock size={32} />
            </div>

            <div className="space-y-1.5">
              <h3 className="text-lg font-black text-gray-900 dark:text-white">
                Store Owner Authorization Required
              </h3>
              <p className="text-xs text-gray-500 dark:text-gray-400 leading-relaxed">
                Only verified <strong>Store Owners</strong> are authorized to withdraw funds or make cash draws from store reserves.
              </p>
            </div>

            <div className="p-4 bg-gray-50 dark:bg-gray-900/80 rounded-2xl border border-gray-200 dark:border-gray-700 text-left text-xs space-y-2">
              <div className="flex items-center gap-2 font-bold text-gray-700 dark:text-gray-300">
                <ShieldCheck size={14} className="text-emerald-500" />
                <span>Your Cashier Permissions:</span>
              </div>
              <ul className="text-gray-500 dark:text-gray-400 text-[11px] space-y-1 list-disc pl-5">
                <li>Process Customer Cashouts & compute fees</li>
                <li>Monitor live estimated online bank balances</li>
                <li>Verify reference numbers and print receipts</li>
              </ul>
            </div>

            <button
              type="button"
              onClick={() => setRestrictionModalOpen(false)}
              className="w-full py-3 rounded-2xl bg-indigo-600 hover:bg-indigo-700 text-white font-black text-xs shadow-md active:scale-98 transition-all cursor-pointer"
            >
              Understood
            </button>
          </div>
        </div>,
        document.body
      )}

      {/* ==================================================== */}
      {/* 4. ONLINE BANK AUDIT BREAKDOWN MODAL */}
      {/* ==================================================== */}
      {selectedBankForAudit && createPortal(
        <div className="fixed inset-0 z-[9999] overflow-y-auto custom-scrollbar flex min-h-full items-center justify-center p-3 sm:p-5 md:p-6 animate-in fade-in duration-200">
          <div className="fixed inset-0 bg-slate-950/75 dark:bg-black/85 backdrop-blur-md transition-opacity" onClick={() => setSelectedBankForAudit(null)} />
          <div className="relative w-full max-w-xl max-h-[calc(100vh-2.5rem)] sm:max-h-[calc(100vh-3.5rem)] bg-white dark:bg-gray-800 rounded-3xl shadow-2xl border border-gray-100/90 dark:border-gray-700 flex flex-col my-auto z-10 overflow-hidden animate-in zoom-in-95 duration-150">
            
            {/* Header */}
            <div className="p-6 border-b border-gray-100 dark:border-gray-700 flex items-center justify-between bg-gray-50/50 dark:bg-gray-850">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-indigo-100 dark:bg-indigo-950 text-indigo-600 dark:text-indigo-400 flex items-center justify-center font-black">
                  <Landmark size={20} />
                </div>
                <div>
                  <h3 className="text-base font-black text-gray-900 dark:text-white">
                    {selectedBankForAudit.name} Balance Audit
                  </h3>
                  <p className="text-xs text-gray-500 font-mono">
                    Account: {selectedBankForAudit.accountNumber} ({selectedBankForAudit.accountName})
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setSelectedBankForAudit(null)}
                className="w-9 h-9 rounded-xl bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 dark:hover:bg-gray-600 text-gray-500 hover:text-gray-900 dark:hover:text-white flex items-center justify-center transition-colors cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            {/* Body */}
            <div className="p-6 overflow-y-auto custom-scrollbar space-y-5">
              {/* Highlight estimated balance */}
              <div className="p-5 bg-gradient-to-br from-indigo-900 to-slate-900 text-white rounded-3xl space-y-1 text-center shadow-lg">
                <span className="text-[11px] font-bold text-indigo-300 uppercase tracking-wider">
                  Estimated Current Balance
                </span>
                <div className="text-3xl sm:text-4xl font-black text-emerald-400 font-mono tracking-tight">
                  ₱{selectedBankForAudit.estimatedBalance.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </div>
                <p className="text-xs text-slate-300">
                  Calculated based on store opening float + inflows - owner draws
                </p>
              </div>

              {/* Step-by-Step Ledger Math */}
              <div className="p-4 bg-gray-50 dark:bg-gray-900 rounded-2xl border border-gray-200 dark:border-gray-700 space-y-3 font-mono text-xs">
                <div className="font-bold text-gray-900 dark:text-white border-b border-gray-200 dark:border-gray-700 pb-2">
                  Balance Formula & Inflow Ledger
                </div>

                <div className="flex justify-between text-gray-700 dark:text-gray-300">
                  <span className="flex items-center gap-1.5">
                    <SlidersHorizontal size={13} className="text-gray-400" />
                    Opening Base Float:
                  </span>
                  <strong className="text-gray-900 dark:text-white">
                    ₱{selectedBankForAudit.initialFloat.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </strong>
                </div>

                <div className="flex justify-between text-emerald-600">
                  <span className="flex items-center gap-1.5">
                    <ArrowDownLeft size={13} />
                    + Customer Cashouts ({selectedBankForAudit.cashoutCount}x):
                  </span>
                  <strong>
                    +₱{selectedBankForAudit.cashoutInflows.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </strong>
                </div>

                <div className="flex justify-between text-blue-600">
                  <span className="flex items-center gap-1.5">
                    <Smartphone size={13} />
                    + POS Online Sales ({selectedBankForAudit.posOnlineCount}x):
                  </span>
                  <strong>
                    +₱{selectedBankForAudit.posOnlineInflows.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </strong>
                </div>

                <div className="flex justify-between text-purple-600">
                  <span className="flex items-center gap-1.5">
                    <ArrowUpRight size={13} />
                    - Owner Withdrawals ({selectedBankForAudit.drawCount}x):
                  </span>
                  <strong>
                    -₱{selectedBankForAudit.ownerOutflows.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </strong>
                </div>

                <div className="pt-2 border-t border-dashed border-gray-300 dark:border-gray-700 flex justify-between font-black text-sm text-gray-900 dark:text-white">
                  <span>Net Estimated Holding:</span>
                  <span className="text-emerald-600 font-mono">
                    ₱{selectedBankForAudit.estimatedBalance.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </span>
                </div>
              </div>

              {/* Instructions */}
              <div className="p-3.5 bg-indigo-50/60 dark:bg-indigo-950/30 rounded-2xl border border-indigo-100 dark:border-indigo-900 text-xs text-indigo-900 dark:text-indigo-300 space-y-1">
                <div className="font-black flex items-center gap-1.5">
                  <Info size={14} className="text-indigo-600" />
                  <span>How to use this estimate:</span>
                </div>
                <p className="text-[11px] text-gray-600 dark:text-gray-400">
                  Cashiers should match this estimated figure with the balance shown on the physical store smartphone. If there is a discrepancy (e.g. unregistered transactions or phone service charges), the store owner can click <strong>Calibrate Float</strong> to sync the base float.
                </p>
              </div>
            </div>

            {/* Footer */}
            <div className="p-5 border-t border-gray-100 dark:border-gray-700 bg-gray-50/50 dark:bg-gray-850 flex items-center justify-between">
              {isOwner && (
                <button
                  type="button"
                  onClick={() => {
                    setCalibrateTargetMethod(selectedBankForAudit);
                    setCalibrateNewBalance(selectedBankForAudit.estimatedBalance.toString());
                    setSelectedBankForAudit(null);
                    setIsCalibrateModalOpen(true);
                  }}
                  className="px-4 py-2 rounded-xl bg-purple-600 hover:bg-purple-700 text-white font-bold text-xs flex items-center gap-1.5 cursor-pointer shadow-xs"
                >
                  <SlidersHorizontal size={14} />
                  <span>Calibrate Starting Float</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => setSelectedBankForAudit(null)}
                className="ml-auto px-5 py-2 rounded-xl bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-200 font-bold text-xs cursor-pointer hover:bg-gray-300"
              >
                Close
              </button>
            </div>

          </div>
        </div>,
        document.body
      )}

      {/* ==================================================== */}
      {/* 5. CALIBRATE STARTING FLOAT MODAL (OWNER ONLY) */}
      {/* ==================================================== */}
      {isCalibrateModalOpen && calibrateTargetMethod && createPortal(
        <div className="fixed inset-0 z-[9999] overflow-y-auto custom-scrollbar flex min-h-full items-center justify-center p-3 sm:p-5 md:p-6 animate-in fade-in duration-200">
          <div className="fixed inset-0 bg-slate-950/75 dark:bg-black/85 backdrop-blur-md transition-opacity" onClick={() => setIsCalibrateModalOpen(false)} />
          <div className="relative w-full max-w-md max-h-[calc(100vh-2.5rem)] sm:max-h-[calc(100vh-3.5rem)] bg-white dark:bg-gray-800 rounded-3xl shadow-2xl border border-gray-100/90 dark:border-gray-700 flex flex-col my-auto z-10 overflow-hidden animate-in zoom-in-95 duration-150">
            
            {/* Header */}
            <div className="p-6 border-b border-gray-100 dark:border-gray-700 flex items-center justify-between bg-gray-50/50 dark:bg-gray-850">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-purple-100 dark:bg-purple-950 text-purple-600 dark:text-purple-400 flex items-center justify-center font-black">
                  <SlidersHorizontal size={20} />
                </div>
                <div>
                  <h3 className="text-base font-black text-gray-900 dark:text-white">
                    Calibrate Starting Float
                  </h3>
                  <p className="text-xs text-gray-500 font-mono">
                    Target: {calibrateTargetMethod.name}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  setIsCalibrateModalOpen(false);
                  setCalibrateTargetMethod(null);
                }}
                className="w-9 h-9 rounded-xl bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 dark:hover:bg-gray-600 text-gray-500 hover:text-gray-900 dark:hover:text-white flex items-center justify-center transition-colors cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            {/* Body */}
            <div className="p-6 space-y-4">
              <p className="text-xs text-gray-600 dark:text-gray-400 leading-relaxed">
                Enter the <strong>exact balance</strong> currently showing on your physical {calibrateTargetMethod.name} app or phone. The system will automatically recalculate the opening base float so that future cashouts and sales stay perfectly synchronized.
              </p>

              <div className="space-y-1.5">
                <label className="text-xs font-black text-gray-700 dark:text-gray-300">
                  Actual Phone/Bank App Balance (₱) *
                </label>
                <div className="relative">
                  <span className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 font-black text-lg">₱</span>
                  <input
                    type="number"
                    min="0"
                    step="any"
                    value={calibrateNewBalance}
                    onChange={e => setCalibrateNewBalance(e.target.value)}
                    placeholder="0.00"
                    autoFocus
                    className="w-full pl-9 pr-4 py-3 bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-2xl font-black text-xl text-gray-900 dark:text-white outline-none focus:ring-2 focus:ring-purple-500 font-mono"
                  />
                </div>
              </div>
            </div>

            {/* Footer */}
            <div className="p-5 border-t border-gray-100 dark:border-gray-700 bg-gray-50/50 dark:bg-gray-850 flex items-center justify-between">
              <button
                type="button"
                onClick={() => {
                  setIsCalibrateModalOpen(false);
                  setCalibrateTargetMethod(null);
                }}
                className="px-4 py-2.5 rounded-2xl bg-gray-100 hover:bg-gray-200 dark:bg-gray-700 text-gray-600 dark:text-gray-300 font-bold text-xs cursor-pointer"
              >
                Cancel
              </button>

              <button
                type="button"
                onClick={handleCalibrateStartingBalance}
                className="px-5 py-2.5 rounded-2xl bg-purple-600 hover:bg-purple-700 text-white font-black text-xs flex items-center gap-1.5 shadow-lg shadow-purple-600/20 cursor-pointer active:scale-98 transition-all"
              >
                <Check size={16} />
                <span>Save & Sync Float</span>
              </button>
            </div>

          </div>
        </div>,
        document.body
      )}

      {/* Cashout Counter Staff Modal */}
      <Modal
        isOpen={isStaffModalOpen}
        onClose={() => setIsStaffModalOpen(false)}
        title="Cashout & E-Wallet Counter Staff"
        subtitle="Create dedicated staff accounts with full residential address and restrict them solely to the Cashout module."
        maxWidth="max-w-4xl"
      >
        <ModuleStaffSection
          storeId={storeId}
          moduleKey="cashout"
          moduleName="Cashout & Cashflow"
          moduleRoleLabel="Cashout Cashier"
          title="Assigned Cashout Counter Staff"
          description="Staff assigned here will have dedicated login credentials with access strictly limited to processing customer cashouts and e-wallet transfers."
        />
      </Modal>

    </div>
  );
};
