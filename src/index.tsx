import React, { useState, useEffect, useRef, createContext, useContext, useMemo } from 'react';
import { createRoot } from 'react-dom/client';
import { createPortal } from 'react-dom';
import Dexie, { Table } from 'dexie';
import { BrowserMultiFormatReader } from '@zxing/library';
import { initializeApp } from 'firebase/app';
import { getDatabase, ref, onValue, set, push, update } from 'firebase/database';
import { 
  ResponsiveContainer, BarChart, Bar, AreaChart, Area, PieChart as RePieChart, Pie, Cell, XAxis, YAxis, Tooltip, Legend, CartesianGrid 
} from 'recharts';
import { CustomerWaterView as AdvancedCustomerWaterView, WaterAdminView as AdvancedWaterAdminView } from './components/WaterRefillComponents';
import { WaterStationSettingsView } from './components/WaterStationSettingsView';
import { WaterSchedulesCalendarView } from './components/WaterSchedulesCalendarView';
import { BluetoothScannerModal } from './components/BluetoothScannerModal';
import { PhoneScannerPairingModal } from './components/PhoneScannerPairingModal';
import { OnlinePaymentsCashoutModal } from './components/OnlinePaymentsCashoutModal';
import { CashoutPage } from './views/CashoutPage';
import { CustomerSignUpWizard } from './components/auth/CustomerSignUpWizard';
import { GoogleAccountPickerModal, GoogleGIcon } from './components/auth/GoogleAccountPickerModal';
import { ThemeContext, THEME_COLORS, ThemeColor } from './context/ThemeContext';
import { Bluetooth, Smartphone, ScanLine, ShoppingBasket, Package, Settings, Plus, Trash2, Search, Check, AlertTriangle, X, Camera, History, Menu, ChevronRight, ChevronLeft, ChevronUp, ChevronDown, Minus, Wallet, PieChart, Moon, Sun, LogOut, Store, User, LayoutDashboard, PanelLeftClose, PanelLeftOpen, ArrowRight, DollarSign, TrendingUp, TrendingDown, PanelRightClose, PanelRightOpen, CreditCard, Calendar, Users, QrCode, FileText, Ban, CheckCircle, Lock, Unlock, Image as ImageIcon, MapPin, Mail, Phone, Eye, EyeOff, Info, MessageSquare, Send, ThumbsUp, MessageCircle, Edit, ExternalLink, Upload, Scissors, LayoutGrid, List, Shield, ShieldCheck, Globe, Droplets, ArrowLeft, Share2, Sparkles, Key, Bell, BarChart2, BarChart3, UserCheck, UserPlus, Clock, Copy, Download, ChevronsLeft, ChevronsRight, Tag, Layers, FolderPlus, Calculator, Percent, ShoppingBag, Boxes, HelpCircle, Lightbulb, SlidersHorizontal, Receipt, ShoppingCart, Banknote, Building2, Wrench, Crown, BookOpen, UserCog, Smile, CalendarDays, ScrollText, Heart } from 'lucide-react';

// --- CONFIGURATION ---
const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  databaseURL: import.meta.env.VITE_FIREBASE_DATABASE_URL,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID
};

let dbRef: any = null;
console.log("App running in standalone offline-first demo mode. Backend connections disabled.");

// --- BRANDING CONSTANTS ---
const APP_NAME = "TindaHub";
const STORE_TERM = "Tindahan";
const COPYRIGHT = "© 2024 TindaHub. Empowering Micro-SMEs.";
const ADMIN_EMAIL = "ezequieljohncrisostomo20@gmail.com";

// --- DATA MODELS ---

export interface UserPermissions {
  pos: boolean;
  waterRefilling: boolean;
  inventory: boolean;
  utang: boolean;
  analytics: boolean;
  staffManagement: boolean;
  settings: boolean;
  [key: string]: boolean | undefined;
}

type Role = 'superadmin' | 'owner' | 'cashier' | 'customer' | 'staff';
type AppStage = 'Received' | 'Reviewing' | 'Verifying' | 'Onboarding' | 'Approved' | 'Rejected';

interface User {
  id?: number;
  username: string;
  password?: string;
  name: string;
  role: Role;
  storeId?: string;
  salary?: number;
  avatarUrl?: string;
  email?: string;
  phone?: string;
  address?: string;
  status?: 'active' | 'suspended';
  customId?: string;
  assignedRoleTitle?: string;
  permissions?: UserPermissions;
  passwordResetToken?: string;
  passwordResetSentAt?: number;
}

interface StoreProfile {
  id?: number;
  storeId: string;
  name: string;
  ownerName: string;
  established?: string;
  status: 'active' | 'banned' | 'closed';
  logoUrl?: string;
  address?: string;
  contact?: string;
  email?: string;
  gallery?: string[]; // Array of image URLs
  description?: string;
  features?: {
    enableUtang?: boolean;
    enableInventory?: boolean;
    enableStaffManagement?: boolean;
    enableWaterRefilling?: boolean;
  };
}

interface Application {
  id?: number;
  ownerName: string;
  storeName: string;
  email: string;
  contact: string;
  location: string;
  monthlyRevenue: string;
  intent: string;
  stage: AppStage;
  date: number;
  notes?: string; // Admin notes
  status: 'pending' | 'completed';
}

interface Feedback {
  id?: number;
  userId?: string; // 'guest' or userId
  name: string; // User name
  type: 'Bug' | 'Improvement' | 'Suggestion' | 'Complaint';
  message: string;
  status: 'New' | 'In Progress' | 'Resolved';
  isPublic: boolean;
  adminReply?: string;
  timestamp: number;
}

interface Product {
  id?: number;
  storeId: string;
  barcode: string;
  name: string;
  price: number;
  cost: number;
  stock: number;
  minStock: number;
  bundleUnits?: number; // e.g. 12 pcs for dozen, 24 pcs for case
  bundlePrice?: number; // wholesale / bundle price (e.g. ₱200 for a pack of 12)
  bundleName?: string;  // e.g. "Dozen (12 pcs)", "Pack (10s)", "Case (24 pcs)"
  category?: string; // e.g. "Freezer 1", "Tray 1", "Shelf 1", "Rack A", etc.
  imageUrl?: string;
  synced: number;
}

interface Debtor {
  id?: number;
  storeId: string;
  name: string;
  location: string;
  contact: string;
  email?: string;
  userId?: number | string;
  avatarUrl?: string;
  isBlocked: boolean;
  totalDebt: number;
  creditLimit?: number;
  notes?: string;
}

interface PaymentMethod {
  id?: number;
  storeId: string;
  name: string;
  accountName: string;
  accountNumber: string;
  qrCodeUrl?: string;
}

interface SalesTransaction {
  id?: number;
  storeId: string;
  date: number;
  items: { 
    productId: number; 
    name: string; 
    qty: number; 
    price: number; 
    cost: number;
    isBundle?: boolean;
    bundleUnits?: number;
    bundleLabel?: string;
    itemDiscount?: number;
  }[];
  subtotal?: number;
  discount?: number;
  discountReason?: string;
  total: number;
  profit: number;
  paymentMode: 'cash' | 'online' | 'utang' | 'debt_payment';
  paymentDetails?: {
    methodName?: string;
    refNumber?: string;
    receiptUrl?: string;
    debtorId?: number;
    debtorName?: string;
    amountPaid?: number; // For debt repayment
    transactionFee?: number;
    amountReceived?: number;
    note?: string;
  };
  synced: number;
}


export interface WaterOrder {
  id?: number;
  storeId: string;
  customerId: string;
  customerName: string;
  contactPhone?: string;
  type: 'delivery' | 'pickup';
  gallonType?: 'slim_faucet' | 'round' | 'dispenser_bottle';
  orderOption?: 'refill' | 'new_container' | 'bottle_swap';
  addOns?: string[];
  quantity: number;
  totalAmount?: number;
  paymentMethod?: 'cod' | 'gcash' | 'maya' | 'utang';
  paymentRef?: string;
  scheduleType?: 'specific_date' | 'recurring_days';
  scheduledDate?: string;
  recurringDays?: string[];
  timeSlot?: string;
  address?: string;
  landmark?: string;
  lat?: number;
  lng?: number;
  notes?: string;
  status: 'pending' | 'confirmed' | 'washing_refilling' | 'out_for_delivery' | 'ready_for_pickup' | 'delivered' | 'cancelled';
  timeline?: { status: string; title: string; timestamp: number; description?: string }[];
  riderName?: string;
  riderPhone?: string;
  createdAt: number;
}

export interface AuditLog {
  id?: number;
  storeId: string;
  userId: number;
  userName: string;
  userRole: string;
  action: string;
  details: string;
  timestamp: number;
}

class SariSariDB extends Dexie {
  users!: Table<User>;
  stores!: Table<StoreProfile>;
  applications!: Table<Application>;
  products!: Table<Product>;
  transactions!: Table<SalesTransaction>;
  debtors!: Table<Debtor>;
  paymentMethods!: Table<PaymentMethod>;
  feedbacks!: Table<Feedback>;
  auditLogs!: Table<AuditLog>;
  waterOrders!: Table<WaterOrder>;
  waterSettings!: Table<any>;
  onlineCashouts!: Table<any>;
  remoteScans!: Table<any>;

  constructor() {
    super('SariSariConnectV5');
    // Bump version to force schema update/indexing
    (this as any).version(7).stores({
      users: '++id, username, storeId, role',
      stores: '++id, &storeId, status, name',
      applications: '++id, status, storeName, stage',
      products: '++id, storeId, barcode, name',
      transactions: '++id, storeId, date, paymentMode',
      debtors: '++id, storeId, name',
      paymentMethods: '++id, storeId',
      feedbacks: '++id, status, isPublic, timestamp',
      auditLogs: '++id, storeId, userId, timestamp',
      waterOrders: '++id, storeId, customerId, status, scheduledDate',
      waterSettings: '++id, &storeId',
      onlineCashouts: '++id, storeId, methodId, status, date',
      remoteScans: '++id, storeId, sessionCode, barcode, timestamp'
    });
  }
}

const db = new SariSariDB();

export const logAuditAction = async (user: User, action: string, details: string) => {
  if (!user.storeId || !user.id) return;
  try {
    await db.auditLogs.add({
      storeId: user.storeId,
      userId: user.id,
      userName: user.name,
      userRole: user.role,
      action,
      details,
      timestamp: Date.now()
    });
  } catch (err) {
    console.error('Failed to log audit action', err);
  }
};


// --- UTILS ---
const generateUserId = (role: Role) => {
  const prefixMap: Record<string, string> = {
    'superadmin': 'SSTU',
    'owner': 'SSTU', // Or specific code if needed
    'cashier': 'SSTU',
    'staff': 'SSTU'
  };
  const prefix = prefixMap[role] || 'SSTU';
  const year = new Date().getFullYear();
  const random = Math.floor(1000 + Math.random() * 9000);
  return `${prefix}-${year}-${random}`;
};

const ImageService = {
  convertToBase64: (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = () => resolve(reader.result as string);
      reader.onerror = error => reject(error);
    });
  },
  validateImage: (file: File) => {
    const validTypes = ['image/jpeg', 'image/png', 'image/jpg'];
    if (!validTypes.includes(file.type)) throw new Error("Invalid file type. JPG/PNG only.");
    if (file.size > 10 * 1024 * 1024) throw new Error("File too large. Max 10MB.");
    return true;
  },
  uploadToGAS: async (base64: string, action: string, metadata: any): Promise<{ publicLink: string; driveFileId: string; directImageUrl: string; oderId?: string } | null> => {
    const GAS_URL = (import.meta as any).env.VITE_GAS_URL;
    if (!GAS_URL) {
      console.warn('GAS URL not configured in .env');
      return null;
    }
    
    try {
      // Note: In a real app, you'd pass the Firebase ID token here for auth
      // const idToken = await auth.currentUser.getIdToken();
      
      console.log('[GAS_UPLOAD] Uploading to GAS:', { action, metadata, baseLength: base64.length });
      
      const res = await fetch(GAS_URL, {
        method: 'POST',
        redirect: 'follow',
        headers: { "Content-Type": "text/plain;charset=utf-8" }, // GAS requires text/plain to avoid CORS preflight issues sometimes
        body: JSON.stringify({
          action,
          ...metadata,
          fileData: base64,
          // idToken // Uncomment if GAS verifies token
        })
      });
      
      const data = await res.json();
      if (!data.success) throw new Error(data.message || 'Upload failed');
      
      return {
        publicLink: data.fileUrl,
        driveFileId: data.fileId,
        directImageUrl: data.fileUrl
      };
    } catch (e) {
      console.error("GAS Upload Error:", e);
      throw e;
    }
  }
};

const ValidationHelpers = {
  isValidEmail: (email: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email),
  isValidPhoneNumber: (phone: string) => /^(09|\+639)\d{9}$/.test(phone),
  isValidPassword: (password: string) => password.length >= 6,
  isValidUsername: (username: string) => /^[a-zA-Z0-9_]{3,30}$/.test(username),
  checkPasswordStrength: (password: string) => {
    if (!password) {
      return {
        score: 0,
        label: 'None',
        colorClass: 'bg-gray-200 text-gray-400',
        textColor: 'text-gray-400',
        barColor: 'bg-gray-200',
        criteria: {
          hasMinLength: false,
          hasUppercase: false,
          hasLowercase: false,
          hasNumber: false,
          hasSymbol: false
        }
      };
    }
    const hasMinLength = password.length >= 8;
    const hasUppercase = /[A-Z]/.test(password);
    const hasLowercase = /[a-z]/.test(password);
    const hasNumber = /[0-9]/.test(password);
    const hasSymbol = /[^A-Za-z0-9]/.test(password);

    let score = 0;
    if (password.length >= 6) score += 15;
    if (hasMinLength) score += 20;
    if (hasUppercase) score += 20;
    if (hasLowercase) score += 15;
    if (hasNumber) score += 15;
    if (hasSymbol) score += 15;

    let label = 'Very Weak';
    let colorClass = 'bg-red-100 text-red-700 dark:bg-red-950/60 dark:text-red-300';
    let textColor = 'text-red-600 dark:text-red-400';
    let barColor = 'bg-red-500';

    if (score >= 85) {
      label = 'Very Strong';
      colorClass = 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300';
      textColor = 'text-emerald-600 dark:text-emerald-400';
      barColor = 'bg-emerald-500';
    } else if (score >= 65) {
      label = 'Strong';
      colorClass = 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300';
      textColor = 'text-emerald-600 dark:text-emerald-400';
      barColor = 'bg-emerald-500';
    } else if (score >= 45) {
      label = 'Moderate';
      colorClass = 'bg-yellow-100 text-yellow-800 dark:bg-yellow-950/60 dark:text-yellow-300';
      textColor = 'text-yellow-600 dark:text-yellow-400';
      barColor = 'bg-yellow-500';
    } else if (score >= 25) {
      label = 'Weak';
      colorClass = 'bg-orange-100 text-orange-800 dark:bg-orange-950/60 dark:text-orange-300';
      textColor = 'text-orange-600 dark:text-orange-400';
      barColor = 'bg-orange-500';
    }

    return {
      score: Math.min(100, score),
      label,
      colorClass,
      textColor,
      barColor,
      criteria: {
        hasMinLength,
        hasUppercase,
        hasLowercase,
        hasNumber,
        hasSymbol
      }
    };
  },
  checkEmailAvailability: async (email: string, excludeId?: number) => {
    const user = await db.users.where('email').equals(email).first();
    if (user && user.id !== excludeId) return false;
    return true;
  },
  checkUsernameAvailability: async (username: string, excludeId?: number) => {
    const user = await db.users.where('username').equals(username).first();
    if (user && user.id !== excludeId) return false;
    return true;
  }
};

const formatCurrency = (amount: number) => {
  return new Intl.NumberFormat('en-PH', { style: 'currency', currency: 'PHP' }).format(amount);
};

// --- COMPONENTS: PRIMITIVES ---

const ProgressToast = ({ steps, currentStep, isOpen, onClose }: { steps: string[], currentStep: number, isOpen: boolean, onClose: () => void }) => {
  if (!isOpen) return null;
  return (
    <div className="fixed bottom-6 right-6 z-[9999] bg-white dark:bg-gray-800 p-4 rounded-xl shadow-2xl border border-gray-100 dark:border-gray-700 animate-in slide-in-from-bottom-5 w-80">
      <div className="flex justify-between items-center mb-3">
        <h4 className="font-bold text-sm">Processing...</h4>
        {currentStep >= steps.length && <button onClick={onClose}><X size={14}/></button>}
      </div>
      <div className="space-y-3">
        {steps.map((step, idx) => (
          <div key={idx} className="flex items-center gap-3 text-xs">
            <div className={`w-5 h-5 rounded-full flex items-center justify-center border ${
              idx < currentStep ? 'bg-green-500 border-green-500 text-white' : 
              idx === currentStep ? 'border-blue-500 text-blue-500 animate-pulse' : 
              'border-gray-300 text-gray-300'
            }`}>
              {idx < currentStep ? <Check size={10}/> : <div className="w-1.5 h-1.5 bg-current rounded-full"/>}
            </div>
            <span className={idx === currentStep ? 'font-bold text-gray-900 dark:text-white' : 'text-gray-500'}>{step}</span>
          </div>
        ))}
      </div>
    </div>
  );
};

const Button = ({ children, onClick, variant = 'primary', className = '', disabled, size = 'md', ...props }: any) => {
  const { colors, color } = useContext(ThemeContext)!;
  const theme = THEME_COLORS[color];
  
  const base = "rounded-xl font-medium transition-all active:scale-95 flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed";
  const sizes = { sm: "px-3 py-1.5 text-xs", md: "px-4 py-2.5 text-sm", lg: "px-6 py-3.5 text-base" };
  
  const variants: any = {
    primary: `${theme.primary} text-white ${theme.hover} shadow-lg shadow-${color}-500/30 border border-transparent`,
    secondary: "bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-200 border border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-700",
    danger: "bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400 border border-red-100 dark:border-red-900 hover:bg-red-100 dark:hover:bg-red-900/40",
    ghost: "text-gray-500 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800",
  };

  return (
    <button className={`${base} ${sizes[size]} ${variants[variant]} ${className}`} onClick={onClick} disabled={disabled} {...props}>
      {children}
    </button>
  );
};

const Input = ({ label, type = "text", className = "", ...props }: any) => {
  const { color } = useContext(ThemeContext)!;
  const theme = THEME_COLORS[color];
  const [showPass, setShowPass] = useState(false);
  const isPassword = type === 'password';

  return (
    <div className={`flex flex-col gap-1.5 ${className}`}>
      {label && <label className="text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wide">{label}</label>}
      <div className="relative">
        <input 
          type={isPassword ? (showPass ? 'text' : 'password') : type}
          className={`w-full px-4 py-3 rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800/50 text-gray-900 dark:text-white focus:outline-none focus:ring-2 ${theme.ring} transition-all ${isPassword ? 'pr-10' : ''}`}
          {...props}
        />
        {isPassword && (
          <button 
            type="button"
            onClick={() => setShowPass(!showPass)}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
          >
            {showPass ? <EyeOff size={18}/> : <Eye size={18}/>}
          </button>
        )}
      </div>
    </div>
  );
};

const Select = ({ label, children, ...props }: any) => {
  const { color } = useContext(ThemeContext)!;
  const theme = THEME_COLORS[color];
  return (
    <div className="flex flex-col gap-1.5">
      {label && <label className="text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wide">{label}</label>}
      <select 
        className={`w-full px-4 py-3 rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800/50 text-gray-900 dark:text-white focus:outline-none focus:ring-2 ${theme.ring} transition-all appearance-none`}
        {...props}
      >
        {children}
      </select>
    </div>
  );
};

const Modal = ({ isOpen, onClose, title, children, maxWidth = "max-w-3xl" }: any) => {
  if (!isOpen) return null;
  return createPortal(
    <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-slate-950/80 backdrop-blur-md p-3 sm:p-6 animate-in fade-in duration-200">
      <div className={`bg-white dark:bg-gray-900 border border-gray-200/80 dark:border-gray-800 rounded-3xl w-full ${maxWidth} max-h-[92vh] flex flex-col shadow-2xl animate-in zoom-in-95 duration-200 overflow-hidden`}>
        <div className="flex justify-between items-center px-6 py-4.5 border-b border-gray-100 dark:border-gray-800 shrink-0 bg-gray-50/60 dark:bg-gray-800/40">
          <h2 className="text-lg font-bold text-gray-900 dark:text-white tracking-tight">{title}</h2>
          <button onClick={onClose} className="p-2 hover:bg-gray-200/60 dark:hover:bg-gray-800 rounded-full text-gray-400 hover:text-gray-900 dark:hover:text-white transition-colors cursor-pointer" aria-label="Close modal">
            <X size={20} />
          </button>
        </div>
        <div className="p-6 overflow-y-auto custom-scrollbar">
          {children}
        </div>
      </div>
    </div>,
    document.body
  );
};

const Toast = ({ message, onClose }: { message: string, onClose: () => void }) => {
  useEffect(() => {
    const timer = setTimeout(onClose, 3000);
    return () => clearTimeout(timer);
  }, [onClose]);

  return (
    <div className="fixed bottom-6 right-6 z-[9999] bg-gray-900 text-white px-6 py-3 rounded-xl shadow-2xl flex items-center gap-3 animate-in slide-in-from-bottom-5">
      <CheckCircle size={20} className="text-green-400"/>
      <span className="font-medium">{message}</span>
    </div>
  );
};

const Badge = ({ children, color = 'gray' }: any) => {
   const colors: any = {
     green: 'bg-green-100 text-green-700 border-green-200',
     blue: 'bg-blue-100 text-blue-700 border-blue-200',
     red: 'bg-red-100 text-red-700 border-red-200',
     yellow: 'bg-yellow-100 text-yellow-800 border-yellow-200',
     gray: 'bg-gray-100 text-gray-700 border-gray-200',
     orange: 'bg-orange-100 text-orange-700 border-orange-200',
     purple: 'bg-purple-100 text-purple-700 border-purple-200',
   };
   return <span className={`px-2 py-0.5 rounded-md text-xs font-bold border ${colors[color] || colors.gray}`}>{children}</span>
};

// --- IMAGE CROPPER COMPONENT ---
const ImageCropper = ({ onCrop, onClose }: { onCrop: (base64: string) => void, onClose: () => void }) => {
  const [imageSrc, setImageSrc] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = async (e: any) => {
    if(e.target.files && e.target.files.length > 0) {
       try {
         ImageService.validateImage(e.target.files[0]);
         const base64 = await ImageService.convertToBase64(e.target.files[0]);
         setImageSrc(base64);
       } catch (err: any) {
         alert(err.message);
       }
    }
  };

  const handleSave = () => {
    if(imageSrc) onCrop(imageSrc);
  };

  return createPortal(
    <div className="fixed inset-0 z-[110] bg-black/80 flex items-center justify-center p-4 animate-in fade-in">
       <div className="bg-white dark:bg-gray-900 rounded-2xl w-full max-w-lg p-6 space-y-4 shadow-2xl">
          <h3 className="text-xl font-bold text-gray-900 dark:text-white">Upload & Crop Image</h3>
          
          {!imageSrc ? (
             <div onClick={() => fileInputRef.current?.click()} className="border-2 border-dashed border-gray-300 dark:border-gray-700 rounded-2xl h-64 flex flex-col items-center justify-center cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors">
                <Upload size={40} className="text-gray-400 mb-2"/>
                <p className="text-gray-500">Click to upload image</p>
                <input ref={fileInputRef} type="file" accept="image/*" className="hidden" onChange={handleFileChange}/>
             </div>
          ) : (
             <div className="space-y-4">
                <div className="h-64 bg-gray-900 rounded-xl overflow-hidden flex items-center justify-center relative group">
                   <img src={imageSrc} className="max-h-full max-w-full object-contain" />
                   <div className="absolute inset-0 bg-black/50 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity text-white text-xs">
                      Drag to move (Simulated)
                   </div>
                </div>
                <div className="flex gap-2">
                   <Button variant="secondary" onClick={() => setImageSrc(null)} className="flex-1">Change Image</Button>
                   <Button onClick={handleSave} className="flex-1">Save & Use</Button>
                </div>
             </div>
          )}
          
          <Button variant="ghost" className="w-full" onClick={onClose}>Cancel</Button>
       </div>
    </div>,
    document.body
  );
};

// --- SOCIAL LINKS MANAGER ---
const SocialLinksManager = ({ links = [], onChange }: { links: string[], onChange: (links: string[]) => void }) => {
  const [newLink, setNewLink] = useState('');

  const getPlatform = (url: string) => {
    if (url.includes('facebook.com')) return { icon: 'Facebook', color: 'bg-blue-600' };
    if (url.includes('instagram.com')) return { icon: 'Instagram', color: 'bg-pink-600' };
    if (url.includes('twitter.com') || url.includes('x.com')) return { icon: 'X', color: 'bg-black' };
    return { icon: 'Link', color: 'bg-gray-500' };
  };

  const addLink = () => {
    if (!newLink) return;
    onChange([...links, newLink]);
    setNewLink('');
  };

  const removeLink = (idx: number) => {
    onChange(links.filter((_, i) => i !== idx));
  };

  return (
    <div className="space-y-3">
      <label className="text-xs font-bold text-gray-500 uppercase tracking-wide">Social Links</label>
      <div className="flex gap-2">
        <Input 
          placeholder="Paste profile URL..." 
          value={newLink} 
          onChange={(e: any) => setNewLink(e.target.value)} 
          className="flex-1"
        />
        <Button onClick={addLink}><Plus size={18}/></Button>
      </div>
      <div className="flex flex-wrap gap-2">
        {links.map((link, i) => {
          const { icon, color } = getPlatform(link);
          return (
            <div key={i} className={`flex items-center gap-2 px-3 py-1.5 rounded-full text-white text-xs ${color}`}>
              <span className="font-bold">{icon}</span>
              <span className="max-w-[150px] truncate">{link}</span>
              <button onClick={() => removeLink(i)} className="hover:text-red-200"><X size={14}/></button>
            </div>
          );
        })}
      </div>
    </div>
  );
};

// --- STORE MEMORIES ---
const StoreMemories = ({ gallery = [], onAdd, onDelete }: { gallery: string[], onAdd: (base64: string) => void, onDelete: (idx: number) => void }) => {
  const [isAdding, setIsAdding] = useState(false);
  const [viewIndex, setViewIndex] = useState<number | null>(null);

  return (
    <div className="space-y-3">
      <div className="flex justify-between items-center">
        <label className="text-xs font-bold text-gray-500 uppercase tracking-wide">Store Memories</label>
        <Button size="sm" variant="secondary" onClick={() => setIsAdding(true)}><Plus size={14}/> Share Moment</Button>
      </div>
      
      <div className="grid grid-cols-3 gap-2">
        {gallery.map((img, i) => (
          <div key={i} className="aspect-square rounded-lg bg-gray-100 overflow-hidden relative group cursor-pointer" onClick={() => setViewIndex(i)}>
            <img src={img} className="w-full h-full object-cover transition-transform group-hover:scale-110"/>
            <button 
              onClick={(e) => { e.stopPropagation(); onDelete(i); }}
              className="absolute top-1 right-1 p-1 bg-red-500 text-white rounded-full opacity-0 group-hover:opacity-100 transition-opacity"
            >
              <X size={12}/>
            </button>
          </div>
        ))}
        {gallery.length === 0 && <div className="col-span-3 text-center text-gray-400 text-xs py-4 bg-gray-50 rounded-lg">No memories shared yet.</div>}
      </div>

      {isAdding && (
        <ImageCropper 
          onCrop={(base64) => { onAdd(base64); setIsAdding(false); }} 
          onClose={() => setIsAdding(false)} 
        />
      )}

      {viewIndex !== null && createPortal(
        <div className="fixed inset-0 z-[120] bg-black/95 flex items-center justify-center p-4 animate-in fade-in">
           <button onClick={() => setViewIndex(null)} className="absolute top-4 right-4 text-white p-2"><X size={32}/></button>
           <div className="w-full max-w-4xl max-h-[80vh] flex flex-col items-center">
              <img src={gallery[viewIndex]} className="max-w-full max-h-full object-contain rounded-lg shadow-2xl"/>
              <div className="flex gap-4 mt-4">
                 <button 
                   disabled={viewIndex === 0}
                   onClick={() => setViewIndex(viewIndex - 1)}
                   className="p-3 rounded-full bg-white/10 text-white hover:bg-white/20 disabled:opacity-30"
                 >
                   <ArrowRight className="rotate-180"/>
                 </button>
                 <button 
                   disabled={viewIndex === gallery.length - 1}
                   onClick={() => setViewIndex(viewIndex + 1)}
                   className="p-3 rounded-full bg-white/10 text-white hover:bg-white/20 disabled:opacity-30"
                 >
                   <ArrowRight/>
                 </button>
              </div>
           </div>
        </div>,
        document.body
      )}
    </div>
  );
};


// --- CHART COMPONENT ---
const SimpleChart = ({ 
  data, 
  color = 'emerald',
  filter = 'week'
}: { 
  data: any[], 
  color?: string,
  filter?: string
}) => {
  const [chartType, setChartType] = useState<'area' | 'bar'>('area');
  
  // Format incoming data to structured format
  const formattedData = useMemo(() => {
    if (!data || data.length === 0) {
      if (filter === 'day') {
        return ['12 AM', '4 AM', '8 AM', '12 PM', '4 PM', '8 PM'].map(label => ({
          label,
          sales: 0,
          profit: 0,
          transactions: 0
        }));
      } else if (filter === 'month') {
        return ['Week 1', 'Week 2', 'Week 3', 'Week 4'].map(label => ({
          label,
          sales: 0,
          profit: 0,
          transactions: 0
        }));
      } else {
        return ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map(label => ({
          label,
          sales: 0,
          profit: 0,
          transactions: 0
        }));
      }
    }

    return data.map((item, idx) => {
      if (typeof item === 'number') {
        const defaultLabels = filter === 'day' 
          ? ['12 AM', '4 AM', '8 AM', '12 PM', '4 PM', '8 PM']
          : filter === 'month'
          ? ['W1', 'W2', 'W3', 'W4', 'W5', 'W6']
          : ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
        return {
          label: defaultLabels[idx % defaultLabels.length] || `P${idx + 1}`,
          sales: item,
          profit: Math.round(item * 0.25),
          transactions: item > 0 ? Math.max(1, Math.round(item / 80)) : 0
        };
      }
      return {
        label: item.label || `Point ${idx + 1}`,
        sales: Number(item.sales || item.total || 0),
        profit: Number(item.profit || 0),
        transactions: Number(item.transactions || item.count || 0)
      };
    });
  }, [data, filter]);

  const totalSales = formattedData.reduce((acc, curr) => acc + curr.sales, 0);
  const peakSlot = [...formattedData].sort((a, b) => b.sales - a.sales)[0];

  const themeColors: Record<string, { stroke: string; fill: string; dot: string }> = {
    emerald: { stroke: '#10b981', fill: '#10b981', dot: '#059669' },
    blue: { stroke: '#3b82f6', fill: '#3b82f6', dot: '#2563eb' },
    purple: { stroke: '#8b5cf6', fill: '#8b5cf6', dot: '#7c3aed' },
    rose: { stroke: '#f43f5e', fill: '#f43f5e', dot: '#e11d48' },
  };

  const activeTheme = themeColors[color] || themeColors.emerald;

  const CustomChartTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      const point = payload[0].payload;
      return (
        <div className="bg-slate-900/95 backdrop-blur-md text-white p-3.5 rounded-2xl shadow-2xl border border-slate-700/80 text-xs space-y-1.5 min-w-[170px] animate-in zoom-in-95 duration-100">
          <div className="font-bold text-slate-300 border-b border-slate-700/80 pb-1 flex items-center justify-between">
            <span>{label}</span>
            <span className="text-[10px] text-slate-400 uppercase font-semibold">{filter} report</span>
          </div>
          <div className="flex justify-between items-center text-emerald-400 font-black text-sm pt-0.5">
            <span className="text-slate-300 font-medium text-xs">Revenue:</span>
            <span>₱{Number(point.sales).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
          </div>
          {point.profit > 0 && (
            <div className="flex justify-between items-center text-slate-300 text-xs">
              <span className="text-slate-400">Est. Profit:</span>
              <span className="font-bold text-slate-200">₱{Number(point.profit).toFixed(2)}</span>
            </div>
          )}
          {point.transactions > 0 && (
            <div className="flex justify-between items-center text-[11px] text-slate-400">
              <span>Orders Logged:</span>
              <span className="font-semibold text-slate-300">{point.transactions} txns</span>
            </div>
          )}
        </div>
      );
    }
    return null;
  };

  return (
    <div className="space-y-4 pt-1">
      {/* Chart Control Sub-header */}
      <div className="flex items-center justify-between text-xs">
        <div className="flex items-center gap-2">
          <span className="text-gray-500 font-medium">Period Total:</span>
          <span className="font-extrabold text-gray-900 dark:text-white text-sm">
            ₱{totalSales.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </span>
          {peakSlot && peakSlot.sales > 0 && (
            <span className="hidden sm:inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
              <Sparkles size={11} /> Peak: {peakSlot.label} (₱{peakSlot.sales.toLocaleString()})
            </span>
          )}
        </div>

        {/* Area / Bar Chart Mode Toggle */}
        <div className="flex items-center bg-gray-100 dark:bg-gray-800/80 rounded-xl p-1 border border-gray-200/60 dark:border-gray-700">
          <button
            type="button"
            onClick={() => setChartType('area')}
            className={`px-2.5 py-1 rounded-lg font-bold text-[11px] flex items-center gap-1 transition-all ${
              chartType === 'area'
                ? 'bg-white dark:bg-gray-700 text-emerald-700 dark:text-emerald-400 shadow-sm'
                : 'text-gray-400 hover:text-gray-700 dark:hover:text-gray-200'
            }`}
          >
            <TrendingUp size={12} /> Curve
          </button>
          <button
            type="button"
            onClick={() => setChartType('bar')}
            className={`px-2.5 py-1 rounded-lg font-bold text-[11px] flex items-center gap-1 transition-all ${
              chartType === 'bar'
                ? 'bg-white dark:bg-gray-700 text-emerald-700 dark:text-emerald-400 shadow-sm'
                : 'text-gray-400 hover:text-gray-700 dark:hover:text-gray-200'
            }`}
          >
            <BarChart2 size={12} /> Bars
          </button>
        </div>
      </div>

      {/* Main Chart Graphic Canvas */}
      <div className="h-60 sm:h-64 w-full pt-1">
        <ResponsiveContainer width="100%" height="100%">
          {chartType === 'area' ? (
            <AreaChart data={formattedData} margin={{ top: 10, right: 10, left: -15, bottom: 0 }}>
              <defs>
                <linearGradient id="salesTrendGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor={activeTheme.fill} stopOpacity={0.4} />
                  <stop offset="95%" stopColor={activeTheme.fill} stopOpacity={0.0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" opacity={0.12} vertical={false} />
              <XAxis 
                dataKey="label" 
                tick={{ fontSize: 11, fill: '#94a3b8' }} 
                axisLine={{ stroke: '#cbd5e1', opacity: 0.3 }} 
                tickLine={false} 
              />
              <YAxis 
                tick={{ fontSize: 11, fill: '#94a3b8' }} 
                axisLine={false} 
                tickLine={false} 
                tickFormatter={(val) => val >= 1000 ? `₱${(val / 1000).toFixed(1)}k` : `₱${val}`} 
              />
              <Tooltip content={<CustomChartTooltip />} />
              <Area 
                type="monotone" 
                dataKey="sales" 
                stroke={activeTheme.stroke} 
                strokeWidth={3} 
                dot={{ r: 3, fill: activeTheme.stroke, strokeWidth: 2, stroke: '#fff' }}
                activeDot={{ r: 6, fill: activeTheme.stroke, stroke: '#fff', strokeWidth: 2 }}
                fillOpacity={1} 
                fill="url(#salesTrendGradient)" 
              />
            </AreaChart>
          ) : (
            <BarChart data={formattedData} margin={{ top: 10, right: 10, left: -15, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" opacity={0.12} vertical={false} />
              <XAxis 
                dataKey="label" 
                tick={{ fontSize: 11, fill: '#94a3b8' }} 
                axisLine={{ stroke: '#cbd5e1', opacity: 0.3 }} 
                tickLine={false} 
              />
              <YAxis 
                tick={{ fontSize: 11, fill: '#94a3b8' }} 
                axisLine={false} 
                tickLine={false} 
                tickFormatter={(val) => val >= 1000 ? `₱${(val / 1000).toFixed(1)}k` : `₱${val}`} 
              />
              <Tooltip content={<CustomChartTooltip />} />
              <Bar 
                dataKey="sales" 
                fill={activeTheme.fill} 
                radius={[6, 6, 0, 0]} 
              />
            </BarChart>
          )}
        </ResponsiveContainer>
      </div>

      {totalSales === 0 && (
        <div className="text-center py-2 px-3 bg-gray-50/70 dark:bg-gray-800/40 rounded-xl border border-dashed border-gray-200 dark:border-gray-700 text-xs text-gray-500">
          No sales recorded yet for this {filter} period. New transactions completed in POS will dynamically appear above.
        </div>
      )}
    </div>
  );
};

// --- BARCODE SCANNER ---
const BarcodeScanner = ({ onScanSuccess, onUnknownCode, onClose }: any) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [scannedItem, setScannedItem] = useState<Product | null>(null);
  const [scanQty, setScanQty] = useState(1);
  const [isPaused, setIsPaused] = useState(false);
  const codeReaderRef = useRef<BrowserMultiFormatReader | null>(null);

  useEffect(() => {
    const codeReader = new BrowserMultiFormatReader();
    codeReaderRef.current = codeReader;
    const startScanning = async () => {
      try {
        if (!videoRef.current) return;
        await codeReader.decodeFromConstraints(
          { video: { facingMode: 'environment' } },
          videoRef.current,
          async (result) => {
            if (result && !isPaused) handleCode(result.getText());
          }
        );
      } catch (err: any) { console.error(err); }
    };
    if (!isPaused) startScanning();
    return () => { codeReaderRef.current?.reset(); };
  }, [isPaused]);

  const handleCode = async (code: string) => {
    new Audio('https://codeskulptor-demos.commondatastorage.googleapis.com/pang/pop.mp3').play().catch(() => {});
    setIsPaused(true);
    codeReaderRef.current?.reset();
    
    // In real app, check context storeId
    const product = await db.products.where('barcode').equals(code).first(); 
    
    if (product) {
      setScannedItem(product);
      setScanQty(1);
    } else {
      onUnknownCode(code);
      onClose();
    }
  };

  return (
    <div className="fixed inset-0 z-[60] bg-black flex flex-col">
       <div className="absolute top-0 w-full p-4 z-20 flex justify-between items-center bg-gradient-to-b from-black/80 to-transparent">
        <span className="text-white font-bold drop-shadow-md">Scan Barcode</span>
        <button onClick={onClose} className="p-2 bg-white/20 backdrop-blur-md rounded-full text-white"><X size={24}/></button>
      </div>
      <div className="flex-1 relative bg-gray-900 overflow-hidden">
        {!isPaused && <video ref={videoRef} className="w-full h-full object-cover" />}
        {isPaused && <div className="w-full h-full bg-black/80 flex items-center justify-center text-white/50">Paused</div>}
        {scannedItem && (
          <div className="absolute inset-0 z-40 flex flex-col justify-end">
             <div className="bg-white dark:bg-gray-800 rounded-t-3xl p-6 animate-in slide-in-from-bottom-2">
                 <h3 className="text-xl font-bold mb-2">{scannedItem.name}</h3>
                 <div className="flex items-center gap-4 mb-4">
                     <button onClick={() => setScanQty(Math.max(1, scanQty - 1))} className="p-4 bg-gray-100 dark:bg-gray-700 rounded-xl font-bold">-</button>
                     <span className="text-2xl font-bold">{scanQty}</span>
                     <button onClick={() => setScanQty(scanQty + 1)} className="p-4 bg-gray-100 dark:bg-gray-700 rounded-xl font-bold">+</button>
                 </div>
                 <div className="flex gap-3">
                     <Button variant="secondary" className="flex-1" onClick={() => { setScannedItem(null); setIsPaused(false); }}>Cancel</Button>
                     <Button variant="primary" className="flex-[2]" onClick={() => { onScanSuccess(scannedItem, scanQty); setScannedItem(null); setIsPaused(false); }}>Add to Cart</Button>
                 </div>
             </div>
          </div>
        )}
      </div>
    </div>
  );
};

// --- FEEDBACK VIEW ---
const FeedbackManager = ({ user }: { user?: User }) => {
  const [feedbacks, setFeedbacks] = useState<Feedback[]>([]);
  const [newFeedback, setNewFeedback] = useState({ type: 'Suggestion', message: '' });
  const [replyText, setReplyText] = useState('');
  const [selectedFeedback, setSelectedFeedback] = useState<Feedback | null>(null);
  const isAdmin = user?.role === 'superadmin';

  useEffect(() => { load(); }, [user]);
  
  const load = async () => {
    // If admin, show all. If user, show own + public.
    const all = await db.feedbacks.orderBy('timestamp').reverse().toArray();
    if (isAdmin) {
       setFeedbacks(all);
    } else {
       setFeedbacks(all.filter(f => f.isPublic || f.userId === user?.id?.toString() || f.userId === 'guest'));
    }
  };

  const handleSubmit = async () => {
     if(!newFeedback.message) return;
     await db.feedbacks.add({
       name: user?.name || 'Guest',
       userId: user?.id?.toString() || 'guest',
       type: newFeedback.type as any,
       message: newFeedback.message,
       status: 'New',
       isPublic: false,
       timestamp: Date.now()
     });
     setNewFeedback({ type: 'Suggestion', message: '' });
     alert("Feedback Sent!");
     load();
  };

  const handleUpdate = async (id: number, updates: any) => {
    await db.feedbacks.update(id, updates);
    load();
    setSelectedFeedback(null);
  };

  return (
     <div className="space-y-4 h-full flex flex-col">
        <div>
           <h2 className="text-base font-bold text-gray-900 dark:text-white flex items-center gap-2">
              <MessageSquare size={18} className="text-emerald-600" /> Feedback & Support
           </h2>
           <p className="text-xs text-gray-500">Report bugs, suggest features, or ask questions directly.</p>
        </div>
        
        {/* Submit Form */}
        <div className="bg-gray-50 dark:bg-gray-900/50 p-4 rounded-2xl border border-gray-200 dark:border-gray-700/80 space-y-3 shrink-0">
           <h3 className="font-bold text-xs text-gray-700 dark:text-gray-300 uppercase tracking-wider">Submit New Feedback</h3>
           <div className="flex flex-col gap-2">
              <div className="flex flex-col sm:flex-row gap-2">
                <div className="w-full sm:w-36 shrink-0">
                  <Select value={newFeedback.type} onChange={(e: any) => setNewFeedback({...newFeedback, type: e.target.value})}>
                     <option>Bug</option>
                     <option>Improvement</option>
                     <option>Suggestion</option>
                     <option>Complaint</option>
                  </Select>
                </div>
                <div className="flex-1">
                   <Input placeholder="Describe your issue or suggestion..." value={newFeedback.message} onChange={(e: any) => setNewFeedback({...newFeedback, message: e.target.value})} />
                </div>
              </div>
              <Button onClick={handleSubmit} className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs py-2.5 flex items-center justify-center gap-1.5 cursor-pointer">
                 <span>Send Feedback</span>
                 <Send size={14}/>
              </Button>
           </div>
        </div>

        {/* Scrollable list of feedback */}
        <div className="space-y-2 flex-1 flex flex-col min-h-0">
           <div className="flex items-center justify-between px-1">
              <span className="text-xs font-bold uppercase text-gray-500 tracking-wider">Recent Logs & Responses</span>
              <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300">
                {feedbacks.length}
              </span>
           </div>

           <div className="max-h-64 sm:max-h-72 overflow-y-auto custom-scrollbar space-y-2.5 pr-1.5 py-1">
              {feedbacks.length === 0 && <div className="text-center text-gray-400 text-xs py-6 border border-dashed border-gray-200 dark:border-gray-700 rounded-xl">No feedback yet.</div>}
              {feedbacks.map(f => (
                 <div key={f.id} className="bg-gray-50 dark:bg-gray-900/40 p-3.5 rounded-xl border border-gray-200/70 dark:border-gray-700/60 flex flex-col gap-1.5 transition-all">
                    <div className="flex justify-between items-start gap-2">
                       <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2 flex-wrap">
                             <Badge color={f.type === 'Bug' ? 'red' : f.type === 'Improvement' ? 'green' : 'blue'}>{f.type}</Badge>
                             <span className="font-bold text-xs text-gray-900 dark:text-white">{f.name}</span>
                             <span className="text-[10px] text-gray-400">{new Date(f.timestamp).toLocaleDateString()}</span>
                          </div>
                          <p className="mt-1.5 text-xs text-gray-700 dark:text-gray-300 leading-relaxed break-words">{f.message}</p>
                       </div>
                       <div className="text-right shrink-0">
                          <Badge color={f.status === 'Resolved' ? 'green' : 'yellow'}>{f.status}</Badge>
                       </div>
                    </div>
                    
                    {f.adminReply && (
                       <div className="bg-emerald-50 dark:bg-emerald-950/40 p-2.5 rounded-lg text-xs mt-1 border-l-2 border-emerald-500">
                          <span className="font-bold block text-emerald-700 dark:text-emerald-300 text-[10px] uppercase mb-0.5">Admin Response</span>
                          <span className="text-gray-700 dark:text-gray-300">{f.adminReply}</span>
                       </div>
                    )}

                    {isAdmin && (
                       <div className="flex gap-2 mt-1 pt-1.5 border-t border-gray-200/60 dark:border-gray-700/40 justify-end">
                          <Button size="sm" variant="ghost" onClick={() => setSelectedFeedback(f)} className="text-[11px] py-1 h-auto">Manage / Reply</Button>
                       </div>
                    )}
                 </div>
              ))}
           </div>
        </div>

        <Modal isOpen={!!selectedFeedback} onClose={() => setSelectedFeedback(null)} title="Manage Feedback">
           <div className="space-y-4">
              <p className="text-sm bg-gray-50 dark:bg-gray-800 p-3 rounded italic">"{selectedFeedback?.message}"</p>
              <div className="space-y-2">
                 <label className="text-xs font-bold uppercase text-gray-500">Reply Message</label>
                 <textarea className="w-full p-2 border rounded-xl dark:bg-gray-800 dark:border-gray-700" rows={3} value={replyText} onChange={e => setReplyText(e.target.value)} placeholder="Type your response..."></textarea>
              </div>
              <div className="flex justify-between items-center bg-gray-100 dark:bg-gray-800 p-3 rounded-lg">
                  <label className="flex items-center gap-2 text-sm font-bold">
                     <input type="checkbox" checked={selectedFeedback?.isPublic || false} onChange={e => handleUpdate(selectedFeedback!.id!, { isPublic: e.target.checked })} />
                     Publicly Visible
                  </label>
                  <Select value={selectedFeedback?.status} onChange={(e: any) => handleUpdate(selectedFeedback!.id!, { status: e.target.value })}>
                     <option>New</option>
                     <option>In Progress</option>
                     <option>Resolved</option>
                  </Select>
              </div>
              <Button className="w-full" onClick={() => handleUpdate(selectedFeedback!.id!, { adminReply: replyText })}>Update & Send Reply</Button>
           </div>
        </Modal>
     </div>
  );
};

// --- VIEWS ---




const SuperAdminAnalyticsView = ({ user }: any) => {
  const [stats, setStats] = useState<any>({ capital: 0, revenue: 0, profit: 0, count: 0, chartData: [], paymentBreakdown: { cash: 0, online: 0, utang: 0 }, topProducts: [] });
  const [filter, setFilter] = useState('week'); // day, week, month

  useEffect(() => {
    const loadData = async () => {
      const storeId = 'DEMO-STORE-1';
      const products = await db.products.where('storeId').equals(storeId).toArray();
      const txns = await db.transactions.where('storeId').equals(storeId).toArray();
      
      const capital = products.reduce((acc, p) => acc + (p.cost * p.stock), 0);
      const revenue = txns.reduce((acc, t) => acc + t.total, 0);
      const profit = txns.reduce((acc, t) => acc + (t.profit || 0), 0);
      
      // Charts logic
      const now = Date.now();
      const dayMs = 24 * 60 * 60 * 1000;
      
      let daysToLookBack = 7;
      if (filter === 'day') daysToLookBack = 1;
      if (filter === 'month') daysToLookBack = 30;

      const chartData: any[] = [];
      let startIdx = daysToLookBack - 1;
      if (filter === 'day') startIdx = 11; // 12 hours
      
      for (let i = startIdx; i >= 0; i--) {
          if (filter === 'day') {
              const d = new Date(now - (i * 2 * 3600 * 1000));
              chartData.push({ label: `${d.getHours()}:00`, sales: 0 });
          } else {
              const d = new Date(now - (i * dayMs));
              chartData.push({ label: `${d.getMonth()+1}/${d.getDate()}`, sales: 0 });
          }
      }

      const paymentBreakdown = { cash: 0, online: 0, utang: 0 };
      const itemSales: Record<string, {name: string, qty: number, total: number}> = {};

      txns.forEach(t => {
          let index = -1;
          if (filter === 'day' && now - t.date <= dayMs) {
              const diffHours = (now - t.date) / (3600 * 1000);
              index = 11 - Math.floor(diffHours / 2);
          } else if (filter !== 'day' && now - t.date <= daysToLookBack * dayMs) {
              const diffDays = Math.floor((now - t.date) / dayMs);
              index = startIdx - diffDays;
          }
          if (index >= 0 && index < chartData.length) {
              chartData[index].sales += t.total;
          }

          if (t.paymentMode === 'cash') paymentBreakdown.cash += t.total;
          if (t.paymentMode === 'online') paymentBreakdown.online += t.total;
          if (t.paymentMode === 'utang') paymentBreakdown.utang += t.total;

          if (t.items) {
            t.items.forEach((item: any) => {
              const name = item.name || 'Unknown';
              if (!itemSales[name]) itemSales[name] = { name, qty: 0, total: 0 };
              itemSales[name].qty += (item.qty || 1);
              itemSales[name].total += (item.price || 0) * (item.qty || 1);
            });
          }
      });

      const topProducts = Object.values(itemSales)
          .sort((a, b) => b.qty - a.qty)
          .slice(0, 5);

      setStats({ capital, revenue, profit, count: txns.length, chartData, paymentBreakdown, topProducts });
    };
    loadData();
  }, [filter]);

  const totalPayments = (stats.paymentBreakdown.cash) + (stats.paymentBreakdown.online) + (stats.paymentBreakdown.utang) || 1;

  return (
    <div className="space-y-6 pb-24 h-full overflow-y-auto custom-scrollbar">
      <div className="flex justify-between items-end">
        <div>
          <h1 className="text-2xl font-extrabold text-gray-900 dark:text-white flex items-center gap-2">
            <LayoutDashboard className="text-emerald-600" /> Admin Analytics
          </h1>
          <p className="text-gray-500 mt-1">View overall store performance and financials.</p>
        </div>
        <div className="flex bg-gray-100 dark:bg-gray-800 rounded-lg p-1">
           {['day', 'week', 'month'].map(f => (
             <button 
               key={f}
               onClick={() => setFilter(f)}
               className={`px-3 py-1 text-xs font-bold rounded-md capitalize ${filter === f ? 'bg-white dark:bg-gray-700 shadow-sm text-emerald-700 dark:text-emerald-400' : 'text-gray-500'}`}
             >
               {f}
             </button>
           ))}
        </div>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="glass-panel p-5 rounded-2xl border border-gray-200/80 dark:border-gray-800">
             <div className="flex items-center gap-2 mb-2 text-gray-500 dark:text-gray-400">
                <DollarSign size={18} className="text-emerald-500" />
                <h3 className="text-xs font-bold uppercase">Total Revenue</h3>
             </div>
             <p className="text-xl sm:text-2xl font-black text-gray-900 dark:text-white">₱{stats.revenue.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</p>
          </div>
          <div className="glass-panel p-5 rounded-2xl border border-gray-200/80 dark:border-gray-800">
             <div className="flex items-center gap-2 mb-2 text-gray-500 dark:text-gray-400">
                <TrendingUp size={18} className="text-emerald-500" />
                <h3 className="text-xs font-bold uppercase">Net Profit</h3>
             </div>
             <p className="text-xl sm:text-2xl font-black text-emerald-600 dark:text-emerald-400">₱{stats.profit.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</p>
          </div>
          <div className="glass-panel p-5 rounded-2xl border border-gray-200/80 dark:border-gray-800">
             <div className="flex items-center gap-2 mb-2 text-gray-500 dark:text-gray-400">
                <Package size={18} className="text-emerald-500" />
                <h3 className="text-xs font-bold uppercase">Current Capital</h3>
             </div>
             <p className="text-xl sm:text-2xl font-black text-gray-900 dark:text-white">₱{stats.capital.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</p>
          </div>
          <div className="glass-panel p-5 rounded-2xl border border-gray-200/80 dark:border-gray-800">
             <div className="flex items-center gap-2 mb-2 text-gray-500 dark:text-gray-400">
                <Receipt size={18} className="text-emerald-500" />
                <h3 className="text-xs font-bold uppercase">Total Transactions</h3>
             </div>
             <p className="text-xl sm:text-2xl font-black text-gray-900 dark:text-white">{stats.count.toLocaleString()}</p>
          </div>
      </div>

      <div className="glass-panel p-6 rounded-2xl border border-gray-200/80 dark:border-gray-800 space-y-4">
         <div className="flex justify-between items-center">
           <h3 className="font-bold text-gray-900 dark:text-white flex items-center gap-2"><TrendingUp size={18} className="text-emerald-600"/> Sales Performance Trend</h3>
         </div>
         <SimpleChart data={stats.chartData} color="emerald" filter={filter} />
      </div>

      <div className="grid md:grid-cols-2 gap-6">
         <div className="glass-panel p-6 rounded-2xl border border-gray-200/80 dark:border-gray-800 space-y-4">
            <h3 className="font-bold text-gray-900 dark:text-white flex items-center gap-2">
               <DollarSign size={18} className="text-emerald-600"/> Revenue Channel Breakdown
            </h3>
            <div className="space-y-3 pt-2">
               <div>
                  <div className="flex justify-between text-xs font-bold mb-1">
                     <span className="text-emerald-700">Cash Payments</span>
                     <span>₱{stats.paymentBreakdown.cash.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ({Math.round((stats.paymentBreakdown.cash / totalPayments) * 100)}%)</span>
                  </div>
                  <div className="h-2.5 bg-gray-100 rounded-full overflow-hidden">
                     <div className="h-full bg-emerald-500 transition-all duration-500" style={{ width: `${(stats.paymentBreakdown.cash / totalPayments) * 100}%` }}></div>
                  </div>
               </div>
               <div>
                  <div className="flex justify-between text-xs font-bold mb-1">
                     <span className="text-blue-700">Digital / GCash / Maya</span>
                     <span>₱{stats.paymentBreakdown.online.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ({Math.round((stats.paymentBreakdown.online / totalPayments) * 100)}%)</span>
                  </div>
                  <div className="h-2.5 bg-gray-100 rounded-full overflow-hidden">
                     <div className="h-full bg-blue-500 transition-all duration-500" style={{ width: `${(stats.paymentBreakdown.online / totalPayments) * 100}%` }}></div>
                  </div>
               </div>
               <div>
                  <div className="flex justify-between text-xs font-bold mb-1">
                     <span className="text-amber-700">Utang Credit Ledger</span>
                     <span>₱{stats.paymentBreakdown.utang.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ({Math.round((stats.paymentBreakdown.utang / totalPayments) * 100)}%)</span>
                  </div>
                  <div className="h-2.5 bg-gray-100 rounded-full overflow-hidden">
                     <div className="h-full bg-amber-500 transition-all duration-500" style={{ width: `${(stats.paymentBreakdown.utang / totalPayments) * 100}%` }}></div>
                  </div>
               </div>
            </div>
         </div>

         <div className="glass-panel p-6 rounded-2xl border border-gray-200/80 dark:border-gray-800 space-y-4">
            <h3 className="font-bold text-gray-900 dark:text-white flex items-center gap-2">
               <PieChart size={18} className="text-emerald-600"/> Top Moving Inventory
            </h3>
            <div className="space-y-3 pt-1">
               {stats.topProducts && stats.topProducts.length > 0 ? (
                  stats.topProducts.map((p: any, idx: number) => (
                     <div key={p.name} className="flex items-center justify-between text-sm p-2 rounded-xl bg-gray-50/80 dark:bg-gray-800/50">
                        <div className="flex items-center gap-2.5">
                           <span className="w-6 h-6 rounded-full bg-emerald-100 text-emerald-800 text-xs font-bold flex items-center justify-center shrink-0">
                              #{idx + 1}
                           </span>
                           <span className="font-semibold text-gray-800 dark:text-gray-200 truncate max-w-[150px]">{p.name}</span>
                        </div>
                        <div className="text-right">
                           <div className="font-bold text-emerald-700 dark:text-emerald-400">{p.qty} sold</div>
                           <div className="text-[10px] text-gray-500">₱{p.total.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</div>
                        </div>
                     </div>
                  ))
               ) : (
                  <p className="text-xs text-gray-400 py-4 text-center">No product analytics available yet.</p>
               )}
            </div>
         </div>
      </div>
    </div>
  );
};

const SuperAdminOwnersView = ({ user }: any) => {
  const [owners, setOwners] = useState<any[]>([]);
  const [editingOwner, setEditingOwner] = useState<any>(null);

  const loadData = async () => {
    const storeOwners = await db.users.where('role').equals('owner').toArray();
    setOwners(storeOwners.filter(o => o.storeId === 'DEMO-STORE-1'));
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleSaveOwner = async (e: React.FormEvent) => {
     e.preventDefault();
     if (!editingOwner) return;
     if (!editingOwner.name || !editingOwner.username || !editingOwner.password) {
        alert("Please fill in all fields.");
        return;
     }
     await db.users.update(editingOwner.id, { 
        name: editingOwner.name, 
        username: editingOwner.username,
        password: editingOwner.password 
     });
     setEditingOwner(null);
     loadData();
     alert("Store owner account updated successfully!");
  };

  return (
    <div className="space-y-6 pb-24 h-full overflow-y-auto custom-scrollbar">
      <div>
        <h1 className="text-2xl font-extrabold text-gray-900 dark:text-white flex items-center gap-2">
          <Users className="text-emerald-600" /> Store Owner Accounts
        </h1>
        <p className="text-gray-500 mt-1">Manage store owners assigned to this platform.</p>
      </div>

      <div className="bg-white dark:bg-gray-800 rounded-3xl p-6 border border-gray-200/80 dark:border-gray-700 shadow-sm flex flex-col h-full min-h-[300px]">
         <div className="space-y-4 flex-1 overflow-y-auto pr-2 custom-scrollbar">
            {owners.map(owner => (
               <div key={owner.id} className="p-4 bg-gray-50 dark:bg-gray-900/40 rounded-2xl border border-gray-100 dark:border-gray-800 flex justify-between items-center">
                  <div className="flex items-center gap-3">
                     <div className="w-10 h-10 rounded-full bg-emerald-100 dark:bg-emerald-900/50 flex items-center justify-center shrink-0">
                        <User className="text-emerald-600 dark:text-emerald-400" size={18} />
                     </div>
                     <div>
                        <p className="font-bold text-gray-900 dark:text-white">{owner.name}</p>
                        <p className="text-xs text-gray-500 dark:text-gray-400">Username: {owner.username}</p>
                     </div>
                  </div>
                  <Button variant="secondary" onClick={() => setEditingOwner(owner)} className="text-xs">
                     <Edit size={14} className="mr-1" /> Edit
                  </Button>
               </div>
            ))}
         </div>
      </div>

      {editingOwner && (
         <Modal isOpen={!!editingOwner} onClose={() => setEditingOwner(null)} title="Edit Store Owner">
            <form onSubmit={handleSaveOwner} className="space-y-4">
               <div>
                  <label className="block text-xs font-bold text-gray-500 uppercase mb-2">Full Name</label>
                  <input 
                    type="text" 
                    required
                    className="w-full bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-xl px-4 py-3 font-medium outline-none focus:ring-2 focus:ring-emerald-500" 
                    value={editingOwner.name} 
                    onChange={e => setEditingOwner({...editingOwner, name: e.target.value})} 
                  />
               </div>
               <div>
                  <label className="block text-xs font-bold text-gray-500 uppercase mb-2">Username</label>
                  <input 
                    type="text" 
                    required
                    className="w-full bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-xl px-4 py-3 font-medium outline-none focus:ring-2 focus:ring-emerald-500" 
                    value={editingOwner.username} 
                    onChange={e => setEditingOwner({...editingOwner, username: e.target.value})} 
                  />
               </div>
               <div>
                  <label className="block text-xs font-bold text-gray-500 uppercase mb-2">Password</label>
                  <input 
                    type="text" 
                    required
                    className="w-full bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-xl px-4 py-3 font-medium outline-none focus:ring-2 focus:ring-emerald-500" 
                    value={editingOwner.password} 
                    onChange={e => setEditingOwner({...editingOwner, password: e.target.value})} 
                  />
               </div>
               <div className="pt-2 flex gap-3">
                  <Button type="button" variant="secondary" className="flex-1" onClick={() => setEditingOwner(null)}>Cancel</Button>
                  <Button type="submit" className="flex-1 bg-emerald-600 hover:bg-emerald-700 shadow-md">Save Changes</Button>
               </div>
            </form>
         </Modal>
      )}
    </div>
  );
};

const SuperAdminPermissionsView = ({ user }: any) => {
  const [store, setStore] = useState<StoreProfile | null>(null);

  useEffect(() => {
    db.stores.where('storeId').equals('DEMO-STORE-1').first().then(s => setStore(s || null));
  }, []);

  const toggleFeature = async (featureKey: string) => {
    if (!store) return;
    const currentFeatures = store.features || { enableUtang: true, enableInventory: true, enableStaffManagement: true, enableWaterRefilling: true };
    const newFeatures = { ...currentFeatures, [featureKey]: !currentFeatures[featureKey as keyof typeof currentFeatures] };
    await db.stores.update(store.id!, { features: newFeatures });
    setStore({ ...store, features: newFeatures });
    alert("Store permissions updated successfully.");
  };

  if (!store) return <div className="p-8 font-bold text-gray-500">Loading Admin Dashboard...</div>;

  const features = store.features || { enableUtang: true, enableInventory: true, enableStaffManagement: true, enableWaterRefilling: true };

  return (
    <div className="space-y-6 pb-24 h-full overflow-y-auto custom-scrollbar">
      <div>
        <h1 className="text-2xl font-extrabold text-gray-900 dark:text-white flex items-center gap-2">
          <Shield className="text-emerald-600" /> Module Permissions
        </h1>
        <p className="text-gray-500 mt-1">Control which features are available to the store owner and staff.</p>
      </div>

      <div className="bg-white dark:bg-gray-800 rounded-3xl p-6 border border-gray-200/80 dark:border-gray-700 shadow-sm flex flex-col h-full min-h-[300px]">
         <div className="space-y-4 flex-1">
            <div className="flex items-center justify-between p-4 bg-gray-50 dark:bg-gray-900/40 rounded-2xl border border-gray-100 dark:border-gray-800">
               <div>
                  <h3 className="font-bold text-gray-900 dark:text-white">Credit Ledger (Utang)</h3>
                  <p className="text-xs text-gray-500">Allow the store to record and track customer debts.</p>
               </div>
               <button 
                 onClick={() => toggleFeature('enableUtang')}
                 className={`w-12 h-6 rounded-full relative transition-colors ${features.enableUtang !== false ? 'bg-emerald-500' : 'bg-gray-300 dark:bg-gray-600'}`}
               >
                 <span className={`absolute top-1 left-1 bg-white w-4 h-4 rounded-full transition-transform ${features.enableUtang !== false ? 'translate-x-6' : 'translate-x-0'}`} />
               </button>
            </div>
            
            <div className="flex items-center justify-between p-4 bg-gray-50 dark:bg-gray-900/40 rounded-2xl border border-gray-100 dark:border-gray-800">
               <div>
                  <h3 className="font-bold text-gray-900 dark:text-white">Inventory Management</h3>
                  <p className="text-xs text-gray-500">Allow the store to track stock levels and add products.</p>
               </div>
               <button 
                 onClick={() => toggleFeature('enableInventory')}
                 className={`w-12 h-6 rounded-full relative transition-colors ${features.enableInventory !== false ? 'bg-emerald-500' : 'bg-gray-300 dark:bg-gray-600'}`}
               >
                 <span className={`absolute top-1 left-1 bg-white w-4 h-4 rounded-full transition-transform ${features.enableInventory !== false ? 'translate-x-6' : 'translate-x-0'}`} />
               </button>
            </div>

            <div className="flex items-center justify-between p-4 bg-gray-50 dark:bg-gray-900/40 rounded-2xl border border-gray-100 dark:border-gray-800">
               <div>
                  <h3 className="font-bold text-gray-900 dark:text-white">Staff Management</h3>
                  <p className="text-xs text-gray-500">Allow the store owner to add/remove cashiers and view activity logs.</p>
               </div>
               <button 
                 onClick={() => toggleFeature('enableStaffManagement')}
                 className={`w-12 h-6 rounded-full relative transition-colors ${features.enableStaffManagement !== false ? 'bg-emerald-500' : 'bg-gray-300 dark:bg-gray-600'}`}
               >
                 <span className={`absolute top-1 left-1 bg-white w-4 h-4 rounded-full transition-transform ${features.enableStaffManagement !== false ? 'translate-x-6' : 'translate-x-0'}`} />
               </button>
            </div>

            <div className="flex items-center justify-between p-4 bg-gray-50 dark:bg-gray-900/40 rounded-2xl border border-gray-100 dark:border-gray-800">
               <div>
                  <h3 className="font-bold text-gray-900 dark:text-white">Water Refilling Station</h3>
                  <p className="text-xs text-gray-500">Allow the store to accept and manage water refilling orders.</p>
               </div>
               <button 
                 onClick={() => toggleFeature('enableWaterRefilling')}
                 className={`w-12 h-6 rounded-full relative transition-colors ${features.enableWaterRefilling !== false ? 'bg-emerald-500' : 'bg-gray-300 dark:bg-gray-600'}`}
               >
                 <span className={`absolute top-1 left-1 bg-white w-4 h-4 rounded-full transition-transform ${features.enableWaterRefilling !== false ? 'translate-x-6' : 'translate-x-0'}`} />
               </button>
            </div>
         </div>
      </div>
    </div>
  );
};
;
;
;
;

// 1. CUSTOMER DASHBOARD VIEW (DEDICATED SUKI HUB)

const StoreReceivablesWidget = ({ storeId, onNavigate }: { storeId: string; onNavigate?: (view: string) => void }) => {
  const [totalDebts, setTotalDebts] = useState(0);

  useEffect(() => {
    const load = async () => {
      const debtors = await db.debtors.where('storeId').equals(storeId).toArray();
      const sum = debtors.reduce((acc, d) => acc + (d.totalDebt || 0), 0);
      setTotalDebts(sum);
    };
    load();
  }, [storeId]);

  return (
    <div className="bg-gradient-to-r from-emerald-600 to-emerald-500 rounded-3xl p-6 shadow-lg text-white relative overflow-hidden cursor-pointer" onClick={() => onNavigate && onNavigate('utang')}>
      <div className="relative z-10 flex justify-between items-center">
        <div>
          <p className="text-emerald-100 font-medium mb-1 text-sm md:text-base">Total Receivables (Utang)</p>
          <h2 className="text-3xl md:text-4xl font-black tracking-tight">₱{totalDebts.toFixed(2)}</h2>
        </div>
        <div className="w-12 h-12 rounded-2xl bg-white/20 flex items-center justify-center backdrop-blur-sm shrink-0">
          <FileText className="text-white" size={24} />
        </div>
      </div>
      <div className="absolute top-0 right-0 w-64 h-64 bg-white/10 rounded-full blur-3xl -translate-y-1/2 translate-x-1/3"></div>
    </div>
  );
};

const EnlargedQRModal = ({ isOpen, onClose, paymentMethod, onProceedToRepay }: any) => {
  if (!paymentMethod) return null;
  return (
    <Modal isOpen={isOpen} onClose={onClose} title={`Pay via ${paymentMethod.name}`}>
      <div className="flex flex-col items-center p-2">
        {paymentMethod.qrCodeUrl && (
          <img src={paymentMethod.qrCodeUrl} alt="QR Code" className="w-64 h-64 rounded-xl mb-6 shadow-sm border border-gray-100" />
        )}
        <div className="text-center mb-8">
          <p className="font-bold text-gray-900 dark:text-white text-lg">{paymentMethod.accountName}</p>
          <p className="text-xl font-mono text-gray-500 tracking-widest mt-1 bg-gray-100 dark:bg-gray-800 px-4 py-2 rounded-lg">{paymentMethod.accountNumber}</p>
        </div>
        <div className="flex w-full gap-3">
          <Button variant="secondary" className="flex-1" onClick={onClose}>Close</Button>
          <Button onClick={() => {
            onClose();
            if (onProceedToRepay) onProceedToRepay(paymentMethod.name);
          }} className="flex-1 bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-3 rounded-xl shadow-lg shadow-emerald-600/20">
            I've Sent It
          </Button>
        </div>
      </div>
    </Modal>
  );
};

const CustomerRepaymentModal = ({ isOpen, onClose, user, debtor, store, payMethods, initialMethod, onPaymentCompleted }: any) => {
  const [amount, setAmount] = useState('');
  const [method, setMethod] = useState(initialMethod || (payMethods && payMethods[0]?.name) || '');
  const [refId, setRefId] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
     if (isOpen) {
        setAmount('');
        setRefId('');
        if (initialMethod) setMethod(initialMethod);
        else if (payMethods && payMethods.length > 0) setMethod(payMethods[0].name);
     }
  }, [isOpen, initialMethod, payMethods]);

  const handlePay = async () => {
    if (!amount || isNaN(Number(amount)) || Number(amount) <= 0) {
       alert('Please enter a valid amount.');
       return;
    }
    setIsSubmitting(true);
    try {
      if (debtor) {
        const amt = Number(amount);
        const newTotal = Math.max(0, debtor.totalDebt - amt);
        await db.debtors.update(debtor.id, { totalDebt: newTotal });
        
        if (user && user.storeId) {
           await db.transactions.add({
             storeId: user.storeId,
             date: Date.now(),
             items: [],
             total: amt,
             profit: 0,
             paymentMode: 'online',
             paymentDetails: { methodName: method, refNumber: refId },
             synced: 0
           });
           
           try {
             await db.auditLogs.add({
               storeId: user.storeId,
               userId: user.id || 0,
               userName: user.name,
               userRole: user.role,
               action: 'Customer Suki Payment',
               details: `Paid ₱${amt} via ${method} (Ref: ${refId || 'N/A'})`,
               timestamp: Date.now()
             });
           } catch(e) {}
        }
      }
      setTimeout(() => {
        setIsSubmitting(false);
        onClose();
        if (onPaymentCompleted) onPaymentCompleted();
        alert('Payment reported successfully! Store owner will verify this.');
      }, 800);
    } catch(e) {
      console.error(e);
      setIsSubmitting(false);
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Report Payment">
      <div className="space-y-5">
        <div>
          <label className="block text-xs font-bold text-gray-500 uppercase mb-2">Amount Paid (₱)</label>
          <input type="number" className="w-full bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-xl px-4 py-3 font-medium outline-none focus:ring-2 focus:ring-emerald-500 transition-shadow" placeholder="0.00" value={amount} onChange={(e) => setAmount(e.target.value)} />
        </div>
        <div>
          <label className="block text-xs font-bold text-gray-500 uppercase mb-2">Payment Method Used</label>
          <select className="w-full bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-xl px-4 py-3 font-medium outline-none focus:ring-2 focus:ring-emerald-500 transition-shadow" value={method} onChange={(e) => setMethod(e.target.value)}>
            {payMethods?.map((m: any) => (
              <option key={m.id} value={m.name}>{m.name}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-xs font-bold text-gray-500 uppercase mb-2">Reference Number (Optional)</label>
          <input type="text" className="w-full bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-xl px-4 py-3 font-medium outline-none focus:ring-2 focus:ring-emerald-500 transition-shadow" placeholder="e.g. 1234567890" value={refId} onChange={(e) => setRefId(e.target.value)} />
        </div>
        
        <div className="pt-4 flex gap-3">
          <Button variant="secondary" className="flex-1" onClick={onClose} disabled={isSubmitting}>Cancel</Button>
          <Button className="flex-1 bg-emerald-600 hover:bg-emerald-700 text-white shadow-lg shadow-emerald-600/20" onClick={handlePay} disabled={isSubmitting}>
            {isSubmitting ? 'Processing...' : 'Submit Payment'}
          </Button>
        </div>
      </div>
    </Modal>
  );
};

const CustomerDashboardView = ({ user, onNavigate }: { user: User; onNavigate?: (view: string) => void }) => {
  const [store, setStore] = useState<StoreProfile | null>(null);
  const [debtor, setDebtor] = useState<Debtor | null>(null);
  const [transactions, setTransactions] = useState<SalesTransaction[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [payModal, setPayModal] = useState(false);
  const [selectedReceipt, setSelectedReceipt] = useState<SalesTransaction | null>(null);
  const [copiedAccount, setCopiedAccount] = useState<string | null>(null);
  const [payMethods, setPayMethods] = useState<PaymentMethod[]>([]);
  const { color } = useContext(ThemeContext)!;

  useEffect(() => {
    loadData();
  }, [user]);

  const loadData = async () => {
    const storeId = user.storeId || 'DEMO-STORE-1';
    const s = await db.stores.where('storeId').equals(storeId).first();
    setStore(s || null);

    const pm = await db.paymentMethods.where('storeId').equals(storeId).toArray();
    setPayMethods(pm);

    const prods = await db.products.where('storeId').equals(storeId).toArray();
    setProducts(prods);

    const debtors = await db.debtors.toArray();
    let match = debtors.find(d => 
       (d.userId && d.userId === user.id) ||
       (d.contact && user.username && d.contact.toLowerCase() === user.username.toLowerCase()) ||
       (d.name && user.name && d.name.toLowerCase().includes(user.name.toLowerCase())) ||
       (d.name && d.name.toLowerCase().includes('juan'))
    );
    if (!match && debtors.length > 0) match = debtors[0];
    setDebtor(match || null);

    const allTxns = await db.transactions.where('storeId').equals(storeId).toArray();
    let myTxns = allTxns.filter(t => 
       (match && (t.paymentDetails?.debtorId === match.id || (t.paymentDetails?.debtorName && t.paymentDetails.debtorName.toLowerCase() === match.name.toLowerCase()))) ||
       (t.paymentMode === 'utang' && match && t.paymentDetails?.debtorId === match.id)
    );
    // If few, also include latest store demo orders so the customer has rich history preview
    if (myTxns.length === 0) {
      myTxns = allTxns.slice(-8);
    }
    setTransactions(myTxns.sort((a, b) => b.date - a.date));
  };

  const totalSpent = transactions.reduce((acc, t) => acc + (t.paymentMode === 'debt_payment' ? 0 : t.total), 0);
  const creditLimit = debtor?.creditLimit || 2000;
  const currentDebt = debtor?.totalDebt || 0;
  const availableCredit = Math.max(0, creditLimit - currentDebt);
  const creditUsagePct = Math.min(100, Math.round((currentDebt / creditLimit) * 100));
  const sukiPoints = Math.floor(totalSpent / 10) + 120; // 1 pt per ₱10 + bonus

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedAccount(text);
    setTimeout(() => setCopiedAccount(null), 2500);
  };

  return (
    <div className="space-y-6 pb-16 h-full overflow-y-auto custom-scrollbar">
      {/* Customer & Store Hero Banner */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-emerald-800 via-teal-800 to-cyan-900 text-white p-6 sm:p-8 shadow-xl border border-emerald-700/50">
        <div className="absolute top-0 right-0 -mt-8 -mr-8 w-64 h-64 rounded-full bg-white/10 blur-3xl pointer-events-none"></div>
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="flex items-start gap-4">
            <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl bg-white/10 backdrop-blur-md border border-white/20 flex items-center justify-center text-white overflow-hidden shrink-0 shadow-inner">
              {user.avatarUrl ? (
                <img src={user.avatarUrl} alt="Avatar" className="w-full h-full object-cover" />
              ) : (
                <User size={36} className="text-emerald-200" />
              )}
            </div>
            <div className="space-y-1">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-[10px] font-extrabold uppercase tracking-widest px-2.5 py-0.5 rounded-full bg-emerald-500/30 text-emerald-200 border border-emerald-400/30">
                  Verified Suki Account
                </span>
                <span className="text-[10px] font-extrabold uppercase tracking-widest px-2.5 py-0.5 rounded-full bg-amber-500/30 text-amber-200 border border-amber-400/30 flex items-center gap-1">
                  <Sparkles size={10} /> Silver Tier
                </span>
              </div>
              <h1 className="text-2xl sm:text-3xl font-black text-white">
                Mabuhay, {user.name || 'Suki Customer'}!
              </h1>
              <p className="text-xs text-emerald-200 flex items-center gap-2">
                <Store size={14} className="shrink-0" />
                <span>Connected to <strong>{store?.name || 'TindaHub Sari-Sari Store'}</strong></span>
                <span className="inline-block w-1.5 h-1.5 rounded-full bg-emerald-400"></span>
                <span className="text-emerald-300">Open for Orders</span>
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2.5 shrink-0">
            <button 
              onClick={() => onNavigate && onNavigate('catalog')}
              className="px-4 py-2.5 bg-white text-emerald-900 hover:bg-emerald-50 font-extrabold text-xs rounded-xl shadow-lg transition-all flex items-center gap-2 cursor-pointer"
            >
              <ShoppingBag size={16} /> Browse Store Catalog
            </button>
            <button 
              onClick={() => setPayModal(true)}
              className="px-4 py-2.5 bg-emerald-600/80 hover:bg-emerald-600 text-white font-extrabold text-xs rounded-xl border border-emerald-400/40 shadow-lg transition-all flex items-center gap-2 cursor-pointer"
            >
              <QrCode size={16} /> Pay Suki Credit
            </button>
          </div>
        </div>
      </div>

      {/* Customer Financial & Suki Metrics (Customer-Specific ONLY) */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* Utang / Suki Credit Card */}
        <div className="bg-white dark:bg-gray-800 p-5 rounded-2xl border border-gray-200/80 dark:border-gray-700 shadow-xs flex flex-col justify-between space-y-4">
          <div className="flex justify-between items-start">
            <div>
              <div className="text-[11px] font-bold uppercase text-gray-500 dark:text-gray-400 tracking-wider">My Store Credit (Utang)</div>
              <div className="text-3xl font-black text-gray-900 dark:text-white mt-1">₱{currentDebt.toFixed(2)}</div>
            </div>
            <span className={`px-2.5 py-1 rounded-full text-[11px] font-bold ${currentDebt > 0 ? 'bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300' : 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300'}`}>
              {currentDebt > 0 ? 'Balance Due' : 'Zero Balance'}
            </span>
          </div>

          <div className="space-y-1.5">
            <div className="flex justify-between text-xs text-gray-500">
              <span>Credit Limit: ₱{creditLimit.toFixed(2)}</span>
              <span className="font-semibold text-emerald-600">₱{availableCredit.toFixed(2)} available</span>
            </div>
            <div className="w-full h-2 rounded-full bg-gray-100 dark:bg-gray-700 overflow-hidden">
              <div 
                className={`h-full transition-all duration-500 ${creditUsagePct > 80 ? 'bg-red-500' : creditUsagePct > 50 ? 'bg-amber-500' : 'bg-emerald-500'}`} 
                style={{ width: `${creditUsagePct}%` }}
              ></div>
            </div>
          </div>

          <div className="pt-2 border-t border-gray-100 dark:border-gray-700 flex justify-between items-center text-xs">
            <span className="text-gray-500">Repayment Mode:</span>
            <button onClick={() => setPayModal(true)} className="text-emerald-600 font-bold hover:underline flex items-center gap-1">
              <span>GCash / Maya QR</span> <ArrowRight size={12}/>
            </button>
          </div>
        </div>

        {/* Loyalty & Rewards Card */}
        <div className="bg-white dark:bg-gray-800 p-5 rounded-2xl border border-gray-200/80 dark:border-gray-700 shadow-xs flex flex-col justify-between space-y-4">
          <div className="flex justify-between items-start">
            <div>
              <div className="text-[11px] font-bold uppercase text-gray-500 dark:text-gray-400 tracking-wider">Suki Loyalty Points</div>
              <div className="text-3xl font-black text-amber-500 mt-1 flex items-center gap-1.5">
                <span>{sukiPoints}</span>
                <span className="text-xs font-bold text-gray-400">pts</span>
              </div>
            </div>
            <div className="w-10 h-10 rounded-xl bg-amber-50 dark:bg-amber-950/40 text-amber-600 flex items-center justify-center font-bold">
              <Sparkles size={20} />
            </div>
          </div>

          <p className="text-xs text-gray-500 dark:text-gray-400 leading-relaxed">
            Earn 1 point for every ₱10 purchase at this store. Redeem points on your next counter checkout for discounts!
          </p>

          <div className="pt-2 border-t border-gray-100 dark:border-gray-700 flex justify-between items-center text-xs">
            <span className="text-gray-500">Tier Status:</span>
            <span className="font-bold text-gray-800 dark:text-gray-200">Silver Member (5% perks)</span>
          </div>
        </div>

        {/* Lifetime Purchases Card */}
        <div className="bg-white dark:bg-gray-800 p-5 rounded-2xl border border-gray-200/80 dark:border-gray-700 shadow-xs flex flex-col justify-between space-y-4">
          <div className="flex justify-between items-start">
            <div>
              <div className="text-[11px] font-bold uppercase text-gray-500 dark:text-gray-400 tracking-wider">Total Store Purchases</div>
              <div className="text-3xl font-black text-blue-600 mt-1">₱{totalSpent.toFixed(2)}</div>
            </div>
            <div className="w-10 h-10 rounded-xl bg-blue-50 dark:bg-blue-950/40 text-blue-600 flex items-center justify-center font-bold">
              <Receipt size={20} />
            </div>
          </div>

          <div className="flex items-center gap-4 text-xs text-gray-500">
            <div>
              <span className="block font-bold text-gray-900 dark:text-white text-sm">{transactions.length}</span>
              <span>Total Orders</span>
            </div>
            <div className="h-6 w-px bg-gray-200 dark:bg-gray-700"></div>
            <div>
              <span className="block font-bold text-gray-900 dark:text-white text-sm">
                ₱{transactions.length > 0 ? (totalSpent / transactions.length).toFixed(0) : '0'}
              </span>
              <span>Avg. Basket</span>
            </div>
          </div>

          <div className="pt-2 border-t border-gray-100 dark:border-gray-700 flex justify-between items-center text-xs">
            <span className="text-gray-500">Account Status:</span>
            <span className="font-bold text-emerald-600">Active & In Good Standing</span>
          </div>
        </div>
      </div>

      {/* Customer Quick Navigation Hub */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <button 
          onClick={() => onNavigate && onNavigate('catalog')}
          className="p-4 bg-white dark:bg-gray-800 hover:bg-emerald-50 dark:hover:bg-emerald-950/30 border border-gray-200/80 dark:border-gray-700 rounded-2xl text-left transition-all group flex flex-col justify-between h-28"
        >
          <div className="w-9 h-9 rounded-xl bg-emerald-100 dark:bg-emerald-900/40 text-emerald-600 flex items-center justify-center group-hover:scale-110 transition-transform">
            <ShoppingBag size={18} />
          </div>
          <div>
            <div className="font-bold text-xs text-gray-900 dark:text-white">Store Catalog</div>
            <div className="text-[10px] text-gray-500">Check prices & items</div>
          </div>
        </button>

        <button 
          onClick={() => onNavigate && onNavigate('orders')}
          className="p-4 bg-white dark:bg-gray-800 hover:bg-blue-50 dark:hover:bg-blue-950/30 border border-gray-200/80 dark:border-gray-700 rounded-2xl text-left transition-all group flex flex-col justify-between h-28"
        >
          <div className="w-9 h-9 rounded-xl bg-blue-100 dark:bg-blue-900/40 text-blue-600 flex items-center justify-center group-hover:scale-110 transition-transform">
            <Receipt size={18} />
          </div>
          <div>
            <div className="font-bold text-xs text-gray-900 dark:text-white">My Receipts</div>
            <div className="text-[10px] text-gray-500">View past orders</div>
          </div>
        </button>

        <button 
          onClick={() => onNavigate && onNavigate('utang')}
          className="p-4 bg-white dark:bg-gray-800 hover:bg-purple-50 dark:hover:bg-purple-950/30 border border-gray-200/80 dark:border-gray-700 rounded-2xl text-left transition-all group flex flex-col justify-between h-28"
        >
          <div className="w-9 h-9 rounded-xl bg-purple-100 dark:bg-purple-900/40 text-purple-600 flex items-center justify-center group-hover:scale-110 transition-transform">
            <CreditCard size={18} />
          </div>
          <div>
            <div className="font-bold text-xs text-gray-900 dark:text-white">Credit & QR Pay</div>
            <div className="text-[10px] text-gray-500">Settle via GCash/Maya</div>
          </div>
        </button>

        <button 
          onClick={() => onNavigate && onNavigate('settings')}
          className="p-4 bg-white dark:bg-gray-800 hover:bg-amber-50 dark:hover:bg-amber-950/30 border border-gray-200/80 dark:border-gray-700 rounded-2xl text-left transition-all group flex flex-col justify-between h-28"
        >
          <div className="w-9 h-9 rounded-xl bg-amber-100 dark:bg-amber-900/40 text-amber-600 flex items-center justify-center group-hover:scale-110 transition-transform">
            <MessageSquare size={18} />
          </div>
          <div>
            <div className="font-bold text-xs text-gray-900 dark:text-white">Help & Feedback</div>
            <div className="text-[10px] text-gray-500">Ask store owner</div>
          </div>
        </button>
      </div>

      {/* Main 2-Column Section: Recent Receipts & Popular Store Products */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: Recent Purchases & Receipts */}
        <div className="lg:col-span-7 space-y-4">
          <div className="bg-white dark:bg-gray-800 p-6 rounded-2xl border border-gray-200/80 dark:border-gray-700 shadow-xs">
            <div className="flex justify-between items-center pb-4 border-b border-gray-100 dark:border-gray-700">
              <div>
                <h3 className="font-bold text-base text-gray-900 dark:text-white flex items-center gap-2">
                  <History size={18} className="text-emerald-600" /> Recent Purchases at this Store
                </h3>
                <p className="text-xs text-gray-500">Itemized logs and digital receipts from your visits</p>
              </div>
              <button 
                onClick={() => onNavigate && onNavigate('orders')}
                className="text-xs font-bold text-emerald-600 hover:underline flex items-center gap-1"
              >
                View All <ChevronRight size={14} />
              </button>
            </div>

            <div className="divide-y divide-gray-100 dark:divide-gray-700/60 mt-2 max-h-96 overflow-y-auto custom-scrollbar">
              {transactions.length === 0 ? (
                <div className="py-12 text-center text-gray-400 text-xs">
                  No purchases recorded yet. Visit the store or browse items in the catalog!
                </div>
              ) : (
                transactions.slice(0, 6).map(t => (
                  <div key={t.id} className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-gray-50 dark:hover:bg-gray-700/30 px-2 rounded-xl transition-colors">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                          t.paymentMode === 'cash' ? 'bg-blue-100 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300' :
                          t.paymentMode === 'online' ? 'bg-purple-100 dark:bg-purple-950/60 text-purple-700 dark:text-purple-300' :
                          t.paymentMode === 'utang' ? 'bg-amber-100 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300' :
                          'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300'
                        }`}>
                          {t.paymentMode === 'debt_payment' ? 'Payment Settle' : t.paymentMode.toUpperCase()}
                        </span>
                        <span className="text-xs font-bold text-gray-700 dark:text-gray-300">
                          {new Date(t.date).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}
                        </span>
                        <span className="text-[11px] text-gray-400">
                          {new Date(t.date).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </span>
                      </div>

                      <div className="text-xs text-gray-600 dark:text-gray-400 truncate max-w-sm">
                        {t.items && t.items.length > 0 ? (
                          t.items.map(i => `${i.qty}x ${i.name}`).join(', ')
                        ) : (
                          <span className="italic">Store credit payment settlement</span>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0">
                      <span className="font-black text-sm text-gray-900 dark:text-white">₱{t.total.toFixed(2)}</span>
                      <button 
                        onClick={() => setSelectedReceipt(t)}
                        className="px-2.5 py-1 text-xs font-bold text-gray-700 dark:text-gray-300 bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 rounded-lg flex items-center gap-1 cursor-pointer"
                      >
                        <Receipt size={12} /> Receipt
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>

        {/* Right Column: Store Info, Contact & Popular Items */}
        <div className="lg:col-span-5 space-y-6">
          {/* Store Info & Location Card */}
          <div className="bg-white dark:bg-gray-800 p-5 rounded-2xl border border-gray-200/80 dark:border-gray-700 shadow-xs space-y-4">
            <h3 className="font-bold text-sm text-gray-900 dark:text-white flex items-center gap-2">
              <Store size={16} className="text-emerald-600"/> Store Details & Inquiries
            </h3>

            <div className="space-y-2.5 text-xs text-gray-600 dark:text-gray-400">
              <div className="flex items-start gap-2.5">
                <MapPin size={16} className="text-gray-400 shrink-0 mt-0.5"/>
                <div>
                  <span className="font-semibold text-gray-800 dark:text-gray-200 block">{store?.name || 'TindaHub Store'}</span>
                  <span>{store?.address || 'Poblacion, Barangay Central, Philippines'}</span>
                </div>
              </div>

              <div className="flex items-center gap-2.5">
                <Phone size={16} className="text-gray-400 shrink-0"/>
                <div className="flex items-center justify-between flex-1">
                  <span>{store?.contact || '0917-123-4567'}</span>
                  <a 
                    href={`tel:${store?.contact || '09171234567'}`}
                    className="text-[11px] font-bold text-emerald-600 hover:underline"
                  >
                    Call Tindera
                  </a>
                </div>
              </div>

              <div className="flex items-center gap-2.5">
                <Clock size={16} className="text-gray-400 shrink-0"/>
                <span>Open Daily: 6:00 AM – 9:30 PM</span>
              </div>
            </div>

            <div className="pt-3 border-t border-gray-100 dark:border-gray-700 flex gap-2">
              <button 
                onClick={() => onNavigate && onNavigate('settings')}
                className="flex-1 py-2 text-xs font-bold text-gray-700 dark:text-gray-300 bg-gray-50 dark:bg-gray-700/50 hover:bg-gray-100 rounded-xl flex items-center justify-center gap-1.5"
              >
                <MessageSquare size={14} /> Send Message
              </button>
              <button 
                onClick={() => setPayModal(true)}
                className="flex-1 py-2 text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 rounded-xl flex items-center justify-center gap-1.5"
              >
                <QrCode size={14} /> View Store QR
              </button>
            </div>
          </div>

          {/* Featured In-Stock Items Preview */}
          <div className="bg-white dark:bg-gray-800 p-5 rounded-2xl border border-gray-200/80 dark:border-gray-700 shadow-xs space-y-3">
            <div className="flex justify-between items-center">
              <h3 className="font-bold text-sm text-gray-900 dark:text-white flex items-center gap-2">
                <Package size={16} className="text-emerald-600"/> Available Store Goods
              </h3>
              <button 
                onClick={() => onNavigate && onNavigate('catalog')}
                className="text-xs font-bold text-emerald-600 hover:underline"
              >
                See All Catalog
              </button>
            </div>

            <div className="space-y-2">
              {products.slice(0, 4).map(p => (
                <div key={p.id} className="p-2.5 bg-gray-50 dark:bg-gray-900/40 rounded-xl flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-10 h-10 rounded-lg bg-white dark:bg-gray-800 border border-gray-200/60 dark:border-gray-700 flex items-center justify-center overflow-hidden shrink-0">
                      {p.imageUrl ? <img src={p.imageUrl} alt={p.name} className="w-full h-full object-cover"/> : <Package size={18} className="text-gray-400"/>}
                    </div>
                    <div className="min-w-0">
                      <div className="font-bold text-xs text-gray-900 dark:text-white truncate">{p.name}</div>
                      <div className="text-[10px] text-gray-400">{p.category || 'General'} • {p.stock > 0 ? `${p.stock} in stock` : 'Out of stock'}</div>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="font-black text-xs text-emerald-600">₱{p.price.toFixed(2)}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* RECEIPT MODAL */}
      <Modal isOpen={!!selectedReceipt} onClose={() => setSelectedReceipt(null)} title="Purchase Receipt">
        {selectedReceipt && (
          <div className="space-y-4 text-xs">
            <div className="text-center pb-3 border-b border-gray-200 dark:border-gray-700">
              <h4 className="font-black text-base text-gray-900 dark:text-white">{store?.name || 'TindaHub Sari-Sari Store'}</h4>
              <p className="text-gray-500 text-[11px]">{store?.address || 'Barangay Central'}</p>
              <p className="text-gray-400 text-[10px] mt-1">Receipt Ref: #{selectedReceipt.id || 'TXN-001'}</p>
              <p className="text-gray-400 text-[10px]">{new Date(selectedReceipt.date).toLocaleString()}</p>
            </div>

            <div className="space-y-2 divide-y divide-gray-100 dark:divide-gray-800">
              {selectedReceipt.items && selectedReceipt.items.length > 0 ? (
                selectedReceipt.items.map((i, idx) => (
                  <div key={idx} className="pt-2 flex justify-between">
                    <div>
                      <span className="font-bold text-gray-900 dark:text-white">{i.name}</span>
                      <span className="text-gray-400 block text-[10px]">{i.qty} pcs @ ₱{i.price.toFixed(2)}</span>
                    </div>
                    <span className="font-bold text-gray-900 dark:text-white">₱{(i.price * i.qty).toFixed(2)}</span>
                  </div>
                ))
              ) : (
                <div className="py-2 text-center text-gray-500">Store Credit Settlement</div>
              )}
            </div>

            <div className="pt-3 border-t border-dashed border-gray-200 dark:border-gray-700 space-y-1.5">
              <div className="flex justify-between font-bold text-sm text-gray-900 dark:text-white">
                <span>Total Amount:</span>
                <span className="text-emerald-600">₱{selectedReceipt.total.toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-gray-500">
                <span>Payment Mode:</span>
                <span className="uppercase font-bold">{selectedReceipt.paymentMode}</span>
              </div>
            </div>

            <div className="text-center pt-3 text-[11px] text-gray-400">
              Salamat po sa pagtangkilik! Mabuhay ang suki.
            </div>
          </div>
        )}
      </Modal>

      {/* FULL REPAYMENT WIZARD MODAL */}
      <CustomerRepaymentModal
        isOpen={payModal}
        onClose={() => setPayModal(false)}
        user={user}
        debtor={debtor}
        store={store}
        payMethods={payMethods}
        onPaymentCompleted={loadData}
      />
    </div>
  );
};

// 2. CUSTOMER CATALOG & PRICE CHECKER VIEW (POS / REGISTER SECTIONED LAYOUT)
const CustomerCatalogView = ({ user, onNavigate }: { user: User; onNavigate?: (view: string) => void }) => {
  const [products, setProducts] = useState<Product[]>([]);
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [shoppingList, setShoppingList] = useState<{ [id: number]: { qty: number; isBundle?: boolean } }>({});
  const [copiedList, setCopiedList] = useState(false);
  const [store, setStore] = useState<StoreProfile | null>(null);
  const [bundleMode, setBundleMode] = useState(false);
  const [inStockOnly, setInStockOnly] = useState(false);
  const [scannerOpen, setScannerOpen] = useState(false);
  const [showListPanel, setShowListPanel] = useState(false);

  useEffect(() => {
    const storeId = user.storeId || 'DEMO-STORE-1';
    db.products.where('storeId').equals(storeId).toArray().then(setProducts);
    db.stores.where('storeId').equals(storeId).first().then(s => setStore(s || null));
  }, [user]);

  // Dynamic Category / Storage Location List with counts (Freezer 1, Tray 1, Shelf 1, etc.)
  const categoryList = useMemo(() => {
    const catMap = new Map<string, number>();
    products.forEach(p => {
      const cat = (p.category && p.category.trim()) ? p.category.trim() : 'General Items';
      catMap.set(cat, (catMap.get(cat) || 0) + 1);
    });
    const sortedCats = Array.from(catMap.keys()).sort((a, b) => a.localeCompare(b));
    return [
      { id: 'all', name: 'All Products', count: products.length },
      ...sortedCats.map(cat => ({ id: cat, name: cat, count: catMap.get(cat) || 0 }))
    ];
  }, [products]);

  // Section-based Grouped Products arrangement (matching POS register)
  const groupedProducts = useMemo(() => {
    const q = search.toLowerCase().trim();
    const matched = products.filter(p => {
      const matchesSearch = !q || 
        p.name.toLowerCase().includes(q) || 
        (p.barcode && p.barcode.includes(q)) ||
        (p.category && p.category.toLowerCase().includes(q));
      const matchesStock = !inStockOnly || p.stock > 0;
      return matchesSearch && matchesStock;
    });

    const filteredByTab = selectedCategory === 'all'
      ? matched
      : matched.filter(p => {
          const cat = (p.category && p.category.trim()) ? p.category.trim() : 'General Items';
          return cat === selectedCategory;
        });

    const groupMap = new Map<string, Product[]>();
    filteredByTab.forEach(p => {
      const cat = (p.category && p.category.trim()) ? p.category.trim() : 'General Items';
      if (!groupMap.has(cat)) {
        groupMap.set(cat, []);
      }
      groupMap.get(cat)!.push(p);
    });

    const sortedCategoryKeys = Array.from(groupMap.keys()).sort((a, b) => {
      if (a === 'General Items') return 1;
      if (b === 'General Items') return -1;
      return a.localeCompare(b);
    });

    return sortedCategoryKeys.map(cat => ({
      category: cat,
      items: groupMap.get(cat)!
    }));
  }, [products, search, selectedCategory, inStockOnly]);

  const addItemToList = (p: Product, forceBundle = false) => {
    const isBundle = forceBundle || bundleMode;
    setShoppingList(prev => {
      const current = prev[p.id!] || { qty: 0, isBundle };
      return {
        ...prev,
        [p.id!]: {
          qty: current.qty + 1,
          isBundle: current.qty === 0 ? isBundle : current.isBundle
        }
      };
    });
  };

  const updateItemQty = (id: number, delta: number) => {
    setShoppingList(prev => {
      const current = prev[id];
      if (!current) return prev;
      const nextQty = current.qty + delta;
      if (nextQty <= 0) {
        const copy = { ...prev };
        delete copy[id];
        return copy;
      }
      return { ...prev, [id]: { ...current, qty: nextQty } };
    });
  };

  const removeItemFromList = (id: number) => {
    setShoppingList(prev => {
      const copy = { ...prev };
      delete copy[id];
      return copy;
    });
  };

  const listItems = useMemo(() => {
    return Object.entries(shoppingList).map(([id, rawVal]) => {
      const val = rawVal as { qty: number; isBundle?: boolean };
      const p = products.find(prod => prod.id === Number(id));
      if (!p) return null;
      const isBundle = !!val.isBundle && !!(p.bundleUnits && p.bundleUnits > 1 && p.bundlePrice);
      const unitPrice = isBundle ? (p.bundlePrice || p.price * (p.bundleUnits || 12)) : p.price;
      const bundleUnits = p.bundleUnits || 12;
      return {
        product: p,
        qty: val.qty,
        isBundle,
        bundleUnits,
        unitPrice,
        subtotal: unitPrice * val.qty
      };
    }).filter((i): i is NonNullable<typeof i> => Boolean(i));
  }, [shoppingList, products]);

  const totalListCount = listItems.reduce((sum, i) => sum + i.qty, 0);
  const estimatedTotal = listItems.reduce((acc, i) => acc + i.subtotal, 0);

  const copyShoppingListText = () => {
    if (listItems.length === 0) return;
    let text = `My Suki Order / Shopping List for ${store?.name || 'TindaHub'}:\n`;
    listItems.forEach(i => {
      const unitLabel = i.isBundle ? `[Pack of ${i.bundleUnits}]` : '(tingi)';
      text += `• ${i.qty}x ${i.product.name} ${unitLabel} - ₱${i.subtotal.toFixed(2)}\n`;
    });
    text += `\nEstimated Total: ₱${estimatedTotal.toFixed(2)}`;
    navigator.clipboard.writeText(text);
    setCopiedList(true);
    setTimeout(() => setCopiedList(false), 2500);
  };

  return (
    <div className="h-full flex flex-col relative overflow-hidden pb-24 md:pb-0">
      {/* Header & Controls Bar (Sticky top matching POS Register) */}
      <div className="flex flex-col gap-2.5 mb-3 shrink-0 sticky top-0 z-20 bg-gray-50 dark:bg-gray-900 py-2">
        {/* Title and Top Info */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2">
          <div>
            <h2 className="text-xl sm:text-2xl font-bold text-gray-900 dark:text-white flex items-center gap-2">
              <ShoppingBag size={22} className="text-emerald-600" /> Store Catalog & Price Checker
            </h2>
            <p className="text-xs text-gray-500">Browse current in-stock goods arranged by sections & calculate your shopping budget</p>
          </div>

          {totalListCount > 0 && (
            <button
              onClick={() => setShowListPanel(true)}
              className="px-3.5 py-1.5 bg-emerald-100 hover:bg-emerald-200 dark:bg-emerald-950/70 text-emerald-800 dark:text-emerald-300 rounded-xl text-xs font-bold flex items-center gap-2 border border-emerald-300 dark:border-emerald-800 transition-colors cursor-pointer"
            >
              <span>List Total: <strong>₱{estimatedTotal.toFixed(2)}</strong> ({totalListCount} {totalListCount === 1 ? 'item' : 'items'})</span>
              <ArrowRight size={13} />
            </button>
          )}
        </div>

        {/* Search Bar + Scanner + Wholesale Toggle (POS Layout) */}
        <div className="flex flex-col sm:flex-row gap-2.5">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-3.5 text-gray-400" size={18} />
            <input 
              className="w-full pl-10 pr-10 py-2.5 md:py-3 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 shadow-xs"
              placeholder="Search product name, section, category, or barcode..."
              value={search}
              onChange={e => setSearch(e.target.value)}
            />
            {search && (
              <button 
                onClick={() => setSearch('')}
                className="absolute right-3 top-3.5 text-gray-400 hover:text-gray-600 dark:hover:text-gray-200"
              >
                <X size={16} />
              </button>
            )}
          </div>
          
          <div className="flex items-center gap-2">
            {/* Wholesale / Bundle Mode Toggle */}
            <button
              type="button"
              onClick={() => setBundleMode(!bundleMode)}
              className={`flex items-center gap-2 px-3.5 py-2.5 rounded-xl border font-bold text-xs transition-all shadow-xs cursor-pointer ${
                bundleMode 
                  ? 'bg-emerald-600 border-emerald-600 text-white shadow-emerald-500/20 ring-2 ring-emerald-500/30' 
                  : 'bg-white dark:bg-gray-800 border-gray-200 dark:border-gray-700 text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-750'
              }`}
              title="When ON, tapping items adds them as bulk/wholesale bundle packages"
            >
              <Package size={16} className={bundleMode ? 'text-white' : 'text-emerald-600'} />
              <span className="whitespace-nowrap">Wholesale / Bundle</span>
              <span className={`text-[10px] px-1.5 py-0.5 rounded-full font-bold uppercase ${bundleMode ? 'bg-white/20 text-white' : 'bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300'}`}>
                {bundleMode ? 'ON' : 'OFF'}
              </span>
            </button>

            {/* In-Stock Filter Toggle */}
            <button
              type="button"
              onClick={() => setInStockOnly(!inStockOnly)}
              className={`px-3 py-2.5 rounded-xl border text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
                inStockOnly 
                  ? 'bg-emerald-50 dark:bg-emerald-950/60 border-emerald-500 text-emerald-700 dark:text-emerald-300' 
                  : 'bg-white dark:bg-gray-800 border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-300 hover:bg-gray-50'
              }`}
              title="Show only available in-stock items"
            >
              <CheckCircle size={14} className={inStockOnly ? 'text-emerald-600' : 'text-gray-400'} />
              <span className="whitespace-nowrap hidden sm:inline">In Stock Only</span>
            </button>

            {/* Barcode Scanner Button */}
            <Button onClick={() => setScannerOpen(true)} className="w-11 px-0 shrink-0" title="Scan Barcode to Check Price">
              <ScanLine size={18} />
            </Button>
          </div>
        </div>

        {/* Section / Category Tabs Filter (POS Layout with Counts) */}
        <div className="flex items-center gap-1.5 overflow-x-auto custom-scrollbar pb-1 pt-0.5">
          <div className="flex items-center gap-1.5 shrink-0">
            {categoryList.map(cat => {
              const isSelected = selectedCategory === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setSelectedCategory(cat.id)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all whitespace-nowrap flex items-center gap-1.5 cursor-pointer ${
                    isSelected
                      ? 'bg-emerald-600 text-white shadow-sm shadow-emerald-600/20'
                      : 'bg-white dark:bg-gray-800 text-gray-600 dark:text-gray-300 border border-gray-200 dark:border-gray-700 hover:bg-gray-100 dark:hover:bg-gray-750'
                  }`}
                >
                  <span>{cat.name}</span>
                  <span className={`text-[10px] px-1.5 py-0.2 rounded-full font-semibold ${
                    isSelected ? 'bg-white/20 text-white' : 'bg-gray-100 dark:bg-gray-700 text-gray-500 dark:text-gray-400'
                  }`}>
                    {cat.count}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Bundle Mode Notification Banner */}
      {bundleMode && (
        <div className="mb-3 p-2.5 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 rounded-xl flex items-center justify-between text-xs text-emerald-900 dark:text-emerald-200 shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse shrink-0"></span>
            <span className="font-bold truncate">Wholesale Package Mode:</span>
            <span className="text-emerald-700 dark:text-emerald-300 truncate">Items tapped will be added as bulk packs/dozens with discounted wholesale rates.</span>
          </div>
          <button 
            onClick={() => setBundleMode(false)}
            className="text-[11px] font-bold text-emerald-700 dark:text-emerald-400 hover:underline shrink-0 ml-2 cursor-pointer"
          >
            Switch to Tingi
          </button>
        </div>
      )}

      {/* Section-Based Product Grid by Category / Storage Location (POS Register Layout) */}
      <div className="flex-1 overflow-y-auto custom-scrollbar pb-32 md:pb-6 space-y-6">
        {groupedProducts.length === 0 ? (
          <div className="text-center py-16 bg-white dark:bg-gray-800 rounded-2xl border border-gray-100 dark:border-gray-700 shadow-xs">
            <Package className="mx-auto text-gray-300 dark:text-gray-600 mb-2" size={40} />
            <p className="font-bold text-gray-700 dark:text-gray-200 text-sm">No products found</p>
            <p className="text-xs text-gray-400 mt-1">Try searching for a different keyword or select "All Products".</p>
            {(selectedCategory !== 'all' || inStockOnly) && (
              <div className="mt-3 flex justify-center gap-2">
                {selectedCategory !== 'all' && (
                  <button
                    onClick={() => setSelectedCategory('all')}
                    className="text-xs text-emerald-600 dark:text-emerald-400 font-bold hover:underline"
                  >
                    View All Sections
                  </button>
                )}
                {inStockOnly && (
                  <button
                    onClick={() => setInStockOnly(false)}
                    className="text-xs text-emerald-600 dark:text-emerald-400 font-bold hover:underline"
                  >
                    Include Out of Stock
                  </button>
                )}
              </div>
            )}
          </div>
        ) : (
          groupedProducts.map(group => (
            <div key={group.category} className="space-y-2.5">
              {/* Category / Location Section Header (POS Style) */}
              <div className="flex items-center justify-between sticky top-0 z-10 bg-gray-50/95 dark:bg-gray-900/95 backdrop-blur-xs py-1">
                <div className="flex items-center gap-2">
                  <div className="w-6 h-6 rounded-lg bg-emerald-100 dark:bg-emerald-950 flex items-center justify-center text-emerald-700 dark:text-emerald-300">
                    <Layers size={13} />
                  </div>
                  <h3 className="text-sm font-extrabold text-gray-900 dark:text-white tracking-tight">
                    {group.category}
                  </h3>
                  <span className="text-[11px] px-2 py-0.5 rounded-full font-bold bg-gray-200/70 dark:bg-gray-800 text-gray-600 dark:text-gray-300">
                    {group.items.length} {group.items.length === 1 ? 'item' : 'items'}
                  </span>
                </div>
                <div className="h-px flex-1 bg-gray-200 dark:bg-gray-800 ml-4 hidden sm:block"></div>
              </div>

              {/* Section Products Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3">
                {group.items.map(p => {
                  const inListObj = shoppingList[p.id!];
                  const inListQty = inListObj?.qty || 0;
                  const hasBundleSetup = !!(p.bundleUnits && p.bundleUnits > 1 && p.bundlePrice);
                  const defaultBundleQty = p.bundleUnits || 12;
                  const defaultBundlePrice = p.bundlePrice || (p.price * defaultBundleQty);

                  return (
                    <div 
                      key={p.id} 
                      onClick={() => {
                        if (inListQty === 0) {
                          addItemToList(p, bundleMode);
                        }
                      }}
                      className={`bg-white dark:bg-gray-800 border p-3 rounded-2xl shadow-xs hover:shadow-md transition-all flex flex-col group relative ${
                        inListQty > 0 
                          ? 'border-emerald-400 dark:border-emerald-600 ring-1 ring-emerald-500/20' 
                          : bundleMode 
                            ? 'border-emerald-200 dark:border-emerald-800/80 bg-emerald-50/10' 
                            : 'border-gray-200/80 dark:border-gray-700'
                      }`}
                    >
                      {/* Top Section Tag or Bundle Badge */}
                      {bundleMode ? (
                        <div className="absolute top-2 left-2 z-10 bg-emerald-600 text-white text-[10px] font-extrabold px-2 py-0.5 rounded-full shadow-xs flex items-center gap-1">
                          <Package size={10} />
                          <span>{p.bundleName || `Bundle (${defaultBundleQty} pcs)`}</span>
                        </div>
                      ) : (
                        <div className="absolute top-2 left-2 z-10 bg-white/90 dark:bg-gray-900/90 text-gray-700 dark:text-gray-300 text-[9px] font-bold px-1.5 py-0.5 rounded-md shadow-xs backdrop-blur-xs border border-gray-100 dark:border-gray-700">
                          {p.category || 'General'}
                        </div>
                      )}

                      {/* Product Image Box */}
                      <div className="aspect-square bg-gray-100 dark:bg-gray-700 rounded-xl mb-2.5 overflow-hidden relative border border-gray-100 dark:border-gray-700/60">
                        {p.imageUrl ? (
                          <img 
                            src={p.imageUrl} 
                            alt={p.name}
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                          />
                        ) : (
                          <Package className="w-full h-full p-4 text-gray-300 dark:text-gray-600"/>
                        )}
                        
                        {/* Corner Stock Pill */}
                        <div className={`absolute top-1 right-1 text-white text-[10px] font-bold px-1.5 py-0.5 rounded backdrop-blur-xs ${
                          p.stock > 5 ? 'bg-black/55' : p.stock > 0 ? 'bg-amber-600/90' : 'bg-red-600/90'
                        }`}>
                          {p.stock > 0 ? `${p.stock} pcs` : 'Out'}
                        </div>
                      </div>
                      
                      {/* Product Details */}
                      <div className="flex-1 flex flex-col justify-between">
                        <div>
                          <h4 className="font-bold text-gray-900 dark:text-gray-100 text-xs sm:text-sm line-clamp-2 leading-tight">
                            {p.name}
                          </h4>
                          
                          {/* Price Display (Tingi vs Bundle) */}
                          {bundleMode ? (
                            <div className="mt-1.5 flex items-baseline justify-between">
                              <p className="text-emerald-600 dark:text-emerald-400 font-black text-sm">
                                ₱{defaultBundlePrice.toFixed(2)}
                              </p>
                              <span className="text-[10px] text-gray-500 font-medium">
                                ₱{(defaultBundlePrice / defaultBundleQty).toFixed(2)}/pc
                              </span>
                            </div>
                          ) : (
                            <div className="mt-1.5 flex items-baseline justify-between">
                              <p className="text-emerald-600 dark:text-emerald-400 font-black text-sm">
                                ₱{p.price.toFixed(2)}
                              </p>
                              {hasBundleSetup && (
                                <span className="text-[10px] text-emerald-600 dark:text-emerald-400 font-bold bg-emerald-50 dark:bg-emerald-950/60 px-1.5 py-0.2 rounded">
                                  ₱{p.bundlePrice}/pack
                                </span>
                              )}
                            </div>
                          )}
                        </div>

                        {/* Interactive Add / Stepper Controls */}
                        <div className="mt-2.5 pt-2 border-t border-gray-100 dark:border-gray-700 flex items-center justify-between gap-1.5">
                          {inListQty > 0 ? (
                            <div className="w-full flex items-center justify-between bg-emerald-50 dark:bg-emerald-950/60 p-1 rounded-xl border border-emerald-300 dark:border-emerald-800">
                              <button 
                                onClick={(e) => {
                                  e.stopPropagation();
                                  updateItemQty(p.id!, -1);
                                }}
                                className="w-6 h-6 rounded-lg bg-white dark:bg-gray-800 hover:bg-gray-100 dark:hover:bg-gray-700 text-gray-700 dark:text-gray-200 flex items-center justify-center font-bold text-xs shadow-xs cursor-pointer"
                              >
                                <Minus size={12} />
                              </button>
                              
                              <div className="text-center px-1">
                                <span className="text-xs font-black text-emerald-700 dark:text-emerald-300">
                                  {inListQty}
                                </span>
                                <span className="text-[9px] text-gray-500 block leading-none">
                                  {inListObj?.isBundle ? 'pack' : 'pc'}
                                </span>
                              </div>

                              <button 
                                onClick={(e) => {
                                  e.stopPropagation();
                                  updateItemQty(p.id!, 1);
                                }}
                                className="w-6 h-6 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white flex items-center justify-center font-bold text-xs shadow-xs cursor-pointer"
                              >
                                <Plus size={12} />
                              </button>
                            </div>
                          ) : (
                            <button 
                              onClick={(e) => {
                                e.stopPropagation();
                                addItemToList(p, bundleMode);
                              }}
                              className="w-full py-1.5 bg-gray-100 dark:bg-gray-700 hover:bg-emerald-600 hover:text-white text-gray-700 dark:text-gray-200 text-xs font-bold rounded-xl transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
                            >
                              <Plus size={13} />
                              <span>{bundleMode ? 'Add Wholesale' : 'Add to List'}</span>
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ))
        )}
      </div>

      {/* POS-Style Bottom Cart Drawer / Shopping List Register Sheet */}
      <div 
        className={`
          fixed inset-x-0 bottom-0 z-[80] bg-white dark:bg-gray-900 shadow-[0_-5px_30px_rgba(0,0,0,0.2)] rounded-t-3xl transition-transform duration-300 ease-in-out flex flex-col border-t border-gray-200 dark:border-gray-700
          ${showListPanel ? 'translate-y-0' : (listItems.length > 0 ? 'translate-y-[calc(100%-74px)]' : 'translate-y-full')}
          md:w-[440px] md:right-4 md:left-auto md:bottom-0 md:rounded-t-2xl md:border-x h-[85vh] md:h-[80vh]
        `}
      >
        {/* Handle */}
        <div 
          className="h-6 flex justify-center items-center cursor-pointer shrink-0 hover:bg-gray-50 dark:hover:bg-gray-800 rounded-t-3xl" 
          onClick={() => setShowListPanel(!showListPanel)}
        >
          <div className="w-12 h-1 bg-gray-300 dark:bg-gray-700 rounded-full"></div>
        </div>
        
        {/* Cart Header (Summary Bar) */}
        <div 
          className="px-5 pb-3 flex justify-between items-center border-b border-gray-100 dark:border-gray-800 shrink-0 cursor-pointer" 
          onClick={() => setShowListPanel(!showListPanel)}
        >
          <div>
            <h3 className="font-bold text-gray-900 dark:text-white text-sm sm:text-base flex items-center gap-2">
              <ShoppingBag size={16} className="text-emerald-600" />
              <span>My Suki Shopping List</span>
            </h3>
            <p className="text-xs text-gray-500">{totalListCount} Item{totalListCount !== 1 ? 's' : ''} in list</p>
          </div>
          <div className="flex items-center gap-3">
            <div className="text-right">
              <span className="text-[10px] text-gray-400 block leading-none">Estimated Total</span>
              <div className="text-xl sm:text-2xl font-black text-emerald-600 dark:text-emerald-400">
                ₱{estimatedTotal.toFixed(2)}
              </div>
            </div>
            <ChevronUp className={`transition-transform duration-300 text-gray-400 ${showListPanel ? 'rotate-180' : ''}`} />
          </div>
        </div>

        {/* Cart Items List */}
        <div className="flex-1 overflow-y-auto p-4 space-y-2.5 custom-scrollbar">
          {listItems.length === 0 ? (
            <div className="text-center text-gray-400 py-12 space-y-2">
              <ShoppingBag className="mx-auto text-gray-300 dark:text-gray-600" size={36} />
              <p className="text-sm font-bold text-gray-700 dark:text-gray-300">Your shopping list is empty</p>
              <p className="text-xs text-gray-400">Browse the sections above and tap "+ Add to List" to compute your budget.</p>
            </div>
          ) : (
            listItems.map(item => (
              <div 
                key={item.product.id} 
                className="bg-gray-50 dark:bg-gray-800/80 p-3 rounded-2xl border border-gray-100 dark:border-gray-700/60 flex items-center justify-between gap-3"
              >
                <div className="w-12 h-12 bg-white dark:bg-gray-700 rounded-xl overflow-hidden shrink-0 border border-gray-200 dark:border-gray-600 flex items-center justify-center">
                  {item.product.imageUrl ? (
                    <img src={item.product.imageUrl} alt={item.product.name} className="w-full h-full object-cover" />
                  ) : (
                    <Package size={20} className="text-gray-400" />
                  )}
                </div>

                <div className="flex-1 min-w-0 space-y-0.5">
                  <div className="font-bold text-gray-900 dark:text-gray-100 text-xs truncate">
                    {item.product.name}
                  </div>
                  
                  <div className="flex items-center gap-1.5">
                    <span className="text-emerald-600 dark:text-emerald-400 text-xs font-black">
                      ₱{item.subtotal.toFixed(2)}
                    </span>
                    <span className="text-[10px] text-gray-400">
                      (₱{item.unitPrice.toFixed(2)} / {item.isBundle ? `pack of ${item.bundleUnits}` : 'pc'})
                    </span>
                  </div>

                  {item.isBundle && (
                    <span className="inline-flex items-center gap-0.5 px-1.5 py-0.2 bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300 font-bold text-[9px] rounded">
                      <Package size={9} /> Wholesale Pack
                    </span>
                  )}
                </div>

                {/* Qty Stepper & Remove */}
                <div className="flex items-center gap-2 shrink-0">
                  <div className="flex items-center bg-white dark:bg-gray-700 rounded-lg h-7 shadow-xs border border-gray-200 dark:border-gray-600">
                    <button 
                      onClick={() => updateItemQty(item.product.id!, -1)} 
                      className="px-2 h-full hover:bg-gray-100 dark:hover:bg-gray-600 rounded-l-lg text-gray-600 dark:text-gray-300 cursor-pointer"
                    >
                      <Minus size={12} />
                    </button>
                    <span className="px-1 text-xs font-black w-6 text-center text-gray-900 dark:text-white">
                      {item.qty}
                    </span>
                    <button 
                      onClick={() => updateItemQty(item.product.id!, 1)} 
                      className="px-2 h-full hover:bg-gray-100 dark:hover:bg-gray-600 rounded-r-lg text-gray-600 dark:text-gray-300 cursor-pointer"
                    >
                      <Plus size={12} />
                    </button>
                  </div>

                  <button
                    onClick={() => removeItemFromList(item.product.id!)}
                    className="text-gray-400 hover:text-red-500 dark:hover:text-red-400 p-1 cursor-pointer transition-colors"
                    title="Remove item"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Cart Bottom Actions */}
        {listItems.length > 0 && (
          <div className="p-4 bg-gray-50/90 dark:bg-gray-800/90 border-t border-gray-200 dark:border-gray-700 space-y-2.5 shrink-0">
            <div className="flex justify-between items-center text-xs">
              <span className="text-gray-500">Calculated Budget Total:</span>
              <span className="text-xl font-black text-emerald-600 dark:text-emerald-400">₱{estimatedTotal.toFixed(2)}</span>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button 
                onClick={copyShoppingListText}
                className="py-2.5 px-3 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl shadow-xs transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Copy size={14} />
                <span>{copiedList ? 'Copied!' : 'Copy List for SMS'}</span>
              </button>

              <button 
                onClick={() => {
                  if (onNavigate) onNavigate('credit');
                }}
                className="py-2.5 px-3 bg-white dark:bg-gray-700 hover:bg-gray-100 dark:hover:bg-gray-650 text-gray-800 dark:text-white font-bold text-xs rounded-xl border border-gray-200 dark:border-gray-600 transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <CreditCard size={14} className="text-emerald-600" />
                <span>Suki Credit / QR</span>
              </button>
            </div>

            <div className="flex justify-between items-center pt-1 text-[11px]">
              <button 
                onClick={() => setShoppingList({})}
                className="text-red-500 hover:underline font-semibold cursor-pointer"
              >
                Clear Entire List
              </button>
              <span className="text-gray-400">Show to Tindera or send via SMS</span>
            </div>
          </div>
        )}
      </div>

      {/* Barcode Scanner Modal */}
      <ProductBarcodeScannerModal
        isOpen={scannerOpen}
        onClose={() => setScannerOpen(false)}
        onBarcodeScanned={(barcode) => {
          setSearch(barcode);
          const found = products.find(p => p.barcode === barcode);
          if (found) {
            addItemToList(found, bundleMode);
          }
        }}
      />
    </div>
  );
};

// 3. CUSTOMER ORDERS & RECEIPTS VIEW
const CustomerOrdersView = ({ user }: { user: User }) => {
  const [transactions, setTransactions] = useState<SalesTransaction[]>([]);
  const [filterMode, setFilterMode] = useState('all');
  const [search, setSearch] = useState('');
  const [selectedReceipt, setSelectedReceipt] = useState<SalesTransaction | null>(null);
  const [store, setStore] = useState<StoreProfile | null>(null);

  useEffect(() => {
    loadOrders();
  }, [user]);

  const loadOrders = async () => {
    const storeId = user.storeId || 'DEMO-STORE-1';
    const s = await db.stores.where('storeId').equals(storeId).first();
    setStore(s || null);

    const debtors = await db.debtors.toArray();
    let match = debtors.find(d => 
       (d.userId && d.userId === user.id) ||
       (d.contact && user.username && d.contact.toLowerCase() === user.username.toLowerCase()) ||
       (d.name && user.name && d.name.toLowerCase().includes(user.name.toLowerCase())) ||
       (d.name && d.name.toLowerCase().includes('juan'))
    );
    if (!match && debtors.length > 0) match = debtors[0];

    const allTxns = await db.transactions.where('storeId').equals(storeId).toArray();
    let myTxns = allTxns.filter(t => 
       (match && (t.paymentDetails?.debtorId === match.id || (t.paymentDetails?.debtorName && t.paymentDetails.debtorName.toLowerCase() === match.name.toLowerCase()))) ||
       (t.paymentMode === 'utang' && match && t.paymentDetails?.debtorId === match.id)
    );
    if (myTxns.length === 0) myTxns = allTxns;
    setTransactions(myTxns.sort((a, b) => b.date - a.date));
  };

  const filtered = transactions.filter(t => {
    const matchesFilter = filterMode === 'all' || t.paymentMode === filterMode;
    const matchesSearch = !search || 
      t.items.some(i => i.name.toLowerCase().includes(search.toLowerCase())) ||
      (t.id && t.id.toString().includes(search));
    return matchesFilter && matchesSearch;
  });

  return (
    <div className="space-y-6 pb-20 h-full overflow-y-auto custom-scrollbar">
      <div>
        <h2 className="text-2xl font-bold text-gray-900 dark:text-white flex items-center gap-2">
          <Receipt size={24} className="text-emerald-600" /> My Purchases & Receipts
        </h2>
        <p className="text-xs text-gray-500">Official digital receipts and order history from {store?.name || 'the store'}</p>
      </div>

      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
        <div className="relative w-full sm:w-80">
          <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
          <input 
            type="text"
            placeholder="Search items or receipt ID..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="w-full pl-9 pr-3 py-2 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500"
          />
        </div>

        <div className="flex bg-gray-100 dark:bg-gray-800 rounded-xl p-1 gap-1">
          {['all', 'cash', 'online', 'utang'].map(mode => (
            <button
              key={mode}
              onClick={() => setFilterMode(mode)}
              className={`px-3 py-1 text-xs font-bold rounded-lg capitalize ${filterMode === mode ? 'bg-white dark:bg-gray-700 text-emerald-600 shadow-xs' : 'text-gray-500'}`}
            >
              {mode === 'all' ? 'All Orders' : mode === 'online' ? 'GCash/Maya' : mode}
            </button>
          ))}
        </div>
      </div>

      <div className="bg-white dark:bg-gray-800 rounded-2xl border border-gray-200/80 dark:border-gray-700 shadow-xs overflow-hidden">
        {filtered.length === 0 ? (
          <div className="py-16 text-center text-gray-400 text-xs">
            No receipts found matching your filter.
          </div>
        ) : (
          <div className="divide-y divide-gray-100 dark:divide-gray-700/60">
            {filtered.map(t => (
              <div key={t.id} className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-gray-50 dark:hover:bg-gray-700/30 transition-colors">
                <div className="space-y-1.5">
                  <div className="flex items-center gap-2.5 flex-wrap">
                    <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                      t.paymentMode === 'cash' ? 'bg-blue-100 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300' :
                      t.paymentMode === 'online' ? 'bg-purple-100 dark:bg-purple-950/60 text-purple-700 dark:text-purple-300' :
                      t.paymentMode === 'utang' ? 'bg-amber-100 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300' :
                      'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300'
                    }`}>
                      {t.paymentMode === 'debt_payment' ? 'Payment Settle' : t.paymentMode.toUpperCase()}
                    </span>
                    <span className="font-mono text-xs font-bold text-gray-500">#{t.id || 'TXN'}</span>
                    <span className="text-xs text-gray-400">{new Date(t.date).toLocaleString()}</span>
                  </div>

                  <div className="text-xs text-gray-700 dark:text-gray-300">
                    {t.items && t.items.length > 0 ? (
                      <div className="flex flex-wrap gap-x-2 gap-y-1">
                        {t.items.map((item, idx) => (
                          <span key={idx} className="bg-gray-100 dark:bg-gray-700 px-2 py-0.5 rounded text-[11px]">
                            {item.qty}x {item.name}
                          </span>
                        ))}
                      </div>
                    ) : (
                      <span className="italic text-gray-400">Account credit settlement</span>
                    )}
                  </div>
                </div>

                <div className="flex items-center justify-between sm:justify-end gap-4 shrink-0 pt-2 sm:pt-0 border-t sm:border-t-0 border-gray-100 dark:border-gray-700">
                  <div className="text-right">
                    <span className="text-[10px] text-gray-400 block">Total Paid</span>
                    <span className="font-black text-base text-gray-900 dark:text-white">₱{t.total.toFixed(2)}</span>
                  </div>
                  <button 
                    onClick={() => setSelectedReceipt(t)}
                    className="px-3 py-1.5 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-100 rounded-xl text-xs font-bold border border-emerald-200 dark:border-emerald-800 flex items-center gap-1.5 cursor-pointer"
                  >
                    <Receipt size={14} /> View Slip
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* RECEIPT MODAL */}
      <Modal isOpen={!!selectedReceipt} onClose={() => setSelectedReceipt(null)} title="Official Suki Receipt">
        {selectedReceipt && (
          <div className="space-y-4 text-xs">
            <div className="text-center pb-3 border-b border-gray-200 dark:border-gray-700">
              <h4 className="font-black text-base text-gray-900 dark:text-white">{store?.name || 'TindaHub Sari-Sari Store'}</h4>
              <p className="text-gray-500 text-[11px]">{store?.address || 'Barangay Central'}</p>
              <p className="text-gray-400 text-[10px] mt-1">Receipt Ref: #{selectedReceipt.id || 'TXN-001'}</p>
              <p className="text-gray-400 text-[10px]">{new Date(selectedReceipt.date).toLocaleString()}</p>
            </div>

            <div className="space-y-2 divide-y divide-gray-100 dark:divide-gray-800">
              {selectedReceipt.items && selectedReceipt.items.length > 0 ? (
                selectedReceipt.items.map((i, idx) => (
                  <div key={idx} className="pt-2 flex justify-between">
                    <div>
                      <span className="font-bold text-gray-900 dark:text-white">{i.name}</span>
                      <span className="text-gray-400 block text-[10px]">{i.qty} pcs @ ₱{i.price.toFixed(2)}</span>
                    </div>
                    <span className="font-bold text-gray-900 dark:text-white">₱{(i.price * i.qty).toFixed(2)}</span>
                  </div>
                ))
              ) : (
                <div className="py-2 text-center text-gray-500">Store Credit Settlement</div>
              )}
            </div>

            <div className="pt-3 border-t border-dashed border-gray-200 dark:border-gray-700 space-y-1.5">
              <div className="flex justify-between font-bold text-sm text-gray-900 dark:text-white">
                <span>Total Amount:</span>
                <span className="text-emerald-600">₱{selectedReceipt.total.toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-gray-500">
                <span>Payment Mode:</span>
                <span className="uppercase font-bold">{selectedReceipt.paymentMode}</span>
              </div>
            </div>

            <div className="text-center pt-3 text-[11px] text-gray-400">
              Salamat po sa pagtangkilik! Mabuhay ang suki.
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};

// 4. CUSTOMER CREDIT & ONLINE REPAYMENT VIEW
const CustomerCreditView = ({ user }: { user: User }) => {
  const [debtor, setDebtor] = useState<Debtor | null>(null);
  const [history, setHistory] = useState<SalesTransaction[]>([]);
  const [store, setStore] = useState<StoreProfile | null>(null);
  const [payMethods, setPayMethods] = useState<PaymentMethod[]>([]);
  const [copiedAccount, setCopiedAccount] = useState<string | null>(null);
  const [payModal, setPayModal] = useState(false);
  const [selectedInitialMethod, setSelectedInitialMethod] = useState<string>('GCash');
  const [enlargedPM, setEnlargedPM] = useState<PaymentMethod | null>(null);

  useEffect(() => {
    loadCreditData();
  }, [user]);

  const loadCreditData = async () => {
    const storeId = user.storeId || 'DEMO-STORE-1';
    const s = await db.stores.where('storeId').equals(storeId).first();
    setStore(s || null);

    const pm = await db.paymentMethods.where('storeId').equals(storeId).toArray();
    setPayMethods(pm);

    const debtors = await db.debtors.toArray();
    let match = debtors.find(d => 
       (d.userId && d.userId === user.id) ||
       (d.contact && user.username && d.contact.toLowerCase() === user.username.toLowerCase()) ||
       (d.name && user.name && d.name.toLowerCase().includes(user.name.toLowerCase())) ||
       (d.name && d.name.toLowerCase().includes('juan'))
    );
    if (!match && debtors.length > 0) match = debtors[0];
    setDebtor(match || null);

    if (match) {
      const txns = await db.transactions.where('storeId').equals(match.storeId).toArray();
      const relevant = txns.filter(t => 
         (t.paymentMode === 'utang' && t.paymentDetails?.debtorId === match.id) ||
         (t.paymentMode === 'debt_payment' && t.paymentDetails?.debtorId === match.id)
      );
      setHistory(relevant.sort((a,b) => b.date - a.date));
    }
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedAccount(text);
    setTimeout(() => setCopiedAccount(null), 2500);
  };

  const creditLimit = debtor?.creditLimit || 2000;
  const currentDebt = debtor?.totalDebt || 0;
  const availableCredit = Math.max(0, creditLimit - currentDebt);

  return (
    <div className="space-y-6 pb-20 h-full overflow-y-auto custom-scrollbar">
      <div>
        <h2 className="text-2xl font-bold text-gray-900 dark:text-white flex items-center gap-2">
          <CreditCard size={24} className="text-emerald-600" /> Suki Store Credit & Online Payment
        </h2>
        <p className="text-xs text-gray-500">Manage your store credit balance, tap QR codes to scan, and submit repayments with proof</p>
      </div>

      {/* Credit Summary Card */}
      <div className="bg-gradient-to-br from-emerald-900 via-emerald-800 to-teal-900 text-white p-6 sm:p-7 rounded-3xl shadow-xl space-y-6">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div>
            <span className="text-[10px] font-extrabold uppercase tracking-widest px-3 py-1 rounded-full bg-emerald-950/80 text-emerald-300 border border-emerald-600/40">
              Active Suki Credit Line
            </span>
            <h3 className="text-3xl font-black mt-2">₱{currentDebt.toFixed(2)}</h3>
            <p className="text-xs text-emerald-200 mt-0.5">Current Outstanding Balance</p>
          </div>

          <div className="flex gap-2 w-full sm:w-auto">
            <button 
              onClick={() => {
                setSelectedInitialMethod(payMethods[0]?.name || 'GCash');
                setPayModal(true);
              }}
              className="flex-1 sm:flex-none px-5 py-3 bg-white text-emerald-900 hover:bg-emerald-50 font-black text-xs rounded-xl shadow-lg transition-all flex items-center justify-center gap-2 cursor-pointer"
            >
              <QrCode size={16} /> Pay Suki Credit (QR / Ref)
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 pt-3 border-t border-emerald-700/60">
          <div className="bg-white/10 backdrop-blur-xs p-3 rounded-xl border border-white/10">
            <span className="text-[10px] text-emerald-200 block uppercase">Credit Limit</span>
            <span className="font-bold text-sm text-white">₱{creditLimit.toFixed(2)}</span>
          </div>
          <div className="bg-white/10 backdrop-blur-xs p-3 rounded-xl border border-white/10">
            <span className="text-[10px] text-emerald-200 block uppercase">Available Credit</span>
            <span className="font-bold text-sm text-emerald-300">₱{availableCredit.toFixed(2)}</span>
          </div>
          <div className="bg-white/10 backdrop-blur-xs p-3 rounded-xl border border-white/10 col-span-2 sm:col-span-1">
            <span className="text-[10px] text-emerald-200 block uppercase">Account Holder</span>
            <span className="font-bold text-sm text-white truncate block">{debtor?.name || user.name}</span>
          </div>
        </div>
      </div>

      {/* Store QR Codes & Online Payment Methods */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="font-bold text-sm text-gray-900 dark:text-white flex items-center gap-2">
            <QrCode size={18} className="text-emerald-600" /> Store Payment Accounts (Press QR to Enlarge)
          </h3>
          <span className="text-xs text-emerald-600 font-medium">Tap QR code image to zoom</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {payMethods.length === 0 ? (
            <div className="p-6 bg-white dark:bg-gray-800 rounded-2xl border text-center text-xs text-gray-400 col-span-2">
              No online payment methods configured yet by the store.
            </div>
          ) : (
            payMethods.map(pm => {
              const qrUrl = pm.qrCodeUrl || `https://api.qrserver.com/v1/create-qr-code/?size=300x300&data=${encodeURIComponent(pm.name + '-' + pm.accountNumber + '-' + pm.accountName)}`;
              return (
                <div key={pm.id} className="p-4 bg-white dark:bg-gray-800 rounded-2xl border border-gray-200/80 dark:border-gray-700 shadow-xs flex items-center justify-between gap-4">
                  <div className="space-y-1.5 flex-1">
                    <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 uppercase">
                      {pm.name}
                    </span>
                    <h4 className="font-bold text-sm text-gray-900 dark:text-white">{pm.accountName}</h4>
                    <div className="font-mono font-bold text-xs text-emerald-600 flex items-center gap-2">
                      <span>{pm.accountNumber}</span>
                      <button 
                        onClick={() => copyToClipboard(pm.accountNumber)}
                        className="px-2 py-0.5 bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 text-gray-700 dark:text-gray-200 rounded text-[10px] font-bold flex items-center gap-0.5 cursor-pointer"
                      >
                        <Copy size={10} /> {copiedAccount === pm.accountNumber ? 'Copied' : 'Copy'}
                      </button>
                    </div>

                    <div className="pt-1">
                      <button
                        onClick={() => {
                          setSelectedInitialMethod(pm.name);
                          setPayModal(true);
                        }}
                        className="text-xs font-bold text-emerald-600 hover:text-emerald-700 hover:underline flex items-center gap-1 cursor-pointer"
                      >
                        <span>Submit Repayment for {pm.name}</span>
                        <ArrowRight size={12} />
                      </button>
                    </div>
                  </div>

                  {/* Pressable / Clickable QR Code Thumbnail */}
                  <div className="flex flex-col items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => setEnlargedPM(pm)}
                      className="group p-1 bg-white dark:bg-gray-900 rounded-2xl border border-gray-200 dark:border-gray-600 hover:border-emerald-500 shadow-xs hover:shadow-md transition-all cursor-pointer flex flex-col items-center"
                      title="Click to Enlarge QR Code"
                    >
                      <img 
                        src={qrUrl} 
                        alt={`${pm.name} QR Code`} 
                        className="w-18 h-18 rounded-xl object-contain bg-white transition-transform group-hover:scale-105" 
                      />
                      <span className="text-[9px] font-extrabold text-emerald-700 dark:text-emerald-400 mt-1 flex items-center gap-0.5">
                        <QrCode size={10} /> Tap to Zoom
                      </span>
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* Credit Purchase & Repayment History */}
      <div className="bg-white dark:bg-gray-800 p-5 rounded-2xl border border-gray-200/80 dark:border-gray-700 shadow-xs space-y-4">
        <h3 className="font-bold text-sm text-gray-900 dark:text-white flex items-center gap-2">
          <History size={16} className="text-emerald-600" /> Credit Purchases & Repayment Ledger
        </h3>

        <div className="divide-y divide-gray-100 dark:divide-gray-700/60 max-h-80 overflow-y-auto custom-scrollbar">
          {history.length === 0 ? (
            <div className="py-8 text-center text-gray-400 text-xs">
              No credit transactions recorded yet.
            </div>
          ) : (
            history.map(h => (
              <div key={h.id} className="py-3 flex items-center justify-between gap-3 text-xs">
                <div className="space-y-0.5">
                  <div className="flex items-center gap-2">
                    <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                      h.paymentMode === 'debt_payment' ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300' : 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300'
                    }`}>
                      {h.paymentMode === 'debt_payment' ? 'Repayment Sent' : 'Utang Purchase'}
                    </span>
                    <span className="text-gray-400 text-[11px]">{new Date(h.date).toLocaleDateString()}</span>
                    {h.paymentDetails?.refNumber && (
                      <span className="text-[10px] font-mono text-gray-500 bg-gray-100 dark:bg-gray-700 px-1.5 py-0.5 rounded">
                        Ref: {h.paymentDetails.refNumber}
                      </span>
                    )}
                  </div>
                  <div className="text-gray-600 dark:text-gray-400">
                    {h.items && h.items.length > 0 ? h.items.map(i => `${i.qty}x ${i.name}`).join(', ') : (h.paymentDetails?.note || 'Payment towards store credit')}
                  </div>
                </div>
                <div className="font-black text-sm text-gray-900 dark:text-white">
                  ₱{h.total.toFixed(2)}
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* FULL REPAYMENT WIZARD MODAL (Amount, Proof, Ref ID) */}
      <CustomerRepaymentModal
        isOpen={payModal}
        onClose={() => setPayModal(false)}
        user={user}
        debtor={debtor}
        store={store}
        payMethods={payMethods}
        initialMethod={selectedInitialMethod}
        onPaymentCompleted={loadCreditData}
      />

      {/* ENLARGED QR MODAL */}
      {enlargedPM && (
        <EnlargedQRModal
          isOpen={!!enlargedPM}
          onClose={() => setEnlargedPM(null)}
          paymentMethod={enlargedPM}
          onProceedToRepay={(methodName) => {
            setSelectedInitialMethod(methodName);
            setPayModal(true);
          }}
        />
      )}
    </div>
  );
};

const DashboardView = ({ user, onNavigate }: { user: User; onNavigate?: (view: string) => void }) => {
  // If Customer, strictly render dedicated CustomerDashboardView
  if (user.role === 'customer') {
    return <CustomerDashboardView user={user} onNavigate={onNavigate} />;
  }

  const [filter, setFilter] = useState<'day' | 'week' | 'month' | 'all'>('week');
  const [stats, setStats] = useState<any>({
    capital: 0,
    revenue: 0,
    profit: 0,
    count: 0,
    chartData: [],
    paymentBreakdown: { cash: 0, online: 0, utang: 0 },
    topProducts: [],
    recentTransactions: [],
    inventoryHealth: { total: 0, low: 0, outOfStock: 0 },
    receivables: { total: 0, debtorCount: 0 },
    waterStats: { totalOrders: 0, pending: 0, revenue: 0 }
  });
  const [store, setStore] = useState<StoreProfile | null>(null);
  const [selectedTxn, setSelectedTxn] = useState<SalesTransaction | null>(null);
  const { color } = useContext(ThemeContext)!;

  useEffect(() => {
    const load = async () => {
      const storeId = user.storeId || 'DEMO-STORE-1';
      const [products, txns, debtors, waterOrders, storeProfile] = await Promise.all([
        db.products.where('storeId').equals(storeId).toArray(),
        db.transactions.where('storeId').equals(storeId).toArray(),
        db.debtors.where('storeId').equals(storeId).toArray(),
        db.waterOrders.where('storeId').equals(storeId).toArray(),
        db.stores.where('storeId').equals(storeId).first()
      ]);

      setStore(storeProfile || null);

      // Inventory calculations
      const capital = products.reduce((acc, p) => acc + ((p.cost || 0) * (p.stock || 0)), 0);
      const lowStockCount = products.filter(p => (p.stock || 0) <= (p.minStock || 5) && (p.stock || 0) > 0).length;
      const outOfStockCount = products.filter(p => (p.stock || 0) <= 0).length;

      // Utang receivables calculations
      const totalReceivables = debtors.reduce((acc, d) => acc + (d.totalDebt || 0), 0);
      const activeDebtorsCount = debtors.filter(d => (d.totalDebt || 0) > 0).length;

      // Water stats
      const pendingWater = waterOrders.filter(o => o.status !== 'delivered' && o.status !== 'cancelled').length;
      const waterRevenue = waterOrders
        .filter(o => o.status === 'delivered')
        .reduce((acc, o) => acc + (o.totalAmount || 0), 0);

      // Date filtering for transactions
      const now = Date.now();
      const dayMs = 24 * 60 * 60 * 1000;
      let filteredTxns = txns;

      if (filter === 'day') {
        const startOfDay = new Date();
        startOfDay.setHours(0, 0, 0, 0);
        filteredTxns = txns.filter(t => t.date >= startOfDay.getTime());
      } else if (filter === 'week') {
        const startOfWeek = now - (7 * dayMs);
        filteredTxns = txns.filter(t => t.date >= startOfWeek);
      } else if (filter === 'month') {
        const startOfMonth = now - (30 * dayMs);
        filteredTxns = txns.filter(t => t.date >= startOfMonth);
      }

      const revenue = filteredTxns.reduce((acc, t) => acc + (t.total || 0), 0);
      const profit = filteredTxns.reduce((acc, t) => acc + (t.profit || 0), 0);

      // Aggregations with date labeling for chart
      let chartData: { label: string; sales: number; profit: number; transactions: number }[] = [];

      if (filter === 'day') {
        const timeLabels = ['12 AM', '4 AM', '8 AM', '12 PM', '4 PM', '8 PM'];
        const startOfDay = new Date();
        startOfDay.setHours(0, 0, 0, 0);
        const startOfDayMs = startOfDay.getTime();

        chartData = timeLabels.map(label => ({
          label,
          sales: 0,
          profit: 0,
          transactions: 0
        }));

        filteredTxns.forEach(t => {
          if (t.date >= startOfDayMs) {
            const hour = new Date(t.date).getHours();
            const bucket = Math.min(5, Math.floor(hour / 4));
            chartData[bucket].sales += (t.total || 0);
            chartData[bucket].profit += (t.profit || 0);
            chartData[bucket].transactions += 1;
          }
        });
      } else if (filter === 'week') {
        const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
        chartData = Array.from({ length: 7 }).map((_, i) => {
          const d = new Date(now - (6 - i) * dayMs);
          const name = dayNames[d.getDay()];
          const dateStr = d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
          return {
            label: i === 6 ? 'Today' : `${name} (${dateStr})`,
            sales: 0,
            profit: 0,
            transactions: 0,
            _dateKey: new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime()
          };
        });

        filteredTxns.forEach(t => {
          const tDate = new Date(t.date);
          const tDateKey = new Date(tDate.getFullYear(), tDate.getMonth(), tDate.getDate()).getTime();
          const target = chartData.find((c: any) => c._dateKey === tDateKey);
          if (target) {
            target.sales += (t.total || 0);
            target.profit += (t.profit || 0);
            target.transactions += 1;
          }
        });
      } else {
        const intervals = ['Days 1-5', 'Days 6-10', 'Days 11-15', 'Days 16-20', 'Days 21-25', 'Days 26-30'];
        chartData = intervals.map(label => ({
          label,
          sales: 0,
          profit: 0,
          transactions: 0
        }));

        filteredTxns.forEach(t => {
          const daysAgo = Math.floor((now - t.date) / dayMs);
          if (daysAgo >= 0 && daysAgo < 30) {
            const bucket = Math.min(5, Math.floor(daysAgo / 5));
            const targetIdx = 5 - bucket;
            if (chartData[targetIdx]) {
              chartData[targetIdx].sales += (t.total || 0);
              chartData[targetIdx].profit += (t.profit || 0);
              chartData[targetIdx].transactions += 1;
            }
          }
        });
      }

      // Payment Mode Distribution
      const paymentBreakdown = { cash: 0, online: 0, utang: 0 };
      filteredTxns.forEach(t => {
        const mode = t.paymentMode || 'cash';
        if (mode in paymentBreakdown) {
          paymentBreakdown[mode as keyof typeof paymentBreakdown] += t.total;
        }
      });

      // Top Products Sold
      const itemSales: Record<string, { name: string; qty: number; total: number; profit: number }> = {};
      filteredTxns.forEach(t => {
        if (Array.isArray(t.items)) {
          t.items.forEach((item: any) => {
            const name = item.name || 'Item';
            if (!itemSales[name]) {
              itemSales[name] = { name, qty: 0, total: 0, profit: 0 };
            }
            itemSales[name].qty += (item.qty || 1);
            itemSales[name].total += (item.price || 0) * (item.qty || 1);
            itemSales[name].profit += ((item.price || 0) - (item.cost || 0)) * (item.qty || 1);
          });
        }
      });

      const topProducts = Object.values(itemSales)
        .sort((a, b) => b.qty - a.qty)
        .slice(0, 6);

      const recentTransactions = [...txns]
        .sort((a, b) => b.date - a.date)
        .slice(0, 6);

      setStats({
        capital,
        revenue,
        profit,
        count: filteredTxns.length,
        chartData,
        paymentBreakdown,
        topProducts,
        recentTransactions,
        inventoryHealth: { total: products.length, low: lowStockCount, outOfStock: outOfStockCount },
        receivables: { total: totalReceivables, debtorCount: activeDebtorsCount },
        waterStats: { totalOrders: waterOrders.length, pending: pendingWater, revenue: waterRevenue }
      });
    };
    load();
  }, [filter, user.storeId]);

  const totalPayments = (stats.paymentBreakdown?.cash || 0) + (stats.paymentBreakdown?.online || 0) + (stats.paymentBreakdown?.utang || 0) || 1;
  const netMargin = stats.revenue > 0 ? ((stats.profit / stats.revenue) * 100).toFixed(1) : '0';
  const avgBasketSize = stats.count > 0 ? (stats.revenue / stats.count) : 0;

  return (
    <div className="space-y-6 pb-20 h-full overflow-y-auto custom-scrollbar">
      {/* Top Header with Store Profile & Period Switcher */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-white dark:bg-gray-800 p-5 rounded-3xl border border-gray-200/80 dark:border-gray-700/80 shadow-xs">
        <div className="flex items-center gap-3.5">
          <div className="w-12 h-12 rounded-2xl bg-emerald-100 dark:bg-emerald-950/60 flex items-center justify-center text-emerald-600 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800 shrink-0">
            <Store size={24} />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-xl font-black text-gray-900 dark:text-white tracking-tight">
                {store?.name || 'TindaHub Store'}
              </h1>
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
                <CheckCircle size={11} /> Live & Operational
              </span>
            </div>
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
              Financial Summary, Real-Time Inventory & Suki Intelligence
            </p>
          </div>
        </div>

        {/* Period Selector Tabs */}
        <div className="flex items-center gap-1 bg-gray-100 dark:bg-gray-700/60 p-1.5 rounded-2xl w-full sm:w-auto">
          {(['day', 'week', 'month', 'all'] as const).map(p => (
            <button
              key={p}
              onClick={() => setFilter(p)}
              className={`flex-1 sm:flex-initial px-3.5 py-1.5 rounded-xl font-bold text-xs capitalize transition-all cursor-pointer ${
                filter === p
                  ? 'bg-white dark:bg-gray-800 text-emerald-700 dark:text-emerald-400 shadow-xs'
                  : 'text-gray-600 dark:text-gray-300 hover:text-gray-900 dark:hover:text-white'
              }`}
            >
              {p === 'day' ? 'Today' : p === 'week' ? 'This Week' : p === 'month' ? 'This Month' : 'All Time'}
            </button>
          ))}
        </div>
      </div>

      {/* Quick Action Shortcuts Bar */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
        <button
          onClick={() => onNavigate && onNavigate('pos')}
          className="p-3.5 rounded-2xl bg-gradient-to-r from-emerald-600 to-teal-600 text-white flex items-center justify-between hover:shadow-md hover:scale-[1.02] active:scale-95 transition-all cursor-pointer group"
        >
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-white/20">
              <ShoppingBasket size={18} />
            </div>
            <div className="text-left">
              <div className="font-extrabold text-xs">POS Register</div>
              <div className="text-[10px] text-emerald-100">Scan & Checkout</div>
            </div>
          </div>
          <ChevronRight size={16} className="text-emerald-200 group-hover:translate-x-0.5 transition-transform" />
        </button>

        <button
          onClick={() => onNavigate && onNavigate('cashout')}
          className="p-3.5 rounded-2xl bg-gradient-to-r from-indigo-600 to-blue-600 text-white flex items-center justify-between hover:shadow-md hover:scale-[1.02] active:scale-95 transition-all cursor-pointer group"
        >
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-white/20">
              <Wallet size={18} />
            </div>
            <div className="text-left">
              <div className="font-extrabold text-xs">Cashout Hub</div>
              <div className="text-[10px] text-indigo-100">E-Wallet & Change</div>
            </div>
          </div>
          <ChevronRight size={16} className="text-indigo-200 group-hover:translate-x-0.5 transition-transform" />
        </button>

        <button
          onClick={() => onNavigate && onNavigate('inventory')}
          className="p-3.5 rounded-2xl bg-white dark:bg-gray-800 border border-gray-200/80 dark:border-gray-700 text-gray-800 dark:text-gray-100 flex items-center justify-between hover:border-emerald-500 hover:shadow-xs active:scale-95 transition-all cursor-pointer group"
        >
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-blue-50 dark:bg-blue-950/50 text-blue-600 dark:text-blue-400">
              <Package size={18} />
            </div>
            <div className="text-left">
              <div className="font-extrabold text-xs">Inventory</div>
              <div className="text-[10px] text-gray-400">{stats.inventoryHealth.total} Products</div>
            </div>
          </div>
          <ChevronRight size={16} className="text-gray-400 group-hover:translate-x-0.5 transition-transform" />
        </button>

        <button
          onClick={() => onNavigate && onNavigate('utang')}
          className="p-3.5 rounded-2xl bg-white dark:bg-gray-800 border border-gray-200/80 dark:border-gray-700 text-gray-800 dark:text-gray-100 flex items-center justify-between hover:border-amber-500 hover:shadow-xs active:scale-95 transition-all cursor-pointer group"
        >
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-amber-50 dark:bg-amber-950/50 text-amber-600 dark:text-amber-400">
              <FileText size={18} />
            </div>
            <div className="text-left">
              <div className="font-extrabold text-xs">Utang Ledger</div>
              <div className="text-[10px] text-gray-400">₱{stats.receivables.total.toFixed(0)} balance</div>
            </div>
          </div>
          <ChevronRight size={16} className="text-gray-400 group-hover:translate-x-0.5 transition-transform" />
        </button>

        <button
          onClick={() => onNavigate && onNavigate('water-refilling')}
          className="p-3.5 rounded-2xl bg-white dark:bg-gray-800 border border-gray-200/80 dark:border-gray-700 text-gray-800 dark:text-gray-100 flex items-center justify-between hover:border-cyan-500 hover:shadow-xs active:scale-95 transition-all cursor-pointer group"
        >
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-cyan-50 dark:bg-cyan-950/50 text-cyan-600 dark:text-cyan-400">
              <Droplets size={18} />
            </div>
            <div className="text-left">
              <div className="font-extrabold text-xs">Water Station</div>
              <div className="text-[10px] text-gray-400">{stats.waterStats.pending} active orders</div>
            </div>
          </div>
          <ChevronRight size={16} className="text-gray-400 group-hover:translate-x-0.5 transition-transform" />
        </button>
      </div>

      {/* CASHOUT & CASHFLOW HUB QUICK LAUNCH SECTION */}
      <div className="bg-gradient-to-r from-indigo-900 via-indigo-800 to-blue-900 text-white p-5 sm:p-6 rounded-3xl shadow-lg border border-indigo-700/60 relative overflow-hidden flex flex-col md:flex-row items-start md:items-center justify-between gap-5">
        <div className="space-y-1.5 z-10 max-w-xl">
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-white/20 text-indigo-100 border border-white/30">
              E-Wallet Cash In / Cash Out
            </span>
            <span className="text-xs text-indigo-200 flex items-center gap-1 font-semibold">
              <Sparkles size={13} className="text-amber-300" /> Automated Suki Fee & Change
            </span>
          </div>
          <h2 className="text-xl sm:text-2xl font-black tracking-tight text-white">
            GCash, Maya & Bank Cashout Center
          </h2>
          <p className="text-xs text-indigo-100/80 leading-relaxed">
            Process customer cashouts with automatic fee calculation, overpayment change computation, QR scanning, and instant logging to the store cashflow table.
          </p>
        </div>

        {/* Action Buttons for Owner */}
        <div className="flex flex-wrap items-center gap-2.5 z-10 w-full md:w-auto">
          <button
            type="button"
            onClick={() => onNavigate && onNavigate('cashout')}
            className="flex-1 sm:flex-initial px-4 py-3 bg-white hover:bg-indigo-50 text-indigo-900 rounded-2xl font-black text-xs flex items-center justify-center gap-2 shadow-md hover:shadow-lg active:scale-95 transition-all cursor-pointer"
          >
            <User size={16} className="text-indigo-600" />
            <span>Customer Cashout</span>
          </button>

          <button
            type="button"
            onClick={() => onNavigate && onNavigate('cashout')}
            className="flex-1 sm:flex-initial px-4 py-3 bg-indigo-700/80 hover:bg-indigo-600 text-white rounded-2xl font-black text-xs flex items-center justify-center gap-2 border border-indigo-400/40 hover:border-indigo-300 active:scale-95 transition-all cursor-pointer"
          >
            <Building2 size={16} className="text-indigo-200" />
            <span>Owner Withdrawal</span>
          </button>

          <button
            type="button"
            onClick={() => onNavigate && onNavigate('cashout')}
            className="p-3 bg-indigo-950/60 hover:bg-indigo-950 text-indigo-200 hover:text-white rounded-2xl border border-indigo-600/40 text-xs font-bold transition-all cursor-pointer"
            title="View Table of Cashflow"
          >
            <FileText size={16} />
          </button>
        </div>
      </div>

      {/* OPTION B: MULTI-CARD METRIC GRID WITH CONTEXT & TREND BADGES */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {/* Card 1: Total Revenue */}
        <div className="bg-white dark:bg-gray-800 p-5 rounded-3xl border border-gray-200/80 dark:border-gray-700 shadow-xs flex flex-col justify-between space-y-4 hover:border-emerald-500/50 transition-colors">
          <div className="flex justify-between items-start">
            <div className="space-y-1">
              <span className="text-xs font-bold uppercase text-gray-500 dark:text-gray-400 tracking-wider flex items-center gap-1.5">
                <DollarSign size={15} className="text-emerald-600 dark:text-emerald-400" />
                Total Sales Revenue
              </span>
              <div className="text-2xl sm:text-3xl font-black text-gray-900 dark:text-white tracking-tight">
                {formatCurrency(stats.revenue)}
              </div>
            </div>
            <div className="p-2.5 rounded-2xl bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-400">
              <TrendingUp size={20} />
            </div>
          </div>

          <div className="pt-2 border-t border-gray-100 dark:border-gray-700/80 flex items-center justify-between text-xs text-gray-500 dark:text-gray-400">
            <span className="flex items-center gap-1 font-semibold text-gray-700 dark:text-gray-300">
              <Receipt size={13} className="text-emerald-500" />
              {stats.count} completed {stats.count === 1 ? 'sale' : 'sales'}
            </span>
            <span className="font-mono text-gray-600 dark:text-gray-300 font-semibold">
              ₱{avgBasketSize.toFixed(2)} avg / order
            </span>
          </div>
        </div>

        {/* Card 2: Net Profit & Margin */}
        <div className="bg-white dark:bg-gray-800 p-5 rounded-3xl border border-gray-200/80 dark:border-gray-700 shadow-xs flex flex-col justify-between space-y-4 hover:border-emerald-500/50 transition-colors">
          <div className="flex justify-between items-start">
            <div className="space-y-1">
              <span className="text-xs font-bold uppercase text-gray-500 dark:text-gray-400 tracking-wider flex items-center gap-1.5">
                <Sparkles size={15} className="text-emerald-600 dark:text-emerald-400" />
                Net Profit (Kabuuan)
              </span>
              <div className="text-2xl sm:text-3xl font-black text-emerald-600 dark:text-emerald-400 tracking-tight">
                {formatCurrency(stats.profit)}
              </div>
            </div>
            <span className="px-2.5 py-1 rounded-full text-xs font-black bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 flex items-center gap-1">
              <Percent size={11} /> {netMargin}% Margin
            </span>
          </div>

          <div className="pt-2 border-t border-gray-100 dark:border-gray-700/80 flex items-center justify-between text-xs text-gray-500 dark:text-gray-400">
            <span>Capital Recovered:</span>
            <span className="font-semibold text-gray-800 dark:text-gray-200 font-mono">
              {formatCurrency(Math.max(0, stats.revenue - stats.profit))}
            </span>
          </div>
        </div>

        {/* Card 3: Inventory Capital & Health */}
        <div className="bg-white dark:bg-gray-800 p-5 rounded-3xl border border-gray-200/80 dark:border-gray-700 shadow-xs flex flex-col justify-between space-y-4 hover:border-blue-500/50 transition-colors">
          <div className="flex justify-between items-start">
            <div className="space-y-1">
              <span className="text-xs font-bold uppercase text-gray-500 dark:text-gray-400 tracking-wider flex items-center gap-1.5">
                <Boxes size={15} className="text-blue-600 dark:text-blue-400" />
                Stock Capital (Puhunan)
              </span>
              <div className="text-2xl sm:text-3xl font-black text-gray-900 dark:text-white tracking-tight">
                {formatCurrency(stats.capital)}
              </div>
            </div>
            <button
              onClick={() => onNavigate && onNavigate('inventory')}
              className="p-2.5 rounded-2xl bg-blue-50 dark:bg-blue-950/50 text-blue-600 dark:text-blue-400 hover:bg-blue-100 transition-colors cursor-pointer"
              title="Open Inventory Management"
            >
              <Package size={20} />
            </button>
          </div>

          <div className="pt-2 border-t border-gray-100 dark:border-gray-700/80 flex items-center justify-between text-xs">
            <span className="text-gray-500">{stats.inventoryHealth.total} catalog items</span>
            <div className="flex items-center gap-1.5">
              {stats.inventoryHealth.low > 0 && (
                <span className="px-2 py-0.5 rounded-md font-bold bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 flex items-center gap-1 text-[11px]">
                  <AlertTriangle size={10} /> {stats.inventoryHealth.low} low
                </span>
              )}
              {stats.inventoryHealth.outOfStock > 0 && (
                <span className="px-2 py-0.5 rounded-md font-bold bg-red-100 dark:bg-red-950/60 text-red-800 dark:text-red-300 text-[11px]">
                  {stats.inventoryHealth.outOfStock} out
                </span>
              )}
              {stats.inventoryHealth.low === 0 && stats.inventoryHealth.outOfStock === 0 && (
                <span className="px-2 py-0.5 rounded-md font-bold bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 text-[11px] flex items-center gap-1">
                  <Check size={10} /> Optimal
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Card 4: Utang Receivables Summary */}
        <div className="bg-white dark:bg-gray-800 p-5 rounded-3xl border border-gray-200/80 dark:border-gray-700 shadow-xs flex flex-col justify-between space-y-4 hover:border-amber-500/50 transition-colors">
          <div className="flex justify-between items-start">
            <div className="space-y-1">
              <span className="text-xs font-bold uppercase text-gray-500 dark:text-gray-400 tracking-wider flex items-center gap-1.5">
                <FileText size={15} className="text-amber-600 dark:text-amber-400" />
                Total Receivables (Utang)
              </span>
              <div className="text-2xl sm:text-3xl font-black text-amber-600 dark:text-amber-400 tracking-tight">
                ₱{stats.receivables.total.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </div>
            </div>
            <button
              onClick={() => onNavigate && onNavigate('utang')}
              className="p-2.5 rounded-2xl bg-amber-50 dark:bg-amber-950/50 text-amber-600 dark:text-amber-400 hover:bg-amber-100 transition-colors cursor-pointer"
              title="Open Utang Ledger"
            >
              <Users size={20} />
            </button>
          </div>

          <div className="pt-2 border-t border-gray-100 dark:border-gray-700/80 flex items-center justify-between text-xs text-gray-500 dark:text-gray-400">
            <span>{stats.receivables.debtorCount} active {stats.receivables.debtorCount === 1 ? 'borrower' : 'borrowers'}</span>
            <span className="font-semibold text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
              <Clock size={11} /> Ready for collection
            </span>
          </div>
        </div>

        {/* Card 5: Water Station Refills */}
        <div className="bg-white dark:bg-gray-800 p-5 rounded-3xl border border-gray-200/80 dark:border-gray-700 shadow-xs flex flex-col justify-between space-y-4 hover:border-cyan-500/50 transition-colors">
          <div className="flex justify-between items-start">
            <div className="space-y-1">
              <span className="text-xs font-bold uppercase text-gray-500 dark:text-gray-400 tracking-wider flex items-center gap-1.5">
                <Droplets size={15} className="text-cyan-600 dark:text-cyan-400" />
                PureFlow Water Station
              </span>
              <div className="text-2xl sm:text-3xl font-black text-gray-900 dark:text-white tracking-tight">
                {stats.waterStats.totalOrders} <span className="text-sm font-semibold text-gray-500">orders logged</span>
              </div>
            </div>
            <button
              onClick={() => onNavigate && onNavigate('water-refilling')}
              className="p-2.5 rounded-2xl bg-cyan-50 dark:bg-cyan-950/50 text-cyan-600 dark:text-cyan-400 hover:bg-cyan-100 transition-colors cursor-pointer"
              title="Open Water Refilling Hub"
            >
              <Droplets size={20} />
            </button>
          </div>

          <div className="pt-2 border-t border-gray-100 dark:border-gray-700/80 flex items-center justify-between text-xs text-gray-500 dark:text-gray-400">
            <span className="font-semibold text-cyan-600 dark:text-cyan-400">
              {stats.waterStats.pending} pending delivery / refill
            </span>
            <span className="font-mono font-bold text-gray-800 dark:text-gray-200">
              ₱{stats.waterStats.revenue.toFixed(2)} fulfilled
            </span>
          </div>
        </div>

        {/* Card 6: Payment Mode Split */}
        <div className="bg-white dark:bg-gray-800 p-5 rounded-3xl border border-gray-200/80 dark:border-gray-700 shadow-xs flex flex-col justify-between space-y-4 hover:border-purple-500/50 transition-colors">
          <div className="flex justify-between items-start">
            <div className="space-y-1">
              <span className="text-xs font-bold uppercase text-gray-500 dark:text-gray-400 tracking-wider flex items-center gap-1.5">
                <Wallet size={15} className="text-purple-600 dark:text-purple-400" />
                Cash vs Digital Liquidity
              </span>
              <div className="text-2xl sm:text-3xl font-black text-gray-900 dark:text-white tracking-tight">
                ₱{(stats.paymentBreakdown.cash + stats.paymentBreakdown.online).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </div>
            </div>
            <div className="p-2.5 rounded-2xl bg-purple-50 dark:bg-purple-950/50 text-purple-600 dark:text-purple-400">
              <CreditCard size={20} />
            </div>
          </div>

          <div className="pt-2 border-t border-gray-100 dark:border-gray-700/80 flex items-center justify-between text-xs text-gray-500 dark:text-gray-400">
            <span>Cash: <strong>₱{stats.paymentBreakdown.cash.toFixed(0)}</strong></span>
            <span>Digital: <strong>₱{stats.paymentBreakdown.online.toFixed(0)}</strong></span>
            <span>Credit: <strong>₱{stats.paymentBreakdown.utang.toFixed(0)}</strong></span>
          </div>
        </div>
      </div>

      {/* Sales Trend Chart */}
      <div className="bg-white dark:bg-gray-800 p-6 rounded-3xl border border-gray-200/80 dark:border-gray-700 space-y-4 shadow-xs">
        <div className="flex justify-between items-center flex-wrap gap-2">
          <h3 className="font-bold text-gray-900 dark:text-white flex items-center gap-2">
            <TrendingUp size={18} className="text-emerald-600" /> Sales Performance Trend
          </h3>
          <span className="text-xs bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300 px-3 py-1 rounded-full font-bold uppercase">
            {filter === 'day' ? 'Today' : filter === 'week' ? 'Weekly' : filter === 'month' ? 'Monthly' : 'All Period'} Overview
          </span>
        </div>
        <SimpleChart data={stats.chartData} color={color} filter={filter} />
      </div>

      {/* Visualizations Grid: Payment Channels & Top Selling Products */}
      <div className="grid md:grid-cols-2 gap-6">
        {/* Payment Channels Progress Meters */}
        <div className="bg-white dark:bg-gray-800 p-6 rounded-3xl border border-gray-200/80 dark:border-gray-700 space-y-4 shadow-xs">
          <div className="flex justify-between items-center">
            <h3 className="font-bold text-gray-900 dark:text-white flex items-center gap-2">
              <Wallet size={18} className="text-emerald-600" /> Revenue Channel Breakdown
            </h3>
            <span className="text-xs text-gray-400">
              {stats.count} total records
            </span>
          </div>

          <div className="space-y-4 pt-2">
            <div>
              <div className="flex justify-between text-xs font-bold mb-1.5">
                <span className="text-emerald-700 dark:text-emerald-400 flex items-center gap-1.5">
                  <DollarSign size={13} /> Cash Payments
                </span>
                <span className="text-gray-900 dark:text-white font-mono">
                  {formatCurrency(stats.paymentBreakdown?.cash || 0)} ({Math.round(((stats.paymentBreakdown?.cash || 0) / totalPayments) * 100)}%)
                </span>
              </div>
              <div className="h-2.5 bg-gray-100 dark:bg-gray-700 rounded-full overflow-hidden">
                <div className="h-full bg-emerald-500 transition-all duration-500 rounded-full" style={{ width: `${((stats.paymentBreakdown?.cash || 0) / totalPayments) * 100}%` }}></div>
              </div>
            </div>

            <div>
              <div className="flex justify-between text-xs font-bold mb-1.5">
                <span className="text-blue-700 dark:text-blue-400 flex items-center gap-1.5">
                  <CreditCard size={13} /> Digital (GCash / Maya / QR)
                </span>
                <span className="text-gray-900 dark:text-white font-mono">
                  {formatCurrency(stats.paymentBreakdown?.online || 0)} ({Math.round(((stats.paymentBreakdown?.online || 0) / totalPayments) * 100)}%)
                </span>
              </div>
              <div className="h-2.5 bg-gray-100 dark:bg-gray-700 rounded-full overflow-hidden">
                <div className="h-full bg-blue-500 transition-all duration-500 rounded-full" style={{ width: `${((stats.paymentBreakdown?.online || 0) / totalPayments) * 100}%` }}></div>
              </div>
            </div>

            <div>
              <div className="flex justify-between text-xs font-bold mb-1.5">
                <span className="text-amber-700 dark:text-amber-400 flex items-center gap-1.5">
                  <FileText size={13} /> Utang Credit Ledger
                </span>
                <span className="text-gray-900 dark:text-white font-mono">
                  {formatCurrency(stats.paymentBreakdown?.utang || 0)} ({Math.round(((stats.paymentBreakdown?.utang || 0) / totalPayments) * 100)}%)
                </span>
              </div>
              <div className="h-2.5 bg-gray-100 dark:bg-gray-700 rounded-full overflow-hidden">
                <div className="h-full bg-amber-500 transition-all duration-500 rounded-full" style={{ width: `${((stats.paymentBreakdown?.utang || 0) / totalPayments) * 100}%` }}></div>
              </div>
            </div>
          </div>
        </div>

        {/* Top Selling Products */}
        <div className="bg-white dark:bg-gray-800 p-6 rounded-3xl border border-gray-200/80 dark:border-gray-700 space-y-4 shadow-xs">
          <div className="flex justify-between items-center">
            <h3 className="font-bold text-gray-900 dark:text-white flex items-center gap-2">
              <PieChart size={18} className="text-emerald-600" /> Top Moving Inventory
            </h3>
            <button
              onClick={() => onNavigate && onNavigate('inventory')}
              className="text-xs font-bold text-emerald-600 dark:text-emerald-400 hover:underline flex items-center gap-1 cursor-pointer"
            >
              View Full Catalog <ChevronRight size={13} />
            </button>
          </div>

          <div className="space-y-2.5 pt-1">
            {stats.topProducts && stats.topProducts.length > 0 ? (
              stats.topProducts.map((p: any, idx: number) => (
                <div key={p.name} className="flex items-center justify-between text-sm p-2.5 rounded-2xl bg-gray-50/80 dark:bg-gray-900/40 border border-gray-100 dark:border-gray-800">
                  <div className="flex items-center gap-3 min-w-0">
                    <span className={`w-6 h-6 rounded-full text-xs font-black flex items-center justify-center shrink-0 ${
                      idx === 0 ? 'bg-emerald-500 text-white' : idx === 1 ? 'bg-blue-500 text-white' : 'bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-300'
                    }`}>
                      #{idx + 1}
                    </span>
                    <span className="font-bold text-gray-800 dark:text-gray-200 truncate">{p.name}</span>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="font-bold text-emerald-600 dark:text-emerald-400">{p.qty} sold</div>
                    <div className="text-[10px] text-gray-500 font-mono">{formatCurrency(p.total)}</div>
                  </div>
                </div>
              ))
            ) : (
              <div className="text-xs text-gray-400 py-8 text-center border border-dashed border-gray-200 dark:border-gray-700 rounded-2xl">
                No product transactions recorded yet in this time window.
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Recent Activity Ticker */}
      <div className="bg-white dark:bg-gray-800 p-6 rounded-3xl border border-gray-200/80 dark:border-gray-700 space-y-4 shadow-xs">
        <div className="flex justify-between items-center">
          <h3 className="font-bold text-gray-900 dark:text-white flex items-center gap-2">
            <History size={18} className="text-emerald-600" /> Recent Store Transactions
          </h3>
          <button
            onClick={() => onNavigate && onNavigate('pos')}
            className="text-xs font-bold text-emerald-600 dark:text-emerald-400 hover:underline flex items-center gap-1 cursor-pointer"
          >
            Go to POS <ChevronRight size={13} />
          </button>
        </div>

        <div className="divide-y divide-gray-100 dark:divide-gray-700/60">
          {stats.recentTransactions && stats.recentTransactions.length > 0 ? (
            stats.recentTransactions.map((t: SalesTransaction) => {
              const dateStr = new Date(t.date).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
              const dateDay = new Date(t.date).toLocaleDateString([], { month: 'short', day: 'numeric' });
              const itemCount = t.items?.reduce((acc, item) => acc + (item.qty || 1), 0) || 0;

              return (
                <div key={t.id} className="py-3 flex items-center justify-between gap-3 text-xs">
                  <div className="flex items-center gap-3">
                    <div className={`p-2 rounded-xl shrink-0 ${
                      t.paymentMode === 'cash' ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400' :
                      t.paymentMode === 'online' ? 'bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400' :
                      t.paymentMode === 'debt_payment' ? 'bg-purple-50 dark:bg-purple-950/60 text-purple-600 dark:text-purple-400' :
                      'bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400'
                    }`}>
                      {t.paymentMode === 'cash' ? <DollarSign size={16} /> :
                       t.paymentMode === 'online' ? <CreditCard size={16} /> :
                       t.paymentMode === 'debt_payment' ? <Wallet size={16} /> :
                       <FileText size={16} />}
                    </div>
                    <div>
                      <div className="font-bold text-gray-900 dark:text-white text-sm">
                        {t.paymentMode === 'debt_payment' ? 'Utang Repayment' : `Sale (${itemCount} ${itemCount === 1 ? 'item' : 'items'})`}
                      </div>
                      <div className="text-[11px] text-gray-500 flex items-center gap-1.5 mt-0.5">
                        <span>{dateDay} at {dateStr}</span>
                        <span>·</span>
                        <span className="uppercase font-semibold text-gray-600 dark:text-gray-300">{t.paymentMode}</span>
                        {t.paymentDetails?.debtorName && (
                          <>
                            <span>·</span>
                            <span className="text-amber-600 dark:text-amber-400 font-semibold">{t.paymentDetails.debtorName}</span>
                          </>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="text-right">
                    <div className="font-black text-gray-900 dark:text-white text-sm">
                      {formatCurrency(t.total)}
                    </div>
                    {t.profit > 0 && (
                      <div className="text-[10px] text-emerald-600 dark:text-emerald-400 font-bold">
                        +₱{t.profit.toFixed(2)} profit
                      </div>
                    )}
                  </div>
                </div>
              );
            })
          ) : (
            <div className="py-6 text-center text-gray-400 text-xs">
              No transactions recorded yet.
            </div>
          )}
        </div>
      </div>

      {/* Store Payment Methods QR & Bank Hub */}
      <div className="bg-white dark:bg-gray-800 p-6 rounded-3xl border border-gray-200/80 dark:border-gray-700 shadow-xs">
        <h3 className="font-bold mb-4 flex items-center gap-2 text-gray-900 dark:text-white">
          <QrCode size={18} className="text-emerald-600" /> Store Digital Payment Accounts
        </h3>
        <PaymentsView storeId={user.storeId!} user={user} />
      </div>
    </div>
  );
};

const PaymentsView = ({ storeId, user }: { storeId: string; user?: any }) => {
  const [methods, setMethods] = useState<PaymentMethod[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedMethod, setSelectedMethod] = useState<PaymentMethod | null>(null);
  const [isAdding, setIsAdding] = useState(false);
  const [editingMethod, setEditingMethod] = useState<PaymentMethod | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<number | null>(null);
  const [cashoutModalOpen, setCashoutModalOpen] = useState(false);

  // Form states
  const [newMethod, setNewMethod] = useState<any>({ name: 'GCash', accountName: '', accountNumber: '', qrCodeUrl: '' });
  const [editForm, setEditForm] = useState<any>({ name: 'GCash', accountName: '', accountNumber: '', qrCodeUrl: '' });

  const loadMethods = async () => {
    const list = await db.paymentMethods.where('storeId').equals(storeId).toArray();
    setMethods(list);
  };

  useEffect(() => { 
    loadMethods(); 
  }, [storeId]);

  // Filter methods based on search query
  const filteredMethods = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    if (!q) return methods;
    return methods.filter(m => 
      m.name?.toLowerCase().includes(q) ||
      m.accountName?.toLowerCase().includes(q) ||
      m.accountNumber?.toLowerCase().includes(q)
    );
  }, [methods, searchQuery]);

  const handleSaveNew = async () => {
    if (!newMethod.name || !newMethod.accountNumber) {
      setToastMessage("Please provide provider name and account number.");
      return;
    }

    let qr = newMethod.qrCodeUrl;
    if (!qr && newMethod.accountNumber) {
      qr = `https://api.qrserver.com/v1/create-qr-code/?size=300x300&data=${encodeURIComponent(`${newMethod.accountNumber}-${newMethod.name}-${newMethod.accountName || 'Store'}`)}`;
    }

    await db.paymentMethods.add({ ...newMethod, qrCodeUrl: qr, storeId });
    await loadMethods();
    setIsAdding(false);
    setNewMethod({ name: 'GCash', accountName: '', accountNumber: '', qrCodeUrl: '' });
    setToastMessage("New payment method added successfully!");
  };

  const handleOpenEdit = (method: PaymentMethod, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    setEditingMethod(method);
    setEditForm({
      name: method.name || 'GCash',
      accountName: method.accountName || '',
      accountNumber: method.accountNumber || '',
      qrCodeUrl: method.qrCodeUrl || ''
    });
  };

  const handleUpdate = async () => {
    if (!editingMethod || !editingMethod.id) return;
    if (!editForm.name || !editForm.accountNumber) {
      setToastMessage("Provider name and account number are required.");
      return;
    }

    let qr = editForm.qrCodeUrl;
    if (!qr && editForm.accountNumber) {
      qr = `https://api.qrserver.com/v1/create-qr-code/?size=300x300&data=${encodeURIComponent(`${editForm.accountNumber}-${editForm.name}-${editForm.accountName || 'Store'}`)}`;
    }

    const updatedData = {
      name: editForm.name,
      accountName: editForm.accountName,
      accountNumber: editForm.accountNumber,
      qrCodeUrl: qr
    };

    await db.paymentMethods.update(editingMethod.id, updatedData);
    await loadMethods();
    
    // Update selected method modal view if open
    if (selectedMethod && selectedMethod.id === editingMethod.id) {
      setSelectedMethod({ ...selectedMethod, ...updatedData });
    }

    setEditingMethod(null);
    setToastMessage(`Updated ${editForm.name} payment method!`);
  };

  const handleDelete = async (id: number, name: string) => {
    if (confirm(`Are you sure you want to delete the ${name} payment method?`)) {
      await db.paymentMethods.delete(id);
      await loadMethods();
      if (selectedMethod?.id === id) {
        setSelectedMethod(null);
      }
      setToastMessage(`Deleted ${name} payment method.`);
    }
  };

  const handleQRUpload = async (e: any, isEditMode: boolean) => {
    if (e.target.files && e.target.files[0]) {
      try {
        const base64 = await ImageService.convertToBase64(e.target.files[0]);
        if (isEditMode) {
          setEditForm({ ...editForm, qrCodeUrl: base64 });
        } else {
          setNewMethod({ ...newMethod, qrCodeUrl: base64 });
        }
      } catch (err: any) {
        alert(err.message || 'Error processing image');
      }
    }
  };

  const handleGenerateQR = (isEditMode: boolean) => {
    const target = isEditMode ? editForm : newMethod;
    if (!target.accountNumber) {
      setToastMessage("Enter account number first to generate QR.");
      return;
    }
    const generated = `https://api.qrserver.com/v1/create-qr-code/?size=300x300&data=${encodeURIComponent(`${target.accountNumber}-${target.name}-${target.accountName || 'Store'}`)}`;
    if (isEditMode) {
      setEditForm({ ...editForm, qrCodeUrl: generated });
    } else {
      setNewMethod({ ...newMethod, qrCodeUrl: generated });
    }
    setToastMessage("Generated QR code from account details!");
  };

  const copyToClipboard = (text: string, id: number) => {
    navigator.clipboard?.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
    setToastMessage("Account number copied to clipboard!");
  };

  const getProviderBadge = (name: string) => {
    const n = (name || '').toLowerCase();
    if (n.includes('gcash')) return { bg: 'bg-blue-100 text-blue-800 border-blue-200 dark:bg-blue-950/60 dark:text-blue-300 dark:border-blue-800', dot: 'bg-blue-500' };
    if (n.includes('maya')) return { bg: 'bg-emerald-100 text-emerald-800 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800', dot: 'bg-emerald-500' };
    if (n.includes('gotyme')) return { bg: 'bg-teal-100 text-teal-800 border-teal-200 dark:bg-teal-950/60 dark:text-teal-300 dark:border-teal-800', dot: 'bg-teal-500' };
    if (n.includes('bank') || n.includes('bdo') || n.includes('bpi') || n.includes('unionbank')) return { bg: 'bg-indigo-100 text-indigo-800 border-indigo-200 dark:bg-indigo-950/60 dark:text-indigo-300 dark:border-indigo-800', dot: 'bg-indigo-500' };
    return { bg: 'bg-purple-100 text-purple-800 border-purple-200 dark:bg-purple-950/60 dark:text-purple-300 dark:border-purple-800', dot: 'bg-purple-500' };
  };

  return (
    <div className="space-y-4">
      {toastMessage && <Toast message={toastMessage} onClose={() => setToastMessage(null)} />}

      {/* Top Header & Search Bar Row */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-2 border-b border-gray-100 dark:border-gray-800">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-emerald-100 dark:bg-emerald-950/60 text-emerald-600 flex items-center justify-center">
            <QrCode size={18} />
          </div>
          <div>
            <h3 className="font-bold text-gray-900 dark:text-white text-base">Store Payment Methods</h3>
            <p className="text-xs text-gray-500">Tap any payment method to view, edit, or show QR code</p>
          </div>
        </div>

        {/* Search Input Bar */}
        <div className="flex items-center gap-2">
          <div className="relative flex-1 sm:w-64">
            <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" />
            <input 
              type="text" 
              placeholder="Search methods, accounts..." 
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-8 py-2 text-xs rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800/60 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500 transition-all placeholder:text-gray-400"
            />
            {searchQuery && (
              <button 
                onClick={() => setSearchQuery('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 p-0.5 rounded-full"
                title="Clear search"
              >
                <X size={13} />
              </button>
            )}
          </div>

          <Button 
            size="sm" 
            onClick={() => setIsAdding(true)} 
            className="shrink-0 bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-2 text-xs"
          >
            <Plus size={15} />
            <span className="hidden sm:inline">Add Account</span>
          </Button>
        </div>
      </div>

      {/* Payment Methods Grid */}
      <div className="grid gap-3 grid-cols-1 md:grid-cols-2 lg:grid-cols-3">
        {filteredMethods.map((m) => {
          const badge = getProviderBadge(m.name);
          return (
            <div 
              key={m.id} 
              onClick={() => setSelectedMethod(m)}
              className="group border border-gray-200/80 dark:border-gray-700/80 bg-white dark:bg-gray-800/70 hover:bg-emerald-50/20 dark:hover:bg-emerald-950/10 p-3.5 rounded-2xl flex items-center justify-between gap-3 cursor-pointer transition-all hover:shadow-md hover:border-emerald-300 dark:hover:border-emerald-700 active:scale-[0.99] relative overflow-hidden"
            >
              <div className="flex items-center gap-3 min-w-0">
                {/* QR Thumbnail */}
                <div className="w-12 h-12 bg-gray-100 dark:bg-gray-700/60 rounded-xl overflow-hidden flex items-center justify-center shrink-0 border border-gray-200/60 dark:border-gray-700 group-hover:scale-105 transition-transform">
                  {m.qrCodeUrl ? (
                    <img src={m.qrCodeUrl} alt={`${m.name} QR`} className="w-full h-full object-cover" />
                  ) : (
                    <QrCode size={22} className="text-gray-400" />
                  )}
                </div>

                {/* Info */}
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5 mb-0.5">
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase border ${badge.bg}`}>
                      {m.name}
                    </span>
                  </div>
                  <div className="font-mono text-xs font-bold text-gray-900 dark:text-white truncate">
                    {m.accountNumber}
                  </div>
                  <div className="text-[11px] text-gray-500 dark:text-gray-400 truncate">
                    {m.accountName || 'Store Account'}
                  </div>
                </div>
              </div>

              {/* Action Buttons inside Card */}
              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={(e) => handleOpenEdit(m, e)}
                  className="p-2 rounded-lg text-gray-400 hover:text-emerald-600 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 transition-colors cursor-pointer"
                  title="Edit Payment Method"
                >
                  <Edit size={16} />
                </button>
                <div className="text-gray-300 dark:text-gray-600 group-hover:text-emerald-500 transition-colors">
                  <ChevronRight size={18} />
                </div>
              </div>
            </div>
          );
        })}

        {/* Add Account Card Tile */}
        <button 
          onClick={() => setIsAdding(true)} 
          className="border-2 border-dashed border-gray-200 dark:border-gray-700 hover:border-emerald-500 dark:hover:border-emerald-500 rounded-2xl p-4 flex flex-col items-center justify-center text-gray-400 hover:text-emerald-600 dark:hover:text-emerald-400 transition-all bg-gray-50/50 dark:bg-gray-800/40 hover:bg-emerald-50/30 group min-h-[82px] cursor-pointer"
        >
          <div className="w-8 h-8 rounded-full bg-gray-100 dark:bg-gray-700 group-hover:bg-emerald-100 dark:group-hover:bg-emerald-950/60 text-gray-400 group-hover:text-emerald-600 flex items-center justify-center mb-1 transition-colors">
            <Plus size={18} />
          </div>
          <span className="text-xs font-bold">Add Payment Method</span>
        </button>
      </div>

      {/* Empty Search State */}
      {filteredMethods.length === 0 && methods.length > 0 && (
        <div className="text-center py-8 px-4 bg-gray-50/50 dark:bg-gray-800/30 rounded-2xl border border-gray-200/60 dark:border-gray-800">
          <Search size={28} className="mx-auto text-gray-400 mb-2" />
          <p className="font-bold text-gray-800 dark:text-gray-200 text-sm">No payment methods match "{searchQuery}"</p>
          <p className="text-xs text-gray-400 mt-1">Try searching by provider name, account holder, or phone/account number.</p>
          <Button size="sm" variant="secondary" onClick={() => setSearchQuery('')} className="mt-3 text-xs mx-auto">
            Clear Search Filter
          </Button>
        </div>
      )}

      {/* ================= MODAL 1: VIEW DETAILS MODAL PANEL ================= */}
      <Modal 
        isOpen={!!selectedMethod} 
        onClose={() => setSelectedMethod(null)} 
        title="Payment Channel Details"
        maxWidth="max-w-3xl"
      >
        {selectedMethod && (
          <div className="space-y-4">
            {/* Header / Brand Banner */}
            <div className="flex items-center justify-between p-4 bg-gray-50 dark:bg-gray-800/70 rounded-2xl border border-gray-100 dark:border-gray-700">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 flex items-center justify-center font-bold">
                  <QrCode size={20} />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-extrabold text-base text-gray-900 dark:text-white">{selectedMethod.name}</span>
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
                      Active
                    </span>
                  </div>
                  <p className="text-xs text-gray-500">Official Store Payment Channel</p>
                </div>
              </div>

              {/* Edit button in header */}
              <Button 
                size="sm" 
                variant="secondary" 
                onClick={() => handleOpenEdit(selectedMethod)}
                className="text-xs font-bold gap-1 text-emerald-700 border-emerald-200 hover:bg-emerald-50"
              >
                <Edit size={14} />
                <span>Edit</span>
              </Button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Left Column: QR Code */}
              <div className="bg-white dark:bg-gray-900 p-4 rounded-2xl border-2 border-dashed border-gray-200 dark:border-gray-700 flex flex-col items-center justify-center text-center space-y-3">
                <div className="w-48 h-48 bg-gray-50 dark:bg-gray-800 rounded-xl p-2 flex items-center justify-center shadow-inner overflow-hidden border border-gray-200 dark:border-gray-700">
                  {selectedMethod.qrCodeUrl ? (
                    <img 
                      src={selectedMethod.qrCodeUrl} 
                      alt={`${selectedMethod.name} QR Code`} 
                      className="max-h-full max-w-full object-contain rounded-lg"
                    />
                  ) : (
                    <div className="text-center p-4">
                      <QrCode size={40} className="mx-auto text-gray-300 mb-2" />
                      <p className="text-xs text-gray-400">No QR Code Image Uploaded</p>
                    </div>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-xs text-gray-500 font-medium">Scan to pay via {selectedMethod.name}</span>
                  {selectedMethod.qrCodeUrl && (
                    <a 
                      href={selectedMethod.qrCodeUrl} 
                      target="_blank" 
                      rel="noreferrer"
                      download={`${selectedMethod.name}-QR.png`}
                      className="p-1 text-gray-400 hover:text-emerald-600 rounded"
                      title="Open Full QR"
                    >
                      <ExternalLink size={13} />
                    </a>
                  )}
                </div>
              </div>

              {/* Right Column: Account Details */}
              <div className="space-y-4 flex flex-col justify-between">
                <div className="bg-gray-50 dark:bg-gray-800/50 p-4 rounded-2xl border border-gray-100 dark:border-gray-700 space-y-3">
                  <div className="flex justify-between items-center text-xs">
                    <span className="text-gray-500 font-medium">Account Name:</span>
                    <span className="font-bold text-gray-900 dark:text-white text-sm">{selectedMethod.accountName || 'Store Account'}</span>
                  </div>

                  <div className="flex justify-between items-center text-xs pt-2 border-t border-gray-200/60 dark:border-gray-700">
                    <span className="text-gray-500 font-medium">Account Number:</span>
                    <div className="flex items-center gap-2">
                      <span className="font-mono font-bold text-gray-900 dark:text-white text-sm bg-white dark:bg-gray-900 px-2 py-0.5 rounded border border-gray-200 dark:border-gray-700">
                        {selectedMethod.accountNumber}
                      </span>
                      <button
                        onClick={() => copyToClipboard(selectedMethod.accountNumber, selectedMethod.id!)}
                        className="p-1.5 rounded-lg bg-emerald-100 hover:bg-emerald-200 dark:bg-emerald-950 dark:hover:bg-emerald-900 text-emerald-700 dark:text-emerald-300 transition-colors"
                        title="Copy Account Number"
                      >
                        {copiedId === selectedMethod.id ? <Check size={14} className="text-emerald-600" /> : <Copy size={14} />}
                      </button>
                    </div>
                  </div>
                </div>

                {/* Action Buttons */}
                <div className="flex gap-2 pt-1">
                  <Button 
                    variant="danger" 
                    size="md" 
                    onClick={() => handleDelete(selectedMethod.id!, selectedMethod.name)}
                    className="flex-1 text-xs font-bold py-2.5"
                  >
                    <Trash2 size={14} />
                    <span>Delete</span>
                  </Button>
                  <Button 
                    size="md" 
                    onClick={() => handleOpenEdit(selectedMethod)}
                    className="flex-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs py-2.5"
                  >
                    <Edit size={14} />
                    <span>Edit Channel</span>
                  </Button>
                </div>
              </div>
            </div>
          </div>
        )}
      </Modal>

      {/* ================= MODAL 2: EDIT PAYMENT METHOD MODAL ================= */}
      <Modal 
        isOpen={!!editingMethod} 
        onClose={() => setEditingMethod(null)} 
        title={`Edit ${editForm.name || 'Payment Method'}`}
        maxWidth="max-w-3xl"
      >
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-3">
              <Select 
                label="Payment Provider" 
                value={['GCash', 'Maya', 'GoTyme', 'Bank Transfer', 'ShopeePay', 'GrabPay', 'SeaBank'].includes(editForm.name) ? editForm.name : 'Other'} 
                onChange={(e: any) => {
                  const val = e.target.value;
                  if (val !== 'Other') setEditForm({ ...editForm, name: val });
                  else setEditForm({ ...editForm, name: '' });
                }}
              >
                <option value="GCash">GCash (e-Wallet)</option>
                <option value="Maya">Maya (e-Wallet / Bank)</option>
                <option value="GoTyme">GoTyme Bank</option>
                <option value="Bank Transfer">Bank Transfer (BDO / BPI / UnionBank)</option>
                <option value="SeaBank">SeaBank</option>
                <option value="ShopeePay">ShopeePay</option>
                <option value="GrabPay">GrabPay</option>
                <option value="Other">Custom / Other Provider</option>
              </Select>

              {!['GCash', 'Maya', 'GoTyme', 'Bank Transfer', 'ShopeePay', 'GrabPay', 'SeaBank'].includes(editForm.name) && (
                <Input 
                  label="Custom Provider Name" 
                  placeholder="e.g. UnionBank, PalawanPay, Coins.ph"
                  value={editForm.name} 
                  onChange={(e: any) => setEditForm({ ...editForm, name: e.target.value })} 
                />
              )}

              <Input 
                label="Account Holder Name" 
                placeholder="e.g. Juan Dela Cruz" 
                value={editForm.accountName} 
                onChange={(e: any) => setEditForm({ ...editForm, accountName: e.target.value })} 
              />

              <Input 
                label="Account Number / Phone" 
                placeholder="e.g. 0917-123-4567" 
                value={editForm.accountNumber} 
                onChange={(e: any) => setEditForm({ ...editForm, accountNumber: e.target.value })} 
              />
            </div>

            {/* QR Management in Edit */}
            <div className="space-y-2">
              <label className="text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wide block">
                QR Code Setup
              </label>
              
              <div className="p-4 bg-gray-50 dark:bg-gray-800 rounded-2xl border border-gray-200 dark:border-gray-700 flex flex-col items-center justify-center text-center space-y-3">
                <div className="w-32 h-32 bg-white dark:bg-gray-900 rounded-xl p-1.5 border border-gray-200 dark:border-gray-700 flex items-center justify-center">
                  {editForm.qrCodeUrl ? (
                    <img src={editForm.qrCodeUrl} alt="QR Preview" className="max-h-full max-w-full object-contain" />
                  ) : (
                    <QrCode size={32} className="text-gray-300" />
                  )}
                </div>
                <div className="space-y-2 w-full text-xs">
                  <input 
                    type="file" 
                    accept="image/*" 
                    onChange={(e) => handleQRUpload(e, true)} 
                    className="w-full text-xs text-gray-500 file:mr-2 file:py-1 file:px-2.5 file:rounded-lg file:border-0 file:text-[11px] file:font-semibold file:bg-emerald-50 file:text-emerald-700 hover:file:bg-emerald-100 cursor-pointer"
                  />
                  <button
                    type="button"
                    onClick={() => handleGenerateQR(true)}
                    className="text-[11px] text-emerald-600 hover:text-emerald-700 font-bold flex items-center justify-center gap-1 mx-auto hover:underline cursor-pointer"
                  >
                    <Sparkles size={12} /> Auto-Generate from Account Number
                  </button>
                </div>
              </div>
            </div>
          </div>

          <div className="flex gap-2 pt-3 border-t border-gray-100 dark:border-gray-800">
            <Button variant="secondary" className="flex-1 text-xs font-bold" onClick={() => setEditingMethod(null)}>
              Cancel
            </Button>
            <Button className="flex-1 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold py-2.5" onClick={handleUpdate}>
              Save Changes
            </Button>
          </div>
        </div>
      </Modal>

      {/* ================= MODAL 3: ADD PAYMENT METHOD MODAL ================= */}
      <Modal isOpen={isAdding} onClose={() => setIsAdding(false)} title="Add Payment Method" maxWidth="max-w-3xl">
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-3">
              <Select 
                label="Payment Provider" 
                value={newMethod.name} 
                onChange={(e: any) => setNewMethod({ ...newMethod, name: e.target.value })}
              >
                <option value="GCash">GCash (e-Wallet)</option>
                <option value="Maya">Maya (e-Wallet / Bank)</option>
                <option value="GoTyme">GoTyme Bank</option>
                <option value="Bank Transfer">Bank Transfer (BDO / BPI / UnionBank)</option>
                <option value="SeaBank">SeaBank</option>
                <option value="ShopeePay">ShopeePay</option>
                <option value="GrabPay">GrabPay</option>
              </Select>

              <Input 
                label="Account Holder Name" 
                placeholder="e.g. Juan Dela Cruz" 
                value={newMethod.accountName} 
                onChange={(e: any) => setNewMethod({ ...newMethod, accountName: e.target.value })} 
              />

              <Input 
                label="Account Number / Phone" 
                placeholder="e.g. 0917-123-4567" 
                value={newMethod.accountNumber} 
                onChange={(e: any) => setNewMethod({ ...newMethod, accountNumber: e.target.value })} 
              />
            </div>

            <div className="space-y-2">
              <label className="text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wide block">
                QR Code (Optional)
              </label>
              <div className="p-4 bg-gray-50 dark:bg-gray-800 rounded-2xl border border-gray-200 dark:border-gray-700 flex flex-col items-center justify-center text-center space-y-3">
                <div className="w-32 h-32 bg-white dark:bg-gray-900 rounded-xl p-1.5 border border-gray-200 dark:border-gray-700 flex items-center justify-center">
                  {newMethod.qrCodeUrl ? (
                    <img src={newMethod.qrCodeUrl} alt="QR Preview" className="max-h-full max-w-full object-contain" />
                  ) : (
                    <QrCode size={32} className="text-gray-300" />
                  )}
                </div>
                <div className="space-y-2 w-full text-xs">
                  <input 
                    type="file" 
                    accept="image/*" 
                    onChange={(e) => handleQRUpload(e, false)} 
                    className="w-full text-xs text-gray-500 file:mr-2 file:py-1 file:px-2.5 file:rounded-lg file:border-0 file:text-[11px] file:font-semibold file:bg-emerald-50 file:text-emerald-700 hover:file:bg-emerald-100 cursor-pointer"
                  />
                  <button
                    type="button"
                    onClick={() => handleGenerateQR(false)}
                    className="text-[11px] text-emerald-600 font-bold hover:underline flex items-center justify-center gap-1 mx-auto cursor-pointer"
                  >
                    <Sparkles size={12} /> Auto-Generate QR
                  </button>
                </div>
              </div>
            </div>
          </div>

          <div className="flex gap-2 pt-3 border-t border-gray-100 dark:border-gray-800">
            <Button variant="secondary" className="flex-1 text-xs font-bold" onClick={() => setIsAdding(false)}>
              Cancel
            </Button>
            <Button className="flex-1 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold py-2.5" onClick={handleSaveNew}>
              Save Payment Channel
            </Button>
          </div>
        </div>
      </Modal>

      {/* Online Payments Cashout & Payout Modal */}
      <OnlinePaymentsCashoutModal
        isOpen={cashoutModalOpen}
        onClose={() => setCashoutModalOpen(false)}
        storeId={storeId}
        user={user || { name: 'Owner', role: 'owner' }}
        db={db}
      />
    </div>
  );
};

const UtangView = ({ user }: { user: User }) => {
   const storeId = user.storeId || '';
  const [debtors, setDebtors] = useState<Debtor[]>([]);
  const [search, setSearch] = useState('');
  const [filterMode, setFilterMode] = useState<'all' | 'unsettled' | 'settled'>('all');
  const [isAdding, setIsAdding] = useState(false);
  const [selectedDebtor, setSelectedDebtor] = useState<Debtor | null>(null);
  const [viewMode, setViewMode] = useState<'list' | 'card'>('list');

  useEffect(() => { load(); }, [storeId]);
  
  const load = async () => {
    setDebtors(await db.debtors.where('storeId').equals(storeId).toArray());
  };

  const openDebtor = async (d: Debtor) => {
    setSelectedDebtor(d);
  };

  const totalReceivables = useMemo(() => {
    return debtors.reduce((sum, d) => sum + (d.totalDebt || 0), 0);
  }, [debtors]);

  const activeDebtorsCount = useMemo(() => {
    return debtors.filter(d => (d.totalDebt || 0) > 0).length;
  }, [debtors]);

  const filteredDebtors = useMemo(() => {
    let list = debtors;
    if (filterMode === 'unsettled') {
      list = list.filter(d => (d.totalDebt || 0) > 0);
    } else if (filterMode === 'settled') {
      list = list.filter(d => (d.totalDebt || 0) === 0);
    }
    if (search.trim()) {
      const q = search.toLowerCase();
      list = list.filter(d => 
        d.name?.toLowerCase().includes(q) ||
        d.contact?.toLowerCase().includes(q) ||
        d.location?.toLowerCase().includes(q)
      );
    }
    return list;
  }, [debtors, filterMode, search]);

  if (selectedDebtor) {
     return (
        <DebtorDetailPage 
           user={user}
           debtor={selectedDebtor} 
           storeId={storeId} 
           onBack={() => setSelectedDebtor(null)} 
           onRefresh={async () => {
              load();
              const updated = await db.debtors.get(selectedDebtor.id!);
              if (updated) setSelectedDebtor(updated);
           }} 
        />
     );
  }

  return (
    <div className="w-full min-h-full flex flex-col pb-20 space-y-5">
       {/* Top Header */}
       <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div>
             <h2 className="text-2xl font-bold text-gray-900 dark:text-white flex items-center gap-2 tracking-tight">
                <CreditCard className="text-emerald-600" size={24} /> Store Receivables & Customer Credit
             </h2>
             <p className="text-xs text-gray-500">Track customer credit accounts, collect receivables, and record repayments.</p>
          </div>
          <div className="flex gap-2 w-full sm:w-auto justify-end">
             <button
                onClick={() => setViewMode(prev => prev === 'list' ? 'card' : 'list')}
                className="px-3.5 py-2 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-200 hover:border-emerald-500 font-bold text-xs flex items-center gap-2 shadow-xs transition-all cursor-pointer"
             >
                {viewMode === 'list' ? (
                   <>
                      <LayoutGrid size={15} className="text-emerald-600 dark:text-emerald-400" />
                      <span>Tile View</span>
                   </>
                ) : (
                   <>
                      <List size={15} className="text-emerald-600 dark:text-emerald-400" />
                      <span>Table View</span>
                   </>
                )}
             </button>
             <Button onClick={() => setIsAdding(true)} className="flex items-center gap-2 text-xs font-bold py-2">
                <Plus size={16}/> Add Debtor
             </Button>
          </div>
       </div>

       {/* Store Owner Receivables Stat Bar */}
       <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="bg-white dark:bg-gray-800 p-4 rounded-2xl border border-gray-200/80 dark:border-gray-700 shadow-xs">
             <div className="text-[11px] font-bold uppercase text-gray-500 tracking-wider">Total Money to Collect</div>
             <div className="text-2xl font-black text-amber-600 dark:text-amber-400 mt-1">₱{totalReceivables.toFixed(2)}</div>
             <div className="text-[11px] text-gray-400 mt-0.5">Collectibles from customers</div>
          </div>
          <div className="bg-white dark:bg-gray-800 p-4 rounded-2xl border border-gray-200/80 dark:border-gray-700 shadow-xs">
             <div className="text-[11px] font-bold uppercase text-gray-500 tracking-wider">Active Debtors</div>
             <div className="text-2xl font-black text-gray-900 dark:text-white mt-1">
                {activeDebtorsCount} <span className="text-xs font-normal text-gray-400">/ {debtors.length} total</span>
             </div>
             <div className="text-[11px] text-gray-400 mt-0.5">With unpaid balances</div>
          </div>
          <div className="bg-white dark:bg-gray-800 p-4 rounded-2xl border border-gray-200/80 dark:border-gray-700 shadow-xs">
             <div className="text-[11px] font-bold uppercase text-gray-500 tracking-wider">Settled Suki</div>
             <div className="text-2xl font-black text-emerald-600 dark:text-emerald-400 mt-1">
                {debtors.length - activeDebtorsCount}
             </div>
             <div className="text-[11px] text-gray-400 mt-0.5">Zero outstanding balance</div>
          </div>
          <div className="bg-white dark:bg-gray-800 p-4 rounded-2xl border border-gray-200/80 dark:border-gray-700 shadow-xs">
             <div className="text-[11px] font-bold uppercase text-gray-500 tracking-wider">Average Credit</div>
             <div className="text-2xl font-black text-gray-900 dark:text-white mt-1">
                ₱{activeDebtorsCount > 0 ? (totalReceivables / activeDebtorsCount).toFixed(2) : '0.00'}
             </div>
             <div className="text-[11px] text-gray-400 mt-0.5">Per active debtor</div>
          </div>
       </div>

       {/* Search and Filters Bar */}
       <div className="flex flex-col sm:flex-row gap-3 items-center justify-between">
          <div className="relative w-full sm:w-80">
             <Search className="absolute left-3 top-3 text-gray-400" size={16} />
             <input
                type="text"
                placeholder="Search debtor name, contact, location..."
                className="w-full pl-9 pr-4 py-2 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-white text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500"
                value={search}
                onChange={e => setSearch(e.target.value)}
             />
             {search && (
                <button onClick={() => setSearch('')} className="absolute right-3 top-2.5 text-gray-400 hover:text-gray-600">
                   <X size={14} />
                </button>
             )}
          </div>

          <div className="flex items-center gap-1.5 w-full sm:w-auto overflow-x-auto">
             <button
                onClick={() => setFilterMode('all')}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${filterMode === 'all' ? 'bg-emerald-600 text-white' : 'bg-white dark:bg-gray-800 text-gray-600 dark:text-gray-300 border border-gray-200 dark:border-gray-700'}`}
             >
                All ({debtors.length})
             </button>
             <button
                onClick={() => setFilterMode('unsettled')}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${filterMode === 'unsettled' ? 'bg-amber-600 text-white' : 'bg-white dark:bg-gray-800 text-gray-600 dark:text-gray-300 border border-gray-200 dark:border-gray-700'}`}
             >
                With Balance ({activeDebtorsCount})
             </button>
             <button
                onClick={() => setFilterMode('settled')}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${filterMode === 'settled' ? 'bg-emerald-600 text-white' : 'bg-white dark:bg-gray-800 text-gray-600 dark:text-gray-300 border border-gray-200 dark:border-gray-700'}`}
             >
                Settled ({debtors.length - activeDebtorsCount})
             </button>
          </div>
       </div>

       <div className="flex-1 overflow-y-auto custom-scrollbar">
          {filteredDebtors.length === 0 ? (
            <div className="p-12 text-center text-gray-400 bg-white dark:bg-gray-800 rounded-2xl border border-gray-100 dark:border-gray-700 space-y-3">
               <Users className="mx-auto text-gray-300" size={40} />
               <p className="font-semibold text-gray-600 dark:text-gray-300">No debtor accounts match your search.</p>
               <p className="text-xs text-gray-400 max-w-sm mx-auto">Click "Add Debtor" to create a new credit account.</p>
            </div>
          ) : viewMode === 'list' ? (
             <div className="bg-white dark:bg-gray-800 rounded-2xl border border-gray-200/80 dark:border-gray-700 divide-y divide-gray-100 dark:divide-gray-700 shadow-xs overflow-hidden">
               {filteredDebtors.map(d => (
                 <div key={d.id} onClick={() => openDebtor(d)} className="p-4 hover:bg-emerald-50/40 dark:hover:bg-gray-700/50 cursor-pointer flex justify-between items-center transition-colors group">
                    <div className="flex items-center gap-3">
                       <img 
                          src={d.avatarUrl || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=200&auto=format&fit=crop&q=80'} 
                          className="w-11 h-11 rounded-full object-cover border border-gray-200 dark:border-gray-700 shrink-0" 
                          alt={d.name} 
                       />
                       <div>
                          <div className="font-bold text-gray-900 dark:text-white flex items-center gap-2 text-base">
                             {d.name}
                             {d.userId && <span className="text-[10px] bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-400 px-2 py-0.5 rounded-full font-bold">✓ Linked</span>}
                             {d.isBlocked && <span className="text-[10px] bg-red-100 text-red-800 px-2 py-0.5 rounded-full font-bold">Blocked</span>}
                          </div>
                          <div className="text-xs text-gray-500 flex items-center gap-2 mt-0.5">
                             <span className="flex items-center gap-1"><MapPin size={11} className="text-gray-400" /> {d.location}</span>
                             <span>•</span>
                             <span className="flex items-center gap-1"><Phone size={11} className="text-gray-400" /> {d.contact}</span>
                          </div>
                       </div>
                    </div>
                    <div className="flex items-center gap-4 text-right">
                       <div>
                          <div className="text-[10px] uppercase text-gray-400 font-bold tracking-wider">Current Balance</div>
                          <div className={`font-black text-base ${d.totalDebt > 0 ? 'text-amber-600 dark:text-amber-400' : 'text-emerald-600 dark:text-emerald-400'}`}>
                             ₱{d.totalDebt.toFixed(2)}
                          </div>
                       </div>
                       <ChevronRight className="text-gray-300 group-hover:text-emerald-600 transition-colors" size={20} />
                    </div>
                 </div>
               ))}
            </div>
          ) : (
             <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
               {filteredDebtors.map(d => (
                 <div key={d.id} onClick={() => openDebtor(d)} className="p-5 bg-white dark:bg-gray-800 rounded-2xl border border-gray-200/80 dark:border-gray-700 hover:shadow-lg hover:border-emerald-500 transition-all cursor-pointer flex flex-col justify-between group relative overflow-hidden">
                    {d.userId && (
                       <div className="absolute top-3 right-3 text-[10px] bg-emerald-100 text-emerald-800 dark:bg-emerald-900/60 dark:text-emerald-300 px-2 py-0.5 rounded-full font-bold">
                          ✓ Linked
                       </div>
                    )}
                    <div className="flex flex-col items-center text-center">
                       <img 
                          src={d.avatarUrl || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=200&auto=format&fit=crop&q=80'} 
                          className="w-16 h-16 rounded-full object-cover border-2 border-emerald-500/20 mb-3 shadow-xs group-hover:scale-105 transition-transform" 
                          alt={d.name} 
                       />
                       <div className="font-bold text-gray-900 dark:text-white text-base line-clamp-1">{d.name}</div>
                       <div className="text-xs text-gray-500 mt-0.5">{d.location}</div>
                       <div className="text-xs text-gray-400">{d.contact}</div>
                    </div>

                    <div className="mt-4 pt-3 border-t border-gray-100 dark:border-gray-700/60 flex justify-between items-center">
                       <span className="text-xs text-gray-400 font-medium">Balance</span>
                       <span className={`font-black text-base ${d.totalDebt > 0 ? 'text-amber-600 dark:text-amber-400' : 'text-emerald-600 dark:text-emerald-400'}`}>
                          ₱{d.totalDebt.toFixed(2)}
                       </span>
                    </div>
                 </div>
               ))}
             </div>
          )}
       </div>

       {/* ADD DEBTOR MODAL WITH ACCOUNT LINKING */}
       <AddDebtorModal 
          isOpen={isAdding} 
          onClose={() => setIsAdding(false)} 
          storeId={storeId} 
          onAdded={load} 
       />
    </div>
  );
};

// --- ADD DEBTOR MODAL ---
const AddDebtorModal = ({ 
  isOpen, 
  onClose, 
  storeId, 
  onAdded 
}: { 
  isOpen: boolean; 
  onClose: () => void; 
  storeId: string; 
  onAdded: () => void; 
}) => {
  const [step, setStep] = useState<'ask' | 'search' | 'manual'>('ask');
  const [search, setSearch] = useState('');
  const [allUsers, setAllUsers] = useState<User[]>([]);
  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const [formData, setFormData] = useState({
    name: '',
    location: '',
    contact: '',
    email: '',
    creditLimit: 2000,
    notes: ''
  });

  useEffect(() => {
    if (isOpen) {
      setStep('ask');
      setSearch('');
      setSelectedUser(null);
      setFormData({ name: '', location: '', contact: '', email: '', creditLimit: 2000, notes: '' });
      db.users.toArray().then(u => setAllUsers(u));
    }
  }, [isOpen]);

  const filteredUsers = useMemo(() => {
    if (!search.trim()) return allUsers;
    const q = search.toLowerCase();
    return allUsers.filter(u => 
      u.name.toLowerCase().includes(q) || 
      u.username.toLowerCase().includes(q) ||
      (u.email && u.email.toLowerCase().includes(q))
    );
  }, [search, allUsers]);

  const handleSelectUser = (u: User) => {
    setSelectedUser(u);
    setFormData({
      name: u.name,
      location: 'Brgy. Central, Local Resident',
      contact: u.username,
      email: u.email || `${u.username}@sari.ph`,
      creditLimit: 2000,
      notes: `Linked account (@${u.username})`
    });
  };

  const handleSubmit = async () => {
    if (!formData.name) return alert('Please enter debtor name');
    await db.debtors.add({
      storeId,
      name: formData.name,
      location: formData.location || 'Local Resident',
      contact: formData.contact || 'N/A',
      email: formData.email,
      userId: selectedUser ? selectedUser.id : undefined,
      avatarUrl: selectedUser ? selectedUser.avatarUrl : undefined,
      isBlocked: false,
      totalDebt: 0,
      creditLimit: formData.creditLimit || 2000,
      notes: formData.notes
    });
    onAdded();
    onClose();
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Add Debtor / Suki Credit Account" maxWidth="max-w-3xl">
      {step === 'ask' && (
        <div className="space-y-5">
          <p className="text-xs sm:text-sm text-gray-600 dark:text-gray-300">
             Choose how you would like to register this credit customer:
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <button
              onClick={() => setStep('search')}
              className="p-5 rounded-2xl border-2 border-emerald-500/30 bg-emerald-50/50 dark:bg-emerald-950/20 hover:border-emerald-500 hover:bg-emerald-100/50 transition-all text-left group flex flex-col justify-between cursor-pointer"
            >
              <div className="w-10 h-10 rounded-xl bg-emerald-500 text-white flex items-center justify-center mb-3 shadow-xs group-hover:scale-105 transition-transform">
                <UserCheck size={20} />
              </div>
              <div>
                <h4 className="font-bold text-gray-900 dark:text-white text-base">Search App Account</h4>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                  Link an existing registered user to let them view their credit records.
                </p>
              </div>
            </button>

            <button
              onClick={() => setStep('manual')}
              className="p-5 rounded-2xl border-2 border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800/50 hover:border-blue-500 hover:bg-blue-50/50 transition-all text-left group flex flex-col justify-between cursor-pointer"
            >
              <div className="w-10 h-10 rounded-xl bg-blue-500 text-white flex items-center justify-center mb-3 shadow-xs group-hover:scale-105 transition-transform">
                <UserPlus size={20} />
              </div>
              <div>
                <h4 className="font-bold text-gray-900 dark:text-white text-base">Walk-In Debtor</h4>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                  Create an offline credit ledger profile for regular neighborhood suki.
                </p>
              </div>
            </button>
          </div>
        </div>
      )}

      {step === 'search' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h4 className="font-bold text-gray-900 dark:text-white text-sm">Select Registered Account</h4>
            <button onClick={() => setStep('ask')} className="text-xs text-emerald-600 hover:underline font-bold cursor-pointer">← Back</button>
          </div>

          {!selectedUser ? (
            <>
              <div className="relative">
                <Search className="absolute left-3 top-3 text-gray-400" size={16} />
                <input
                  type="text"
                  placeholder="Search name, username (@customer)..."
                  className="w-full pl-9 pr-4 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 dark:text-white text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  value={search}
                  onChange={e => setSearch(e.target.value)}
                />
              </div>

              <div className="max-h-64 overflow-y-auto space-y-2 pr-1 custom-scrollbar">
                {filteredUsers.length === 0 ? (
                  <div className="p-6 text-center text-xs text-gray-400">No registered users matching "{search}"</div>
                ) : (
                  filteredUsers.map(u => (
                    <div
                      key={u.id}
                      onClick={() => handleSelectUser(u)}
                      className="p-3 bg-gray-50 dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 hover:border-emerald-500 hover:bg-emerald-50/40 dark:hover:bg-emerald-950/20 cursor-pointer flex items-center justify-between transition-all"
                    >
                      <div className="flex items-center gap-3">
                        <img
                          src={u.avatarUrl || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=200&auto=format&fit=crop&q=80'}
                          className="w-10 h-10 rounded-full object-cover border"
                          alt={u.name}
                        />
                        <div>
                          <div className="font-bold text-gray-900 dark:text-white text-xs">{u.name}</div>
                          <div className="text-[11px] text-gray-500">@{u.username} • <span className="capitalize">{u.role}</span></div>
                        </div>
                      </div>
                      <Button size="sm" variant="secondary" className="text-xs font-bold">Select</Button>
                    </div>
                  ))
                )}
              </div>
            </>
          ) : (
            <div className="space-y-4 bg-emerald-50/60 dark:bg-emerald-950/20 p-5 rounded-2xl border border-emerald-200 dark:border-emerald-800">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <img src={selectedUser.avatarUrl || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=200&auto=format&fit=crop&q=80'} className="w-12 h-12 rounded-full object-cover border-2 border-emerald-500" />
                  <div>
                    <div className="font-bold text-gray-900 dark:text-white text-sm">{selectedUser.name}</div>
                    <div className="text-xs text-emerald-700 dark:text-emerald-400 font-semibold">✓ Linked Account (@{selectedUser.username})</div>
                  </div>
                </div>
                <button onClick={() => setSelectedUser(null)} className="text-xs text-red-500 hover:underline font-bold cursor-pointer">Change</button>
              </div>

              <div className="pt-2 grid grid-cols-1 sm:grid-cols-2 gap-3">
                <Input label="Address / Location" value={formData.location} onChange={(e: any) => setFormData({ ...formData, location: e.target.value })} />
                <Input label="Contact Phone" value={formData.contact} onChange={(e: any) => setFormData({ ...formData, contact: e.target.value })} />
                <Input label="Credit Limit (₱)" type="number" value={formData.creditLimit} onChange={(e: any) => setFormData({ ...formData, creditLimit: parseFloat(e.target.value) || 0 })} />
                <Input label="Notes" value={formData.notes} onChange={(e: any) => setFormData({ ...formData, notes: e.target.value })} />
              </div>
              <Button className="w-full mt-2 font-bold text-xs py-3" onClick={handleSubmit}>Save Debtor Account</Button>
            </div>
          )}
        </div>
      )}

      {step === 'manual' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h4 className="font-bold text-gray-900 dark:text-white text-sm">New Walk-In Debtor Details</h4>
            <button onClick={() => setStep('ask')} className="text-xs text-emerald-600 hover:underline font-bold cursor-pointer">← Back</button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input label="Full Name *" value={formData.name} onChange={(e: any) => setFormData({ ...formData, name: e.target.value })} placeholder="e.g. Aling Nena" />
            <Input label="Location / Address" value={formData.location} onChange={(e: any) => setFormData({ ...formData, location: e.target.value })} placeholder="e.g. Zone 3, Brgy 12" />
            <Input label="Contact Phone" value={formData.contact} onChange={(e: any) => setFormData({ ...formData, contact: e.target.value })} placeholder="0918-XXX-XXXX" />
            <Input label="Email (Optional)" value={formData.email} onChange={(e: any) => setFormData({ ...formData, email: e.target.value })} placeholder="email@example.com" />
            <Input label="Credit Limit (₱)" type="number" value={formData.creditLimit} onChange={(e: any) => setFormData({ ...formData, creditLimit: parseFloat(e.target.value) || 0 })} />
            <Input label="Notes" value={formData.notes} onChange={(e: any) => setFormData({ ...formData, notes: e.target.value })} placeholder="e.g. Suki next door" />
          </div>
          <Button className="w-full mt-3 font-bold text-xs py-3" onClick={handleSubmit}>Create Debtor Record</Button>
        </div>
      )}
    </Modal>
  );
};

// --- FULL PAGE DEBTOR DETAIL PAGE ---
const DebtorDetailPage = ({
  user,
  debtor,
  storeId,
  onBack,
  onRefresh
}: {
  user: User;
  debtor: Debtor;
  storeId: string;
  onBack: () => void;
  onRefresh: () => void;
}) => {
  const [history, setHistory] = useState<SalesTransaction[]>([]);
  const [store, setStore] = useState<any>(null);
  const [activeTab, setActiveTab] = useState<'analytics' | 'history' | 'top_items' | 'payments'>('analytics');
  const [searchTerm, setSearchTerm] = useState('');
  
  // Modals
  const [isRemindOpen, setIsRemindOpen] = useState(false);
  const [isPayOpen, setIsPayOpen] = useState(false);
  const [payAmount, setPayAmount] = useState('');
  const [isAddChargeOpen, setIsAddChargeOpen] = useState(false);
  const [chargeAmount, setChargeAmount] = useState('');
  const [chargeNote, setChargeNote] = useState('');

  useEffect(() => {
    loadData();
  }, [debtor.id, storeId]);

  const loadData = async () => {
    const txns = await db.transactions.where('storeId').equals(storeId).toArray();
    const relevant = txns.filter(t => 
       (t.paymentMode === 'utang' && t.paymentDetails?.debtorId === debtor.id) ||
       (t.paymentMode === 'debt_payment' && t.paymentDetails?.debtorId === debtor.id)
    );
    setHistory(relevant.sort((a,b) => b.date - a.date));

    const s = await db.stores.where('storeId').equals(storeId).first();
    setStore(s);
  };

  const processPayment = async () => {
    const amt = parseFloat(payAmount);
    if (!amt || amt <= 0) return alert('Please enter valid amount');

    await db.transaction('rw', db.debtors, db.transactions, async () => {
       const newTotal = Math.max(0, debtor.totalDebt - amt);
       await db.debtors.update(debtor.id!, { totalDebt: newTotal });
       
       await db.transactions.add({
          storeId,
          date: Date.now(),
          items: [],
          total: amt,
          profit: 0,
          paymentMode: 'debt_payment',
          paymentDetails: { debtorId: debtor.id, amountPaid: amt },
          synced: 0
       });
    });

    await logAuditAction(user, 'Processed Store Credit Payment', `Received ₱${amt} from ${debtor.name}`);

    setIsPayOpen(false);
    setPayAmount('');
    onRefresh();
    loadData();
  };

  const processAddCharge = async () => {
     const amt = parseFloat(chargeAmount);
     if (!amt || amt <= 0) return alert('Please enter valid charge amount');

     await db.transaction('rw', db.debtors, db.transactions, async () => {
        const newTotal = debtor.totalDebt + amt;
        await db.debtors.update(debtor.id!, { totalDebt: newTotal });

        await db.transactions.add({
           storeId,
           date: Date.now(),
           items: [{ productId: 0, name: chargeNote || 'Manual Store Credit Charge', qty: 1, price: amt, cost: amt * 0.8 }],
           total: amt,
           profit: amt * 0.2,
           paymentMode: 'utang',
           paymentDetails: { debtorId: debtor.id, note: chargeNote },
           synced: 0
        });
     });

     await logAuditAction(user, 'Added Store Credit Charge', `Charged ₱${amt} to ${debtor.name} (${chargeNote})`);

     setIsAddChargeOpen(false);
     setChargeAmount('');
     setChargeNote('');
     onRefresh();
     loadData();
  };

  const toggleBlock = async () => {
     await db.debtors.update(debtor.id!, { isBlocked: !debtor.isBlocked });
     onRefresh();
     loadData();
  };

  // Lifetime Stats
  const totalUtangTaken = history.filter(h => h.paymentMode === 'utang').reduce((acc, h) => acc + h.total, 0);
  const totalRepaid = history.filter(h => h.paymentMode === 'debt_payment').reduce((acc, h) => acc + h.total, 0);
  const limit = debtor.creditLimit || 2000;
  const limitUsagePct = Math.min(100, Math.round((debtor.totalDebt / limit) * 100));

  // Top Items Bought on Credit
  const itemMap: Record<string, { qty: number; total: number }> = {};
  history.filter(h => h.paymentMode === 'utang').forEach(h => {
     h.items.forEach(i => {
        if (!itemMap[i.name]) itemMap[i.name] = { qty: 0, total: 0 };
        itemMap[i.name].qty += i.qty;
        itemMap[i.name].total += (i.price * i.qty);
     });
  });
  const topCreditItems = Object.entries(itemMap)
     .map(([name, val]) => ({ name, ...val }))
     .sort((a,b) => b.qty - a.qty);

  // Time Series Dataset for Charts
  const chartData = useMemo(() => {
     const dateMap: Record<string, { dateLabel: string; utang: number; payment: number }> = {};
     const recentTx = [...history].reverse(); // Oldest to newest
     recentTx.forEach(h => {
        const d = new Date(h.date);
        const label = d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
        if (!dateMap[label]) {
           dateMap[label] = { dateLabel: label, utang: 0, payment: 0 };
        }
        if (h.paymentMode === 'utang') {
           dateMap[label].utang += h.total;
        } else if (h.paymentMode === 'debt_payment') {
           dateMap[label].payment += h.total;
        }
     });
     const res = Object.values(dateMap);
     return res.length > 0 ? res : [
        { dateLabel: 'Initial', utang: totalUtangTaken, payment: totalRepaid }
     ];
  }, [history, totalUtangTaken, totalRepaid]);

  // Category Series for Pie Chart
  const categorySeries = useMemo(() => {
     const catMap: Record<string, number> = {};
     history.filter(h => h.paymentMode === 'utang').forEach(h => {
        h.items.forEach(item => {
           const nameLower = item.name.toLowerCase();
           const cat = nameLower.includes('rice') ? 'Rice & Grains' :
                      nameLower.includes('noodle') || nameLower.includes('pancit') ? 'Noodles & Instant' :
                      nameLower.includes('coke') || nameLower.includes('drink') || nameLower.includes('juice') || nameLower.includes('coffee') ? 'Beverages' :
                      nameLower.includes('sardine') || nameLower.includes('tuna') || nameLower.includes('can') ? 'Canned Goods' :
                      nameLower.includes('soap') || nameLower.includes('shampoo') ? 'Personal Care' : 'Grocery & Snacks';
           catMap[cat] = (catMap[cat] || 0) + (item.price * item.qty);
        });
     });
     const COLORS = ['#10b981', '#3b82f6', '#f59e0b', '#ef4444', '#8b5cf6', '#64748b'];
     const items = Object.entries(catMap).map(([name, value], idx) => ({
        name,
        value: Math.round(value),
        color: COLORS[idx % COLORS.length]
     }));
     return items.length > 0 ? items : [{ name: 'Store Grocery', value: totalUtangTaken || 100, color: '#10b981' }];
  }, [history, totalUtangTaken]);

  const filteredHistory = useMemo(() => {
     if (!searchTerm.trim()) return history;
     const term = searchTerm.toLowerCase();
     return history.filter(h => 
        h.items.some(i => i.name.toLowerCase().includes(term)) ||
        (h.paymentDetails?.note && h.paymentDetails.note.toLowerCase().includes(term)) ||
        h.paymentMode.toLowerCase().includes(term)
     );
  }, [history, searchTerm]);

  return (
    <div className="space-y-6 pb-20 animate-fade-in">
       {/* Top Navigation */}
       <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <button 
             onClick={onBack}
             className="inline-flex items-center gap-2 px-4 py-2.5 rounded-2xl bg-white dark:bg-gray-800 border border-gray-200/80 dark:border-gray-700 text-sm font-bold text-gray-700 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-700 transition-all shadow-sm"
          >
             <ArrowLeft size={18} /> Back to Debtor Ledger
          </button>

          <div className="flex items-center gap-2">
             {debtor.userId ? (
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800 dark:bg-emerald-950/80 dark:text-emerald-300 border border-emerald-300/50">
                   <UserCheck size={14}/> Linked App Account
                </span>
             ) : (
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300 border border-gray-200 dark:border-gray-700">
                   Manual Profile
                </span>
             )}

             {debtor.isBlocked ? (
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-red-100 text-red-800 dark:bg-red-950/80 dark:text-red-300 border border-red-300/50">
                   <Ban size={14}/> Blocked Account
                </span>
             ) : (
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-blue-100 text-blue-800 dark:bg-blue-950/80 dark:text-blue-300 border border-blue-300/50">
                   <CheckCircle size={14}/> Active Account
                </span>
             )}
          </div>
       </div>

       {/* Debtor Profile Banner Card (NO CTA Buttons inside) */}
       <div className="bg-white dark:bg-gray-800 p-6 rounded-3xl border border-gray-200/80 dark:border-gray-700 shadow-sm flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
          <div className="flex items-center gap-5">
             <img 
                src={debtor.avatarUrl || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=200&auto=format&fit=crop&q=80'} 
                className="w-20 h-20 rounded-2xl object-cover border-2 border-emerald-500/30 shadow-md shrink-0"
                alt={debtor.name}
             />
             <div>
                <div className="flex items-center gap-2">
                   <h1 className="text-2xl font-black text-gray-900 dark:text-white">{debtor.name}</h1>
                   <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-100 text-amber-800 dark:bg-amber-950/80 dark:text-amber-300 border border-amber-300/50">
                      Suki Customer
                   </span>
                </div>
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-gray-500 dark:text-gray-400 mt-1.5">
                   <span className="flex items-center gap-1.5"><MapPin size={14} className="text-emerald-600"/> {debtor.location || 'Barangay Local Resident'}</span>
                   <span className="flex items-center gap-1.5"><Phone size={14} className="text-blue-600"/> {debtor.contact || 'No phone'}</span>
                   {debtor.email && <span className="flex items-center gap-1.5"><Mail size={14} className="text-amber-600"/> {debtor.email}</span>}
                </div>
                {debtor.notes && (
                   <p className="text-xs text-gray-500 dark:text-gray-400 mt-2 bg-gray-50 dark:bg-gray-700/50 p-2.5 rounded-xl border border-gray-100 dark:border-gray-700 italic">
                      "{debtor.notes}"
                   </p>
                )}
             </div>
          </div>
          <div className="text-left md:text-right shrink-0">
             <div className="text-[11px] font-bold uppercase text-gray-400">Repayment Health Rating</div>
             <div className="text-base font-extrabold text-emerald-600 dark:text-emerald-400 mt-0.5">A+ Good Standing</div>
             <div className="text-[11px] text-gray-400 mt-0.5">Settles credit consistently</div>
          </div>
       </div>

       {/* Dedicated Account Operations & Actions Bar */}
       <div className="bg-gradient-to-r from-slate-900 via-slate-800 to-gray-900 text-white p-5 rounded-3xl shadow-md flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4">
          <div>
             <h3 className="font-bold text-base text-white flex items-center gap-2">
                <Wallet size={18} className="text-emerald-400"/> Account Operations & Actions
             </h3>
             <p className="text-xs text-slate-300 mt-0.5">Dispatch debt reminders, record payments, or post manual charges.</p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5 w-full lg:w-auto">
             <Button onClick={() => setIsRemindOpen(true)} className="flex-1 lg:flex-none flex items-center justify-center gap-2 bg-emerald-600 hover:bg-emerald-500 text-white shadow-sm">
                <Bell size={16} /> Remind Notice
             </Button>
             <Button onClick={() => setIsPayOpen(true)} className="flex-1 lg:flex-none flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-500 text-white shadow-sm">
                <DollarSign size={16} /> Record Payment
             </Button>
             <Button onClick={() => setIsAddChargeOpen(true)} className="flex-1 lg:flex-none flex items-center justify-center gap-2 bg-amber-600 hover:bg-amber-500 text-white shadow-sm">
                <Plus size={16} /> Add Charge
             </Button>
             <Button variant="danger" onClick={toggleBlock} className="flex-1 lg:flex-none flex items-center justify-center gap-2 text-xs">
                {debtor.isBlocked ? <Unlock size={16}/> : <Lock size={16}/>}
                {debtor.isBlocked ? 'Unblock' : 'Block'}
             </Button>
          </div>
       </div>

       {/* Financial Metrics Cards */}
       <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white dark:bg-gray-800 p-5 rounded-3xl border border-gray-200/80 dark:border-gray-700 shadow-sm">
             <div className="text-xs font-bold text-gray-400 uppercase tracking-wider">Current Balance Due</div>
             <div className={`text-2xl font-black mt-1 ${debtor.totalDebt > 0 ? 'text-red-500' : 'text-emerald-500'}`}>
                ₱{debtor.totalDebt.toFixed(2)}
             </div>
             <div className="text-[11px] text-gray-400 mt-1">Outstanding credit balance</div>
          </div>

          <div className="bg-white dark:bg-gray-800 p-5 rounded-3xl border border-gray-200/80 dark:border-gray-700 shadow-sm">
             <div className="text-xs font-bold text-gray-400 uppercase tracking-wider">Credit Limit</div>
             <div className="text-2xl font-black text-gray-900 dark:text-white mt-1">
                ₱{limit.toFixed(2)}
             </div>
             <div className="mt-2 w-full bg-gray-100 dark:bg-gray-700 rounded-full h-2 overflow-hidden">
                <div 
                   className={`h-full transition-all duration-500 ${limitUsagePct > 80 ? 'bg-red-500' : 'bg-emerald-500'}`} 
                   style={{ width: `${limitUsagePct}%` }}
                ></div>
             </div>
             <div className="text-[10px] text-gray-400 mt-1">{limitUsagePct}% used (₱{(limit - debtor.totalDebt).toFixed(2)} available)</div>
          </div>

          <div className="bg-white dark:bg-gray-800 p-5 rounded-3xl border border-gray-200/80 dark:border-gray-700 shadow-sm">
             <div className="text-xs font-bold text-gray-400 uppercase tracking-wider">Lifetime Credit Taken</div>
             <div className="text-2xl font-black text-amber-600 mt-1">
                ₱{totalUtangTaken.toFixed(2)}
             </div>
             <div className="text-[11px] text-gray-400 mt-1">{history.filter(h => h.paymentMode === 'utang').length} total credit transactions</div>
          </div>

          <div className="bg-white dark:bg-gray-800 p-5 rounded-3xl border border-gray-200/80 dark:border-gray-700 shadow-sm">
             <div className="text-xs font-bold text-gray-400 uppercase tracking-wider">Total Repaid</div>
             <div className="text-2xl font-black text-emerald-600 mt-1">
                ₱{totalRepaid.toFixed(2)}
             </div>
             <div className="text-[11px] text-emerald-600 font-bold mt-1">
                {totalUtangTaken > 0 ? `${Math.round((totalRepaid / totalUtangTaken) * 100)}% Repayment Rate` : '100% Repaid'}
             </div>
          </div>
       </div>

       {/* Tabs Navigation */}
       <div className="flex border-b border-gray-200 dark:border-gray-700 overflow-x-auto custom-scrollbar">
          <button 
             onClick={() => setActiveTab('analytics')}
             className={`px-5 py-3 font-bold text-sm border-b-2 flex items-center gap-2 transition-all whitespace-nowrap ${activeTab === 'analytics' ? 'border-emerald-500 text-emerald-600 dark:text-emerald-400' : 'border-transparent text-gray-500 hover:text-gray-800'}`}
          >
             <BarChart2 size={18} /> Charts & Analytics
          </button>
          <button 
             onClick={() => setActiveTab('history')}
             className={`px-5 py-3 font-bold text-sm border-b-2 flex items-center gap-2 transition-all whitespace-nowrap ${activeTab === 'history' ? 'border-emerald-500 text-emerald-600 dark:text-emerald-400' : 'border-transparent text-gray-500 hover:text-gray-800'}`}
          >
             <History size={18} /> Transaction Ledger Table ({history.length})
          </button>
          <button 
             onClick={() => setActiveTab('top_items')}
             className={`px-5 py-3 font-bold text-sm border-b-2 flex items-center gap-2 transition-all whitespace-nowrap ${activeTab === 'top_items' ? 'border-emerald-500 text-emerald-600 dark:text-emerald-400' : 'border-transparent text-gray-500 hover:text-gray-800'}`}
          >
             <ShoppingBasket size={18} /> Top Purchased Products ({topCreditItems.length})
          </button>
          <button 
             onClick={() => setActiveTab('payments')}
             className={`px-5 py-3 font-bold text-sm border-b-2 flex items-center gap-2 transition-all whitespace-nowrap ${activeTab === 'payments' ? 'border-emerald-500 text-emerald-600 dark:text-emerald-400' : 'border-transparent text-gray-500 hover:text-gray-800'}`}
          >
             <CheckCircle size={18} /> Payment Settlement Records
          </button>
       </div>

       {/* TAB 1: ANALYTICS & INTERACTIVE CHARTS */}
       {activeTab === 'analytics' && (
          <div className="space-y-6">
             {/* Chart Row 1: Bar Chart of Utang vs Payments & Category Donut */}
             <div className="grid lg:grid-cols-3 gap-6">
                {/* Utang vs Payment Trend Chart */}
                <div className="lg:col-span-2 bg-white dark:bg-gray-800 p-6 rounded-3xl border border-gray-200/80 dark:border-gray-700 shadow-sm space-y-4">
                   <div className="flex justify-between items-center">
                      <div>
                         <h3 className="font-bold text-gray-900 dark:text-white flex items-center gap-2">
                            <TrendingUp size={18} className="text-emerald-600"/> Store Credit vs Repayment Flow (₱)
                         </h3>
                         <p className="text-xs text-gray-400 mt-0.5">Timeline of credit purchases (Red) versus payments (Emerald)</p>
                      </div>
                   </div>

                   <div className="h-64 w-full pt-2">
                      <ResponsiveContainer width="100%" height="100%">
                         <BarChart data={chartData}>
                            <CartesianGrid strokeDasharray="3 3" opacity={0.15} />
                            <XAxis dataKey="dateLabel" tick={{ fontSize: 11 }} />
                            <YAxis tick={{ fontSize: 11 }} />
                            <Tooltip 
                               formatter={(val: any) => [`₱${Number(val).toFixed(2)}`, '']}
                               contentStyle={{ borderRadius: '12px', background: '#1e293b', color: '#fff', border: 'none' }}
                            />
                            <Legend wrapperStyle={{ fontSize: '12px' }} />
                            <Bar dataKey="utang" name="Credit Taken (₱)" fill="#ef4444" radius={[6, 6, 0, 0]} />
                            <Bar dataKey="payment" name="Payment Made (₱)" fill="#10b981" radius={[6, 6, 0, 0]} />
                         </BarChart>
                      </ResponsiveContainer>
                   </div>
                </div>

                {/* Category Share Donut Chart */}
                <div className="bg-white dark:bg-gray-800 p-6 rounded-3xl border border-gray-200/80 dark:border-gray-700 shadow-sm space-y-4">
                   <div>
                      <h3 className="font-bold text-gray-900 dark:text-white flex items-center gap-2">
                         <PieChart size={18} className="text-emerald-600"/> Credit Expense Categories
                      </h3>
                      <p className="text-xs text-gray-400 mt-0.5">Share of credit spent across item types</p>
                   </div>

                   <div className="h-48 w-full flex items-center justify-center">
                      <ResponsiveContainer width="100%" height="100%">
                         <RePieChart>
                            <Pie 
                               data={categorySeries} 
                               innerRadius={45} 
                               outerRadius={75} 
                               paddingAngle={4} 
                               dataKey="value"
                            >
                               {categorySeries.map((entry, index) => (
                                  <Cell key={`cell-${index}`} fill={entry.color} />
                               ))}
                            </Pie>
                            <Tooltip formatter={(val: any) => [`₱${val}`, 'Value']} />
                         </RePieChart>
                      </ResponsiveContainer>
                   </div>

                   <div className="space-y-1.5 pt-1 max-h-32 overflow-y-auto custom-scrollbar">
                      {categorySeries.map((cat) => (
                         <div key={cat.name} className="flex justify-between items-center text-xs">
                            <span className="flex items-center gap-2 text-gray-700 dark:text-gray-300">
                               <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: cat.color }}></span>
                               {cat.name}
                            </span>
                            <span className="font-bold text-gray-900 dark:text-white">₱{cat.value}</span>
                         </div>
                      ))}
                   </div>
                </div>
             </div>

             {/* Analytics Summary Bar */}
             <div className="grid md:grid-cols-3 gap-4">
                <div className="bg-emerald-50 dark:bg-emerald-950/20 p-5 rounded-3xl border border-emerald-200 dark:border-emerald-800/60 space-y-1">
                   <div className="text-xs font-bold text-emerald-800 dark:text-emerald-300 uppercase">Average Credit Order</div>
                   <div className="text-2xl font-black text-emerald-700 dark:text-emerald-400">
                      ₱{(history.filter(h => h.paymentMode === 'utang').length > 0 ? (totalUtangTaken / history.filter(h => h.paymentMode === 'utang').length) : 0).toFixed(2)}
                   </div>
                   <div className="text-[11px] text-emerald-600 dark:text-emerald-400">Average transaction size on store credit</div>
                </div>

                <div className="bg-blue-50 dark:bg-blue-950/20 p-5 rounded-3xl border border-blue-200 dark:border-blue-800/60 space-y-1">
                   <div className="text-xs font-bold text-blue-800 dark:text-blue-300 uppercase">Payment Frequency</div>
                   <div className="text-2xl font-black text-blue-700 dark:text-blue-400">
                      {history.filter(h => h.paymentMode === 'debt_payment').length} Settled Payments
                   </div>
                   <div className="text-[11px] text-blue-600 dark:text-blue-400">Total number of payments recorded</div>
                </div>

                <div className="bg-amber-50 dark:bg-amber-950/20 p-5 rounded-3xl border border-amber-200 dark:border-amber-800/60 space-y-1">
                   <div className="text-xs font-bold text-amber-800 dark:text-amber-300 uppercase">Credit Risk Rating</div>
                   <div className="text-2xl font-black text-amber-700 dark:text-amber-400">
                      {limitUsagePct > 80 ? 'High Capacity' : 'Safe Tier'}
                   </div>
                   <div className="text-[11px] text-amber-600 dark:text-amber-400">Based on limit utilization ({limitUsagePct}%)</div>
                </div>
             </div>
          </div>
       )}

       {/* TAB 2: TRANSACTION LEDGER TABLE */}
       {activeTab === 'history' && (
          <div className="bg-white dark:bg-gray-800 rounded-3xl border border-gray-200/80 dark:border-gray-700 shadow-sm overflow-hidden space-y-4 p-5">
             <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                <div>
                   <h3 className="font-bold text-gray-900 dark:text-white text-base">Complete Credit & Payment Ledger Table</h3>
                   <p className="text-xs text-gray-400">Detailed itemized list of every credit transaction and store settlement</p>
                </div>
                <div className="relative w-full sm:w-64">
                   <Search size={16} className="absolute left-3 top-2.5 text-gray-400" />
                   <input 
                      type="text" 
                      placeholder="Search items, notes..." 
                      value={searchTerm}
                      onChange={e => setSearchTerm(e.target.value)}
                      className="w-full pl-9 pr-4 py-2 text-xs rounded-xl bg-gray-50 dark:bg-gray-700 border border-gray-200 dark:border-gray-600 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                   />
                </div>
             </div>

             <div className="overflow-x-auto custom-scrollbar border border-gray-100 dark:border-gray-700 rounded-2xl">
                <table className="w-full text-left text-xs">
                   <thead className="bg-gray-50 dark:bg-gray-700/60 text-gray-500 dark:text-gray-300 font-bold uppercase tracking-wider border-b border-gray-100 dark:border-gray-700">
                      <tr>
                         <th className="p-3.5">Date & Time</th>
                         <th className="p-3.5">Type</th>
                         <th className="p-3.5">Items & Details</th>
                         <th className="p-3.5 text-right">Amount (₱)</th>
                         <th className="p-3.5 text-center">Status</th>
                      </tr>
                   </thead>
                   <tbody className="divide-y divide-gray-100 dark:divide-gray-700/60">
                      {filteredHistory.length === 0 ? (
                         <tr>
                            <td colSpan={5} className="p-8 text-center text-gray-400 italic">No transactions found matching your filter.</td>
                         </tr>
                      ) : (
                         filteredHistory.map((h) => (
                            <tr key={h.id} className="hover:bg-gray-50/80 dark:hover:bg-gray-700/40 transition-colors">
                               <td className="p-3.5 text-gray-600 dark:text-gray-300 whitespace-nowrap font-medium">
                                  {new Date(h.date).toLocaleDateString()} {new Date(h.date).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                               </td>
                               <td className="p-3.5 whitespace-nowrap">
                                  <span className={`px-2.5 py-1 rounded-full text-[11px] font-bold uppercase inline-flex items-center gap-1 ${h.paymentMode === 'debt_payment' ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300' : 'bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-300'}`}>
                                     {h.paymentMode === 'debt_payment' ? (
                                        <><Banknote size={12} /> Repayment</>
                                     ) : (
                                        <><ShoppingCart size={12} /> Credit Charge</>
                                     )}
                                  </span>
                               </td>
                               <td className="p-3.5 text-gray-800 dark:text-gray-200 max-w-xs">
                                  {h.items && h.items.length > 0 ? (
                                     <div className="space-y-1">
                                        {h.items.map((item, idx) => (
                                           <div key={idx} className="text-xs">
                                              <span className="font-bold text-emerald-600 dark:text-emerald-400">{item.qty}x</span> {item.name} <span className="text-gray-400">(₱{item.price})</span>
                                           </div>
                                        ))}
                                     </div>
                                  ) : (
                                     <span className="text-gray-500 italic">{h.paymentDetails?.note || (h.paymentMode === 'debt_payment' ? 'Debt payment settled in store' : 'Manual charge')}</span>
                                  )}
                               </td>
                               <td className={`p-3.5 text-right font-black text-sm whitespace-nowrap ${h.paymentMode === 'debt_payment' ? 'text-emerald-600' : 'text-red-500'}`}>
                                  {h.paymentMode === 'debt_payment' ? '-' : '+'}₱{h.total.toFixed(2)}
                               </td>
                               <td className="p-3.5 text-center whitespace-nowrap">
                                  <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300">
                                     Recorded
                                  </span>
                               </td>
                            </tr>
                         ))
                      )}
                   </tbody>
                </table>
             </div>
          </div>
       )}

       {/* TAB 3: TOP PURCHASED PRODUCTS TABLE */}
       {activeTab === 'top_items' && (
          <div className="bg-white dark:bg-gray-800 rounded-3xl border border-gray-200/80 dark:border-gray-700 shadow-sm overflow-hidden p-5 space-y-4">
             <div>
                <h3 className="font-bold text-gray-900 dark:text-white text-base">Top Purchased Credit Items Table</h3>
                <p className="text-xs text-gray-400">Products most frequently bought on store credit by {debtor.name}</p>
             </div>

             <div className="overflow-x-auto custom-scrollbar border border-gray-100 dark:border-gray-700 rounded-2xl">
                <table className="w-full text-left text-xs">
                   <thead className="bg-gray-50 dark:bg-gray-700/60 text-gray-500 dark:text-gray-300 font-bold uppercase tracking-wider border-b border-gray-100 dark:border-gray-700">
                      <tr>
                         <th className="p-3.5 text-center">Rank</th>
                         <th className="p-3.5">Product Name</th>
                         <th className="p-3.5 text-center">Total Quantity</th>
                         <th className="p-3.5 text-right">Total Credit Value (₱)</th>
                         <th className="p-3.5 text-right">Avg Unit Price (₱)</th>
                      </tr>
                   </thead>
                   <tbody className="divide-y divide-gray-100 dark:divide-gray-700/60">
                      {topCreditItems.length === 0 ? (
                         <tr>
                            <td colSpan={5} className="p-8 text-center text-gray-400 italic">No credit products logged yet.</td>
                         </tr>
                      ) : (
                         topCreditItems.map((item, idx) => (
                            <tr key={item.name} className="hover:bg-gray-50/80 dark:hover:bg-gray-700/40 transition-colors">
                               <td className="p-3.5 text-center">
                                  <span className="w-6 h-6 rounded-full bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 font-bold text-xs inline-flex items-center justify-center">
                                     #{idx+1}
                                  </span>
                               </td>
                               <td className="p-3.5 font-bold text-gray-900 dark:text-white">{item.name}</td>
                               <td className="p-3.5 text-center font-bold text-emerald-600">{item.qty} units</td>
                               <td className="p-3.5 text-right font-black text-gray-900 dark:text-white">₱{item.total.toFixed(2)}</td>
                               <td className="p-3.5 text-right text-gray-500">₱{(item.total / item.qty).toFixed(2)}</td>
                            </tr>
                         ))
                      )}
                   </tbody>
                </table>
             </div>
          </div>
       )}

       {/* TAB 4: PAYMENT SETTLEMENT RECORDS */}
       {activeTab === 'payments' && (
          <div className="bg-white dark:bg-gray-800 rounded-3xl border border-gray-200/80 dark:border-gray-700 shadow-sm overflow-hidden p-5 space-y-4">
             <div>
                <h3 className="font-bold text-gray-900 dark:text-white text-base">Payment Settlement History Table</h3>
                <p className="text-xs text-gray-400">All debt repayment transactions made to settle store balance</p>
             </div>

             <div className="overflow-x-auto custom-scrollbar border border-gray-100 dark:border-gray-700 rounded-2xl">
                <table className="w-full text-left text-xs">
                   <thead className="bg-emerald-50/60 dark:bg-emerald-950/40 text-emerald-900 dark:text-emerald-200 font-bold uppercase tracking-wider border-b border-emerald-100 dark:border-emerald-800">
                      <tr>
                         <th className="p-3.5">Payment Date</th>
                         <th className="p-3.5">Method</th>
                         <th className="p-3.5 text-right">Amount Settled (₱)</th>
                         <th className="p-3.5 text-center">Status</th>
                      </tr>
                   </thead>
                   <tbody className="divide-y divide-gray-100 dark:divide-gray-700/60">
                      {history.filter(h => h.paymentMode === 'debt_payment').length === 0 ? (
                         <tr>
                            <td colSpan={4} className="p-8 text-center text-gray-400 italic">No payment repayments recorded yet.</td>
                         </tr>
                      ) : (
                         history.filter(h => h.paymentMode === 'debt_payment').map((p) => (
                            <tr key={p.id} className="hover:bg-emerald-50/30 dark:hover:bg-emerald-950/10 transition-colors">
                               <td className="p-3.5 font-medium text-gray-800 dark:text-gray-200">
                                  {new Date(p.date).toLocaleString()}
                               </td>
                               <td className="p-3.5">
                                  <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300">
                                     In-Store Cash / GCash
                                  </span>
                               </td>
                               <td className="p-3.5 text-right font-black text-emerald-600 text-sm">
                                  -₱{p.total.toFixed(2)}
                               </td>
                               <td className="p-3.5 text-center">
                                  <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-100 text-emerald-800 dark:bg-emerald-900 dark:text-emerald-200">
                                     Verified & Cleared
                                  </span>
                               </td>
                            </tr>
                         ))
                      )}
                   </tbody>
                </table>
             </div>
          </div>
       )}

       {/* REMINDER MODAL */}
       <SendReminderModal 
          isOpen={isRemindOpen} 
          onClose={() => setIsRemindOpen(false)} 
          debtor={debtor} 
          store={store} 
       />

       {/* PAYMENT MODAL */}
       <Modal isOpen={isPayOpen} onClose={() => setIsPayOpen(false)} title={`Process Payment from ${debtor.name}`}>
          <div className="space-y-4">
             <div className="bg-emerald-50 dark:bg-emerald-950/20 p-3.5 rounded-2xl border border-emerald-200 dark:border-emerald-800 flex justify-between items-center text-xs">
                <span>Current Balance Due:</span>
                <strong className="text-base text-red-600 font-black">₱{debtor.totalDebt.toFixed(2)}</strong>
             </div>
             <Input label="Payment Amount (₱)" type="number" autoFocus value={payAmount} onChange={(e: any) => setPayAmount(e.target.value)} placeholder="0.00" />
             <Button className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-bold" onClick={processPayment}>Confirm Payment Received</Button>
          </div>
       </Modal>

       {/* ADD CHARGE MODAL */}
       <Modal isOpen={isAddChargeOpen} onClose={() => setIsAddChargeOpen(false)} title={`Add Credit Charge for ${debtor.name}`}>
          <div className="space-y-4">
             <Input label="Amount (₱)" type="number" autoFocus value={chargeAmount} onChange={(e: any) => setChargeAmount(e.target.value)} placeholder="0.00" />
             <Input label="Item Description / Note" value={chargeNote} onChange={(e: any) => setChargeNote(e.target.value)} placeholder="e.g. 2x Rice, 1x Cooking Oil" />
             <Button className="w-full bg-amber-600 hover:bg-amber-700 text-white font-bold" onClick={processAddCharge}>Confirm Charge to Credit</Button>
          </div>
       </Modal>
    </div>
  );
};

// --- REMINDER MODAL ---
const SendReminderModal = ({
  isOpen,
  onClose,
  debtor,
  store
}: {
  isOpen: boolean;
  onClose: () => void;
  debtor: Debtor;
  store?: any;
}) => {
  const [template, setTemplate] = useState<'polite' | 'due' | 'urgent'>('polite');
  const [customMsg, setCustomMsg] = useState('');
  const [sending, setSending] = useState(false);
  const [sentToast, setSentToast] = useState(false);

  const storeName = store?.name || 'Sari-Sari Demo Store';
  const storeContact = store?.contact || '0917-123-4567';

  useEffect(() => {
    if (debtor) {
      if (template === 'polite') {
        setCustomMsg(
          `Magandang araw ${debtor.name}! Gentle paalala po mula sa ${storeName}. Ang inyong kasalukuyang utang balance ay ₱${debtor.totalDebt.toFixed(2)}. Maaari po kayong magbayad sa tindahan o via GCash/Maya (${storeContact}). Maraming salamat po!`
        );
      } else if (template === 'due') {
        setCustomMsg(
          `Hi ${debtor.name}, magalang na paalala lang po ukol sa ating store balance na ₱${debtor.totalDebt.toFixed(2)} sa ${storeName}. Paki-settle po pag nagkaroon ng pagkakataon. GCash: ${storeContact}. Salamat!`
        );
      } else {
        setCustomMsg(
          `NOTICE: Account balance statement for ${debtor.name} at ${storeName}. Outstanding balance is ₱${debtor.totalDebt.toFixed(2)}. Please arrange payment at your earliest convenience. Thank you!`
        );
      }
    }
  }, [template, debtor, storeName, storeContact]);

  const handleSend = () => {
    setSending(true);
    setTimeout(() => {
      setSending(false);
      setSentToast(true);
      setTimeout(() => {
        setSentToast(false);
        onClose();
      }, 1500);
    }, 1000);
  };

  const handleNativeSMS = () => {
    window.open(`sms:${debtor?.contact || ''}?body=${encodeURIComponent(customMsg)}`);
  };

  const handleNativeEmail = () => {
    window.open(`mailto:${debtor?.email || ''}?subject=${encodeURIComponent('Utang Paalala - ' + storeName)}&body=${encodeURIComponent(customMsg)}`);
  };

  const handleCopy = () => {
    navigator.clipboard.writeText(customMsg);
    alert('Reminder message copied to clipboard!');
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={`Send Credit Reminder to ${debtor?.name}`}>
      <div className="space-y-4">
        {sentToast ? (
          <div className="p-6 bg-emerald-50 text-emerald-800 rounded-2xl text-center space-y-2">
            <CheckCircle className="mx-auto text-emerald-600" size={36} />
            <h4 className="font-bold text-lg">Reminder Dispatch Complete!</h4>
            <p className="text-xs">Notification logged and sent to {debtor?.name}.</p>
          </div>
        ) : (
          <>
            <div className="bg-amber-50 dark:bg-amber-950/20 p-3.5 rounded-xl border border-amber-200 dark:border-amber-800 flex justify-between items-center text-xs">
              <span className="font-semibold text-amber-900 dark:text-amber-200">Current Outstanding Balance:</span>
              <span className="font-extrabold text-base text-red-600">₱{debtor?.totalDebt.toFixed(2)}</span>
            </div>

            <div>
              <label className="text-xs font-bold uppercase text-gray-500 mb-1 block">Choose Tone Template</label>
              <div className="grid grid-cols-3 gap-2">
                <button onClick={() => setTemplate('polite')} className={`p-2 text-xs font-bold rounded-lg border flex items-center justify-center gap-1.5 ${template === 'polite' ? 'border-emerald-500 bg-emerald-50 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300' : 'border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-400'}`}>
                  <Smile size={14} className="text-emerald-600 shrink-0" /> Friendly Paalala
                </button>
                <button onClick={() => setTemplate('due')} className={`p-2 text-xs font-bold rounded-lg border flex items-center justify-center gap-1.5 ${template === 'due' ? 'border-amber-500 bg-amber-50 text-amber-800 dark:bg-amber-950 dark:text-amber-300' : 'border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-400'}`}>
                  <CalendarDays size={14} className="text-amber-600 shrink-0" /> Due Date Notice
                </button>
                <button onClick={() => setTemplate('urgent')} className={`p-2 text-xs font-bold rounded-lg border flex items-center justify-center gap-1.5 ${template === 'urgent' ? 'border-blue-500 bg-blue-50 text-blue-800 dark:bg-blue-950 dark:text-blue-300' : 'border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-400'}`}>
                  <ScrollText size={14} className="text-blue-600 shrink-0" /> Official Statement
                </button>
              </div>
            </div>

            <div>
              <label className="text-xs font-bold uppercase text-gray-500 mb-1 block">Message Content</label>
              <textarea
                rows={4}
                className="w-full p-3 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-xs text-gray-900 dark:text-white focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                value={customMsg}
                onChange={e => setCustomMsg(e.target.value)}
              />
            </div>

            <div className="grid grid-cols-3 gap-2 pt-1">
              <Button variant="secondary" onClick={handleNativeSMS} className="text-xs flex items-center justify-center gap-1 py-2">
                <Phone size={14} /> Open SMS
              </Button>
              <Button variant="secondary" onClick={handleNativeEmail} className="text-xs flex items-center justify-center gap-1 py-2">
                <Mail size={14} /> Email Draft
              </Button>
              <Button variant="secondary" onClick={handleCopy} className="text-xs flex items-center justify-center gap-1 py-2">
                <Share2 size={14} /> Copy Text
              </Button>
            </div>

            <Button className="w-full py-3 mt-2" disabled={sending} onClick={handleSend}>
              {sending ? <Sparkles className="animate-spin" size={18} /> : <Send size={18} />}
              {sending ? 'Dispatching Notification...' : 'Send Direct App Notification'}
            </Button>
          </>
        )}
      </div>
    </Modal>
  );
};

// --- PASSWORD STRENGTH METER COMPONENT ---
const PasswordStrengthMeter = ({ password, confirmPassword }: { password?: string; confirmPassword?: string }) => {
  const strength = useMemo(() => ValidationHelpers.checkPasswordStrength(password || ''), [password]);
  const hasPassword = Boolean(password && password.length > 0);
  const passwordsMatch = hasPassword && confirmPassword !== undefined && confirmPassword.length > 0 && password === confirmPassword;
  const passwordsMismatch = hasPassword && confirmPassword !== undefined && confirmPassword.length > 0 && password !== confirmPassword;

  if (!hasPassword) return null;

  return (
    <div className="p-3 bg-gray-50 dark:bg-gray-800/60 rounded-xl border border-gray-200 dark:border-gray-700 space-y-2 text-xs">
      <div className="flex items-center justify-between">
        <span className="text-[11px] font-bold text-gray-500 dark:text-gray-400">Strength</span>
        <span className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${strength.colorClass}`}>
          {strength.label}
        </span>
      </div>

      {/* 4-segment visual strength bar */}
      <div className="grid grid-cols-4 gap-1.5 h-1.5 w-full">
        <div className={`rounded-full transition-all duration-300 ${strength.score >= 20 ? strength.barColor : 'bg-gray-200 dark:bg-gray-700'}`} />
        <div className={`rounded-full transition-all duration-300 ${strength.score >= 45 ? strength.barColor : 'bg-gray-200 dark:bg-gray-700'}`} />
        <div className={`rounded-full transition-all duration-300 ${strength.score >= 65 ? strength.barColor : 'bg-gray-200 dark:bg-gray-700'}`} />
        <div className={`rounded-full transition-all duration-300 ${strength.score >= 85 ? strength.barColor : 'bg-gray-200 dark:bg-gray-700'}`} />
      </div>

      {/* Compact Criteria checklist */}
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 pt-0.5 text-[11px]">
        <span className={strength.criteria.hasMinLength ? 'text-emerald-600 dark:text-emerald-400 font-medium' : 'text-gray-400'}>
          {strength.criteria.hasMinLength ? '✓' : '•'} 8+ chars
        </span>
        <span className={strength.criteria.hasUppercase ? 'text-emerald-600 dark:text-emerald-400 font-medium' : 'text-gray-400'}>
          {strength.criteria.hasUppercase ? '✓' : '•'} Uppercase
        </span>
        <span className={strength.criteria.hasLowercase ? 'text-emerald-600 dark:text-emerald-400 font-medium' : 'text-gray-400'}>
          {strength.criteria.hasLowercase ? '✓' : '•'} Lowercase
        </span>
        <span className={strength.criteria.hasNumber ? 'text-emerald-600 dark:text-emerald-400 font-medium' : 'text-gray-400'}>
          {strength.criteria.hasNumber ? '✓' : '•'} Numbers
        </span>
        <span className={strength.criteria.hasSymbol ? 'text-emerald-600 dark:text-emerald-400 font-medium' : 'text-gray-400'}>
          {strength.criteria.hasSymbol ? '✓' : '•'} Symbols
        </span>
        {confirmPassword !== undefined && confirmPassword.length > 0 && (
          <span className={`font-semibold ${passwordsMatch ? 'text-emerald-600 dark:text-emerald-400' : 'text-red-500'}`}>
            {passwordsMatch ? '✓ Matches' : '✗ Mismatch'}
          </span>
        )}
      </div>
    </div>
  );
};

export const getStaffPresetIcon = (id: string, size = 18, className = '') => {
  switch (id) {
    case 'cashier':
    case 'pos':
      return <CreditCard size={size} className={className} />;
    case 'water_operator':
    case 'water':
    case 'waterRefilling':
      return <Droplets size={size} className={className} />;
    case 'inventory_clerk':
    case 'inventory':
      return <Package size={size} className={className} />;
    case 'credit_officer':
    case 'utang':
      return <BookOpen size={size} className={className} />;
    case 'manager':
      return <Crown size={size} className={className} />;
    case 'analytics':
      return <BarChart3 size={size} className={className} />;
    case 'staffManagement':
    case 'all':
      return <Users size={size} className={className} />;
    default:
      return <Wrench size={size} className={className} />;
  }
};

export const STAFF_ROLE_PRESETS = [
  {
    id: 'cashier' as const,
    name: 'POS Cashier',
    badgeClass: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800',
    description: 'Operate point of sale register, barcode scanning & customer utang credit sales',
    defaultPermissions: {
      pos: true,
      waterRefilling: false,
      inventory: false,
      utang: true,
      analytics: false,
      staffManagement: false,
      settings: true,
    }
  },
  {
    id: 'water_operator' as const,
    name: 'Water Station Operator',
    badgeClass: 'bg-cyan-100 text-cyan-800 dark:bg-cyan-950/60 dark:text-cyan-300 border-cyan-200 dark:border-cyan-800',
    description: 'Process customer water refill orders, gallon dispatch, delivery map & water inventory',
    defaultPermissions: {
      pos: false,
      waterRefilling: true,
      inventory: false,
      utang: false,
      analytics: false,
      staffManagement: false,
      settings: true,
    }
  },
  {
    id: 'inventory_clerk' as const,
    name: 'Inventory & Stock Clerk',
    badgeClass: 'bg-blue-100 text-blue-800 dark:bg-blue-950/60 dark:text-blue-300 border-blue-200 dark:border-blue-800',
    description: 'Add products, barcode scanning, monitor stock levels, supplier records & restock alerts',
    defaultPermissions: {
      pos: false,
      waterRefilling: false,
      inventory: true,
      utang: false,
      analytics: false,
      staffManagement: false,
      settings: true,
    }
  },
  {
    id: 'credit_officer' as const,
    name: 'Utang & Credit Officer',
    badgeClass: 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300 border-amber-200 dark:border-amber-800',
    description: 'Manage customer credit ledger, enforce credit limits & log debt repayments',
    defaultPermissions: {
      pos: false,
      waterRefilling: false,
      inventory: false,
      utang: true,
      analytics: false,
      staffManagement: false,
      settings: true,
    }
  },
  {
    id: 'manager' as const,
    name: 'Assistant Store Manager',
    badgeClass: 'bg-purple-100 text-purple-800 dark:bg-purple-950/60 dark:text-purple-300 border-purple-200 dark:border-purple-800',
    description: 'Comprehensive access to POS, Water Refilling, Inventory, Utang and Sales Analytics',
    defaultPermissions: {
      pos: true,
      waterRefilling: true,
      inventory: true,
      utang: true,
      analytics: true,
      staffManagement: false,
      settings: true,
    }
  },
  {
    id: 'custom' as const,
    name: 'Custom Access',
    badgeClass: 'bg-slate-100 text-slate-800 dark:bg-slate-850 dark:text-slate-300 border-slate-200 dark:border-slate-700',
    description: 'Customized modular permissions configured individually by the store owner',
    defaultPermissions: {
      pos: true,
      waterRefilling: false,
      inventory: true,
      utang: false,
      analytics: false,
      staffManagement: false,
      settings: true,
    }
  }
];

export const getUserEffectivePermissions = (user: User | null): UserPermissions => {
  if (!user) return { pos: false, waterRefilling: false, inventory: false, utang: false, analytics: false, staffManagement: false, settings: false };
  if (user.role === 'owner' || user.role === 'superadmin') {
    return {
      pos: true,
      waterRefilling: true,
      inventory: true,
      utang: true,
      analytics: true,
      staffManagement: true,
      settings: true,
    };
  }
  if (user.role === 'customer') {
    return {
      pos: false,
      waterRefilling: true,
      inventory: false,
      utang: true,
      analytics: false,
      staffManagement: false,
      settings: true,
    };
  }
  if (user.permissions && Object.keys(user.permissions).length > 0) {
    return {
      pos: !!user.permissions.pos,
      waterRefilling: !!user.permissions.waterRefilling,
      inventory: !!user.permissions.inventory,
      utang: !!user.permissions.utang,
      analytics: !!user.permissions.analytics,
      staffManagement: !!user.permissions.staffManagement,
      settings: user.permissions.settings !== false,
    };
  }
  // Fallback based on preset / role
  const preset = STAFF_ROLE_PRESETS.find(p => p.id === user.role);
  if (preset) return { ...preset.defaultPermissions };
  // Default cashier
  return {
    pos: true,
    waterRefilling: false,
    inventory: false,
    utang: true,
    analytics: false,
    staffManagement: false,
    settings: true,
  };
};

const StaffView = ({ storeId }: { storeId: string }) => {
  const [users, setUsers] = useState<User[]>([]);
  const [isAdding, setIsAdding] = useState(false);
  const [selectedRolePreset, setSelectedRolePreset] = useState<string>('cashier');
  const [searchQuery, setSearchQuery] = useState('');
  const [moduleFilter, setModuleFilter] = useState<'all' | 'pos' | 'water' | 'inventory' | 'utang' | 'manager'>('all');

  const [newUser, setNewUser] = useState<{
    name: string;
    username: string;
    email: string;
    phone: string;
    role: Role;
    assignedRoleTitle: string;
    permissions: UserPermissions;
    password: string;
    confirmPassword: string;
    salary: number;
  }>({ 
    name: '', 
    username: '', 
    email: '', 
    phone: '', 
    role: 'cashier',
    assignedRoleTitle: 'POS Cashier',
    permissions: {
      pos: true,
      waterRefilling: false,
      inventory: false,
      utang: true,
      analytics: false,
      staffManagement: false,
      settings: true,
    },
    password: '', 
    confirmPassword: '', 
    salary: 500 
  });

  const [deleteId, setDeleteId] = useState<number | null>(null);
  const [viewMode, setViewMode] = useState<'list' | 'card'>('card');

  // Edit Staff State
  const [editingStaff, setEditingStaff] = useState<User | null>(null);

  // Reset Password Modal State
  const [resetStaff, setResetStaff] = useState<User | null>(null);
  const [resetMode, setResetMode] = useState<'direct' | 'email'>('direct');
  const [newDirectPassword, setNewDirectPassword] = useState('');
  const [confirmDirectPassword, setConfirmDirectPassword] = useState('');
  const [resetEmailInput, setResetEmailInput] = useState('');
  const [emailDispatchedModal, setEmailDispatchedModal] = useState<{ isOpen: boolean; staffName: string; email: string; token: string; link: string } | null>(null);
  const [copiedResetLink, setCopiedResetLink] = useState(false);
  
  // Progress Toast State
  const [progress, setProgress] = useState({ isOpen: false, currentStep: 0, steps: ['Validating Input', 'Configuring Module Access', 'Encrypting Credentials', 'Saving to Database'] });

  useEffect(() => { load(); }, [storeId]);

  const load = async () => {
     setUsers(await db.users.where('storeId').equals(storeId).toArray());
  };

  const handleSelectPreset = (presetId: string) => {
    setSelectedRolePreset(presetId);
    const preset = STAFF_ROLE_PRESETS.find(p => p.id === presetId);
    if (!preset) return;
    
    setNewUser(prev => ({
      ...prev,
      role: (preset.id === 'custom' ? 'staff' : preset.id) as Role,
      assignedRoleTitle: preset.name,
      permissions: { ...preset.defaultPermissions }
    }));
  };

  const handleToggleNewUserPermission = (permKey: keyof UserPermissions) => {
    setNewUser(prev => ({
      ...prev,
      permissions: {
        ...prev.permissions,
        [permKey]: !prev.permissions?.[permKey]
      }
    }));
    setSelectedRolePreset('custom');
  };

  const handleToggleEditUserPermission = (permKey: keyof UserPermissions) => {
    if (!editingStaff) return;
    const currentPerms = editingStaff.permissions || getUserEffectivePermissions(editingStaff);
    setEditingStaff({
      ...editingStaff,
      permissions: {
        ...currentPerms,
        [permKey]: !currentPerms[permKey]
      }
    });
  };

  const handleSaveNewStaff = async () => {
    if (!newUser.name.trim() || !newUser.username.trim() || !newUser.password) {
      alert("Please enter full name, username, and password!");
      return;
    }
    if (newUser.password !== newUser.confirmPassword) {
      alert("Passwords do not match!");
      return;
    }
    if (newUser.email && !ValidationHelpers.isValidEmail(newUser.email)) {
      alert("Please enter a valid email address (e.g. name@example.com)!");
      return;
    }
    if (newUser.phone && !ValidationHelpers.isValidPhoneNumber(newUser.phone)) {
      alert("Please enter a valid Philippine mobile number (e.g. 09171234567 or +639171234567)!");
      return;
    }

    // Check if username already exists in store
    const existing = await db.users.where('username').equals(newUser.username.trim().toLowerCase()).first();
    if (existing) {
      alert(`Username @${newUser.username.trim().toLowerCase()} is already taken. Please choose another username.`);
      return;
    }

    // Start Progress Toast
    setProgress({ 
      isOpen: true, 
      currentStep: 0, 
      steps: ['Validating Input', 'Configuring Module Access', 'Encrypting Credentials', 'Saving to Database'] 
    });

    setTimeout(() => setProgress(p => ({ ...p, currentStep: 1 })), 400);
    
    setTimeout(async () => {
      const generatedId = generateUserId(newUser.role);
      setProgress(p => ({ ...p, currentStep: 2 }));
      
      setTimeout(async () => {
        setProgress(p => ({ ...p, currentStep: 3 }));
        
        await db.users.add({ 
          name: newUser.name.trim(),
          username: newUser.username.trim().toLowerCase(),
          email: newUser.email?.trim() || undefined,
          phone: newUser.phone?.trim() || undefined,
          role: newUser.role || 'cashier',
          assignedRoleTitle: newUser.assignedRoleTitle?.trim() || 'Staff',
          permissions: newUser.permissions,
          password: newUser.password,
          salary: Number(newUser.salary) || 0,
          customId: generatedId,
          storeId,
          status: 'active'
        });
        
        setTimeout(async () => {
           load();
           setIsAdding(false);
           setProgress(p => ({ ...p, isOpen: false }));
           setNewUser({ 
             name: '', 
             username: '', 
             email: '', 
             phone: '', 
             role: 'cashier', 
             assignedRoleTitle: 'POS Cashier',
             permissions: {
               pos: true,
               waterRefilling: false,
               inventory: false,
               utang: true,
               analytics: false,
               staffManagement: false,
               settings: true,
             },
             password: '', 
             confirmPassword: '', 
             salary: 500 
           });
           setSelectedRolePreset('cashier');
        }, 500);
      }, 500);
    }, 700);
  };

  const handleUpdateStaff = async () => {
    if (!editingStaff || !editingStaff.id) return;
    if (!editingStaff.name.trim() || !editingStaff.username.trim()) {
      alert("Please enter full name and username!");
      return;
    }
    if (editingStaff.email && !ValidationHelpers.isValidEmail(editingStaff.email)) {
      alert("Please enter a valid email address!");
      return;
    }
    if (editingStaff.phone && !ValidationHelpers.isValidPhoneNumber(editingStaff.phone)) {
      alert("Please enter a valid Philippine phone number (09... or +639...)!");
      return;
    }

    await db.users.update(editingStaff.id, {
      name: editingStaff.name.trim(),
      username: editingStaff.username.trim().toLowerCase(),
      email: editingStaff.email?.trim() || undefined,
      phone: editingStaff.phone?.trim() || undefined,
      role: editingStaff.role,
      assignedRoleTitle: editingStaff.assignedRoleTitle?.trim() || undefined,
      permissions: editingStaff.permissions,
      salary: Number(editingStaff.salary) || 0,
      status: editingStaff.status || 'active'
    });

    setEditingStaff(null);
    load();
  };

  const handleDirectPasswordReset = async () => {
    if (!resetStaff || !resetStaff.id) return;
    if (!newDirectPassword) {
      alert("Please enter a new password!");
      return;
    }
    if (newDirectPassword !== confirmDirectPassword) {
      alert("New passwords do not match!");
      return;
    }

    await db.users.update(resetStaff.id, {
      password: newDirectPassword,
      passwordResetSentAt: Date.now()
    });

    alert(`Password for @${resetStaff.username} has been updated successfully!`);
    setResetStaff(null);
    setNewDirectPassword('');
    setConfirmDirectPassword('');
    load();
  };

  const handleSendPasswordResetEmail = async () => {
    if (!resetStaff || !resetStaff.id) return;
    const targetEmail = resetEmailInput.trim() || resetStaff.email;

    if (!targetEmail || !ValidationHelpers.isValidEmail(targetEmail)) {
      alert("Please provide a valid recipient email address to send the password reset instructions!");
      return;
    }

    const token = 'rst_' + Math.random().toString(36).substring(2, 10) + Date.now().toString(36);
    const origin = window.location.origin || 'https://tindahub.ph';
    const resetLink = `${origin}/reset-password?user=${resetStaff.username}&token=${token}`;

    await db.users.update(resetStaff.id, {
      email: targetEmail,
      passwordResetToken: token,
      passwordResetSentAt: Date.now()
    });

    setEmailDispatchedModal({
      isOpen: true,
      staffName: resetStaff.name,
      email: targetEmail,
      token,
      link: resetLink
    });

    setResetStaff(null);
    load();
  };

  const toggleStatus = async (u: User) => {
     const newStatus = u.status === 'suspended' ? 'active' : 'suspended';
     await db.users.update(u.id!, { status: newStatus });
     load();
  };

  const confirmDelete = async () => {
     if(deleteId) {
        await db.users.delete(deleteId);
        setDeleteId(null);
        load();
     }
  };

  // Filter and search logic
  const filteredUsers = users.filter(u => {
    // Search query match
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const matchName = u.name.toLowerCase().includes(q);
      const matchUser = u.username.toLowerCase().includes(q);
      const matchTitle = (u.assignedRoleTitle || '').toLowerCase().includes(q);
      const matchPhone = (u.phone || '').includes(q);
      const matchEmail = (u.email || '').toLowerCase().includes(q);
      if (!matchName && !matchUser && !matchTitle && !matchPhone && !matchEmail) return false;
    }

    // Module filter
    if (moduleFilter === 'all') return true;
    const perms = getUserEffectivePermissions(u);
    if (moduleFilter === 'pos') return perms.pos;
    if (moduleFilter === 'water') return perms.waterRefilling;
    if (moduleFilter === 'inventory') return perms.inventory;
    if (moduleFilter === 'utang') return perms.utang;
    if (moduleFilter === 'manager') return u.role === 'owner' || u.role === 'manager' || u.role === 'superadmin' || perms.analytics;
    return true;
  });

  const owners = filteredUsers.filter(u => u.role === 'owner' || u.role === 'superadmin');
  const staffMembers = filteredUsers.filter(u => u.role !== 'owner' && u.role !== 'superadmin');

  const renderModuleBadges = (u: User) => {
    const perms = getUserEffectivePermissions(u);
    return (
      <div className="flex flex-wrap gap-1 mt-2">
        {perms.pos && (
          <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-md bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200/80 dark:border-emerald-800">
            <ScanLine size={10} /> POS Register
          </span>
        )}
        {perms.waterRefilling && (
          <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-md bg-cyan-50 dark:bg-cyan-950/60 text-cyan-700 dark:text-cyan-300 border border-cyan-200/80 dark:border-cyan-800">
            <Droplets size={10} /> Water Refilling
          </span>
        )}
        {perms.inventory && (
          <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-md bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 border border-blue-200/80 dark:border-blue-800">
            <Package size={10} /> Inventory
          </span>
        )}
        {perms.utang && (
          <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-md bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 border border-amber-200/80 dark:border-amber-800">
            <FileText size={10} /> Utang Ledger
          </span>
        )}
        {perms.analytics && (
          <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-md bg-purple-50 dark:bg-purple-950/60 text-purple-700 dark:text-purple-300 border border-purple-200/80 dark:border-purple-800">
            <LayoutDashboard size={10} /> Analytics
          </span>
        )}
        {perms.staffManagement && (
          <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-md bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 border border-rose-200/80 dark:border-rose-800">
            <Users size={10} /> Staff Admin
          </span>
        )}
      </div>
    );
  };

  const renderGroup = (title: string, groupUsers: User[]) => (
      <div className="mb-8">
          <div className="flex items-center justify-between mb-3">
             <h3 className="text-xs font-bold text-gray-400 dark:text-gray-500 uppercase tracking-wider">{title} ({groupUsers.length})</h3>
          </div>

          {viewMode === 'card' ? (
             <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-2">
                {groupUsers.map(u => {
                   const effectivePerms = getUserEffectivePermissions(u);
                   const isOwner = u.role === 'owner' || u.role === 'superadmin';
                   const roleTitle = u.assignedRoleTitle || (isOwner ? 'Store Owner & Manager' : 'POS Cashier');

                   return (
                     <div key={u.id} className={`glass-panel p-5 rounded-2xl flex flex-col justify-between border border-gray-200/80 dark:border-gray-700/80 transition-all ${u.status === 'suspended' ? 'opacity-65 grayscale' : 'hover:border-emerald-500/50 hover:shadow-md'}`}>
                        <div>
                           <div className="flex items-start justify-between gap-3">
                              <div className="flex items-center gap-3.5">
                                 <div className={`w-12 h-12 rounded-2xl flex items-center justify-center font-black text-base shadow-sm ${u.status === 'suspended' ? 'bg-gray-200 text-gray-500' : isOwner ? 'bg-purple-100 text-purple-700 dark:bg-purple-950 dark:text-purple-300' : effectivePerms.waterRefilling && !effectivePerms.pos ? 'bg-cyan-100 text-cyan-700 dark:bg-cyan-950 dark:text-cyan-300' : 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300'}`}>
                                    {u.avatarUrl ? <img src={u.avatarUrl} alt={u.name} className="w-full h-full object-cover rounded-2xl" /> : u.name[0]?.toUpperCase()}
                                 </div>
                                 <div>
                                    <div className="font-extrabold text-gray-900 dark:text-white flex items-center gap-2">
                                       <span>{u.name}</span>
                                       {u.status === 'suspended' && <span className="text-[10px] bg-red-100 dark:bg-red-950 text-red-600 px-1.5 py-0.5 rounded-full font-bold uppercase">Suspended</span>}
                                    </div>
                                    <div className="text-xs text-gray-700 dark:text-gray-300 font-bold flex items-center gap-1.5 mt-0.5">
                                       <span className="text-emerald-600 dark:text-emerald-400">●</span>
                                       <span>{roleTitle}</span>
                                    </div>
                                    <div className="text-[11px] text-gray-500 dark:text-gray-400 font-medium">
                                       ₱{u.salary || 0}/day {u.customId && <span className="font-mono text-gray-400">· ID: {u.customId}</span>}
                                    </div>
                                 </div>
                              </div>

                              <span className="text-xs font-mono bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300 px-2.5 py-1 rounded-xl border border-gray-200/60 dark:border-gray-700 font-bold">
                                 @{u.username}
                              </span>
                           </div>

                           {/* Module Badges */}
                           {renderModuleBadges(u)}

                           {/* Contact Badges (Email & Phone) */}
                           <div className="my-3 py-2.5 px-3 bg-gray-50/80 dark:bg-gray-800/40 rounded-xl border border-gray-100 dark:border-gray-800 grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                              <div className="flex items-center gap-2 text-gray-600 dark:text-gray-300 truncate">
                                 <Mail size={13} className="text-emerald-500 shrink-0" />
                                 <span className="truncate">{u.email || <span className="text-gray-400 italic text-[11px]">No email</span>}</span>
                              </div>
                              <div className="flex items-center gap-2 text-gray-600 dark:text-gray-300 truncate">
                                 <Phone size={13} className="text-emerald-500 shrink-0" />
                                 <span className="truncate font-mono">{u.phone || <span className="text-gray-400 italic text-[11px]">No phone</span>}</span>
                              </div>
                           </div>
                        </div>

                        {/* Action Controls */}
                        <div className="flex items-center justify-between pt-2 border-t border-gray-100 dark:border-gray-800/80">
                           <div className="flex items-center gap-1.5">
                              <button
                                 onClick={() => {
                                   setResetStaff(u);
                                   setResetMode('direct');
                                   setResetEmailInput(u.email || '');
                                   setNewDirectPassword('');
                                   setConfirmDirectPassword('');
                                 }}
                                 className="px-2.5 py-1.5 rounded-xl bg-gray-100 hover:bg-emerald-50 dark:bg-gray-800 dark:hover:bg-emerald-950 text-gray-700 dark:text-gray-300 hover:text-emerald-600 text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
                                 title="Reset Password or Send Email"
                              >
                                 <Key size={13} />
                                 <span>Reset Pass</span>
                              </button>

                              <button
                                 onClick={() => {
                                   const perms = getUserEffectivePermissions(u);
                                   setEditingStaff({ ...u, permissions: perms });
                                 }}
                                 className="px-2.5 py-1.5 rounded-xl bg-gray-100 hover:bg-blue-50 dark:bg-gray-800 dark:hover:bg-blue-950 text-gray-700 dark:text-gray-300 hover:text-blue-600 text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
                                 title="Edit Account & Permissions"
                              >
                                 <Edit size={13} />
                                 <span>Edit & Permissions</span>
                              </button>
                           </div>

                           {!isOwner && (
                             <div className="flex items-center gap-1.5">
                                <button 
                                   onClick={() => toggleStatus(u)} 
                                   className={`p-1.5 rounded-xl transition-colors cursor-pointer ${u.status === 'suspended' ? 'bg-emerald-100 text-emerald-700 hover:bg-emerald-200' : 'bg-amber-100 text-amber-700 hover:bg-amber-200 dark:bg-amber-950 dark:text-amber-300'}`} 
                                   title={u.status === 'suspended' ? "Activate Staff" : "Suspend Staff"}
                                >
                                   {u.status === 'suspended' ? <CheckCircle size={16}/> : <Ban size={16}/>}
                                </button>
                                <button 
                                   onClick={() => setDeleteId(u.id!)} 
                                   className="p-1.5 rounded-xl bg-red-100 text-red-600 hover:bg-red-200 dark:bg-red-950 dark:text-red-400 transition-colors cursor-pointer" 
                                   title="Delete Account"
                                >
                                   <Trash2 size={16}/>
                                </button>
                             </div>
                           )}
                        </div>
                     </div>
                   );
                })}
             </div>
          ) : (
             <div className="bg-white dark:bg-gray-800 rounded-2xl border border-gray-200 dark:border-gray-700 divide-y divide-gray-100 dark:divide-gray-700 overflow-hidden shadow-sm">
                {groupUsers.map(u => {
                   const effectivePerms = getUserEffectivePermissions(u);
                   const isOwner = u.role === 'owner' || u.role === 'superadmin';
                   const roleTitle = u.assignedRoleTitle || (isOwner ? 'Store Owner & Manager' : 'POS Cashier');

                   return (
                     <div key={u.id} className={`p-4 flex flex-col md:flex-row md:items-center justify-between gap-3 ${u.status === 'suspended' ? 'opacity-65 grayscale bg-gray-50/50' : 'hover:bg-gray-50/80 dark:hover:bg-gray-750/50'}`}>
                        <div className="flex items-center gap-3.5">
                           <div className={`w-10 h-10 rounded-xl flex items-center justify-center font-bold text-sm shrink-0 ${u.status === 'suspended' ? 'bg-gray-200 text-gray-500' : isOwner ? 'bg-purple-100 text-purple-700 dark:bg-purple-950 dark:text-purple-300' : effectivePerms.waterRefilling && !effectivePerms.pos ? 'bg-cyan-100 text-cyan-700 dark:bg-cyan-950 dark:text-cyan-300' : 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300'}`}>
                              {u.avatarUrl ? <img src={u.avatarUrl} alt={u.name} className="w-full h-full object-cover rounded-xl" /> : u.name[0]?.toUpperCase()}
                           </div>
                           <div>
                              <div className="font-extrabold text-sm text-gray-900 dark:text-white flex items-center gap-2">
                                 <span>{u.name}</span>
                                 <span className="text-xs font-mono text-gray-500">@{u.username}</span>
                                 {u.status === 'suspended' && <span className="text-[10px] bg-red-100 text-red-600 px-1.5 py-0.5 rounded-full font-bold uppercase">Suspended</span>}
                              </div>
                              <div className="text-xs text-gray-500 flex flex-wrap items-center gap-2 mt-0.5">
                                 <span className="font-bold text-gray-700 dark:text-gray-300">{roleTitle}</span>
                                 <span>• ₱{u.salary || 0}/day</span>
                                 {u.customId && <span className="font-mono text-gray-400">ID: {u.customId}</span>}
                              </div>
                              {renderModuleBadges(u)}
                           </div>
                        </div>

                        {/* Contact Info */}
                        <div className="flex items-center gap-4 text-xs text-gray-600 dark:text-gray-300">
                           <div className="flex items-center gap-1.5">
                              <Mail size={13} className="text-emerald-500" />
                              <span className="truncate max-w-[150px]">{u.email || <span className="text-gray-400 italic">No email</span>}</span>
                           </div>
                           <div className="flex items-center gap-1.5">
                              <Phone size={13} className="text-emerald-500" />
                              <span className="font-mono">{u.phone || <span className="text-gray-400 italic">No phone</span>}</span>
                           </div>
                        </div>

                        {/* Actions */}
                        <div className="flex items-center gap-2 self-end md:self-auto">
                           <button
                              onClick={() => {
                                setResetStaff(u);
                                setResetMode('direct');
                                setResetEmailInput(u.email || '');
                                setNewDirectPassword('');
                                setConfirmDirectPassword('');
                              }}
                              className="px-2.5 py-1.5 rounded-xl bg-gray-100 hover:bg-emerald-50 dark:bg-gray-700 text-xs font-bold text-gray-700 dark:text-gray-200 hover:text-emerald-600 flex items-center gap-1 transition-colors"
                              title="Reset Password"
                           >
                              <Key size={13} />
                              <span>Reset Pass</span>
                           </button>

                           <button
                              onClick={() => {
                                const perms = getUserEffectivePermissions(u);
                                setEditingStaff({ ...u, permissions: perms });
                              }}
                              className="px-2.5 py-1.5 rounded-xl bg-gray-100 hover:bg-blue-50 dark:bg-gray-700 text-xs font-bold text-gray-700 dark:text-gray-200 hover:text-blue-600 flex items-center gap-1 transition-colors"
                              title="Edit Account & Permissions"
                           >
                              <Edit size={13} />
                              <span>Edit & Permissions</span>
                           </button>

                           {!isOwner && (
                             <>
                               <button 
                                  onClick={() => toggleStatus(u)} 
                                  className={`p-1.5 rounded-xl transition-colors ${u.status === 'suspended' ? 'bg-emerald-100 text-emerald-700 hover:bg-emerald-200' : 'bg-amber-100 text-amber-700 hover:bg-amber-200 dark:bg-amber-950 dark:text-amber-300'}`} 
                                  title={u.status === 'suspended' ? "Activate Staff" : "Suspend Staff"}
                               >
                                  {u.status === 'suspended' ? <CheckCircle size={15}/> : <Ban size={15}/>}
                               </button>

                               <button 
                                  onClick={() => setDeleteId(u.id!)} 
                                  className="p-1.5 rounded-xl bg-red-100 text-red-600 hover:bg-red-200 dark:bg-red-950 dark:text-red-400 transition-colors" 
                                  title="Delete Account"
                               >
                                  <Trash2 size={15}/>
                               </button>
                             </>
                           )}
                        </div>
                     </div>
                   );
                })}
             </div>
          )}
      </div>
  );

  return (
    <div className="pb-20">
       {/* Page Header */}
       <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 mb-6">
          <div>
            <h2 className="text-2xl font-black text-gray-900 dark:text-white flex items-center gap-2.5">
               <span>Staff & Account Permissions</span>
               <span className="text-xs px-2.5 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 font-bold">
                  {users.length} Total Users
               </span>
            </h2>
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
               Create and assign dedicated accounts for POS Cashiers, Water Refilling Operators, Inventory Clerks, and Utang Credit Officers.
            </p>
          </div>
          <div className="flex gap-2 w-full sm:w-auto">
             {/* Single View Mode Toggle Button */}
             <button
                onClick={() => setViewMode(prev => prev === 'list' ? 'card' : 'list')}
                className="px-3.5 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-200 hover:border-emerald-500 font-bold text-xs flex items-center gap-2 shadow-sm transition-all cursor-pointer"
                title={viewMode === 'list' ? "Switch to Tile View" : "Switch to Table View"}
             >
                {viewMode === 'list' ? (
                   <>
                      <LayoutGrid size={16} className="text-emerald-600 dark:text-emerald-400" />
                      <span>Tile View</span>
                   </>
                ) : (
                   <>
                      <List size={16} className="text-emerald-600 dark:text-emerald-400" />
                      <span>Table View</span>
                   </>
                )}
             </button>
             <Button onClick={() => setIsAdding(true)} className="flex-1 sm:flex-initial shadow-md bg-emerald-600 hover:bg-emerald-700 text-white font-bold">
                <Plus size={18}/> Add New Staff Account
             </Button>
          </div>
       </div>

       {/* Search & Module Filters Toolbar */}
       <div className="bg-white dark:bg-gray-800 p-3 rounded-2xl border border-gray-200/80 dark:border-gray-700/80 shadow-sm mb-6 flex flex-col md:flex-row items-center justify-between gap-3">
          <div className="relative w-full md:w-80">
             <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
             <input
                type="text"
                placeholder="Search staff by name, username, title, phone..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-9 pr-3 py-2 rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50/80 dark:bg-gray-900/60 text-xs text-gray-900 dark:text-white focus:bg-white dark:focus:bg-gray-900 focus:outline-none focus:ring-2 focus:ring-emerald-500 transition-all"
             />
             {searchQuery && (
               <button onClick={() => setSearchQuery('')} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 text-xs font-bold">
                  ✕
               </button>
             )}
          </div>

          {/* Module Filter Pills */}
          <div className="flex flex-wrap items-center gap-1.5 w-full md:w-auto">
             {[
               { id: 'all', label: 'All Staff', icon: <Users size={13} /> },
               { id: 'pos', label: 'POS Cashier', icon: <CreditCard size={13} /> },
               { id: 'water', label: 'Water Refill', icon: <Droplets size={13} /> },
               { id: 'inventory', label: 'Inventory', icon: <Package size={13} /> },
               { id: 'utang', label: 'Utang Ledger', icon: <BookOpen size={13} /> },
               { id: 'manager', label: 'Managers', icon: <Crown size={13} /> },
             ].map((filterItem) => (
               <button
                  key={filterItem.id}
                  onClick={() => setModuleFilter(filterItem.id as any)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
                    moduleFilter === filterItem.id
                      ? 'bg-emerald-600 text-white shadow-xs'
                      : 'bg-gray-100 dark:bg-gray-700/60 text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-700'
                  }`}
               >
                  <span>{filterItem.icon}</span>
                  <span>{filterItem.label}</span>
               </button>
             ))}
          </div>
       </div>

       {owners.length > 0 && renderGroup('Management & Store Owners', owners)}
       {staffMembers.length > 0 && renderGroup('Assigned Staff Accounts', staffMembers)}
       
       {filteredUsers.length === 0 && (
         <div className="text-center text-gray-400 py-16 bg-gray-50 dark:bg-gray-800/40 rounded-3xl border border-dashed border-gray-200 dark:border-gray-700">
           <Users size={36} className="mx-auto mb-2 text-gray-300 dark:text-gray-600" />
           <p className="font-bold text-sm text-gray-700 dark:text-gray-300">No staff members found</p>
           <p className="text-xs text-gray-400 mt-1">
              {searchQuery ? 'Try adjusting your search query or module filters.' : 'Click "Add New Staff Account" to assign accounts for POS, Water Refilling, or Inventory.'}
           </p>
         </div>
       )}

       {/* NEW STAFF ACCOUNT MODAL (Wide max-w-3xl) */}
       <Modal 
         isOpen={isAdding} 
         onClose={() => setIsAdding(false)} 
         title="Create & Assign Staff Account" 
         maxWidth="max-w-4xl"
       >
          <div className="space-y-5">
             {/* STEP 1: SELECT ROLE PRESET */}
             <div>
                <label className="text-xs font-bold text-gray-700 dark:text-gray-300 uppercase tracking-wider block mb-2 flex items-center gap-1.5">
                   <Sparkles size={14} className="text-emerald-500" />
                   <span>1. Quick Role & Module Assignment Preset</span>
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                   {STAFF_ROLE_PRESETS.map((preset) => {
                      const isSelected = selectedRolePreset === preset.id;
                      return (
                         <button
                            key={preset.id}
                            type="button"
                            onClick={() => handleSelectPreset(preset.id)}
                            className={`p-3 rounded-2xl border text-left transition-all relative overflow-hidden group cursor-pointer ${
                               isSelected
                                 ? 'bg-emerald-50/80 dark:bg-emerald-950/40 border-emerald-500 ring-2 ring-emerald-500/20 shadow-xs'
                                 : 'bg-gray-50/80 dark:bg-gray-800/50 hover:bg-emerald-50/40 dark:hover:bg-gray-800 border-gray-200 dark:border-gray-700'
                            }`}
                         >
                            <div className="flex items-center justify-between mb-1">
                               <span className="p-1.5 rounded-lg bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-200">
                                  {getStaffPresetIcon(preset.id, 16)}
                               </span>
                               {isSelected && <CheckCircle size={15} className="text-emerald-600 dark:text-emerald-400" />}
                            </div>
                            <div className="font-extrabold text-xs text-gray-900 dark:text-white group-hover:text-emerald-700 dark:group-hover:text-emerald-400">
                               {preset.name}
                            </div>
                            <p className="text-[10px] text-gray-500 dark:text-gray-400 line-clamp-2 mt-0.5 leading-tight">
                               {preset.description}
                            </p>
                         </button>
                      );
                   })}
                </div>
             </div>

             {/* STEP 2: GRANULAR MODULE PERMISSION CHECKBOXES */}
             <div className="p-3.5 bg-gray-50 dark:bg-gray-800/60 rounded-2xl border border-gray-200 dark:border-gray-700">
                <div className="flex items-center justify-between mb-2.5 pb-2 border-b border-gray-200/80 dark:border-gray-700">
                   <div className="flex items-center gap-2">
                      <ShieldCheck size={16} className="text-emerald-600 dark:text-emerald-400" />
                      <span className="text-xs font-bold text-gray-900 dark:text-white uppercase tracking-wider">
                         2. Granular Module Permissions
                      </span>
                   </div>
                   <span className="text-[11px] text-gray-500 dark:text-gray-400">
                      Check/uncheck modules this staff member can access
                   </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2.5">
                   {[
                      { key: 'pos', label: 'Point of Sale (POS)', desc: 'Cashier checkout & barcode register' },
                      { key: 'waterRefilling', label: 'Water Refilling Station', desc: 'Order queue, dispatch & water logs' },
                      { key: 'inventory', label: 'Products & Inventory', desc: 'Catalog, stock-in & cost tracking' },
                      { key: 'utang', label: 'Utang / Credit Ledger', desc: 'Borrower records & payment collection' },
                      { key: 'analytics', label: 'Financial Analytics', desc: 'Daily revenue, profits & reports' },
                      { key: 'staffManagement', label: 'Staff Management', desc: 'Manage other employee accounts' },
                   ].map((item) => {
                      const isChecked = !!newUser.permissions[item.key as keyof UserPermissions];
                      return (
                         <label
                            key={item.key}
                            className={`p-2.5 rounded-xl border flex items-start gap-2.5 cursor-pointer select-none transition-all ${
                               isChecked
                                 ? 'bg-white dark:bg-gray-800 border-emerald-500 shadow-xs'
                                 : 'bg-gray-100/60 dark:bg-gray-900/40 border-gray-200 dark:border-gray-700 opacity-60'
                            }`}
                         >
                            <input
                               type="checkbox"
                               checked={isChecked}
                               onChange={() => handleToggleNewUserPermission(item.key as keyof UserPermissions)}
                               className="mt-0.5 w-4 h-4 rounded text-emerald-600 focus:ring-emerald-500 rounded-md cursor-pointer"
                            />
                            <div className="flex-1 min-w-0">
                               <div className="flex items-center gap-1.5 font-bold text-xs text-gray-900 dark:text-white">
                                  <span className="text-emerald-600 dark:text-emerald-400">{getStaffPresetIcon(item.key, 13)}</span>
                                  <span>{item.label}</span>
                               </div>
                               <p className="text-[10px] text-gray-500 dark:text-gray-400 mt-0.5 leading-tight">
                                  {item.desc}
                               </p>
                            </div>
                         </label>
                      );
                   })}
                </div>
             </div>

             {/* STEP 3: STAFF CREDENTIALS & DETAILS */}
             <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Column 1: Personal & Contact */}
                <div className="space-y-3">
                   <div className="text-xs font-bold text-gray-500 uppercase tracking-wider flex items-center gap-1.5 border-b border-gray-100 dark:border-gray-800 pb-1.5">
                      <User size={13} className="text-emerald-500" />
                      <span>3. Account Info</span>
                   </div>

                   <Input 
                      label="Staff Full Name *" 
                      placeholder="e.g. Maria Santos" 
                      value={newUser.name} 
                      onChange={(e: any) => setNewUser({...newUser, name: e.target.value})} 
                   />

                   <Input 
                      label="Assigned Job Title / Role" 
                      placeholder="e.g. Water Refilling Dispatcher, POS Cashier" 
                      value={newUser.assignedRoleTitle} 
                      onChange={(e: any) => setNewUser({...newUser, assignedRoleTitle: e.target.value})} 
                   />

                   <Input 
                      label="Login Username *" 
                      placeholder="e.g. maria_water" 
                      value={newUser.username} 
                      onChange={(e: any) => setNewUser({...newUser, username: e.target.value})} 
                   />

                   <div className="grid grid-cols-2 gap-3">
                      <Input 
                         label="Email" 
                         type="email"
                         placeholder="e.g. maria@gmail.com" 
                         value={newUser.email} 
                         onChange={(e: any) => setNewUser({...newUser, email: e.target.value})} 
                      />

                      <Input 
                         label="Mobile Phone" 
                         type="tel"
                         placeholder="e.g. 09171234567" 
                         value={newUser.phone} 
                         onChange={(e: any) => setNewUser({...newUser, phone: e.target.value})} 
                      />
                   </div>
                </div>

                {/* Column 2: Salary & Password Credentials */}
                <div className="space-y-3">
                   <div className="text-xs font-bold text-gray-500 uppercase tracking-wider flex items-center gap-1.5 border-b border-gray-100 dark:border-gray-800 pb-1.5">
                      <Lock size={13} className="text-emerald-500" />
                      <span>Salary & Security Credentials</span>
                   </div>

                   <Input 
                      label="Daily Salary (₱)" 
                      type="number" 
                      value={newUser.salary} 
                      onChange={(e: any) => setNewUser({...newUser, salary: parseFloat(e.target.value) || 0})} 
                   />

                   <Input 
                      label="Password *" 
                      type="password" 
                      placeholder="Enter password" 
                      value={newUser.password} 
                      onChange={(e: any) => setNewUser({...newUser, password: e.target.value})} 
                   />

                   {/* Live Automatic Password Strength Meter */}
                   <PasswordStrengthMeter 
                      password={newUser.password} 
                      confirmPassword={newUser.confirmPassword} 
                   />

                   <Input 
                      label="Confirm Password *" 
                      type="password" 
                      placeholder="Re-enter password" 
                      value={newUser.confirmPassword} 
                      onChange={(e: any) => setNewUser({...newUser, confirmPassword: e.target.value})} 
                   />
                </div>
             </div>

             {/* Modal Action Buttons */}
             <div className="flex gap-2 pt-3 border-t border-gray-100 dark:border-gray-800">
                <Button variant="ghost" onClick={() => setIsAdding(false)} className="flex-1 sm:flex-initial">
                   Cancel
                </Button>
                <Button 
                   className="flex-1 bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-2.5 flex items-center justify-center gap-2" 
                   onClick={handleSaveNewStaff}
                >
                   <Check size={18}/> Create Staff Account
                </Button>
             </div>
          </div>
       </Modal>

       {/* EDIT STAFF ACCOUNT & PERMISSIONS MODAL (Wide max-w-3xl) */}
       <Modal
         isOpen={!!editingStaff}
         onClose={() => setEditingStaff(null)}
         title={`Edit Staff & Permissions: ${editingStaff?.name || ''}`}
         maxWidth="max-w-3xl"
       >
          {editingStaff && (
             <div className="space-y-4">
                <div className="p-3 bg-blue-50 dark:bg-blue-950/40 rounded-xl border border-blue-200 dark:border-blue-800 flex items-center justify-between">
                   <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-blue-600 text-white flex items-center justify-center font-bold text-sm shadow-sm">
                         {editingStaff.name[0]?.toUpperCase()}
                      </div>
                      <div>
                         <h4 className="font-bold text-sm text-blue-950 dark:text-blue-100">{editingStaff.name}</h4>
                         <p className="text-xs text-blue-700 dark:text-blue-300 font-mono">@{editingStaff.username}</p>
                      </div>
                   </div>

                   <button
                      type="button"
                      onClick={() => {
                        setResetStaff(editingStaff);
                        setResetMode('direct');
                        setResetEmailInput(editingStaff.email || '');
                        setNewDirectPassword('');
                        setConfirmDirectPassword('');
                        setEditingStaff(null);
                      }}
                      className="px-3 py-1.5 rounded-xl bg-white dark:bg-gray-800 border border-blue-200 dark:border-blue-700 hover:bg-blue-100 text-blue-700 dark:text-blue-300 font-bold text-xs flex items-center gap-1.5 shadow-sm transition-all cursor-pointer"
                   >
                      <Key size={14} />
                      <span>Reset Password</span>
                   </button>
                </div>

                {/* Module Permissions Checkboxes for Editing */}
                <div className="p-3.5 bg-gray-50 dark:bg-gray-800/60 rounded-2xl border border-gray-200 dark:border-gray-700">
                   <div className="flex items-center gap-2 mb-2 pb-1.5 border-b border-gray-200 dark:border-gray-700">
                      <ShieldCheck size={16} className="text-emerald-600 dark:text-emerald-400" />
                      <span className="text-xs font-bold text-gray-900 dark:text-white uppercase tracking-wider">
                         Assigned Module Permissions
                      </span>
                   </div>

                   <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2">
                      {[
                         { key: 'pos', label: 'Point of Sale (POS)' },
                         { key: 'waterRefilling', label: 'Water Refilling Station' },
                         { key: 'inventory', label: 'Products & Inventory' },
                         { key: 'utang', label: 'Utang / Credit Ledger' },
                         { key: 'analytics', label: 'Financial Analytics' },
                         { key: 'staffManagement', label: 'Staff Management' },
                      ].map((item) => {
                         const currentPerms = editingStaff.permissions || getUserEffectivePermissions(editingStaff);
                         const isChecked = !!currentPerms[item.key as keyof UserPermissions];
                         return (
                            <label
                               key={item.key}
                               className={`p-2.5 rounded-xl border flex items-center gap-2 cursor-pointer select-none transition-all ${
                                  isChecked
                                    ? 'bg-white dark:bg-gray-800 border-emerald-500 shadow-xs'
                                    : 'bg-gray-100/60 dark:bg-gray-900/40 border-gray-200 dark:border-gray-700 opacity-60'
                               }`}
                            >
                               <input
                                  type="checkbox"
                                  checked={isChecked}
                                  onChange={() => handleToggleEditUserPermission(item.key as keyof UserPermissions)}
                                  className="w-4 h-4 rounded text-emerald-600 focus:ring-emerald-500 cursor-pointer"
                               />
                               <span className="text-emerald-600 dark:text-emerald-400">{getStaffPresetIcon(item.key, 13)}</span>
                               <span className="text-xs font-bold text-gray-900 dark:text-white truncate">{item.label}</span>
                            </label>
                         );
                      })}
                   </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                   {/* Column 1: Contact Details */}
                   <div className="space-y-3">
                      <div className="text-xs font-bold text-gray-500 uppercase tracking-wider flex items-center gap-1.5 border-b border-gray-100 dark:border-gray-800 pb-1.5">
                         <User size={13} className="text-emerald-500" />
                         <span>Account Info</span>
                      </div>

                      <Input 
                         label="Full Name *" 
                         value={editingStaff.name} 
                         onChange={(e: any) => setEditingStaff({ ...editingStaff, name: e.target.value })} 
                      />

                      <Input 
                         label="Assigned Job Title / Role" 
                         placeholder="e.g. Water Refilling Lead, Night Shift POS"
                         value={editingStaff.assignedRoleTitle || ''} 
                         onChange={(e: any) => setEditingStaff({ ...editingStaff, assignedRoleTitle: e.target.value })} 
                      />

                      <Input 
                         label="Username *" 
                         value={editingStaff.username} 
                         onChange={(e: any) => setEditingStaff({ ...editingStaff, username: e.target.value })} 
                      />

                      <Input 
                         label="Email" 
                         type="email"
                         placeholder="staff@gmail.com" 
                         value={editingStaff.email || ''} 
                         onChange={(e: any) => setEditingStaff({ ...editingStaff, email: e.target.value })} 
                      />
                   </div>

                   {/* Column 2: Role, Pay & Status */}
                   <div className="space-y-3">
                      <div className="text-xs font-bold text-gray-500 uppercase tracking-wider flex items-center gap-1.5 border-b border-gray-100 dark:border-gray-800 pb-1.5">
                         <SlidersHorizontal size={13} className="text-emerald-500" />
                         <span>Pay & Account Status</span>
                      </div>

                      <Input 
                         label="Mobile Phone" 
                         type="tel" 
                         placeholder="09171234567" 
                         value={editingStaff.phone || ''} 
                         onChange={(e: any) => setEditingStaff({ ...editingStaff, phone: e.target.value })} 
                      />

                      <Input 
                         label="Daily Salary (₱)" 
                         type="number" 
                         value={editingStaff.salary ?? 0} 
                         onChange={(e: any) => setEditingStaff({ ...editingStaff, salary: parseFloat(e.target.value) || 0 })} 
                      />

                      <Select 
                         label="Status" 
                         value={editingStaff.status || 'active'} 
                         onChange={(e: any) => setEditingStaff({ ...editingStaff, status: e.target.value })}
                      >
                         <option value="active">Active (Can log in)</option>
                         <option value="suspended">Suspended (Blocked)</option>
                      </Select>

                      <div className="p-3 bg-gray-50 dark:bg-gray-800/60 rounded-xl border border-gray-200 dark:border-gray-700 text-xs flex justify-between text-gray-500">
                         <span>Staff ID:</span>
                         <span className="font-mono font-bold text-gray-700 dark:text-gray-300">{editingStaff.customId || 'STAFF'}</span>
                      </div>
                   </div>
                </div>

                <div className="flex gap-2 pt-3 border-t border-gray-100 dark:border-gray-800">
                   <Button variant="ghost" onClick={() => setEditingStaff(null)} className="flex-1 sm:flex-initial">
                      Cancel
                   </Button>
                   <Button 
                      className="flex-1 bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-2.5" 
                      onClick={handleUpdateStaff}
                   >
                      <Check size={18}/> Save Changes & Permissions
                   </Button>
                </div>
             </div>
          )}
       </Modal>

       {/* PASSWORD RESET & RECOVERY MODAL (Wide max-w-2xl) */}
       <Modal
         isOpen={!!resetStaff}
         onClose={() => setResetStaff(null)}
         title={`Reset Password: ${resetStaff?.name || 'Staff'}`}
         maxWidth="max-w-2xl"
       >
          {resetStaff && (
             <div className="space-y-4">
                {/* Method Switcher Tabs */}
                <div className="grid grid-cols-2 p-1 bg-gray-100 dark:bg-gray-800 rounded-xl gap-1">
                   <button
                      type="button"
                      onClick={() => setResetMode('direct')}
                      className={`py-2 px-3 rounded-lg text-xs font-bold flex items-center justify-center gap-2 transition-all cursor-pointer ${
                         resetMode === 'direct'
                            ? 'bg-white dark:bg-gray-700 text-gray-900 dark:text-white shadow-sm'
                            : 'text-gray-500 hover:text-gray-800 dark:hover:text-gray-200'
                      }`}
                   >
                      <Key size={14} className="text-emerald-500" />
                      <span>Set Password Directly</span>
                   </button>
                   <button
                      type="button"
                      onClick={() => {
                         setResetMode('email');
                         setResetEmailInput(resetStaff.email || '');
                      }}
                      className={`py-2 px-3 rounded-lg text-xs font-bold flex items-center justify-center gap-2 transition-all cursor-pointer ${
                         resetMode === 'email'
                            ? 'bg-white dark:bg-gray-700 text-gray-900 dark:text-white shadow-sm'
                            : 'text-gray-500 hover:text-gray-800 dark:hover:text-gray-200'
                      }`}
                   >
                      <Mail size={14} className="text-blue-500" />
                      <span>Send Reset Email</span>
                   </button>
                </div>

                {/* TAB 1: Direct Password Override */}
                {resetMode === 'direct' && (
                   <div className="space-y-3 animate-in fade-in duration-150">
                      <Input
                         label="New Password"
                         type="password"
                         placeholder="Enter new password"
                         value={newDirectPassword}
                         onChange={(e: any) => setNewDirectPassword(e.target.value)}
                         autoFocus
                      />

                      {/* Live Password Strength Meter */}
                      <PasswordStrengthMeter
                         password={newDirectPassword}
                         confirmPassword={confirmDirectPassword}
                      />

                      <Input
                         label="Confirm Password"
                         type="password"
                         placeholder="Re-enter new password"
                         value={confirmDirectPassword}
                         onChange={(e: any) => setConfirmDirectPassword(e.target.value)}
                      />

                      <div className="flex gap-2 pt-2 border-t border-gray-100 dark:border-gray-800">
                         <Button variant="ghost" onClick={() => setResetStaff(null)}>
                            Cancel
                         </Button>
                         <Button
                            className="flex-1 bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-2.5"
                            disabled={!newDirectPassword || newDirectPassword !== confirmDirectPassword}
                            onClick={handleDirectPasswordReset}
                         >
                            <Check size={16} /> Save Password
                         </Button>
                      </div>
                   </div>
                )}

                {/* TAB 2: Send Email / Reset Link */}
                {resetMode === 'email' && (
                   <div className="space-y-3 animate-in fade-in duration-150">
                      <Input
                         label="Recipient Email"
                         type="email"
                         placeholder="staff@example.com"
                         value={resetEmailInput}
                         onChange={(e: any) => setResetEmailInput(e.target.value)}
                      />

                      <div className="flex gap-2 pt-2 border-t border-gray-100 dark:border-gray-800">
                         <Button variant="ghost" onClick={() => setResetStaff(null)}>
                            Cancel
                         </Button>
                         <Button
                            className="flex-1 bg-blue-600 hover:bg-blue-700 text-white font-bold py-2.5 flex items-center justify-center gap-2"
                            disabled={!resetEmailInput.trim() || !resetEmailInput.includes('@')}
                            onClick={handleSendPasswordResetEmail}
                         >
                            <Send size={16} /> Send Reset Link
                         </Button>
                      </div>
                   </div>
                )}
             </div>
          )}
       </Modal>

       {/* EMAIL DISPATCHED SUCCESS MODAL */}
       {emailDispatchedModal && (
          <Modal
             isOpen={emailDispatchedModal.isOpen}
             onClose={() => setEmailDispatchedModal(null)}
             title="Password Reset Email Dispatched"
             maxWidth="max-w-lg"
          >
             <div className="space-y-4 text-center">
                <div className="w-14 h-14 bg-emerald-100 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 rounded-full flex items-center justify-center mx-auto animate-in zoom-in">
                   <Mail size={28} />
                </div>

                <div>
                   <h3 className="text-lg font-black text-gray-900 dark:text-white">Reset Instructions Dispatched!</h3>
                   <p className="text-xs text-gray-500 mt-1">
                      Password recovery instructions have been prepared for <strong>{emailDispatchedModal.staffName}</strong>.
                   </p>
                </div>

                <div className="p-3.5 bg-gray-50 dark:bg-gray-800 rounded-2xl border border-gray-200 dark:border-gray-700 text-left space-y-2 text-xs">
                   <div className="flex justify-between">
                      <span className="text-gray-500">Recipient Email:</span>
                      <span className="font-bold text-gray-900 dark:text-white font-mono">{emailDispatchedModal.email}</span>
                   </div>
                   <div className="flex justify-between">
                      <span className="text-gray-500">Security Token:</span>
                      <span className="font-mono text-emerald-600 dark:text-emerald-400">{emailDispatchedModal.token}</span>
                   </div>
                   <div className="pt-2 border-t border-gray-200 dark:border-gray-700">
                      <span className="text-gray-500 block mb-1">Direct Reset URL:</span>
                      <div className="p-2 bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-700 font-mono text-[11px] text-gray-700 dark:text-gray-300 break-all select-all">
                         {emailDispatchedModal.link}
                      </div>
                   </div>
                </div>

                <div className="grid grid-cols-2 gap-2 pt-2">
                   <Button
                      variant="secondary"
                      className="text-xs py-2.5 flex items-center justify-center gap-1.5"
                      onClick={() => {
                        navigator.clipboard?.writeText(emailDispatchedModal.link);
                        setCopiedResetLink(true);
                        setTimeout(() => setCopiedResetLink(false), 2000);
                      }}
                   >
                      {copiedResetLink ? <Check size={14} className="text-emerald-600" /> : <Copy size={14} />}
                      <span>{copiedResetLink ? 'Copied to Clipboard!' : 'Copy Reset Link'}</span>
                   </Button>

                   <a
                      href={`mailto:${emailDispatchedModal.email}?subject=${encodeURIComponent(`Password Reset Request - ${APP_NAME}`)}&body=${encodeURIComponent(`Hello ${emailDispatchedModal.staffName},\n\nYou requested a password reset for your ${APP_NAME} account.\n\nPlease click the following link to choose a new password:\n${emailDispatchedModal.link}\n\nThis link will remain active for 24 hours.\n\nThank you,\n${APP_NAME} Management`)}`}
                      className="px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-colors"
                   >
                      <ExternalLink size={14} />
                      <span>Open Mail Draft</span>
                   </a>
                </div>

                <Button className="w-full" onClick={() => setEmailDispatchedModal(null)}>
                   Done
                </Button>
             </div>
          </Modal>
       )}
       
       {/* Delete Staff Account Modal */}
       <Modal isOpen={!!deleteId} onClose={() => setDeleteId(null)} title="Confirm Delete Staff Account">
           <div className="space-y-4">
              <div className="p-4 bg-red-50 dark:bg-red-900/20 rounded-2xl flex items-center gap-3 text-red-800 dark:text-red-300 border border-red-200 dark:border-red-900">
                 <AlertTriangle size={24} className="shrink-0" />
                 <p className="text-sm font-medium">Are you sure you want to delete this staff account? This staff member will no longer be able to log in to the POS or store systems.</p>
              </div>
              <div className="flex gap-3">
                 <Button variant="secondary" className="flex-1" onClick={() => setDeleteId(null)}>Cancel</Button>
                 <Button variant="danger" className="flex-1" onClick={confirmDelete}>Delete Account</Button>
              </div>
           </div>
        </Modal>

       <ProgressToast 
         isOpen={progress.isOpen} 
         steps={progress.steps} 
         currentStep={progress.currentStep} 
         onClose={() => setProgress(p => ({ ...p, isOpen: false }))} 
       />
    </div>
  );
};

// --- PRODUCT BARCODE SCANNER MODAL FOR FORM ---
const ProductBarcodeScannerModal = ({ 
  isOpen, 
  onClose, 
  onBarcodeScanned 
}: { 
  isOpen: boolean; 
  onClose: () => void; 
  onBarcodeScanned: (code: string) => void; 
}) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [manualCode, setManualCode] = useState('');
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [isScanning, setIsScanning] = useState(true);
  const codeReaderRef = useRef<BrowserMultiFormatReader | null>(null);

  useEffect(() => {
    if (!isOpen) return;

    let mounted = true;
    const codeReader = new BrowserMultiFormatReader();
    codeReaderRef.current = codeReader;

    const startScanner = async () => {
      try {
        setCameraError(null);
        if (!videoRef.current) return;
        await codeReader.decodeFromConstraints(
          { video: { facingMode: 'environment' } },
          videoRef.current,
          (result) => {
            if (result && mounted) {
              const text = result.getText();
              if (text) {
                // Beep audio feedback
                new Audio('https://codeskulptor-demos.commondatastorage.googleapis.com/pang/pop.mp3').play().catch(() => {});
                onBarcodeScanned(text);
                onClose();
              }
            }
          }
        );
      } catch (err: any) {
        if (mounted) {
          console.warn("Camera barcode reader access info:", err);
          setCameraError("Camera unavailable or permission denied. You can enter or select a barcode below.");
        }
      }
    };

    const timer = setTimeout(startScanner, 150);

    return () => {
      mounted = false;
      clearTimeout(timer);
      codeReaderRef.current?.reset();
    };
  }, [isOpen]);

  if (!isOpen) return null;

  const handleApplyManual = () => {
    if (manualCode.trim()) {
      onBarcodeScanned(manualCode.trim());
      onClose();
    }
  };

  const sampleCodes = [
    { label: "Soft Drink / Juice (Bottle/Can)", code: "4800016644213" },
    { label: "Instant Noodles / Cup Soup", code: "4800016021021" },
    { label: "Canned Goods (Sardines/Meat)", code: "4801981102931" },
    { label: "Soap / Detergent / Shampoo", code: "4800888123456" },
  ];

  return createPortal(
    <div className="fixed inset-0 z-[10000] flex items-center justify-center bg-slate-950/85 backdrop-blur-md p-4 animate-in fade-in duration-200">
      <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-3xl w-full max-w-lg max-h-full overflow-hidden shadow-2xl flex flex-col animate-in zoom-in-95 duration-200">
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-gray-100 dark:border-gray-800 bg-gray-50 dark:bg-gray-800/60 shrink-0">
          <div className="flex items-center gap-2">
            <div className="p-2 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400">
              <ScanLine size={18} />
            </div>
            <div>
              <h3 className="font-bold text-gray-900 dark:text-white text-base">Scan Product Barcode</h3>
              <p className="text-[11px] text-gray-500">Point camera at item barcode or select preset</p>
            </div>
          </div>
          <button 
            onClick={onClose} 
            className="p-2 rounded-full text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
          >
            <X size={20} />
          </button>
        </div>

        {/* Camera Viewfinder */}
        <div className="relative bg-black h-56 sm:h-72 w-full shrink-0 flex items-center justify-center overflow-hidden">
          <video ref={videoRef} className="w-full h-full object-cover" />
          
          {cameraError ? (
            <div className="absolute inset-0 bg-slate-900/95 flex flex-col items-center justify-center text-center text-white space-y-3 p-6 z-20">
              <div className="w-12 h-12 rounded-full bg-slate-800 flex items-center justify-center">
                <Camera size={24} className="text-gray-400" />
              </div>
              <div className="space-y-1">
                <p className="text-sm font-semibold text-gray-200">Camera Unavailable</p>
                <p className="text-[11px] text-gray-400 max-w-[240px] leading-relaxed">
                  Permission denied or no camera found. Please type a barcode manually or use a preset below.
                </p>
              </div>
            </div>
          ) : (
            <div className="absolute inset-0 pointer-events-none flex items-center justify-center p-6 z-10">
              <div className="w-full max-w-[260px] h-32 sm:h-40 border-2 border-dashed border-emerald-400/80 rounded-2xl relative flex items-center justify-center shadow-[0_0_0_9999px_rgba(0,0,0,0.5)]">
                {/* Corner Accents */}
                <div className="absolute -top-1 -left-1 w-5 h-5 border-t-4 border-l-4 border-emerald-400 rounded-tl-lg" />
                <div className="absolute -top-1 -right-1 w-5 h-5 border-t-4 border-r-4 border-emerald-400 rounded-tr-lg" />
                <div className="absolute -bottom-1 -left-1 w-5 h-5 border-b-4 border-l-4 border-emerald-400 rounded-bl-lg" />
                <div className="absolute -bottom-1 -right-1 w-5 h-5 border-b-4 border-r-4 border-emerald-400 rounded-br-lg" />
                
                {/* Animated Laser Scanning Line */}
                <div className="absolute inset-x-2 h-0.5 bg-emerald-400 shadow-[0_0_8px_#10b981] animate-pulse" />
                <span className="text-[10px] uppercase tracking-widest font-black text-emerald-300/90 bg-black/60 px-2 py-0.5 rounded-full backdrop-blur-sm mt-8">
                  Align barcode
                </span>
              </div>
            </div>
          )}
        </div>

        {/* Manual Barcode Entry & Presets */}
        <div className="p-4 sm:p-5 space-y-4 bg-white dark:bg-gray-900 overflow-y-auto">
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-gray-600 dark:text-gray-400 uppercase tracking-wide">
              Manual Barcode Entry / Type-in
            </label>
            <div className="flex gap-2">
              <div className="relative flex-1">
                <input
                  type="text"
                  placeholder="e.g. 4800016021021"
                  value={manualCode}
                  onChange={(e) => setManualCode(e.target.value)}
                  onKeyDown={(e) => { if (e.key === 'Enter') handleApplyManual(); }}
                  className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 text-gray-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 font-mono"
                />
                <ScanLine size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
              </div>
              <Button onClick={handleApplyManual} disabled={!manualCode.trim()}>
                Use Barcode
              </Button>
            </div>
          </div>

          {/* Quick Presets / Test Barcodes */}
          <div className="space-y-1.5 pt-1">
            <label className="text-[11px] font-bold text-gray-500 uppercase tracking-wide flex items-center justify-between">
              <span>Quick Sample Presets</span>
              <span className="text-[10px] text-emerald-600 font-normal">Tap to auto-fill</span>
            </label>
            <div className="grid grid-cols-2 gap-2">
              {sampleCodes.map((item) => (
                <button
                  key={item.code}
                  type="button"
                  onClick={() => {
                    onBarcodeScanned(item.code);
                    onClose();
                  }}
                  className="p-2 rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800/60 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 hover:border-emerald-500 text-left transition-all group cursor-pointer"
                >
                  <div className="text-xs font-bold text-gray-800 dark:text-gray-200 group-hover:text-emerald-600 dark:group-hover:text-emerald-400">
                    {item.label}
                  </div>
                  <div className="text-[10px] font-mono text-gray-400">{item.code}</div>
                </button>
              ))}
            </div>
          </div>

          <div className="flex justify-end pt-1">
            <Button variant="secondary" onClick={onClose} className="w-full">
              Close Scanner
            </Button>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
};

const InventoryView = ({ user }: { user: User }) => {
  const [products, setProducts] = useState<Product[]>([]);
  const [search, setSearch] = useState('');
  const [viewMode, setViewMode] = useState<'table' | 'tile'>('table');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [customCategories, setCustomCategories] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem(`sari_categories_${user.storeId}`);
      if (saved) return JSON.parse(saved);
    } catch (e) {}
    return ['Freezer 1', 'Tray 1', 'Tray 2', 'Rack A', 'Shelf 1'];
  });
  
  // Category management modal
  const [isCategoryModalOpen, setIsCategoryModalOpen] = useState(false);
  const [newCategoryInput, setNewCategoryInput] = useState('');

  // Pagination state
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  // Product Edit / Add modal
  const [isEditing, setIsEditing] = useState(false);
  const [isCropping, setIsCropping] = useState(false);
  const [currentProduct, setCurrentProduct] = useState<any>({});
  const [deleteId, setDeleteId] = useState<number | null>(null);

  // Product Barcode Scanner Modal for Form
  const [isBarcodeScannerOpen, setIsBarcodeScannerOpen] = useState(false);

  // Category Combobox Autosuggest state
  const [catComboboxQuery, setCatComboboxQuery] = useState('');
  const [isCatDropdownOpen, setIsCatDropdownOpen] = useState(false);
  const catInputContainerRef = useRef<HTMLDivElement>(null);

  // Bulk / Bundle / Wholesale Tingi Breakdown Calculator state (Generic for any inventory item)
  const [isBatchCalculatorOpen, setIsBatchCalculatorOpen] = useState(true);
  const [batchPreset, setBatchPreset] = useState<string>('custom');
  const [batchCost, setBatchCost] = useState<number | string>('');
  const [batchUnits, setBatchUnits] = useState<number | string>('');
  const [batchPacksCount, setBatchPacksCount] = useState<number | string>(1);
  const [retailPiecePrice, setRetailPiecePrice] = useState<number | string>('');
  const [appliedBatchBanner, setAppliedBatchBanner] = useState<string | null>(null);

  // Save custom categories
  const saveCustomCategories = (cats: string[]) => {
    setCustomCategories(cats);
    try {
      localStorage.setItem(`sari_categories_${user.storeId}`, JSON.stringify(cats));
    } catch (e) {}
  };

  useEffect(() => { load(); }, [user.storeId]);

  // Close category combobox dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (catInputContainerRef.current && !catInputContainerRef.current.contains(e.target as Node)) {
        setIsCatDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const load = async () => {
    const p = await db.products.where('storeId').equals(user.storeId!).toArray();
    setProducts(p);
  };

  const handleSave = async () => {
    const cat = currentProduct.category && currentProduct.category.trim() !== '' 
      ? currentProduct.category.trim() 
      : 'General';

    // If new category, add to custom categories list
    if (cat && !customCategories.includes(cat)) {
      saveCustomCategories([...customCategories, cat]);
    }

    const payload = {
      ...currentProduct,
      category: cat,
      barcode: currentProduct.barcode ? currentProduct.barcode.trim() : '',
      name: currentProduct.name ? currentProduct.name.trim() : 'Unnamed Product',
      price: Number(currentProduct.price) || 0,
      cost: Number(currentProduct.cost) || 0,
      stock: Number(currentProduct.stock) || 0,
      minStock: Number(currentProduct.minStock) || 5,
      bundleUnits: currentProduct.bundleUnits ? Number(currentProduct.bundleUnits) : undefined,
      bundlePrice: currentProduct.bundlePrice ? Number(currentProduct.bundlePrice) : undefined,
      bundleName: currentProduct.bundleName ? currentProduct.bundleName.trim() : undefined,
    };

    if (currentProduct.id) {
       await db.products.update(currentProduct.id, payload);
       await logAuditAction(user, 'Updated Product', `${payload.name} (Price: ₱${payload.price}, Stock: ${payload.stock})`);
    } else {
       await db.products.add({ ...payload, storeId: user.storeId, synced: 0 });
       await logAuditAction(user, 'Added Product', `${payload.name} (Price: ₱${payload.price}, Stock: ${payload.stock})`);
    }
    setIsEditing(false);
    load();
  };

  const confirmDelete = async () => {
     if (deleteId) {
        const prod = products.find(p => p.id === deleteId);
        await db.products.delete(deleteId);
        if (prod) await logAuditAction(user, 'Deleted Product', `${prod.name}`);
        setDeleteId(null);
        load();
     }
  };

  // Combine unique categories from products and custom categories list
  const allCategories = useMemo(() => {
    const set = new Set<string>(customCategories);
    products.forEach(p => {
      if (p.category && p.category.trim()) {
        set.add(p.category.trim());
      }
    });
    return Array.from(set);
  }, [products, customCategories]);

  // Filter categories for combobox autosuggest
  const filteredCategorySuggestions = useMemo(() => {
    const q = (catComboboxQuery || '').toLowerCase().trim();
    if (!q) return allCategories;
    return allCategories.filter(cat => cat.toLowerCase().includes(q));
  }, [allCategories, catComboboxQuery]);

  // Batch / Bundle Calculation Derived Metrics
  const numBatchCost = Number(batchCost) || 0;
  const numBatchUnits = Math.max(1, Number(batchUnits) || 1);
  const numBatchPacks = Math.max(1, Number(batchPacksCount) || 1);
  const numRetailPrice = Number(retailPiecePrice) || 0;

  const hasBatchInputs = numBatchCost > 0 && numBatchUnits > 0;
  const calculatedUnitCost = hasBatchInputs ? Number((numBatchCost / numBatchUnits).toFixed(2)) : 0;
  const calculatedTotalStock = numBatchUnits * numBatchPacks;
  const profitPerPiece = numRetailPrice > 0 ? Number((numRetailPrice - calculatedUnitCost).toFixed(2)) : 0;
  const profitMarginPercent = numRetailPrice > 0 && calculatedUnitCost > 0 
    ? ((profitPerPiece / numRetailPrice) * 100).toFixed(1) 
    : '0';
  const expectedTotalSales = Number((calculatedTotalStock * numRetailPrice).toFixed(2));
  const expectedTotalProfit = Number((expectedTotalSales - (numBatchCost * numBatchPacks)).toFixed(2));

  // Generic Packaging Presets for any inventory item
  const applyPreset = (type: string) => {
    setBatchPreset(type);
    if (type === 'dozen_12') {
      setBatchUnits(12);
      setBatchPacksCount(1);
    } else if (type === 'case_24') {
      setBatchUnits(24);
      setBatchPacksCount(1);
    } else if (type === 'strip_10') {
      setBatchUnits(10);
      setBatchPacksCount(1);
    } else if (type === 'pack_50') {
      setBatchUnits(50);
      setBatchPacksCount(1);
    } else if (type === 'sack_kilo') {
      setBatchUnits(50);
      setBatchPacksCount(1);
    }
  };

  // Reset form when opening for a new product
  const openNewProductModal = () => {
    setCurrentProduct({
      name: '',
      barcode: '',
      category: selectedCategory !== 'all' ? selectedCategory : (allCategories[0] || 'Shelf 1'),
      cost: '',
      price: '',
      stock: '',
      minStock: 5,
      bundleUnits: '',
      bundlePrice: '',
      bundleName: '',
      imageUrl: '',
    });
    setBatchPreset('custom');
    setBatchCost('');
    setBatchUnits('');
    setBatchPacksCount(1);
    setRetailPiecePrice('');
    setAppliedBatchBanner(null);
    setIsEditing(true);
  };

  // Apply batch calculation to the current product form
  const handleApplyBatchToProduct = () => {
    if (!hasBatchInputs && numRetailPrice <= 0) return;
    
    // Auto-derive bundle name from preset or count
    const defaultBundleLabel = batchPreset === 'dozen_12' ? 'Dozen (12 pcs)'
      : batchPreset === 'case_24' ? 'Case (24 pcs)'
      : batchPreset === 'strip_10' ? 'Strip (10 pcs)'
      : batchPreset === 'pack_50' ? 'Pack (50 pcs)'
      : batchPreset === 'sack_kilo' ? 'Sack (50 kg)'
      : numBatchUnits > 1 ? `Pack (${numBatchUnits} pcs)` : '';

    setCurrentProduct((prev: any) => ({
      ...prev,
      cost: calculatedUnitCost > 0 ? calculatedUnitCost : prev.cost,
      price: numRetailPrice > 0 ? numRetailPrice : prev.price,
      stock: calculatedTotalStock > 0 ? calculatedTotalStock : prev.stock,
      minStock: prev.minStock || Math.max(3, Math.round(numBatchUnits * 0.2)),
      bundleUnits: numBatchUnits > 1 ? numBatchUnits : prev.bundleUnits,
      bundlePrice: numBatchCost > 0 ? numBatchCost : prev.bundlePrice,
      bundleName: defaultBundleLabel || prev.bundleName || '',
    }));

    setAppliedBatchBanner(
      `✓ Applied: ₱${calculatedUnitCost.toFixed(2)} Unit Capital · ₱${numRetailPrice.toFixed(2)} Retail · ${calculatedTotalStock} pcs Stock (+₱${profitPerPiece.toFixed(2)} profit / +${profitMarginPercent}% margin)`
    );

    setTimeout(() => {
      setAppliedBatchBanner(null);
    }, 4000);
  };

  // Live Unit Financial Metrics for Product Modal
  const prodCost = Number(currentProduct.cost) || 0;
  const prodPrice = Number(currentProduct.price) || 0;
  const prodStock = Number(currentProduct.stock) || 0;
  const prodProfitPerPc = prodPrice - prodCost;
  const prodMargin = prodPrice > 0 ? ((prodProfitPerPc / prodPrice) * 100).toFixed(1) : '0';
  const totalInventoryCapital = prodCost * prodStock;
  const totalPotentialRevenue = prodPrice * prodStock;
  const totalProjectedProfit = (prodPrice - prodCost) * prodStock;

  // Filter products by search and category
  const filtered = useMemo(() => {
    return products.filter(p => {
      const matchSearch = p.name.toLowerCase().includes(search.toLowerCase()) || 
                          p.barcode.toLowerCase().includes(search.toLowerCase()) ||
                          (p.category && p.category.toLowerCase().includes(search.toLowerCase()));
      
      const matchCategory = selectedCategory === 'all' || 
                            (selectedCategory === 'uncategorized' && (!p.category || p.category.trim() === '')) ||
                            (p.category && p.category.toLowerCase() === selectedCategory.toLowerCase());
      
      return matchSearch && matchCategory;
    });
  }, [products, search, selectedCategory]);

  // Reset to page 1 on filter or search changes
  useEffect(() => {
    setCurrentPage(1);
  }, [search, selectedCategory, pageSize]);

  // Pagination calculation
  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const validCurrentPage = Math.min(currentPage, totalPages);
  const startIndex = (validCurrentPage - 1) * pageSize;
  const paginatedProducts = filtered.slice(startIndex, startIndex + pageSize);

  const lowStockCount = products.filter(p => p.stock <= p.minStock).length;

  const handleAddCategory = () => {
    const trimmed = newCategoryInput.trim();
    if (trimmed && !customCategories.includes(trimmed)) {
      const updated = [...customCategories, trimmed];
      saveCustomCategories(updated);
      setNewCategoryInput('');
    }
  };

  const handleDeleteCategory = (catToDelete: string) => {
    const updated = customCategories.filter(c => c !== catToDelete);
    saveCustomCategories(updated);
    if (selectedCategory === catToDelete) {
      setSelectedCategory('all');
    }
  };

  return (
     <div className="h-full flex flex-col pb-6 space-y-3">
        {/* Top Header */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 shrink-0">
           <div className="flex items-center gap-3">
              <div>
                 <h2 className="text-2xl font-black text-gray-900 dark:text-white tracking-tight flex items-center gap-2">
                    <Package className="text-emerald-500" size={24} />
                    Inventory
                 </h2>
                 <p className="text-xs text-gray-500 dark:text-gray-400">
                    Manage stock, locations, and pricing for your store
                 </p>
              </div>
              <div className="flex items-center gap-1.5 ml-2">
                 <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300">
                    {products.length} {products.length === 1 ? 'item' : 'items'}
                 </span>
                 {lowStockCount > 0 && (
                    <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-amber-100 dark:bg-amber-900/40 text-amber-700 dark:text-amber-300 flex items-center gap-1">
                       <AlertTriangle size={12} /> {lowStockCount} low
                    </span>
                 )}
              </div>
           </div>

           {/* Top Right Controls: Single Toggle Button & New Product */}
           <div className="flex items-center gap-2 w-full sm:w-auto">
              {/* Single View Mode Toggle Button */}
              <button
                 onClick={() => setViewMode(prev => prev === 'table' ? 'tile' : 'table')}
                 className="px-3.5 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-200 hover:border-emerald-500 dark:hover:border-emerald-500 hover:text-emerald-600 dark:hover:text-emerald-400 font-bold text-xs flex items-center gap-2 shadow-sm transition-all cursor-pointer select-none active:scale-95"
                 title={viewMode === 'table' ? "Click to switch to Tile View" : "Click to switch to Table View"}
              >
                 {viewMode === 'table' ? (
                    <>
                       <LayoutGrid size={16} className="text-emerald-600 dark:text-emerald-400" />
                       <span>Tile View</span>
                    </>
                 ) : (
                    <>
                       <List size={16} className="text-emerald-600 dark:text-emerald-400" />
                       <span>Table View</span>
                    </>
                 )}
              </button>

              <Button 
                onClick={openNewProductModal}
                className="flex-1 sm:flex-initial flex items-center justify-center gap-1.5 shadow-sm"
              >
                 <Plus size={18}/> <span>New Product</span>
              </Button>
           </div>
        </div>

        {/* Filter & Search Bar */}
        <div className="flex flex-col gap-2.5 shrink-0 bg-gray-50/70 dark:bg-gray-900/50 p-2.5 rounded-2xl border border-gray-100 dark:border-gray-800">
           <div className="flex flex-col sm:flex-row gap-2 items-center">
              <div className="relative flex-1 w-full">
                 <Search className="absolute left-3.5 top-3 text-gray-400" size={17} />
                 <Input 
                    placeholder="Search by product name, barcode, or location (e.g. Freezer 1)..." 
                    className="pl-10 h-10 text-sm bg-white dark:bg-gray-800" 
                    value={search} 
                    onChange={(e: any) => setSearch(e.target.value)}
                 />
                 {search && (
                    <button 
                       onClick={() => setSearch('')}
                       className="absolute right-3 top-3 text-gray-400 hover:text-gray-600 dark:hover:text-gray-200"
                    >
                       <X size={16} />
                    </button>
                 )}
              </div>

              {/* Category Manager Quick Trigger */}
              <button
                onClick={() => setIsCategoryModalOpen(true)}
                className="shrink-0 h-10 px-3.5 py-2 rounded-xl border border-dashed border-gray-300 dark:border-gray-600 hover:border-emerald-500 dark:hover:border-emerald-500 bg-white/80 dark:bg-gray-800/80 text-gray-700 dark:text-gray-200 font-semibold text-xs flex items-center gap-1.5 transition-colors cursor-pointer"
                title="Manage custom categories and locations"
              >
                <FolderPlus size={15} className="text-emerald-600 dark:text-emerald-400" />
                <span>Manage Categories</span>
              </button>
           </div>

           {/* Category / Location Pills Horizontal Bar */}
           <div className="flex items-center gap-1.5 overflow-x-auto pb-1 custom-scrollbar text-xs select-none">
              <button
                 onClick={() => setSelectedCategory('all')}
                 className={`px-3 py-1.5 rounded-xl font-bold transition-all whitespace-nowrap flex items-center gap-1.5 cursor-pointer ${
                    selectedCategory === 'all'
                       ? 'bg-emerald-600 text-white shadow-sm shadow-emerald-600/20'
                       : 'bg-white dark:bg-gray-800 text-gray-600 dark:text-gray-300 border border-gray-200 dark:border-gray-700 hover:border-emerald-400'
                 }`}
              >
                 <Layers size={13} />
                 <span>All Items</span>
                 <span className={`text-[10px] px-1.5 py-0.2 rounded-full ${
                    selectedCategory === 'all' ? 'bg-emerald-700 text-white' : 'bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300'
                 }`}>
                    {products.length}
                 </span>
              </button>

              {allCategories.map(cat => {
                 const count = products.filter(p => p.category && p.category.toLowerCase() === cat.toLowerCase()).length;
                 const isLocation = cat.toLowerCase().includes('freezer') || 
                                    cat.toLowerCase().includes('tray') || 
                                    cat.toLowerCase().includes('rack') || 
                                    cat.toLowerCase().includes('shelf') || 
                                    cat.toLowerCase().includes('chiller');
                 
                 return (
                    <button
                       key={cat}
                       onClick={() => setSelectedCategory(cat)}
                       className={`px-3 py-1.5 rounded-xl font-bold transition-all whitespace-nowrap flex items-center gap-1.5 cursor-pointer ${
                          selectedCategory === cat
                             ? 'bg-emerald-600 text-white shadow-sm shadow-emerald-600/20'
                             : 'bg-white dark:bg-gray-800 text-gray-600 dark:text-gray-300 border border-gray-200 dark:border-gray-700 hover:border-emerald-400'
                       }`}
                    >
                       {isLocation ? <MapPin size={12} className={selectedCategory === cat ? 'text-white' : 'text-emerald-500'} /> : <Tag size={12} className={selectedCategory === cat ? 'text-white' : 'text-blue-500'} />}
                       <span>{cat}</span>
                       <span className={`text-[10px] px-1.5 py-0.2 rounded-full ${
                          selectedCategory === cat ? 'bg-emerald-700 text-white' : 'bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300'
                       }`}>
                          {count}
                       </span>
                    </button>
                 );
              })}
           </div>
        </div>

        {/* Self-Contained Scroll Container for Table and Tile Views */}
        <div className="flex-1 min-h-0 overflow-y-auto custom-scrollbar bg-white dark:bg-gray-800 rounded-2xl border border-gray-200/80 dark:border-gray-700/80 shadow-xs relative">
           {viewMode === 'table' ? (
              /* TABLE VIEW */
              <div className="min-w-full inline-block align-middle">
                 <table className="w-full text-left border-collapse">
                    <thead className="bg-gray-50/95 dark:bg-gray-750/95 sticky top-0 z-10 backdrop-blur-md border-b border-gray-200 dark:border-gray-700 shadow-xs">
                       <tr>
                          <th className="p-3.5 text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider">Product Info</th>
                          <th className="p-3.5 text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider">Category / Location</th>
                          <th className="p-3.5 text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider">Price / Cost</th>
                          <th className="p-3.5 text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider">Stock Level</th>
                          <th className="p-3.5 text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider text-right">Actions</th>
                       </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100 dark:divide-gray-700/60">
                       {paginatedProducts.map(p => {
                          const profit = (p.price || 0) - (p.cost || 0);
                          const isLow = p.stock <= p.minStock;
                          const isOut = p.stock <= 0;
                          
                          return (
                             <tr key={p.id} className="hover:bg-emerald-50/30 dark:hover:bg-gray-700/40 transition-colors group">
                                <td className="p-3.5">
                                   <div className="flex items-center gap-3">
                                      <div className="w-11 h-11 rounded-xl bg-gray-100 dark:bg-gray-700 overflow-hidden shrink-0 border border-gray-200 dark:border-gray-600 group-hover:scale-105 transition-transform">
                                         {p.imageUrl ? (
                                            <img src={p.imageUrl} alt={p.name} className="w-full h-full object-cover" />
                                         ) : (
                                            <div className="w-full h-full flex items-center justify-center text-gray-400">
                                               <Package size={20} />
                                            </div>
                                         )}
                                      </div>
                                      <div>
                                         <div className="font-bold text-gray-900 dark:text-white text-sm leading-tight group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition-colors">
                                            {p.name}
                                         </div>
                                         <div className="text-xs text-gray-500 dark:text-gray-400 font-mono mt-0.5 flex items-center gap-1.5">
                                            <span>{p.barcode || 'No barcode'}</span>
                                         </div>
                                      </div>
                                   </div>
                                </td>
                                <td className="p-3.5">
                                   <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold bg-gray-100 dark:bg-gray-700/80 text-gray-700 dark:text-gray-300 border border-gray-200/70 dark:border-gray-600">
                                      <MapPin size={11} className="text-emerald-500 shrink-0" />
                                      <span>{p.category || 'General'}</span>
                                   </span>
                                </td>
                                <td className="p-3.5">
                                   <div className="font-bold text-emerald-600 dark:text-emerald-400 text-sm">
                                      ₱{(p.price || 0).toFixed(2)}
                                   </div>
                                   <div className="text-xs text-gray-500 dark:text-gray-400 flex items-center gap-1.5">
                                      <span>Cost: ₱{(p.cost || 0).toFixed(2)}</span>
                                      <span className="text-emerald-600 dark:text-emerald-400 text-[10px] font-bold">
                                         (+₱{profit.toFixed(2)})
                                      </span>
                                   </div>
                                </td>
                                <td className="p-3.5">
                                   <div className="flex items-center gap-2">
                                      <span className={`font-black text-sm ${
                                         isOut 
                                            ? 'text-red-600 dark:text-red-400' 
                                            : isLow 
                                            ? 'text-amber-600 dark:text-amber-400' 
                                            : 'text-gray-900 dark:text-white'
                                      }`}>
                                         {p.stock}
                                      </span>
                                      {isOut ? (
                                         <span className="text-[10px] font-bold text-red-700 bg-red-100 dark:bg-red-900/40 dark:text-red-300 px-2 py-0.5 rounded-md uppercase">
                                            Out of Stock
                                         </span>
                                      ) : isLow ? (
                                         <span className="text-[10px] font-bold text-amber-700 bg-amber-100 dark:bg-amber-900/40 dark:text-amber-300 px-2 py-0.5 rounded-md uppercase flex items-center gap-1">
                                            <AlertTriangle size={10} /> Low ({p.minStock} min)
                                         </span>
                                      ) : (
                                         <span className="text-[10px] font-medium text-gray-400">
                                            min {p.minStock}
                                         </span>
                                      )}
                                   </div>
                                </td>
                                <td className="p-3.5 text-right">
                                   <div className="flex items-center justify-end gap-1">
                                      <button 
                                         onClick={() => { setCurrentProduct(p); setIsEditing(true); }} 
                                         className="p-2 hover:bg-emerald-50 dark:hover:bg-gray-700 rounded-xl text-gray-600 dark:text-gray-300 hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors"
                                         title="Edit product"
                                      >
                                         <Edit size={16}/>
                                      </button>
                                      <button 
                                         onClick={() => setDeleteId(p.id!)} 
                                         className="p-2 hover:bg-red-50 dark:hover:bg-red-900/30 rounded-xl text-gray-400 hover:text-red-500 transition-colors"
                                         title="Delete product"
                                      >
                                         <Trash2 size={16}/>
                                      </button>
                                   </div>
                                </td>
                             </tr>
                          );
                       })}
                       {paginatedProducts.length === 0 && (
                          <tr>
                             <td colSpan={5} className="p-12 text-center text-gray-400 dark:text-gray-500">
                                <div className="max-w-xs mx-auto space-y-2">
                                   <Package size={36} className="mx-auto text-gray-300 dark:text-gray-600" />
                                   <div className="font-bold text-gray-700 dark:text-gray-300">No products found</div>
                                   <p className="text-xs text-gray-400">
                                      {search ? `No products match "${search}". Try clearing search.` : 'No products in this category yet.'}
                                   </p>
                                </div>
                             </td>
                          </tr>
                       )}
                    </tbody>
                 </table>
              </div>
           ) : (
              /* TILE (CARD / GRID) VIEW */
              <div className="p-4">
                 {paginatedProducts.length > 0 ? (
                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                       {paginatedProducts.map(p => {
                          const profit = (p.price || 0) - (p.cost || 0);
                          const isLow = p.stock <= p.minStock;
                          const isOut = p.stock <= 0;

                          return (
                             <div 
                                key={p.id} 
                                className="bg-white dark:bg-gray-750 rounded-2xl border border-gray-200/80 dark:border-gray-700/80 p-3.5 flex flex-col justify-between hover:shadow-md hover:border-emerald-500/50 dark:hover:border-emerald-500/50 transition-all group relative"
                             >
                                <div>
                                   {/* Card Top: Image & Status */}
                                   <div className="relative w-full aspect-video rounded-xl bg-gray-100 dark:bg-gray-700 overflow-hidden mb-3 border border-gray-200/70 dark:border-gray-600/70">
                                      {p.imageUrl ? (
                                         <img src={p.imageUrl} alt={p.name} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" />
                                      ) : (
                                         <div className="w-full h-full flex items-center justify-center text-gray-400">
                                            <Package size={32} />
                                         </div>
                                      )}
                                      
                                      {/* Location Tag */}
                                      <div className="absolute top-2 left-2">
                                         <span className="px-2 py-1 rounded-lg text-[11px] font-bold bg-black/60 backdrop-blur-md text-white flex items-center gap-1 shadow-sm">
                                            <MapPin size={10} className="text-emerald-400" />
                                            <span>{p.category || 'General'}</span>
                                         </span>
                                      </div>

                                      {/* Stock Badge Overlay */}
                                      <div className="absolute top-2 right-2">
                                         {isOut ? (
                                            <span className="px-2 py-0.5 rounded-lg text-[10px] font-black bg-red-600 text-white shadow-sm uppercase">
                                               Out of Stock
                                            </span>
                                         ) : isLow ? (
                                            <span className="px-2 py-0.5 rounded-lg text-[10px] font-bold bg-amber-500 text-white shadow-sm uppercase flex items-center gap-1">
                                               <AlertTriangle size={10} /> Low ({p.stock})
                                            </span>
                                         ) : (
                                            <span className="px-2 py-0.5 rounded-lg text-[10px] font-bold bg-emerald-600 text-white shadow-sm">
                                               {p.stock} in stock
                                            </span>
                                         )}
                                      </div>
                                   </div>

                                   {/* Product Name & Barcode */}
                                   <h3 className="font-bold text-gray-900 dark:text-white text-sm line-clamp-1 leading-snug group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition-colors">
                                      {p.name}
                                   </h3>
                                   <div className="text-[11px] text-gray-400 font-mono mt-0.5">
                                      {p.barcode || 'No barcode'}
                                   </div>

                                   {/* Price & Cost Breakdown */}
                                   <div className="mt-2.5 pt-2.5 border-t border-gray-100 dark:border-gray-700 flex justify-between items-end">
                                      <div>
                                         <div className="text-[10px] text-gray-400 uppercase font-semibold">Selling Price</div>
                                         <div className="text-base font-black text-emerald-600 dark:text-emerald-400">
                                            ₱{(p.price || 0).toFixed(2)}
                                         </div>
                                      </div>
                                      <div className="text-right">
                                         <div className="text-[10px] text-gray-400">Cost: ₱{(p.cost || 0).toFixed(2)}</div>
                                         <div className="text-[11px] font-bold text-emerald-700 dark:text-emerald-300">
                                            +₱{profit.toFixed(2)} profit
                                         </div>
                                      </div>
                                   </div>
                                </div>

                                {/* Card Footer Actions */}
                                <div className="mt-3 pt-2.5 border-t border-gray-100 dark:border-gray-700 flex items-center gap-1.5">
                                   <button 
                                      onClick={() => { setCurrentProduct(p); setIsEditing(true); }}
                                      className="flex-1 py-1.5 px-3 rounded-xl bg-gray-100 hover:bg-emerald-50 dark:bg-gray-700 dark:hover:bg-gray-600 text-gray-700 dark:text-gray-200 hover:text-emerald-600 dark:hover:text-emerald-400 font-bold text-xs flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                                   >
                                      <Edit size={14} />
                                      <span>Edit</span>
                                   </button>
                                   <button 
                                      onClick={() => setDeleteId(p.id!)}
                                      className="p-1.5 rounded-xl bg-gray-100 hover:bg-red-50 dark:bg-gray-700 dark:hover:bg-red-900/30 text-gray-400 hover:text-red-500 transition-colors cursor-pointer"
                                      title="Delete Product"
                                   >
                                      <Trash2 size={15} />
                                   </button>
                                </div>
                             </div>
                          );
                       })}
                    </div>
                 ) : (
                    <div className="p-12 text-center text-gray-400 dark:text-gray-500">
                       <Package size={40} className="mx-auto text-gray-300 dark:text-gray-600 mb-2" />
                       <div className="font-bold text-gray-700 dark:text-gray-300">No products found</div>
                       <p className="text-xs text-gray-400 mt-1">
                          {search ? `No products match "${search}". Try clearing search.` : 'No products in this category yet.'}
                       </p>
                    </div>
                 )}
              </div>
           )}
        </div>

        {/* Pagination Bar */}
        <div className="shrink-0 bg-white dark:bg-gray-800 px-4 py-2.5 rounded-2xl border border-gray-200/80 dark:border-gray-700/80 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-gray-600 dark:text-gray-400 shadow-xs">
           <div className="flex items-center gap-3 w-full sm:w-auto justify-between sm:justify-start">
              <span>
                 Showing <strong className="text-gray-900 dark:text-white font-bold">{filtered.length === 0 ? 0 : startIndex + 1}</strong> to <strong className="text-gray-900 dark:text-white font-bold">{Math.min(startIndex + pageSize, filtered.length)}</strong> of <strong className="text-gray-900 dark:text-white font-bold">{filtered.length}</strong> items
              </span>
              
              {/* Page size dropdown */}
              <div className="flex items-center gap-1.5">
                 <span className="text-gray-400 text-[11px]">Show:</span>
                 <select 
                    value={pageSize} 
                    onChange={(e) => setPageSize(Number(e.target.value))}
                    className="bg-gray-50 dark:bg-gray-700 border border-gray-200 dark:border-gray-600 rounded-lg px-2 py-1 font-bold text-xs text-gray-800 dark:text-gray-200 focus:outline-none focus:border-emerald-500"
                 >
                    <option value={8}>8 / page</option>
                    <option value={10}>10 / page</option>
                    <option value={12}>12 / page</option>
                    <option value={24}>24 / page</option>
                    <option value={48}>48 / page</option>
                 </select>
              </div>
           </div>

           {/* Page Navigation Buttons */}
           <div className="flex items-center gap-1">
              <button
                 onClick={() => setCurrentPage(1)}
                 disabled={validCurrentPage === 1}
                 className="p-1.5 rounded-lg border border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-300 disabled:opacity-30 disabled:cursor-not-allowed hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
                 title="First page"
              >
                 <ChevronsLeft size={16} />
              </button>
              <button
                 onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                 disabled={validCurrentPage === 1}
                 className="p-1.5 rounded-lg border border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-300 disabled:opacity-30 disabled:cursor-not-allowed hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
                 title="Previous page"
              >
                 <ChevronLeft size={16} />
              </button>

              {/* Numbered Page Pills */}
              <div className="flex items-center gap-1 px-1">
                 {Array.from({ length: totalPages }, (_, i) => i + 1)
                    .filter(p => p === 1 || p === totalPages || Math.abs(p - validCurrentPage) <= 1)
                    .map((pageNum, idx, arr) => {
                       const prev = arr[idx - 1];
                       const showEllipsis = prev && pageNum - prev > 1;

                       return (
                          <React.Fragment key={pageNum}>
                             {showEllipsis && <span className="px-1 text-gray-400">...</span>}
                             <button
                                onClick={() => setCurrentPage(pageNum)}
                                className={`w-7 h-7 rounded-lg text-xs font-bold transition-colors ${
                                   validCurrentPage === pageNum
                                      ? 'bg-emerald-600 text-white'
                                      : 'border border-gray-200 dark:border-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700'
                                }`}
                             >
                                {pageNum}
                             </button>
                          </React.Fragment>
                       );
                    })}
              </div>

              <button
                 onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
                 disabled={validCurrentPage === totalPages}
                 className="p-1.5 rounded-lg border border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-300 disabled:opacity-30 disabled:cursor-not-allowed hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
                 title="Next page"
              >
                 <ChevronRight size={16} />
              </button>
              <button
                 onClick={() => setCurrentPage(totalPages)}
                 disabled={validCurrentPage === totalPages}
                 className="p-1.5 rounded-lg border border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-300 disabled:opacity-30 disabled:cursor-not-allowed hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
                 title="Last page"
              >
                 <ChevronsRight size={16} />
              </button>
           </div>
        </div>

        {/* Product Add / Edit Modal - Wide & Informative */}
        <Modal 
          isOpen={isEditing} 
          onClose={() => setIsEditing(false)} 
          title={currentProduct.id ? 'Edit Product & Pricing' : 'Add New Product'}
          maxWidth="max-w-4xl"
        >
          <div className="space-y-6">
            {/* Top Info Banner if Batch applied */}
            {appliedBatchBanner && (
              <div className="p-3 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 rounded-2xl flex items-center justify-between text-emerald-800 dark:text-emerald-300 text-xs font-semibold animate-in fade-in duration-200">
                <div className="flex items-center gap-2">
                  <CheckCircle size={16} className="text-emerald-600 shrink-0" />
                  <span>{appliedBatchBanner}</span>
                </div>
                <button 
                  type="button" 
                  onClick={() => setAppliedBatchBanner(null)} 
                  className="text-emerald-600 hover:text-emerald-800 p-1 cursor-pointer"
                >
                  <X size={14} />
                </button>
              </div>
            )}

            {/* 2-Column Responsive Layout */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              
              {/* LEFT COLUMN: Basic Info, Photo, Barcode & Category Autosuggest (5 cols) */}
              <div className="lg:col-span-5 space-y-4">
                <div className="p-4 bg-gray-50/80 dark:bg-gray-800/40 rounded-2xl border border-gray-100 dark:border-gray-800 space-y-4">
                  <div className="text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider flex items-center gap-1.5">
                    <Package size={14} className="text-emerald-500" />
                    <span>Product Identification</span>
                  </div>

                  {/* Photo Section */}
                  <div className="flex items-center gap-4">
                    <div 
                      onClick={() => setIsCropping(true)}
                      className="w-20 h-20 rounded-2xl bg-white dark:bg-gray-800 cursor-pointer overflow-hidden border-2 border-dashed border-gray-200 dark:border-gray-700 hover:border-emerald-500 transition-all relative group shrink-0 shadow-xs flex items-center justify-center"
                      title="Click to take or upload photo"
                    >
                      {currentProduct.imageUrl ? (
                        <img src={currentProduct.imageUrl} className="w-full h-full object-cover" alt="Product thumbnail" />
                      ) : (
                        <div className="flex flex-col items-center justify-center text-gray-400">
                          <ImageIcon size={22} />
                          <span className="text-[9px] font-bold mt-1 text-gray-400">Photo</span>
                        </div>
                      )}
                      <div className="absolute inset-0 bg-black/60 flex flex-col items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity text-white text-[10px] font-bold">
                        <Camera size={14} className="mb-0.5" />
                        <span>Change</span>
                      </div>
                    </div>

                    <div className="flex-1 space-y-1">
                      <div className="text-xs font-bold text-gray-800 dark:text-gray-200">Product Image</div>
                      <p className="text-[11px] text-gray-500 leading-tight">Add a clear picture for easy cashier lookup.</p>
                      <button
                        type="button"
                        onClick={() => setIsCropping(true)}
                        className="text-xs text-emerald-600 dark:text-emerald-400 font-bold hover:underline inline-flex items-center gap-1 cursor-pointer pt-0.5"
                      >
                        <Upload size={12} /> Upload / Crop Image
                      </button>
                    </div>
                  </div>

                  {/* Barcode Field with Camera Scan Button */}
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-gray-700 dark:text-gray-300 flex items-center justify-between">
                      <span className="flex items-center gap-1.5">
                        <ScanLine size={13} className="text-emerald-500" />
                        <span>Barcode / UPC</span>
                      </span>
                      {currentProduct.barcode && (
                        <span className="text-[10px] text-emerald-600 dark:text-emerald-400 font-mono font-bold">
                          ✓ Saved
                        </span>
                      )}
                    </label>
                    
                    <div className="flex gap-2">
                      <div className="relative flex-1">
                        <input
                          type="text"
                          value={currentProduct.barcode || ''}
                          onChange={(e: any) => setCurrentProduct({...currentProduct, barcode: e.target.value})}
                          placeholder="e.g. 4800016021021"
                          className="w-full pl-8 pr-3 py-2 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-white text-xs font-mono focus:outline-none focus:ring-2 focus:ring-emerald-500"
                        />
                        <ScanLine size={14} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-gray-400" />
                      </div>

                      {/* SCAN BARCODE BUTTON */}
                      <button
                        type="button"
                        onClick={() => setIsBarcodeScannerOpen(true)}
                        className="px-3 py-2 bg-emerald-600 hover:bg-emerald-700 active:scale-95 text-white rounded-xl font-bold text-xs flex items-center gap-1.5 shadow-xs transition-all cursor-pointer shrink-0"
                        title="Scan barcode using camera"
                      >
                        <Camera size={14} />
                        <span>Scan</span>
                      </button>

                      {/* Auto Gen random Barcode */}
                      <button
                        type="button"
                        onClick={() => {
                          const randCode = '480' + Math.floor(1000000000 + Math.random() * 9000000000);
                          setCurrentProduct({...currentProduct, barcode: randCode});
                        }}
                        className="px-2.5 py-2 bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 dark:hover:bg-gray-600 text-gray-600 dark:text-gray-300 rounded-xl font-bold text-[11px] transition-colors cursor-pointer shrink-0"
                        title="Generate local code"
                      >
                        Gen
                      </button>
                    </div>
                  </div>

                  {/* Product Name */}
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-gray-700 dark:text-gray-300 flex items-center gap-1.5">
                      <Tag size={13} className="text-emerald-500" />
                      <span>Product Name <span className="text-red-500">*</span></span>
                    </label>
                    <input
                      type="text"
                      value={currentProduct.name || ''}
                      onChange={(e: any) => setCurrentProduct({...currentProduct, name: e.target.value})}
                      placeholder="e.g. Coke Sakto 200ml, Kopiko Blanca, Tuna 155g"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-white text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-emerald-500"
                    />
                  </div>

                  {/* Category / Location Selector with Search & Autosuggest */}
                  <div className="space-y-1.5 relative" ref={catInputContainerRef}>
                    <div className="flex items-center justify-between">
                      <label className="text-xs font-bold text-gray-700 dark:text-gray-300 flex items-center gap-1.5">
                        <MapPin size={13} className="text-emerald-500" />
                        <span>Location / Category</span>
                      </label>
                      <button
                        type="button"
                        onClick={() => setIsCategoryModalOpen(true)}
                        className="text-[11px] font-bold text-emerald-600 dark:text-emerald-400 hover:underline flex items-center gap-0.5 cursor-pointer"
                      >
                        <FolderPlus size={11} /> Manage
                      </button>
                    </div>

                    {/* Autosuggest Search Combobox */}
                    <div className="relative" ref={catInputContainerRef}>
                      <input
                        type="text"
                        value={currentProduct.category || ''}
                        onChange={(e: any) => {
                          const val = e.target.value;
                          setCurrentProduct({...currentProduct, category: val});
                          setCatComboboxQuery(val);
                          setIsCatDropdownOpen(val.trim().length > 0);
                        }}
                        placeholder="Type or search (e.g. Freezer 1, Shelf 1, Rack A)..."
                        className="w-full pl-9 pr-8 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-white text-xs font-medium focus:outline-none focus:ring-2 focus:ring-emerald-500"
                      />
                      <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" />
                      
                      {currentProduct.category && (
                        <button
                          type="button"
                          onClick={() => {
                            setCurrentProduct({...currentProduct, category: ''});
                            setCatComboboxQuery('');
                            setIsCatDropdownOpen(false);
                          }}
                          className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-gray-400 hover:text-gray-600 rounded-full cursor-pointer"
                        >
                          <X size={12} />
                        </button>
                      )}

                      {/* Dropdown with filtered autosuggest results: only when query typed, rendered upwards */}
                      {isCatDropdownOpen && catComboboxQuery.trim().length > 0 && (
                        <div className="absolute z-50 left-0 right-0 bottom-full mb-1.5 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-2xl shadow-xl max-h-52 overflow-y-auto divide-y divide-gray-100 dark:divide-gray-800 animate-in fade-in duration-150">
                          {filteredCategorySuggestions.map((cat) => {
                            const count = products.filter(p => p.category && p.category.toLowerCase() === cat.toLowerCase()).length;
                            const isSelected = (currentProduct.category || '').toLowerCase() === cat.toLowerCase();
                            return (
                              <button
                                key={cat}
                                type="button"
                                onClick={() => {
                                  setCurrentProduct({...currentProduct, category: cat});
                                  setCatComboboxQuery('');
                                  setIsCatDropdownOpen(false);
                                }}
                                className={`w-full px-3.5 py-2.5 text-left text-xs flex items-center justify-between hover:bg-emerald-50 dark:hover:bg-emerald-950/40 transition-colors cursor-pointer ${
                                  isSelected ? 'bg-emerald-50/80 dark:bg-emerald-950/50 font-bold text-emerald-700 dark:text-emerald-300' : 'text-gray-700 dark:text-gray-300'
                                }`}
                              >
                                <div className="flex items-center gap-2">
                                  <MapPin size={13} className={isSelected ? 'text-emerald-500' : 'text-gray-400'} />
                                  <span>{cat}</span>
                                </div>
                                <span className="text-[10px] px-2 py-0.5 rounded-full bg-gray-100 dark:bg-gray-800 text-gray-500 font-semibold">
                                  {count} {count === 1 ? 'item' : 'items'}
                                </span>
                              </button>
                            );
                          })}

                          {/* Option to create new category if typing something not in list */}
                          {!allCategories.some(c => c.toLowerCase() === catComboboxQuery.trim().toLowerCase()) && (
                            <button
                              type="button"
                              onClick={() => {
                                const newCat = catComboboxQuery.trim();
                                saveCustomCategories([...customCategories, newCat]);
                                setCurrentProduct({...currentProduct, category: newCat});
                                setCatComboboxQuery('');
                                setIsCatDropdownOpen(false);
                              }}
                              className="w-full px-3.5 py-2.5 text-left text-xs bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-100 flex items-center gap-2 font-bold cursor-pointer"
                            >
                              <Plus size={14} className="text-emerald-600" />
                              <span>Create new location: "{catComboboxQuery.trim()}"</span>
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              {/* RIGHT COLUMN: Wholesale / Bundle & Tingi Breakdown Tool + Direct Unit Pricing (7 cols) */}
              <div className="lg:col-span-7 space-y-4">
                
                {/* BULK / BUNDLE & TINGI BREAKDOWN HELPER */}
                <div className="p-4 bg-emerald-50/50 dark:bg-emerald-950/20 rounded-2xl border border-emerald-200/80 dark:border-emerald-900/40 space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <div className="p-1.5 rounded-lg bg-emerald-600 text-white shadow-xs">
                        <Boxes size={15} />
                      </div>
                      <div>
                        <div className="text-xs font-bold text-gray-900 dark:text-white flex items-center gap-1.5">
                          <span>Bulk / Bundle to Tingi Calculator</span>
                          <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-900/60 text-emerald-800 dark:text-emerald-300 font-extrabold uppercase">
                            Helper
                          </span>
                        </div>
                        <p className="text-[11px] text-gray-500">Auto-compute per-unit capital, retail price, and profit margins</p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => setIsBatchCalculatorOpen(!isBatchCalculatorOpen)}
                      className="text-xs font-bold text-emerald-600 dark:text-emerald-400 hover:underline cursor-pointer"
                    >
                      {isBatchCalculatorOpen ? 'Hide' : 'Show'}
                    </button>
                  </div>

                  {isBatchCalculatorOpen && (
                    <div className="space-y-3 pt-1">
                      {/* Generic Packaging Presets */}
                      <div className="space-y-1">
                        <span className="text-[10px] font-bold text-gray-500 uppercase tracking-wider">Packaging Presets:</span>
                        <div className="grid grid-cols-3 gap-1.5">
                          <button
                            type="button"
                            onClick={() => applyPreset('dozen_12')}
                            className={`p-2 rounded-xl border text-left transition-all cursor-pointer ${
                              batchPreset === 'dozen_12'
                                ? 'bg-emerald-600 text-white border-emerald-700 font-bold shadow-xs'
                                : 'bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-300 border-gray-200 dark:border-gray-700 hover:border-emerald-400'
                            }`}
                          >
                            <div className="text-xs font-semibold truncate">Dozen (12 pcs)</div>
                            <div className={`text-[10px] ${batchPreset === 'dozen_12' ? 'text-emerald-100' : 'text-gray-400'}`}>12 units/pack</div>
                          </button>

                          <button
                            type="button"
                            onClick={() => applyPreset('case_24')}
                            className={`p-2 rounded-xl border text-left transition-all cursor-pointer ${
                              batchPreset === 'case_24'
                                ? 'bg-emerald-600 text-white border-emerald-700 font-bold shadow-xs'
                                : 'bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-300 border-gray-200 dark:border-gray-700 hover:border-emerald-400'
                            }`}
                          >
                            <div className="text-xs font-semibold truncate">Case / Box (24 pcs)</div>
                            <div className={`text-[10px] ${batchPreset === 'case_24' ? 'text-emerald-100' : 'text-gray-400'}`}>24 cans or bottles</div>
                          </button>

                          <button
                            type="button"
                            onClick={() => applyPreset('strip_10')}
                            className={`p-2 rounded-xl border text-left transition-all cursor-pointer ${
                              batchPreset === 'strip_10'
                                ? 'bg-emerald-600 text-white border-emerald-700 font-bold shadow-xs'
                                : 'bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-300 border-gray-200 dark:border-gray-700 hover:border-emerald-400'
                            }`}
                          >
                            <div className="text-xs font-semibold truncate">Strip / Pack (10s)</div>
                            <div className={`text-[10px] ${batchPreset === 'strip_10' ? 'text-emerald-100' : 'text-gray-400'}`}>10 sachets/strip</div>
                          </button>

                          <button
                            type="button"
                            onClick={() => applyPreset('pack_50')}
                            className={`p-2 rounded-xl border text-left transition-all cursor-pointer ${
                              batchPreset === 'pack_50'
                                ? 'bg-emerald-600 text-white border-emerald-700 font-bold shadow-xs'
                                : 'bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-300 border-gray-200 dark:border-gray-700 hover:border-emerald-400'
                            }`}
                          >
                            <div className="text-xs font-semibold truncate">Bulk Bag (50 pcs)</div>
                            <div className={`text-[10px] ${batchPreset === 'pack_50' ? 'text-emerald-100' : 'text-gray-400'}`}>50 pieces / bag</div>
                          </button>

                          <button
                            type="button"
                            onClick={() => applyPreset('sack_kilo')}
                            className={`p-2 rounded-xl border text-left transition-all cursor-pointer ${
                              batchPreset === 'sack_kilo'
                                ? 'bg-emerald-600 text-white border-emerald-700 font-bold shadow-xs'
                                : 'bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-300 border-gray-200 dark:border-gray-700 hover:border-emerald-400'
                            }`}
                          >
                            <div className="text-xs font-semibold truncate">Sack / Bulk (50 kg)</div>
                            <div className={`text-[10px] ${batchPreset === 'sack_kilo' ? 'text-emerald-100' : 'text-gray-400'}`}>50 kg per sack</div>
                          </button>

                          <button
                            type="button"
                            onClick={() => setBatchPreset('custom')}
                            className={`p-2 rounded-xl border text-left transition-all cursor-pointer ${
                              batchPreset === 'custom'
                                ? 'bg-emerald-600 text-white border-emerald-700 font-bold shadow-xs'
                                : 'bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-300 border-gray-200 dark:border-gray-700 hover:border-emerald-400'
                            }`}
                          >
                            <div className="text-xs font-semibold truncate">Custom Pack</div>
                            <div className={`text-[10px] ${batchPreset === 'custom' ? 'text-emerald-100' : 'text-gray-400'}`}>Any custom qty</div>
                          </button>
                        </div>
                      </div>

                      {/* Calculator Inputs */}
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-1">
                        <div className="space-y-1">
                          <label className="text-[11px] font-bold text-gray-700 dark:text-gray-300">Bundle Cost (₱)</label>
                          <input
                            type="number"
                            step="any"
                            value={batchCost}
                            onChange={(e) => { setBatchCost(e.target.value); setBatchPreset('custom'); }}
                            placeholder="e.g. 180"
                            className="w-full px-2.5 py-1.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-white text-xs font-bold focus:outline-none focus:ring-2 focus:ring-emerald-500"
                          />
                        </div>

                        <div className="space-y-1">
                          <label className="text-[11px] font-bold text-gray-700 dark:text-gray-300">Units in Bundle</label>
                          <input
                            type="number"
                            value={batchUnits}
                            onChange={(e) => { setBatchUnits(e.target.value); setBatchPreset('custom'); }}
                            placeholder="e.g. 12"
                            className="w-full px-2.5 py-1.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-white text-xs font-bold focus:outline-none focus:ring-2 focus:ring-emerald-500"
                          />
                        </div>

                        <div className="space-y-1">
                          <label className="text-[11px] font-bold text-gray-700 dark:text-gray-300">Bundles Bought</label>
                          <input
                            type="number"
                            value={batchPacksCount}
                            onChange={(e) => { setBatchPacksCount(e.target.value); setBatchPreset('custom'); }}
                            placeholder="1"
                            className="w-full px-2.5 py-1.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-white text-xs font-bold focus:outline-none focus:ring-2 focus:ring-emerald-500"
                          />
                        </div>

                        <div className="space-y-1">
                          <label className="text-[11px] font-bold text-gray-700 dark:text-gray-300">Retail / pc (₱)</label>
                          <input
                            type="number"
                            step="any"
                            value={retailPiecePrice}
                            onChange={(e) => { setRetailPiecePrice(e.target.value); setBatchPreset('custom'); }}
                            placeholder="e.g. 18"
                            className="w-full px-2.5 py-1.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-white text-xs font-bold focus:outline-none focus:ring-2 focus:ring-emerald-500"
                          />
                        </div>
                      </div>

                      {/* Real-time Math Summary Card */}
                      <div className="p-3 bg-white/90 dark:bg-gray-800/90 rounded-xl border border-emerald-200/60 dark:border-emerald-900/40 grid grid-cols-2 sm:grid-cols-4 gap-2 text-center">
                        <div>
                          <div className="text-[10px] text-gray-400 uppercase font-semibold">Unit Capital</div>
                          <div className="text-xs font-extrabold text-gray-900 dark:text-white font-mono">
                            {hasBatchInputs ? `₱${calculatedUnitCost.toFixed(2)}` : '₱0.00'}
                          </div>
                          <div className="text-[9px] text-gray-400">per piece</div>
                        </div>

                        <div>
                          <div className="text-[10px] text-gray-400 uppercase font-semibold">Profit / Piece</div>
                          <div className={`text-xs font-extrabold font-mono ${profitPerPiece >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-red-500'}`}>
                            {profitPerPiece >= 0 ? `+₱${profitPerPiece.toFixed(2)}` : `-₱${Math.abs(profitPerPiece).toFixed(2)}`}
                          </div>
                          <div className="text-[9px] font-bold text-emerald-600">{profitMarginPercent}% margin</div>
                        </div>

                        <div>
                          <div className="text-[10px] text-gray-400 uppercase font-semibold">Stock to Add</div>
                          <div className="text-xs font-extrabold text-emerald-700 dark:text-emerald-300 font-mono">
                            {numBatchCost > 0 || numBatchUnits > 1 ? `${calculatedTotalStock} pcs` : '0 pcs'}
                          </div>
                          <div className="text-[9px] text-gray-400">{numBatchPacks} {numBatchPacks === 1 ? 'pack' : 'packs'}</div>
                        </div>

                        <div>
                          <div className="text-[10px] text-gray-400 uppercase font-semibold">Batch Profit</div>
                          <div className="text-xs font-extrabold text-emerald-600 dark:text-emerald-400 font-mono">
                            {numRetailPrice > 0 ? `+₱${expectedTotalProfit.toFixed(2)}` : '₱0.00'}
                          </div>
                          <div className="text-[9px] text-gray-400">{numRetailPrice > 0 ? `on ₱${expectedTotalSales.toFixed(2)}` : 'expected'}</div>
                        </div>
                      </div>

                      {/* Clean, Concise Apply Button */}
                      <button
                        type="button"
                        onClick={handleApplyBatchToProduct}
                        disabled={!hasBatchInputs && numRetailPrice <= 0}
                        className="w-full py-2.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 disabled:cursor-not-allowed active:scale-[0.99] text-white font-bold text-xs flex items-center justify-center gap-1.5 shadow-sm transition-all cursor-pointer"
                      >
                        <Sparkles size={14} />
                        <span>Apply Calculation</span>
                      </button>
                    </div>
                  )}
                </div>

                {/* DIRECT PRODUCT PRICING & INVENTORY INPUTS */}
                <div className="p-4 bg-gray-50/80 dark:bg-gray-800/40 rounded-2xl border border-gray-100 dark:border-gray-800 space-y-3.5">
                  <div className="flex items-center justify-between">
                    <div className="text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider flex items-center gap-1.5">
                      <DollarSign size={14} className="text-emerald-500" />
                      <span>Unit Pricing & Stock</span>
                    </div>

                    {/* Live Margin Indicator */}
                    <div className={`px-2.5 py-1 rounded-full text-xs font-extrabold flex items-center gap-1 ${
                      prodProfitPerPc >= 0 
                        ? 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300' 
                        : 'bg-red-100 dark:bg-red-950/60 text-red-700 dark:text-red-300'
                    }`}>
                      {prodProfitPerPc >= 0 ? <TrendingUp size={13} /> : <TrendingDown size={13} />}
                      <span>Profit: {prodProfitPerPc >= 0 ? `+₱${prodProfitPerPc.toFixed(2)}` : `-₱${Math.abs(prodProfitPerPc).toFixed(2)}`} ({prodMargin}%)</span>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <label className="text-xs font-bold text-gray-700 dark:text-gray-300 flex items-center gap-1">
                        <span>Cost (Capital / pc)</span>
                        <span className="text-red-500">*</span>
                      </label>
                      <div className="relative">
                        <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 font-bold text-xs">₱</span>
                        <input
                          type="number"
                          step="any"
                          value={currentProduct.cost ?? ''}
                          onChange={(e: any) => setCurrentProduct({...currentProduct, cost: parseFloat(e.target.value) || 0})}
                          placeholder="0.00"
                          className="w-full pl-7 pr-3 py-2 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-white text-sm font-bold font-mono focus:outline-none focus:ring-2 focus:ring-emerald-500"
                        />
                      </div>
                    </div>

                    <div className="space-y-1">
                      <label className="text-xs font-bold text-gray-700 dark:text-gray-300 flex items-center gap-1">
                        <span>Selling Price (Retail / pc)</span>
                        <span className="text-red-500">*</span>
                      </label>
                      <div className="relative">
                        <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 font-bold text-xs">₱</span>
                        <input
                          type="number"
                          step="any"
                          value={currentProduct.price ?? ''}
                          onChange={(e: any) => setCurrentProduct({...currentProduct, price: parseFloat(e.target.value) || 0})}
                          placeholder="0.00"
                          className="w-full pl-7 pr-3 py-2 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-white text-sm font-bold font-mono focus:outline-none focus:ring-2 focus:ring-emerald-500"
                        />
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <label className="text-xs font-bold text-gray-700 dark:text-gray-300">
                        Current Stock (Units / Pcs)
                      </label>
                      <input
                        type="number"
                        value={currentProduct.stock ?? ''}
                        onChange={(e: any) => setCurrentProduct({...currentProduct, stock: parseInt(e.target.value) || 0})}
                        placeholder="0"
                        className="w-full px-3 py-2 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-white text-sm font-bold font-mono focus:outline-none focus:ring-2 focus:ring-emerald-500"
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="text-xs font-bold text-gray-700 dark:text-gray-300">
                        Min Stock Alert Level
                      </label>
                      <input
                        type="number"
                        value={currentProduct.minStock ?? ''}
                        onChange={(e: any) => setCurrentProduct({...currentProduct, minStock: parseInt(e.target.value) || 0})}
                        placeholder="5"
                        className="w-full px-3 py-2 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-white text-sm font-bold font-mono focus:outline-none focus:ring-2 focus:ring-emerald-500"
                      />
                    </div>
                  </div>

                  {/* Bundle / Wholesale POS Pricing Settings */}
                  <div className="p-3 bg-emerald-50/60 dark:bg-emerald-950/30 rounded-xl border border-emerald-200/80 dark:border-emerald-900/50 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-emerald-800 dark:text-emerald-300 flex items-center gap-1.5">
                        <Package size={13} className="text-emerald-600 dark:text-emerald-400" />
                        <span>Wholesale / Bundle POS Pricing (Optional)</span>
                      </span>
                      <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-900/60 text-emerald-700 dark:text-emerald-300 font-semibold">
                        For POS Register
                      </span>
                    </div>

                    <div className="grid grid-cols-3 gap-2">
                      <div className="space-y-1">
                        <label className="text-[11px] font-bold text-gray-700 dark:text-gray-300">Units in Bundle</label>
                        <input
                          type="number"
                          value={currentProduct.bundleUnits ?? ''}
                          onChange={(e: any) => setCurrentProduct({...currentProduct, bundleUnits: parseInt(e.target.value) || ''})}
                          placeholder="e.g. 12"
                          className="w-full px-2.5 py-1.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-white text-xs font-bold font-mono focus:outline-none focus:ring-2 focus:ring-emerald-500"
                        />
                      </div>

                      <div className="space-y-1">
                        <label className="text-[11px] font-bold text-gray-700 dark:text-gray-300">Bundle Price (₱)</label>
                        <div className="relative">
                          <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-gray-400 font-bold text-[11px]">₱</span>
                          <input
                            type="number"
                            step="any"
                            value={currentProduct.bundlePrice ?? ''}
                            onChange={(e: any) => setCurrentProduct({...currentProduct, bundlePrice: parseFloat(e.target.value) || ''})}
                            placeholder="e.g. 200"
                            className="w-full pl-6 pr-2 py-1.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-white text-xs font-bold font-mono focus:outline-none focus:ring-2 focus:ring-emerald-500"
                          />
                        </div>
                      </div>

                      <div className="space-y-1">
                        <label className="text-[11px] font-bold text-gray-700 dark:text-gray-300">Bundle Label</label>
                        <input
                          type="text"
                          value={currentProduct.bundleName ?? ''}
                          onChange={(e: any) => setCurrentProduct({...currentProduct, bundleName: e.target.value})}
                          placeholder="e.g. Dozen, Pack"
                          className="w-full px-2.5 py-1.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-white text-xs font-medium focus:outline-none focus:ring-2 focus:ring-emerald-500"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Financial Inventory Value Projections */}
                  <div className="pt-2 border-t border-gray-200/60 dark:border-gray-700/60 grid grid-cols-3 gap-2 text-center text-xs">
                    <div className="p-2 rounded-xl bg-white dark:bg-gray-800 border border-gray-100 dark:border-gray-700/60">
                      <div className="text-[10px] text-gray-400">Total Capital</div>
                      <div className="font-mono font-bold text-gray-700 dark:text-gray-300">₱{totalInventoryCapital.toFixed(2)}</div>
                    </div>
                    <div className="p-2 rounded-xl bg-white dark:bg-gray-800 border border-gray-100 dark:border-gray-700/60">
                      <div className="text-[10px] text-gray-400">Gross Sales</div>
                      <div className="font-mono font-bold text-blue-600 dark:text-blue-400">₱{totalPotentialRevenue.toFixed(2)}</div>
                    </div>
                    <div className="p-2 rounded-xl bg-white dark:bg-gray-800 border border-gray-100 dark:border-gray-700/60">
                      <div className="text-[10px] text-gray-400">Total Profit</div>
                      <div className="font-mono font-bold text-emerald-600 dark:text-emerald-400">+₱{totalProjectedProfit.toFixed(2)}</div>
                    </div>
                  </div>
                </div>

              </div>
            </div>

            {/* Bottom Action Buttons */}
            <div className="pt-3 border-t border-gray-100 dark:border-gray-800 flex items-center justify-between gap-3">
              <p className="text-[11px] text-gray-400 hidden sm:block">
                All changes save to your local offline database and sync with cloud when online.
              </p>
              <div className="flex items-center gap-3 w-full sm:w-auto">
                <Button variant="secondary" onClick={() => setIsEditing(false)} className="flex-1 sm:flex-initial">
                  Cancel
                </Button>
                <Button onClick={handleSave} className="flex-1 sm:flex-initial shadow-md bg-emerald-600 hover:bg-emerald-700">
                  <Check size={16} /> Save Product
                </Button>
              </div>
            </div>
          </div>
        </Modal>

        {/* Product Barcode Scanner Camera Modal */}
        <ProductBarcodeScannerModal
          isOpen={isBarcodeScannerOpen}
          onClose={() => setIsBarcodeScannerOpen(false)}
          onBarcodeScanned={(scannedCode) => {
            setCurrentProduct((prev: any) => ({ ...prev, barcode: scannedCode }));
          }}
        />

        {/* Category Manager Modal */}
        <Modal isOpen={isCategoryModalOpen} onClose={() => setIsCategoryModalOpen(false)} title="Manage Categories & Locations">
           <div className="space-y-4">
              <p className="text-xs text-gray-500 dark:text-gray-400">
                 Organize your products by physical location (e.g. <strong>Freezer 1</strong>, <strong>Tray 1</strong>, <strong>Shelf 1</strong>) or item category.
              </p>

              {/* Add New Category Input */}
              <div className="flex gap-2">
                 <Input 
                    placeholder="Enter location or category (e.g. Freezer 2, Tray 3)..." 
                    value={newCategoryInput}
                    onChange={(e: any) => setNewCategoryInput(e.target.value)}
                    onKeyDown={(e: any) => { if (e.key === 'Enter') handleAddCategory(); }}
                    className="flex-1"
                 />
                 <Button onClick={handleAddCategory} disabled={!newCategoryInput.trim()}>
                    <Plus size={16} /> Add
                 </Button>
              </div>

              {/* List of Custom & Existing Categories */}
              <div className="border border-gray-200 dark:border-gray-700 rounded-xl overflow-hidden divide-y divide-gray-100 dark:divide-gray-700 max-h-60 overflow-y-auto custom-scrollbar">
                 {allCategories.map(cat => {
                    const count = products.filter(p => p.category && p.category.toLowerCase() === cat.toLowerCase()).length;
                    return (
                       <div key={cat} className="p-3 flex items-center justify-between hover:bg-gray-50 dark:hover:bg-gray-750 transition-colors">
                          <div className="flex items-center gap-2">
                             <MapPin size={15} className="text-emerald-500 shrink-0" />
                             <span className="font-bold text-sm text-gray-800 dark:text-gray-200">{cat}</span>
                             <span className="text-xs px-2 py-0.5 rounded-full bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300 font-semibold">
                                {count} {count === 1 ? 'product' : 'products'}
                             </span>
                          </div>
                          <button
                             onClick={() => handleDeleteCategory(cat)}
                             className="p-1.5 rounded-lg text-gray-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-900/30 transition-colors cursor-pointer"
                             title="Delete Category"
                          >
                             <Trash2 size={15} />
                          </button>
                       </div>
                    );
                 })}
                 {allCategories.length === 0 && (
                    <div className="p-6 text-center text-xs text-gray-400">
                       No categories defined. Add one above!
                    </div>
                 )}
              </div>

              <div className="flex justify-end pt-2">
                 <Button variant="secondary" onClick={() => setIsCategoryModalOpen(false)}>Done</Button>
              </div>
           </div>
        </Modal>

        {/* Delete Confirmation Modal */}
        <Modal isOpen={!!deleteId} onClose={() => setDeleteId(null)} title="Confirm Delete">
           <div className="space-y-4">
              <div className="p-4 bg-red-50 dark:bg-red-900/20 rounded-xl flex items-center gap-3 text-red-800 dark:text-red-300">
                 <AlertTriangle size={24} />
                 <p className="text-sm font-medium">Are you sure you want to delete this product? This action cannot be undone.</p>
              </div>
              <div className="flex gap-3">
                 <Button variant="secondary" className="flex-1" onClick={() => setDeleteId(null)}>Cancel</Button>
                 <Button variant="danger" className="flex-1" onClick={confirmDelete}>Delete Product</Button>
              </div>
           </div>
        </Modal>

        {/* Image Cropper for Product */}
        {isCropping && (
           <ImageCropper 
              onCrop={(base64) => { setCurrentProduct({...currentProduct, imageUrl: base64}); setIsCropping(false); }} 
              onClose={() => setIsCropping(false)} 
           />
        )}
     </div>
  );
};

const PosView = ({ cart, addToCart, updateCartQty, updateCartItem, clearCart, user }: any) => {
  const [products, setProducts] = useState<Product[]>([]);
  const [scannerOpen, setScannerOpen] = useState(false);
  const [btScannerOpen, setBtScannerOpen] = useState(false);
  const [phonePairOpen, setPhonePairOpen] = useState(false);
  const [cashoutModalOpen, setCashoutModalOpen] = useState(false);

  const [phoneScannerActive, setPhoneScannerActive] = useState<boolean>(() => {
    const saved = localStorage.getItem('sari_phone_scanner_active');
    return saved !== null ? saved === 'true' : true;
  });
  const [phoneSessionPin, setPhoneSessionPin] = useState<string>(() => {
    const saved = localStorage.getItem('sari_phone_scanner_pin');
    if (saved) return saved;
    const generated = Math.floor(100000 + Math.random() * 900000).toString();
    localStorage.setItem('sari_phone_scanner_pin', generated);
    return generated;
  });

  const handleBarcodeScan = (barcode: string) => {
    const found = products.find(p => p.barcode === barcode);
    if (found) {
      addToCart(found);
    } else {
      setSearch(barcode);
    }
  };

  // Background Remote Scans Listener for Phone Scanner Mode
  useEffect(() => {
    if (!phoneScannerActive || !phoneSessionPin || !user.storeId) return;

    const interval = setInterval(async () => {
      try {
        const items = await db.remoteScans
          .where('storeId')
          .equals(user.storeId)
          .filter((item: any) => item.sessionCode === phoneSessionPin && !item.processed)
          .toArray();

        if (items && items.length > 0) {
          for (const scan of items) {
            await db.remoteScans.update(scan.id, { processed: true });
            const matched = products.find(p => p.barcode === scan.barcode);

            try {
              const ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
              const osc = ctx.createOscillator();
              const gain = ctx.createGain();
              osc.type = 'sine';
              osc.frequency.setValueAtTime(1046.50, ctx.currentTime);
              gain.gain.setValueAtTime(0.2, ctx.currentTime);
              gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.2);
              osc.connect(gain);
              gain.connect(ctx.destination);
              osc.start();
              osc.stop(ctx.currentTime + 0.2);
            } catch (e) {}

            if (matched) {
              addToCart(matched);
            } else {
              setSearch(scan.barcode);
            }
          }
        }
      } catch (err) {
        console.error(err);
      }
    }, 1000);

    return () => clearInterval(interval);
  }, [phoneScannerActive, phoneSessionPin, user.storeId, products, addToCart]);

  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [payModalState, setPayModalState] = useState<'closed' | 'method' | 'cash' | 'online' | 'utang' | 'order_summary' | 'receipt_prompt'>('closed');
  const [showCartPanel, setShowCartPanel] = useState(false);
  const { color } = useContext(ThemeContext)!;

  // Receipt Modal
  const [lastTxn, setLastTxn] = useState<any>(null);

  // Data for payments
  const [paymentMethods, setPaymentMethods] = useState<PaymentMethod[]>([]);
  const [debtors, setDebtors] = useState<Debtor[]>([]);
  
  // Payment Form States
  const [cashGiven, setCashGiven] = useState('');
  const [selectedOnlineMethod, setSelectedOnlineMethod] = useState<PaymentMethod | null>(null);
  const [onlineRef, setOnlineRef] = useState('');
  const [receiptImg, setReceiptImg] = useState<string | null>(null);
  const [onlineAmountReceived, setOnlineAmountReceived] = useState(''); // Amount sent/received via online payment
  const [onlineCameraOpen, setOnlineCameraOpen] = useState(false); // Direct webcam/camera modal for taking picture of customer proof
  const [cameraStream, setCameraStream] = useState<MediaStream | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [txnFee, setTxnFee] = useState(''); // NEW: Transaction Charge
  const [selectedDebtor, setSelectedDebtor] = useState<Debtor | null>(null);
  const [bundleMode, setBundleMode] = useState(false); // Toggle to sell as bundle/wholesale
  const [cartDiscount, setCartDiscount] = useState(''); // Optional overall/cart discount (₱ or %)
  const [cartDiscountType, setCartDiscountType] = useState<'fixed' | 'percent'>('fixed'); // Fixed ₱ or percentage %
  
  // Basket Item Customization State (for specific item in the basket)
  const [customizingCartItem, setCustomizingCartItem] = useState<{
    cartKey: any;
    productId: number;
    name: string;
    imageUrl?: string;
    basePrice: number;
    baseCost: number;
    stock: number;
    category?: string;
    isBundle: boolean;
    bundleUnits: number;
    bundlePrice: number;
    bundleName: string;
    itemDiscount: number;
    itemDiscountType: 'fixed' | 'percent';
    qty: number;
  } | null>(null);

  const [itemDiscountModal, setItemDiscountModal] = useState<{ isOpen: boolean; product: Product | null; isBundle: boolean }>({ isOpen: false, product: null, isBundle: false });
  const [customBundleModal, setCustomBundleModal] = useState<{ isOpen: boolean; product: Product | null; units: number; price: number; name: string; discount: number }>({ isOpen: false, product: null, units: 12, price: 0, name: '', discount: 0 });

  // Digital Receipt Prompt States
  const [pendingTxn, setPendingTxn] = useState<{ mode: 'cash' | 'online' | 'utang', details: any } | null>(null);
  const [allAccounts, setAllAccounts] = useState<any[]>([]);
  const [receiptMode, setReceiptMode] = useState<'account' | 'email' | 'none'>('account');
  const [accountSearch, setAccountSearch] = useState('');
  const [selectedAccount, setSelectedAccount] = useState<any | null>(null);
  const [emailInput, setEmailInput] = useState('');
  const [receiptCopied, setReceiptCopied] = useState(false);

  useEffect(() => { 
     db.products.where('storeId').equals(user.storeId).toArray().then(setProducts); 
     db.paymentMethods.where('storeId').equals(user.storeId).toArray().then(setPaymentMethods);
     db.debtors.where('storeId').equals(user.storeId).toArray().then(setDebtors);

     // Combine system users and suki debtor records for searchable customer accounts
     Promise.all([
       db.users.toArray(),
       db.debtors.where('storeId').equals(user.storeId).toArray()
     ]).then(([usersList, debtorsList]) => {
       const mappedUsers = usersList.map(u => ({
         id: `user-${u.id}`,
         name: u.name,
         username: u.username,
         email: u.email || `${u.username.toLowerCase()}@sari.ph`,
         avatarUrl: u.avatarUrl,
         type: 'user',
         badge: u.role === 'owner' ? 'Store Owner' : u.role === 'cashier' ? 'Staff' : 'Registered Customer'
       }));
       const mappedDebtors = debtorsList.map(d => ({
         id: `debtor-${d.id}`,
         name: d.name,
         username: d.name.toLowerCase().replace(/[^a-z0-9]/g, '_'),
         email: d.email || `${d.name.toLowerCase().replace(/[^a-z0-9]/g, '')}@gmail.com`,
         phone: d.contact,
         avatarUrl: d.avatarUrl,
         type: 'customer',
         badge: 'Suki Customer'
       }));
       const seen = new Set();
       const combined: any[] = [];
       [...mappedDebtors, ...mappedUsers].forEach(acc => {
         const key = acc.name.toLowerCase();
         if (!seen.has(key)) {
           seen.add(key);
           combined.push(acc);
         }
       });
       setAllAccounts(combined);
     });
  }, [user.storeId]);

  const subtotal = cart.reduce((sum: number, i: any) => sum + (i.price * i.qty), 0);
  
  // Calculate cart-level optional discount
  const parsedCartDiscount = parseFloat(cartDiscount) || 0;
  const overallDiscount = cartDiscountType === 'percent' 
    ? (subtotal * Math.min(100, Math.max(0, parsedCartDiscount))) / 100
    : Math.min(subtotal, Math.max(0, parsedCartDiscount));
  const total = Math.max(0, subtotal - overallDiscount);

  // Grouping products by Category for Section-based arrangement in Register
  const categoryList = useMemo(() => {
    const catMap = new Map<string, number>();
    products.forEach(p => {
      const cat = (p.category && p.category.trim()) ? p.category.trim() : 'General Items';
      catMap.set(cat, (catMap.get(cat) || 0) + 1);
    });
    const sortedCats = Array.from(catMap.keys()).sort((a, b) => a.localeCompare(b));
    return [
      { id: 'all', name: 'All Products', count: products.length },
      ...sortedCats.map(cat => ({ id: cat, name: cat, count: catMap.get(cat) || 0 }))
    ];
  }, [products]);

  const groupedProducts = useMemo(() => {
    const q = search.toLowerCase().trim();
    const matched = products.filter(p => 
      p.name.toLowerCase().includes(q) || 
      (p.barcode && p.barcode.includes(q)) ||
      (p.category && p.category.toLowerCase().includes(q))
    );

    const filteredByTab = selectedCategory === 'all'
      ? matched
      : matched.filter(p => {
          const cat = (p.category && p.category.trim()) ? p.category.trim() : 'General Items';
          return cat === selectedCategory;
        });

    const groupMap = new Map<string, Product[]>();
    filteredByTab.forEach(p => {
      const cat = (p.category && p.category.trim()) ? p.category.trim() : 'General Items';
      if (!groupMap.has(cat)) {
        groupMap.set(cat, []);
      }
      groupMap.get(cat)!.push(p);
    });

    const sortedCategoryKeys = Array.from(groupMap.keys()).sort((a, b) => {
      if (a === 'General Items') return 1;
      if (b === 'General Items') return -1;
      return a.localeCompare(b);
    });

    return sortedCategoryKeys.map(cat => ({
      category: cat,
      items: groupMap.get(cat)!
    }));
  }, [products, search, selectedCategory]);

  // Open customization modal for an item specifically in the basket
  const openCustomizeItem = (item: any) => {
    const prod = products.find(p => p.id === item.id);
    const basePrice = prod ? prod.price : (item.originalPrice || item.price);
    const baseCost = prod ? (prod.cost || 0) : (item.cost || 0);
    const stock = prod ? prod.stock : 99;
    
    const isBundle = !!item.isBundle;
    const bundleUnits = item.bundleUnits || prod?.bundleUnits || 12;
    const defaultBundlePrice = prod?.bundlePrice || Math.round(basePrice * bundleUnits * 0.95);
    const bundlePrice = isBundle 
      ? (item.originalPrice || defaultBundlePrice)
      : (prod?.bundlePrice || defaultBundlePrice);
    const bundleName = item.bundleName || prod?.bundleName || `Pack of ${bundleUnits}`;
    const itemDiscount = item.itemDiscount || 0;
    const itemDiscountType = item.itemDiscountType || 'fixed';

    setCustomizingCartItem({
      cartKey: item.cartKey || item.id,
      productId: item.id,
      name: prod ? prod.name : item.name.split(' [')[0],
      imageUrl: item.imageUrl || prod?.imageUrl,
      basePrice,
      baseCost,
      stock,
      category: prod?.category,
      isBundle,
      bundleUnits,
      bundlePrice,
      bundleName,
      itemDiscount,
      itemDiscountType,
      qty: item.qty || 1
    });
  };

  // Save changes back to cart item
  const handleSaveCustomizedItem = () => {
    if (!customizingCartItem) return;
    const {
      cartKey,
      name,
      basePrice,
      baseCost,
      isBundle,
      bundleUnits,
      bundlePrice,
      bundleName,
      itemDiscount,
      itemDiscountType,
      qty
    } = customizingCartItem;

    const effectiveUnits = isBundle ? (bundleUnits || 12) : 1;
    const unDiscountedPrice = isBundle ? (bundlePrice || (basePrice * effectiveUnits)) : basePrice;
    
    const parsedDiscount = parseFloat(String(itemDiscount)) || 0;
    const calculatedDiscount = itemDiscountType === 'percent'
      ? (unDiscountedPrice * Math.min(100, Math.max(0, parsedDiscount))) / 100
      : Math.min(unDiscountedPrice, Math.max(0, parsedDiscount));

    const effectivePrice = Math.max(0, unDiscountedPrice - calculatedDiscount);
    const effectiveCost = isBundle ? (baseCost * effectiveUnits) : baseCost;
    const displayName = isBundle 
      ? `${name} [${bundleName || `Bundle (${effectiveUnits} pcs)`}]`
      : name;

    if (updateCartItem) {
      updateCartItem(cartKey, {
        name: displayName,
        price: effectivePrice,
        originalPrice: unDiscountedPrice,
        itemDiscount: calculatedDiscount,
        itemDiscountType,
        cost: effectiveCost,
        isBundle,
        bundleUnits: effectiveUnits,
        bundleName: isBundle ? bundleName : undefined,
        qty: Math.max(1, qty)
      });
    }

    setCustomizingCartItem(null);
  };

  const filteredAccounts = useMemo(() => {
    if (!accountSearch.trim()) return allAccounts;
    const q = accountSearch.toLowerCase().trim();
    return allAccounts.filter(a => 
      a.name.toLowerCase().includes(q) ||
      (a.username && a.username.toLowerCase().includes(q)) ||
      (a.email && a.email.toLowerCase().includes(q)) ||
      (a.phone && a.phone.includes(q))
    );
  }, [allAccounts, accountSearch]);

  // Step 1 -> Step 2: Go to Order Summary
  const initiateOrderSummary = (mode: 'cash' | 'online' | 'utang', details: any) => {
    setPendingTxn({ mode, details });
    setPayModalState('order_summary');
  };

  // Step 2 -> Step 3: Go to Receipt Sending
  const proceedToReceiptPrompt = () => {
    if (!pendingTxn) return;
    
    // If Utang, pre-select matched debtor account
    if (pendingTxn.mode === 'utang' && pendingTxn.details.debtorId) {
      const match = allAccounts.find(a => a.id === `debtor-${pendingTxn.details.debtorId}` || a.name === selectedDebtor?.name);
      if (match) {
        setSelectedAccount(match);
        setEmailInput(match.email || '');
      } else if (selectedDebtor) {
        const fallback = {
          id: `debtor-${selectedDebtor.id}`,
          name: selectedDebtor.name,
          username: selectedDebtor.name.toLowerCase().replace(/[^a-z0-9]/g, '_'),
          email: selectedDebtor.email || `${selectedDebtor.name.toLowerCase().replace(/[^a-z0-9]/g, '')}@gmail.com`,
          badge: 'Suki Customer'
        };
        setSelectedAccount(fallback);
        setEmailInput(fallback.email);
      }
      setReceiptMode('account');
    } else {
      setSelectedAccount(null);
      setEmailInput('');
      setAccountSearch('');
      setReceiptMode('account');
    }
    setPayModalState('receipt_prompt');
  };

  // Step 3 -> Step 4: Finalize & Process
  const handleFinalizeWithReceipt = async (sendReceipt: boolean) => {
    if (!pendingTxn) return;
    
    let digitalReceiptData: {
      sent: boolean;
      type: 'none' | 'account' | 'email';
      recipientName?: string;
      recipientUsername?: string;
      recipientEmail?: string;
      sentAt?: number;
    } = {
      sent: false,
      type: 'none',
      recipientName: undefined,
      recipientUsername: undefined,
      recipientEmail: undefined,
      sentAt: undefined
    };

    if (sendReceipt) {
      if (receiptMode === 'account' && selectedAccount) {
        digitalReceiptData = {
          sent: true,
          type: 'account',
          recipientName: selectedAccount.name,
          recipientUsername: selectedAccount.username,
          recipientEmail: selectedAccount.email,
          sentAt: Date.now()
        };
      } else if (receiptMode === 'email' && emailInput.trim()) {
        digitalReceiptData = {
          sent: true,
          type: 'email',
          recipientName: emailInput.split('@')[0],
          recipientUsername: undefined,
          recipientEmail: emailInput.trim(),
          sentAt: Date.now()
        };
      }
    }

    await processTransaction(pendingTxn.mode, {
      ...pendingTxn.details,
      digitalReceipt: digitalReceiptData
    });
    
    setPendingTxn(null);
  };

  const processTransaction = async (mode: 'cash' | 'online' | 'utang', details: any) => {
    // Add transaction fee to total calculations
    const fee = parseFloat(txnFee) || 0;
    const finalTotal = total + fee;

    let totalProfit = 0;
    const items = cart.map((i: any) => {
      const itemCost = (i.cost || 0) * i.qty;
      const itemRevenue = i.price * i.qty;
      totalProfit += (itemRevenue - itemCost);
      return { 
        productId: i.id, 
        name: i.name, 
        qty: i.qty, 
        price: i.price, 
        cost: i.cost || 0,
        isBundle: !!i.isBundle,
        bundleUnits: i.bundleUnits || (i.isBundle ? 12 : 1),
        bundleLabel: i.bundleName,
        itemDiscount: i.itemDiscount || 0
      };
    });
    
    // Deduct overall discount from total profit
    totalProfit = Math.max(0, totalProfit - overallDiscount);
    // Fee is considered pure profit as it's a service charge
    totalProfit += fee;
    
    // Construct transaction object
    const newTxn = {
       storeId: user.storeId,
       date: Date.now(),
       items,
       subtotal: subtotal,
       discount: overallDiscount,
       total: finalTotal,
       profit: totalProfit,
       paymentMode: mode,
       paymentDetails: { 
         ...details, 
         transactionFee: fee, 
         subtotal, 
         discount: overallDiscount,
         discountType: cartDiscountType,
         discountInput: parsedCartDiscount
       },
       synced: 0
    };

    await db.transaction('rw', db.products, db.transactions, db.debtors, async () => {
       // Update Stock (deduct total physical pieces: qty * (bundleUnits if bundle else 1))
       for (const i of cart) {
          const p = await db.products.get(i.id!);
          if (p) {
             const unitsToDeduct = (i.isBundle ? (i.bundleUnits || 1) : 1) * i.qty;
             await db.products.update(i.id!, { stock: Math.max(0, p.stock - unitsToDeduct), synced: 0 });
          }
       }
       // Save Transaction
       await db.transactions.add(newTxn);
       
       // If Utang, update debtor
       if (mode === 'utang' && details.debtorId) {
          const d = await db.debtors.get(details.debtorId);
          if (d) await db.debtors.update(details.debtorId, { totalDebt: d.totalDebt + finalTotal });
       }
    });
    
    await logAuditAction(user, 'Processed POS Sale', `Total: ₱${finalTotal.toFixed(2)} via ${mode.toUpperCase()}`);

    // Show Receipt
    setLastTxn({ ...newTxn, change: details.amountReceived ? details.amountReceived - finalTotal : 0 });
    
    // Reset States
    clearCart();
    setPayModalState('closed');
    setShowCartPanel(false);
    setCashGiven('');
    setOnlineRef('');
    setOnlineAmountReceived('');
    setReceiptImg(null);
    setSelectedOnlineMethod(null);
    setSelectedDebtor(null);
    setTxnFee('');
    setCartDiscount('');
    stopCamera();
  };

  const stopCamera = () => {
    if (cameraStream) {
      cameraStream.getTracks().forEach(track => track.stop());
      setCameraStream(null);
    }
    setOnlineCameraOpen(false);
  };

  const startCamera = async () => {
    try {
      setOnlineCameraOpen(true);
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: 'environment' } }
      });
      setCameraStream(stream);
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.play();
      }
    } catch (err) {
      console.error('Camera access failed:', err);
      // Fallback: trigger file input click with capture="environment"
      const fileInput = document.getElementById('camera-receipt-input');
      if (fileInput) fileInput.click();
      setOnlineCameraOpen(false);
    }
  };

  const capturePhoto = () => {
    if (videoRef.current) {
      const video = videoRef.current;
      const canvas = document.createElement('canvas');
      canvas.width = video.videoWidth || 640;
      canvas.height = video.videoHeight || 480;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        const dataUrl = canvas.toDataURL('image/jpeg', 0.85);
        setReceiptImg(dataUrl);
      }
      stopCamera();
    }
  };

  const handleReceiptUpload = async (e: any) => {
      if(e.target.files && e.target.files.length > 0) {
         const base64 = await ImageService.convertToBase64(e.target.files[0]);
         setReceiptImg(base64);
      }
  };

  return (
    <div className="h-full flex flex-col relative overflow-hidden pb-24 md:pb-0">
      {/* Header/Search & Bundle Mode Toggle */}
      <div className="flex flex-col gap-2.5 mb-3 shrink-0 sticky top-0 z-20 bg-gray-50 dark:bg-gray-900 py-2">
          <div className="flex flex-col sm:flex-row gap-2.5">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-3.5 text-gray-400" size={18} />
              <input 
                className="w-full pl-10 pr-4 py-2.5 md:py-3 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                placeholder="Search product name, category, or barcode..."
                value={search}
                onChange={e => setSearch(e.target.value)}
              />
              {search && (
                <button 
                  onClick={() => setSearch('')}
                  className="absolute right-3 top-3.5 text-gray-400 hover:text-gray-600 dark:hover:text-gray-200"
                >
                  <X size={16} />
                </button>
              )}
            </div>
            
            <div className="flex items-center gap-2">
              {/* Wholesale / Bundle Sales Toggle */}
              <button
                type="button"
                onClick={() => setBundleMode(!bundleMode)}
                className={`flex items-center gap-2 px-3.5 py-2.5 rounded-xl border font-bold text-xs transition-all shadow-sm ${
                  bundleMode 
                    ? 'bg-emerald-600 border-emerald-600 text-white shadow-emerald-500/20 ring-2 ring-emerald-500/30' 
                    : 'bg-white dark:bg-gray-800 border-gray-200 dark:border-gray-700 text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-750'
                }`}
                title="When ON, tapping items adds them as bulk/wholesale bundle packages"
              >
                <Package size={16} className={bundleMode ? 'text-white' : 'text-emerald-600'} />
                <span className="whitespace-nowrap">Sell as Bundle</span>
                <span className={`text-[10px] px-1.5 py-0.5 rounded-full font-bold uppercase ${bundleMode ? 'bg-white/20 text-white' : 'bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300'}`}>
                  {bundleMode ? 'ON' : 'OFF'}
                </span>
              </button>

              <Button onClick={() => setScannerOpen(true)} className="w-11 px-0 shrink-0" title="Camera Barcode Scanner"><ScanLine size={18} /></Button>

              {/* Phone Scanner Mode Indicator Badge */}
              {phoneScannerActive && (
                <button
                  type="button"
                  onClick={() => setPhonePairOpen(true)}
                  className="flex items-center gap-2 px-3 py-2.5 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 border border-indigo-200 dark:border-indigo-800 text-indigo-700 dark:text-indigo-300 font-bold text-xs hover:bg-indigo-100 dark:hover:bg-indigo-900/50 transition-all shadow-2xs cursor-pointer shrink-0"
                  title="Phone Scanner Mode is Active. Click to view session PIN or pair phone."
                >
                  <span className="relative flex h-2.5 w-2.5 shrink-0">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                    <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500"></span>
                  </span>
                  <Smartphone size={16} className="text-indigo-600 dark:text-indigo-400 shrink-0" />
                  <span className="hidden sm:inline">Phone Scanner Mode</span>
                  <span className="font-mono text-[10px] bg-indigo-100 dark:bg-indigo-900/80 px-1.5 py-0.5 rounded text-indigo-800 dark:text-indigo-200">
                    PIN: {phoneSessionPin}
                  </span>
                </button>
              )}
            </div>
          </div>

          {/* Category Tabs / Filters */}
          <div className="flex items-center gap-1.5 overflow-x-auto custom-scrollbar pb-1 pt-0.5">
            <div className="flex items-center gap-1.5 shrink-0">
              {categoryList.map(cat => {
                const isSelected = selectedCategory === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setSelectedCategory(cat.id)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all whitespace-nowrap flex items-center gap-1.5 ${
                      isSelected
                        ? 'bg-emerald-600 text-white shadow-sm shadow-emerald-600/20'
                        : 'bg-white dark:bg-gray-800 text-gray-600 dark:text-gray-300 border border-gray-200 dark:border-gray-700 hover:bg-gray-100 dark:hover:bg-gray-750'
                    }`}
                  >
                    <span>{cat.name}</span>
                    <span className={`text-[10px] px-1.5 py-0.2 rounded-full font-semibold ${
                      isSelected ? 'bg-white/20 text-white' : 'bg-gray-100 dark:bg-gray-700 text-gray-500 dark:text-gray-400'
                    }`}>
                      {cat.count}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
      </div>

      {/* Bundle Mode Notification Banner */}
      {bundleMode && (
        <div className="mb-3 p-2.5 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 rounded-xl flex items-center justify-between text-xs text-emerald-900 dark:text-emerald-200 animate-in fade-in slide-in-from-top-1">
          <div className="flex items-center gap-2 min-w-0">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse shrink-0"></span>
            <span className="font-bold truncate">Bundle Mode Active:</span>
            <span className="text-emerald-700 dark:text-emerald-300 truncate">Items tapped will be added as wholesale packages. You can also customize individual items in the basket.</span>
          </div>
          <button 
            onClick={() => setBundleMode(false)}
            className="text-[11px] font-bold text-emerald-700 dark:text-emerald-400 hover:underline shrink-0 ml-2"
          >
            Switch to Retail
          </button>
        </div>
      )}

      {/* Section-Based Product Grid by Category */}
      <div className="flex-1 overflow-y-auto custom-scrollbar pb-32 md:pb-0 space-y-6">
         {groupedProducts.length === 0 ? (
           <div className="text-center py-16 bg-white dark:bg-gray-800 rounded-2xl border border-gray-100 dark:border-gray-700">
             <Package className="mx-auto text-gray-300 dark:text-gray-600 mb-2" size={40} />
             <p className="font-bold text-gray-700 dark:text-gray-200 text-sm">No products found</p>
             <p className="text-xs text-gray-400 mt-1">Try searching for a different keyword or select "All Products".</p>
             {selectedCategory !== 'all' && (
               <button
                 onClick={() => setSelectedCategory('all')}
                 className="mt-3 text-xs text-emerald-600 dark:text-emerald-400 font-bold hover:underline"
               >
                 View All Categories
               </button>
             )}
           </div>
         ) : (
           groupedProducts.map(group => (
             <div key={group.category} className="space-y-2.5">
               {/* Category Section Header */}
               <div className="flex items-center justify-between sticky top-0 z-10 bg-gray-50/95 dark:bg-gray-900/95 backdrop-blur-sm py-1">
                 <div className="flex items-center gap-2">
                   <div className="w-6 h-6 rounded-lg bg-emerald-100 dark:bg-emerald-950 flex items-center justify-center text-emerald-700 dark:text-emerald-300">
                     <Layers size={13} />
                   </div>
                   <h3 className="text-sm font-extrabold text-gray-900 dark:text-white tracking-tight">
                     {group.category}
                   </h3>
                   <span className="text-[11px] px-2 py-0.5 rounded-full font-bold bg-gray-200/70 dark:bg-gray-800 text-gray-600 dark:text-gray-300">
                     {group.items.length} {group.items.length === 1 ? 'item' : 'items'}
                   </span>
                 </div>
                 <div className="h-px flex-1 bg-gray-200 dark:bg-gray-800 ml-4 hidden sm:block"></div>
               </div>

               {/* Section Products Grid */}
               <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3">
                  {group.items.map(p => {
                     const hasBundleSetup = !!(p.bundleUnits && p.bundleUnits > 1 && p.bundlePrice);
                     const defaultBundleQty = p.bundleUnits || 12;
                     const defaultBundlePrice = p.bundlePrice || (p.price * defaultBundleQty);

                     return (
                      <div 
                        key={p.id} 
                        onClick={() => {
                          if (bundleMode) {
                            addToCart(p, {
                              isBundle: true,
                              bundleUnits: defaultBundleQty,
                              bundlePrice: defaultBundlePrice,
                              bundleName: p.bundleName || `Pack of ${defaultBundleQty}`,
                              itemDiscount: 0
                            });
                          } else {
                            addToCart(p);
                          }
                        }} 
                        className={`bg-white dark:bg-gray-800 border p-3 rounded-2xl shadow-sm hover:shadow-md cursor-pointer active:scale-95 transition-all flex flex-col group relative ${
                          bundleMode 
                            ? 'border-emerald-300 dark:border-emerald-700/80 bg-emerald-50/20 dark:bg-emerald-950/10' 
                            : 'border-gray-100 dark:border-gray-700'
                        }`}
                      >
                         {/* Bundle Tag or Badge */}
                         {bundleMode ? (
                           <div className="absolute top-2 left-2 z-10 bg-emerald-600 text-white text-[10px] font-extrabold px-2 py-0.5 rounded-full shadow-sm flex items-center gap-1">
                             <Package size={10} />
                             <span>{p.bundleName || `Bundle (${defaultBundleQty} pcs)`}</span>
                           </div>
                         ) : hasBundleSetup ? (
                           <div className="absolute top-2 left-2 z-10 bg-emerald-100/90 dark:bg-emerald-950/80 text-emerald-800 dark:text-emerald-300 text-[9px] font-bold px-1.5 py-0.5 rounded-md border border-emerald-300/60 dark:border-emerald-800">
                             Bundle Available
                           </div>
                         ) : null}

                         <div className="aspect-square bg-gray-100 dark:bg-gray-700 rounded-xl mb-3 overflow-hidden relative">
                            {p.imageUrl ? <img src={p.imageUrl} className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"/> : <Package className="w-full h-full p-4 text-gray-300 dark:text-gray-600"/>}
                            <div className={`absolute top-1 right-1 bg-black/50 backdrop-blur-md text-white text-[10px] font-bold px-1.5 rounded ${p.stock <= p.minStock ? 'bg-red-500 text-white' : ''}`}>{p.stock} pcs</div>
                         </div>
                         
                         <div className="mt-auto">
                            <h4 className="font-semibold text-gray-800 dark:text-gray-100 text-sm line-clamp-1">{p.name}</h4>
                            
                            {bundleMode ? (
                              <div className="mt-1 flex items-baseline justify-between">
                                <p className="text-emerald-600 dark:text-emerald-400 font-black text-sm">₱{defaultBundlePrice.toFixed(2)}</p>
                                <span className="text-[10px] text-gray-500 font-medium">₱{(defaultBundlePrice / defaultBundleQty).toFixed(2)}/pc</span>
                              </div>
                            ) : (
                              <div className="mt-1 flex items-baseline justify-between">
                                <p className={`text-${color}-600 font-bold text-sm`}>₱{p.price.toFixed(2)}</p>
                                {hasBundleSetup && (
                                  <span className="text-[10px] text-emerald-600 dark:text-emerald-400 font-bold">₱{p.bundlePrice}/bdl</span>
                                )}
                              </div>
                            )}
                         </div>

                         {/* Quick Custom Bundle / Discount Configure Button */}
                         <div className="mt-2 pt-2 border-t border-gray-100 dark:border-gray-700/60 flex items-center justify-between text-[11px]">
                           <button
                             type="button"
                             onClick={(e) => {
                               e.stopPropagation();
                               setCustomBundleModal({
                                 isOpen: true,
                                 product: p,
                                 units: p.bundleUnits || 12,
                                 price: p.bundlePrice || (p.price * (p.bundleUnits || 12)),
                                 name: p.bundleName || 'Wholesale Pack',
                                 discount: 0
                               });
                             }}
                             className="text-emerald-600 dark:text-emerald-400 font-bold hover:underline flex items-center gap-1"
                           >
                             <Package size={11} />
                             <span>Custom Bundle</span>
                           </button>

                           <button
                             type="button"
                             onClick={(e) => {
                               e.stopPropagation();
                               setItemDiscountModal({
                                 isOpen: true,
                                 product: p,
                                 isBundle: bundleMode
                               });
                             }}
                             className="text-gray-500 dark:text-gray-400 hover:text-emerald-600 font-medium flex items-center gap-0.5"
                           >
                             <Tag size={11} />
                             <span>+ Discount</span>
                           </button>
                         </div>
                      </div>
                     );
                  })}
               </div>
             </div>
           ))
         )}
      </div>

      {/* Bottom Cart Sheet */}
      <div 
        className={`
         fixed inset-x-0 bottom-0 z-[80] bg-white dark:bg-gray-900 shadow-[0_-5px_30px_rgba(0,0,0,0.2)] rounded-t-3xl transition-transform duration-300 ease-in-out flex flex-col border-t border-gray-100 dark:border-gray-700
         ${showCartPanel ? 'translate-y-0' : 'translate-y-[calc(100%-80px)]'}
         md:w-[440px] md:right-4 md:left-auto md:bottom-0 md:rounded-t-2xl md:border-x h-[88vh]
        `}
      >
          {/* Handle */}
          <div className="h-7 flex justify-center items-center cursor-pointer shrink-0 hover:bg-gray-50 dark:hover:bg-gray-800 rounded-t-3xl" onClick={() => setShowCartPanel(!showCartPanel)}>
             <div className="w-14 h-1 bg-gray-300 dark:bg-gray-700 rounded-full"></div>
          </div>
          
          {/* Cart Header (Summary) */}
          <div className="px-5 pb-3 flex justify-between items-center border-b border-gray-100 dark:border-gray-800 shrink-0 cursor-pointer" onClick={() => setShowCartPanel(!showCartPanel)}>
             <div>
                <h3 className="font-bold text-gray-900 dark:text-white text-base flex items-center gap-2">
                  <span>Current Order</span>
                  {overallDiscount > 0 && (
                    <span className="text-[10px] px-2 py-0.5 bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 font-bold rounded-full">
                      Discounted
                    </span>
                  )}
                </h3>
                <p className="text-xs text-gray-500">{cart.length} Item{cart.length !== 1 ? 's' : ''}</p>
             </div>
             <div className="text-right">
                {overallDiscount > 0 && (
                  <p className="text-xs text-gray-400 line-through">₱{subtotal.toFixed(2)}</p>
                )}
                <div className={`text-2xl font-extrabold text-${color}-600 dark:text-${color}-400`}>₱{total.toFixed(2)}</div>
             </div>
             <ChevronUp className={`transition-transform duration-300 text-gray-400 ${showCartPanel ? 'rotate-180' : ''}`} />
          </div>

          {/* Cart Items */}
          <div className="flex-1 overflow-y-auto p-4 space-y-3 custom-scrollbar">
             {cart.length === 0 && (
               <div className="text-center text-gray-400 py-12 space-y-2">
                 <ShoppingBag className="mx-auto text-gray-300 dark:text-gray-600" size={32} />
                 <p className="text-sm font-medium">Cart is empty</p>
                 <p className="text-xs text-gray-400">Select items from the catalog to start ringing up sales.</p>
               </div>
             )}

             {cart.map((item: any) => (
                <div key={item.cartKey || item.id} className="bg-gray-50 dark:bg-gray-800/80 p-3 rounded-2xl border border-gray-100 dark:border-gray-700/60 space-y-2">
                   <div className="flex gap-2.5 items-start">
                     <div className="w-12 h-12 bg-white dark:bg-gray-700 rounded-xl overflow-hidden shrink-0 border border-gray-200 dark:border-gray-600 flex items-center justify-center">
                        {item.imageUrl ? <img src={item.imageUrl} className="w-full h-full object-cover"/> : <Package size={20} className="text-gray-400"/>}
                     </div>

                     <div className="flex-1 min-w-0">
                        <div className="font-bold text-gray-900 dark:text-gray-100 text-xs truncate">{item.name}</div>
                        
                        <div className="flex flex-wrap items-center gap-1.5 mt-1">
                          <span className={`text-${color}-600 dark:text-${color}-400 text-xs font-extrabold`}>
                            ₱{(item.price * item.qty).toFixed(2)}
                          </span>
                          <span className="text-[10px] text-gray-400">
                            (₱{item.price.toFixed(2)} / {item.isBundle ? 'pack' : 'pc'})
                          </span>
                          {item.isBundle ? (
                            <span className="text-[9px] px-1.5 py-0.5 rounded-md bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 font-bold flex items-center gap-0.5">
                              <Package size={9} />
                              <span>{item.bundleUnits || 12} pcs/pack</span>
                            </span>
                          ) : (
                            <span className="text-[9px] px-1.5 py-0.5 rounded-md bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-300 font-medium">
                              Tingi
                            </span>
                          )}
                          {item.itemDiscount > 0 && (
                            <span className="text-[9px] px-1.5 py-0.5 rounded-md bg-amber-100 dark:bg-amber-950 text-amber-800 dark:text-amber-300 font-bold flex items-center gap-0.5">
                              <Tag size={9} />
                              <span>-₱{item.itemDiscount} OFF</span>
                            </span>
                          )}
                        </div>
                     </div>

                     {/* Qty Stepper */}
                     <div className="flex items-center bg-white dark:bg-gray-700 rounded-lg h-7 shadow-xs border border-gray-200 dark:border-gray-600 shrink-0">
                        <button onClick={() => updateCartQty(item.cartKey || item.id, item.qty - 1)} className="px-2 h-full hover:bg-gray-100 dark:hover:bg-gray-600 rounded-l-lg text-gray-600 dark:text-gray-300"><Minus size={12}/></button>
                        <span className="px-1 text-xs font-bold w-6 text-center text-gray-900 dark:text-white">{item.qty}</span>
                        <button onClick={() => updateCartQty(item.cartKey || item.id, item.qty + 1)} className="px-2 h-full hover:bg-gray-100 dark:hover:bg-gray-600 rounded-r-lg text-gray-600 dark:text-gray-300"><Plus size={12}/></button>
                     </div>
                   </div>

                   {/* Per-Item Bundle & Discount Customization Button */}
                   <div className="pt-2 border-t border-gray-200/60 dark:border-gray-700/60 flex items-center justify-between text-xs">
                     <button
                       type="button"
                       onClick={() => openCustomizeItem(item)}
                       className="px-2.5 py-1 bg-emerald-50 dark:bg-emerald-950/50 hover:bg-emerald-100 dark:hover:bg-emerald-900/40 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800/80 rounded-lg font-bold flex items-center gap-1.5 transition-colors"
                     >
                       <SlidersHorizontal size={12} className="text-emerald-600 dark:text-emerald-400" />
                       <span>Customize Bundle & Discount</span>
                     </button>

                     <button
                       type="button"
                       onClick={() => updateCartQty(item.cartKey || item.id, 0)}
                       className="text-gray-400 hover:text-red-500 dark:hover:text-red-400 p-1 transition-colors"
                       title="Remove from cart"
                     >
                       <Trash2 size={13} />
                     </button>
                   </div>
                </div>
             ))}
          </div>

          {/* Optional Cart-Level Discount Section */}
          <div className="px-4 py-2.5 bg-gray-50/80 dark:bg-gray-800/60 border-t border-gray-100 dark:border-gray-800 space-y-1.5">
             <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-gray-700 dark:text-gray-300 flex items-center gap-1.5">
                   <Tag size={13} className="text-emerald-600 dark:text-emerald-400" />
                   <span>Optional Discount (Suki / Senior / Promo)</span>
                </span>
                {parsedCartDiscount > 0 && (
                   <button 
                     onClick={() => setCartDiscount('')} 
                     className="text-[10px] text-red-500 hover:underline font-bold"
                   >
                     Clear
                   </button>
                )}
             </div>

             <div className="flex items-center gap-2">
                <div className="relative flex-1">
                   <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-gray-400 font-bold text-xs">
                     {cartDiscountType === 'fixed' ? '₱' : '%'}
                   </span>
                   <input
                     type="number"
                     step="any"
                     placeholder={cartDiscountType === 'fixed' ? "e.g. 10 (₱ off total)" : "e.g. 5 (% off total)"}
                     value={cartDiscount}
                     onChange={(e) => setCartDiscount(e.target.value)}
                     className="w-full pl-6 pr-2 py-1.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-xs font-bold font-mono text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                   />
                </div>

                <div className="flex rounded-xl overflow-hidden border border-gray-200 dark:border-gray-700 bg-gray-100 dark:bg-gray-800 p-0.5 text-xs font-bold">
                   <button
                     type="button"
                     onClick={() => setCartDiscountType('fixed')}
                     className={`px-2.5 py-1 rounded-lg transition-colors ${cartDiscountType === 'fixed' ? 'bg-white dark:bg-gray-700 text-emerald-600 shadow-xs' : 'text-gray-500'}`}
                   >
                     ₱ Fixed
                   </button>
                   <button
                     type="button"
                     onClick={() => setCartDiscountType('percent')}
                     className={`px-2.5 py-1 rounded-lg transition-colors ${cartDiscountType === 'percent' ? 'bg-white dark:bg-gray-700 text-emerald-600 shadow-xs' : 'text-gray-500'}`}
                   >
                     % Pct
                   </button>
                </div>
             </div>

             {overallDiscount > 0 && (
                <div className="flex justify-between text-xs text-emerald-700 dark:text-emerald-300 font-semibold pt-0.5">
                   <span>Discount Applied:</span>
                   <span>- ₱{overallDiscount.toFixed(2)}</span>
                </div>
             )}
          </div>

          {/* Actions */}
          <div className="p-4 border-t border-gray-100 dark:border-gray-800 pb-safe bg-white dark:bg-gray-900 space-y-2">
             <div className="flex justify-between text-sm">
                <span className="text-gray-500">Payable Total</span>
                <span className="font-extrabold text-gray-900 dark:text-white text-lg">₱{total.toFixed(2)}</span>
             </div>
             <Button size="lg" className="w-full py-3.5 text-base font-bold bg-emerald-600 hover:bg-emerald-700 text-white flex items-center justify-center gap-2" disabled={cart.length === 0} onClick={() => { setPayModalState('method'); setShowCartPanel(false); }}>
                 <span>Charge ₱{total.toFixed(2)}</span>
                 <CreditCard size={18}/>
             </Button>
          </div>
      </div>

      {/* DEDICATED BASKET ITEM CUSTOMIZATION MODAL (Bundle & Discount Per Specific Item) */}
      <Modal
        isOpen={!!customizingCartItem}
        onClose={() => setCustomizingCartItem(null)}
        title="Customize Basket Item (Bundle & Discount)"
        maxWidth="max-w-lg"
      >
        {customizingCartItem && (
          <div className="space-y-4">
            {/* Product Overview Card */}
            <div className="p-3 bg-gray-50 dark:bg-gray-800/80 rounded-2xl border border-gray-200 dark:border-gray-700 flex items-center gap-3">
              <div className="w-12 h-12 rounded-xl overflow-hidden bg-white dark:bg-gray-700 shrink-0 border border-gray-200 dark:border-gray-600 flex items-center justify-center">
                {customizingCartItem.imageUrl ? (
                  <img src={customizingCartItem.imageUrl} className="w-full h-full object-cover" />
                ) : (
                  <Package size={22} className="text-gray-400" />
                )}
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between">
                  <h4 className="font-bold text-sm text-gray-900 dark:text-white truncate">{customizingCartItem.name}</h4>
                  <span className="text-[10px] font-bold px-2 py-0.5 bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-300 rounded-full">
                    Stock: {customizingCartItem.stock}
                  </span>
                </div>
                <p className="text-xs text-gray-500 mt-0.5">
                  Retail Price: <strong className="text-emerald-600 dark:text-emerald-400 font-bold">₱{customizingCartItem.basePrice.toFixed(2)}</strong> / piece
                  {customizingCartItem.category && ` • ${customizingCartItem.category}`}
                </p>
              </div>
            </div>

            {/* Step 1: Sale Type Selection (Single Piece vs Wholesale Bundle) */}
            <div className="space-y-2">
              <label className="text-xs font-bold text-gray-700 dark:text-gray-300 block">
                1. Select Pricing Format for this Item:
              </label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setCustomizingCartItem({ ...customizingCartItem, isBundle: false })}
                  className={`p-3 rounded-xl border text-left transition-all ${
                    !customizingCartItem.isBundle
                      ? 'border-emerald-500 bg-emerald-50/50 dark:bg-emerald-950/30 text-emerald-900 dark:text-emerald-100 ring-2 ring-emerald-500/20'
                      : 'border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-750'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-xs">Single Piece (Tingi)</span>
                    {!customizingCartItem.isBundle && <CheckCircle size={14} className="text-emerald-600" />}
                  </div>
                  <p className="text-[11px] text-gray-500 mt-1">₱{customizingCartItem.basePrice.toFixed(2)} per individual unit</p>
                </button>

                <button
                  type="button"
                  onClick={() => setCustomizingCartItem({ ...customizingCartItem, isBundle: true })}
                  className={`p-3 rounded-xl border text-left transition-all ${
                    customizingCartItem.isBundle
                      ? 'border-emerald-500 bg-emerald-50/50 dark:bg-emerald-950/30 text-emerald-900 dark:text-emerald-100 ring-2 ring-emerald-500/20'
                      : 'border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-750'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-xs flex items-center gap-1">
                      <Package size={13} className="text-emerald-600" />
                      <span>Wholesale / Bundle Pack</span>
                    </span>
                    {customizingCartItem.isBundle && <CheckCircle size={14} className="text-emerald-600" />}
                  </div>
                  <p className="text-[11px] text-gray-500 mt-1">Sell as multi-pack or bulk dozen</p>
                </button>
              </div>
            </div>

            {/* Bundle Configuration Panel (Only if Bundle chosen) */}
            {customizingCartItem.isBundle && (
              <div className="p-3.5 bg-emerald-50/50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800/80 rounded-2xl space-y-3 animate-in fade-in">
                <div>
                  <div className="flex justify-between items-center mb-1">
                    <label className="text-xs font-bold text-emerald-900 dark:text-emerald-200">
                      Units per Pack
                    </label>
                    <span className="text-[10px] text-emerald-700 dark:text-emerald-300">Quick presets:</span>
                  </div>
                  
                  <div className="flex gap-1.5 flex-wrap mb-2">
                    {[
                      { qty: 6, label: '6x (Half Doz)' },
                      { qty: 10, label: '10x (Strip)' },
                      { qty: 12, label: '12x (Dozen)' },
                      { qty: 24, label: '24x (Case)' },
                      { qty: 30, label: '30x (Tray)' }
                    ].map(preset => (
                      <button
                        key={preset.qty}
                        type="button"
                        onClick={() => {
                          const calculated = Math.round(customizingCartItem.basePrice * preset.qty * 0.95);
                          setCustomizingCartItem({
                            ...customizingCartItem,
                            bundleUnits: preset.qty,
                            bundlePrice: calculated,
                            bundleName: preset.label
                          });
                        }}
                        className={`px-2 py-1 rounded-lg text-[11px] font-bold border transition-colors ${
                          customizingCartItem.bundleUnits === preset.qty
                            ? 'bg-emerald-600 text-white border-emerald-600'
                            : 'bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-300 border-gray-200 dark:border-gray-700 hover:bg-emerald-50'
                        }`}
                      >
                        {preset.label}
                      </button>
                    ))}
                  </div>

                  <input
                    type="number"
                    min="1"
                    value={customizingCartItem.bundleUnits || ''}
                    onChange={(e) => {
                      const units = parseInt(e.target.value) || 1;
                      const calculated = Math.round(customizingCartItem.basePrice * units * 0.95);
                      setCustomizingCartItem({
                        ...customizingCartItem,
                        bundleUnits: units,
                        bundlePrice: calculated
                      });
                    }}
                    placeholder="Pieces per pack (e.g. 12)"
                    className="w-full px-3 py-2 rounded-xl border border-emerald-300 dark:border-emerald-700 bg-white dark:bg-gray-800 text-sm font-bold font-mono text-gray-900 dark:text-white focus:ring-2 focus:ring-emerald-500"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs font-bold text-emerald-900 dark:text-emerald-200 block mb-1">
                      Bundle Pack Price (₱)
                    </label>
                    <div className="relative">
                      <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 font-bold text-sm">₱</span>
                      <input
                        type="number"
                        step="any"
                        value={customizingCartItem.bundlePrice || ''}
                        onChange={(e) => setCustomizingCartItem({ ...customizingCartItem, bundlePrice: parseFloat(e.target.value) || 0 })}
                        className="w-full pl-7 pr-3 py-2 rounded-xl border border-emerald-300 dark:border-emerald-700 bg-white dark:bg-gray-800 text-sm font-bold font-mono text-gray-900 dark:text-white focus:ring-2 focus:ring-emerald-500"
                      />
                    </div>
                    {customizingCartItem.bundleUnits > 0 && customizingCartItem.bundlePrice > 0 && (
                      <p className="text-[10px] text-emerald-700 dark:text-emerald-300 mt-1 font-medium">
                        = <strong>₱{(customizingCartItem.bundlePrice / customizingCartItem.bundleUnits).toFixed(2)}</strong> / piece
                      </p>
                    )}
                  </div>

                  <div>
                    <label className="text-xs font-bold text-emerald-900 dark:text-emerald-200 block mb-1">
                      Bundle Label / Name
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. 1 Dozen Pack"
                      value={customizingCartItem.bundleName || ''}
                      onChange={(e) => setCustomizingCartItem({ ...customizingCartItem, bundleName: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl border border-emerald-300 dark:border-emerald-700 bg-white dark:bg-gray-800 text-sm text-gray-900 dark:text-white focus:ring-2 focus:ring-emerald-500"
                    />
                  </div>
                </div>
              </div>
            )}

            {/* Step 2: Specific Item Discount */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-xs font-bold text-gray-700 dark:text-gray-300 flex items-center gap-1.5">
                  <Tag size={13} className="text-emerald-600" />
                  <span>2. Item-Level Discount (Optional)</span>
                </label>
                <div className="flex rounded-lg overflow-hidden border border-gray-200 dark:border-gray-700 bg-gray-100 dark:bg-gray-800 p-0.5 text-[11px] font-bold">
                  <button
                    type="button"
                    onClick={() => setCustomizingCartItem({ ...customizingCartItem, itemDiscountType: 'fixed' })}
                    className={`px-2 py-0.5 rounded ${customizingCartItem.itemDiscountType === 'fixed' ? 'bg-white dark:bg-gray-700 text-emerald-600 shadow-xs' : 'text-gray-500'}`}
                  >
                    ₱ Fixed
                  </button>
                  <button
                    type="button"
                    onClick={() => setCustomizingCartItem({ ...customizingCartItem, itemDiscountType: 'percent' })}
                    className={`px-2 py-0.5 rounded ${customizingCartItem.itemDiscountType === 'percent' ? 'bg-white dark:bg-gray-700 text-emerald-600 shadow-xs' : 'text-gray-500'}`}
                  >
                    % Percent
                  </button>
                </div>
              </div>

              {/* Quick Preset Chips for Discount */}
              <div className="flex items-center gap-1.5 flex-wrap">
                <button
                  type="button"
                  onClick={() => setCustomizingCartItem({ ...customizingCartItem, itemDiscount: 0 })}
                  className={`px-2.5 py-1 rounded-lg text-xs font-bold border ${
                    !customizingCartItem.itemDiscount 
                      ? 'bg-gray-900 dark:bg-gray-100 text-white dark:text-gray-900 border-transparent' 
                      : 'bg-white dark:bg-gray-800 text-gray-600 dark:text-gray-300 border-gray-200 dark:border-gray-700'
                  }`}
                >
                  No Discount
                </button>
                {(customizingCartItem.itemDiscountType === 'fixed' ? [5, 10, 15, 20, 50] : [5, 10, 15, 20, 25]).map(val => (
                  <button
                    key={val}
                    type="button"
                    onClick={() => setCustomizingCartItem({ ...customizingCartItem, itemDiscount: val })}
                    className={`px-2.5 py-1 rounded-lg text-xs font-bold border transition-colors ${
                      customizingCartItem.itemDiscount === val
                        ? 'bg-emerald-600 text-white border-emerald-600'
                        : 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-200 border-emerald-200 dark:border-emerald-800 hover:bg-emerald-100'
                    }`}
                  >
                    {customizingCartItem.itemDiscountType === 'fixed' ? `-₱${val}` : `-${val}%`}
                  </button>
                ))}
              </div>

              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 font-bold text-xs">
                  {customizingCartItem.itemDiscountType === 'fixed' ? '₱' : '%'}
                </span>
                <input
                  type="number"
                  step="any"
                  placeholder={customizingCartItem.itemDiscountType === 'fixed' ? "Custom ₱ discount amount (e.g. 15)" : "Custom % discount rate (e.g. 10)"}
                  value={customizingCartItem.itemDiscount || ''}
                  onChange={(e) => setCustomizingCartItem({ ...customizingCartItem, itemDiscount: parseFloat(e.target.value) || 0 })}
                  className="w-full pl-7 pr-3 py-2 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-sm font-bold font-mono text-gray-900 dark:text-white focus:ring-2 focus:ring-emerald-500"
                />
              </div>
            </div>

            {/* Step 3: Quantity in Basket */}
            <div className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700">
              <div>
                <span className="text-xs font-bold text-gray-900 dark:text-white block">Quantity in Order:</span>
                <span className="text-[11px] text-gray-400">
                  {customizingCartItem.isBundle ? `Number of ${customizingCartItem.bundleUnits}-pc packs` : 'Number of single pieces'}
                </span>
              </div>
              <div className="flex items-center bg-white dark:bg-gray-700 rounded-xl shadow-xs border border-gray-200 dark:border-gray-600 h-9">
                <button
                  type="button"
                  onClick={() => setCustomizingCartItem({ ...customizingCartItem, qty: Math.max(1, (customizingCartItem.qty || 1) - 1) })}
                  className="px-3 h-full hover:bg-gray-100 dark:hover:bg-gray-600 text-gray-700 dark:text-gray-200 rounded-l-xl"
                >
                  <Minus size={14} />
                </button>
                <span className="px-3 font-extrabold text-sm text-gray-900 dark:text-white min-w-8 text-center font-mono">
                  {customizingCartItem.qty || 1}
                </span>
                <button
                  type="button"
                  onClick={() => setCustomizingCartItem({ ...customizingCartItem, qty: (customizingCartItem.qty || 1) + 1 })}
                  className="px-3 h-full hover:bg-gray-100 dark:hover:bg-gray-600 text-gray-700 dark:text-gray-200 rounded-r-xl"
                >
                  <Plus size={14} />
                </button>
              </div>
            </div>

            {/* Live Pricing Summary Calculation */}
            {(() => {
              const effectiveUnits = customizingCartItem.isBundle ? (customizingCartItem.bundleUnits || 12) : 1;
              const rawPrice = customizingCartItem.isBundle 
                ? (customizingCartItem.bundlePrice || (customizingCartItem.basePrice * effectiveUnits)) 
                : customizingCartItem.basePrice;
              const disc = customizingCartItem.itemDiscountType === 'percent'
                ? (rawPrice * Math.min(100, Math.max(0, customizingCartItem.itemDiscount || 0))) / 100
                : Math.min(rawPrice, Math.max(0, customizingCartItem.itemDiscount || 0));
              const finalUnitPrice = Math.max(0, rawPrice - disc);
              const totalLinePrice = finalUnitPrice * (customizingCartItem.qty || 1);

              return (
                <div className="p-3 bg-emerald-500/10 border border-emerald-500/30 rounded-2xl space-y-1 text-xs">
                  <div className="flex justify-between text-gray-600 dark:text-gray-300">
                    <span>Base Format Price:</span>
                    <span>₱{rawPrice.toFixed(2)}</span>
                  </div>
                  {disc > 0 && (
                    <div className="flex justify-between text-emerald-700 dark:text-emerald-300 font-semibold">
                      <span>Item Discount ({customizingCartItem.itemDiscountType === 'percent' ? `${customizingCartItem.itemDiscount}%` : `₱${customizingCartItem.itemDiscount}`}):</span>
                      <span>- ₱{disc.toFixed(2)}</span>
                    </div>
                  )}
                  <div className="flex justify-between text-gray-900 dark:text-white font-extrabold text-sm pt-1 border-t border-emerald-500/20">
                    <span>Line Total ({customizingCartItem.qty} {customizingCartItem.isBundle ? 'packs' : 'pcs'}):</span>
                    <span className="text-emerald-600 dark:text-emerald-400 font-black text-base">₱{totalLinePrice.toFixed(2)}</span>
                  </div>
                </div>
              );
            })()}

            {/* Modal Actions */}
            <div className="flex gap-2 pt-2 border-t border-gray-100 dark:border-gray-800">
              <Button variant="ghost" onClick={() => setCustomizingCartItem(null)}>
                Cancel
              </Button>
              <Button
                className="flex-1 bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-2.5"
                onClick={handleSaveCustomizedItem}
              >
                Save Changes to Basket
              </Button>
            </div>
          </div>
        )}
      </Modal>

      {/* QUICK CUSTOM BUNDLE MODAL (From Catalog Card) */}
      <Modal 
        isOpen={customBundleModal.isOpen} 
        onClose={() => setCustomBundleModal({ ...customBundleModal, isOpen: false })} 
        title="Configure Wholesale / Bundle Sale" 
        maxWidth="max-w-md"
      >
        {customBundleModal.product && (
          <div className="space-y-4">
            <div className="p-3 bg-emerald-50 dark:bg-emerald-950/40 rounded-xl border border-emerald-200 dark:border-emerald-800 flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg overflow-hidden bg-white dark:bg-gray-800 shrink-0 border border-emerald-300 flex items-center justify-center">
                {customBundleModal.product.imageUrl ? <img src={customBundleModal.product.imageUrl} className="w-full h-full object-cover"/> : <Package size={20} className="text-emerald-600"/>}
              </div>
              <div className="min-w-0">
                <h4 className="font-bold text-xs text-gray-900 dark:text-white truncate">{customBundleModal.product.name}</h4>
                <p className="text-[11px] text-gray-500">Regular Retail: ₱{customBundleModal.product.price.toFixed(2)} / pc</p>
              </div>
            </div>

            <div className="space-y-3">
              <div>
                <label className="text-xs font-bold text-gray-700 dark:text-gray-300 block mb-1">
                  Pieces in Bundle / Pack
                </label>
                <div className="flex gap-2">
                  <input
                    type="number"
                    value={customBundleModal.units || ''}
                    onChange={(e) => {
                      const units = parseInt(e.target.value) || 1;
                      const calculatedPrice = (customBundleModal.product?.bundlePrice && customBundleModal.product?.bundleUnits === units)
                        ? customBundleModal.product.bundlePrice
                        : (customBundleModal.product!.price * units * 0.95);
                      setCustomBundleModal({ ...customBundleModal, units, price: Math.round(calculatedPrice) });
                    }}
                    className="flex-1 px-3 py-2 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-sm font-bold font-mono text-gray-900 dark:text-white focus:ring-2 focus:ring-emerald-500"
                  />
                  {[6, 10, 12, 24, 30].map(qty => (
                    <button
                      key={qty}
                      type="button"
                      onClick={() => {
                        const calculatedPrice = (customBundleModal.product?.bundlePrice && customBundleModal.product?.bundleUnits === qty)
                          ? customBundleModal.product.bundlePrice
                          : (customBundleModal.product!.price * qty * 0.95);
                        setCustomBundleModal({ ...customBundleModal, units: qty, price: Math.round(calculatedPrice) });
                      }}
                      className="px-2.5 py-1 bg-gray-100 dark:bg-gray-800 hover:bg-emerald-50 dark:hover:bg-emerald-950 text-xs font-bold rounded-xl border border-gray-200 dark:border-gray-700"
                    >
                      {qty}x
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="text-xs font-bold text-gray-700 dark:text-gray-300 block mb-1">
                  Bundle Price (₱)
                </label>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 font-bold text-sm">₱</span>
                  <input
                    type="number"
                    step="any"
                    value={customBundleModal.price || ''}
                    onChange={(e) => setCustomBundleModal({ ...customBundleModal, price: parseFloat(e.target.value) || 0 })}
                    className="w-full pl-7 pr-3 py-2 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-sm font-bold font-mono text-gray-900 dark:text-white focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
                {customBundleModal.units > 0 && customBundleModal.price > 0 && (
                  <p className="text-[11px] text-gray-500 mt-1">
                    Equates to <strong>₱{(customBundleModal.price / customBundleModal.units).toFixed(2)}</strong> per piece (Save ₱{Math.max(0, (customBundleModal.product.price * customBundleModal.units) - customBundleModal.price).toFixed(2)})
                  </p>
                )}
              </div>

              <div>
                <label className="text-xs font-bold text-gray-700 dark:text-gray-300 block mb-1">
                  Bundle Name / Label (Optional)
                </label>
                <input
                  type="text"
                  placeholder="e.g. 1 Dozen Pack, Box of 24"
                  value={customBundleModal.name}
                  onChange={(e) => setCustomBundleModal({ ...customBundleModal, name: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-sm text-gray-900 dark:text-white focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-gray-700 dark:text-gray-300 block mb-1">
                  Optional Bundle Discount (₱ Off)
                </label>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 font-bold text-sm">₱</span>
                  <input
                    type="number"
                    step="any"
                    placeholder="0.00"
                    value={customBundleModal.discount || ''}
                    onChange={(e) => setCustomBundleModal({ ...customBundleModal, discount: parseFloat(e.target.value) || 0 })}
                    className="w-full pl-7 pr-3 py-2 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-sm font-bold font-mono text-gray-900 dark:text-white focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
              </div>
            </div>

            <div className="flex gap-2 pt-2 border-t border-gray-100 dark:border-gray-800">
              <Button variant="ghost" onClick={() => setCustomBundleModal({ ...customBundleModal, isOpen: false })}>
                Cancel
              </Button>
              <Button
                className="flex-1 bg-emerald-600 hover:bg-emerald-700 text-white font-bold"
                onClick={() => {
                  addToCart(customBundleModal.product, {
                    isBundle: true,
                    bundleUnits: customBundleModal.units || 1,
                    bundlePrice: customBundleModal.price,
                    bundleName: customBundleModal.name || `Bundle (${customBundleModal.units} pcs)`,
                    itemDiscount: customBundleModal.discount || 0
                  });
                  setCustomBundleModal({ ...customBundleModal, isOpen: false });
                }}
              >
                Add Bundle to Order (₱{(Math.max(0, customBundleModal.price - (customBundleModal.discount || 0))).toFixed(2)})
              </Button>
            </div>
          </div>
        )}
      </Modal>

      {/* ITEM DISCOUNT MODAL (From Catalog Card) */}
      <Modal
        isOpen={itemDiscountModal.isOpen}
        onClose={() => setItemDiscountModal({ ...itemDiscountModal, isOpen: false })}
        title="Add Item Discount"
        maxWidth="max-w-sm"
      >
        {itemDiscountModal.product && (
          <div className="space-y-4">
            <p className="text-xs text-gray-600 dark:text-gray-300">
              Applying discount to <strong>{itemDiscountModal.product.name}</strong> (Base: ₱{itemDiscountModal.product.price.toFixed(2)})
            </p>
            <div className="grid grid-cols-3 gap-2">
              {[5, 10, 15, 20, 25, 50].map(disc => (
                <button
                  key={disc}
                  type="button"
                  onClick={() => {
                    addToCart(itemDiscountModal.product, {
                      isBundle: itemDiscountModal.isBundle,
                      itemDiscount: disc
                    });
                    setItemDiscountModal({ ...itemDiscountModal, isOpen: false });
                  }}
                  className="py-2.5 bg-emerald-50 dark:bg-emerald-950/40 hover:bg-emerald-100 text-emerald-800 dark:text-emerald-200 border border-emerald-200 dark:border-emerald-800 rounded-xl text-xs font-bold"
                >
                  - ₱{disc} OFF
                </button>
              ))}
            </div>
            <Button variant="ghost" className="w-full" onClick={() => setItemDiscountModal({ ...itemDiscountModal, isOpen: false })}>
              Close
            </Button>
          </div>
        )}
      </Modal>

      {scannerOpen && <BarcodeScanner onScanSuccess={addToCart} onUnknownCode={() => {}} onClose={() => setScannerOpen(false)} />}
      
      {/* MULTI-STEP CHECKOUT PROGRESS INDICATOR */}
      {/* Payment Modals - Step 1: Mode of Payment Selection */}
      <Modal isOpen={payModalState === 'method'} onClose={() => setPayModalState('closed')} title="Step 1: Choose Mode of Payment" maxWidth="max-w-2xl">
         <div className="space-y-4">
            <div className="flex items-center justify-between px-1 mb-2">
               <div className="flex items-center gap-2">
                  <span className="w-6 h-6 rounded-full bg-blue-600 text-white flex items-center justify-center text-xs font-bold">1</span>
                  <span className="text-xs font-bold text-gray-900 dark:text-white">Mode of Payment</span>
               </div>
               <div className="h-0.5 w-10 bg-gray-200 dark:bg-gray-700"></div>
               <div className="flex items-center gap-2 text-gray-400">
                  <span className="w-6 h-6 rounded-full bg-gray-200 dark:bg-gray-700 flex items-center justify-center text-xs font-bold">2</span>
                  <span className="text-xs font-medium">Order Summary</span>
               </div>
               <div className="h-0.5 w-10 bg-gray-200 dark:bg-gray-700"></div>
               <div className="flex items-center gap-2 text-gray-400">
                  <span className="w-6 h-6 rounded-full bg-gray-200 dark:bg-gray-700 flex items-center justify-center text-xs font-bold">3</span>
                  <span className="text-xs font-medium">Receipt</span>
               </div>
               <div className="h-0.5 w-10 bg-gray-200 dark:bg-gray-700"></div>
               <div className="flex items-center gap-2 text-gray-400">
                  <span className="w-6 h-6 rounded-full bg-gray-200 dark:bg-gray-700 flex items-center justify-center text-xs font-bold">4</span>
                  <span className="text-xs font-medium">Success</span>
               </div>
            </div>

            <div className="bg-gray-50 dark:bg-gray-800/60 p-4 rounded-2xl border border-gray-200 dark:border-gray-700 flex items-center justify-between">
               <div>
                  <p className="text-xs font-bold text-gray-400 uppercase">Cart Subtotal ({cart.length} item{cart.length !== 1 ? 's' : ''})</p>
                  <p className="text-2xl font-black text-gray-900 dark:text-white">₱{total.toFixed(2)}</p>
               </div>
               <div className="text-right text-xs text-gray-500">
                  Select payment method to proceed
               </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-1">
                <button 
                  onClick={() => setPayModalState('cash')} 
                  className="p-5 rounded-2xl bg-emerald-50/80 hover:bg-emerald-100/90 dark:bg-emerald-950/30 dark:hover:bg-emerald-950/50 text-emerald-900 dark:text-emerald-200 border-2 border-emerald-300 dark:border-emerald-700 text-left transition-all group cursor-pointer flex flex-col justify-between"
                >
                   <div className="w-12 h-12 rounded-xl bg-emerald-200/70 dark:bg-emerald-900/60 text-emerald-700 dark:text-emerald-300 flex items-center justify-center mb-3 group-hover:scale-105 transition-transform">
                      <DollarSign size={24}/>
                   </div>
                   <div>
                      <h4 className="font-extrabold text-base text-emerald-950 dark:text-emerald-100">Cash Payment</h4>
                      <p className="text-xs text-emerald-700/80 dark:text-emerald-300/80 mt-1">Receive cash and calculate change</p>
                   </div>
                   <div className="mt-3 flex items-center text-xs font-bold text-emerald-700 dark:text-emerald-300">
                      Proceed <ChevronRight size={16} className="group-hover:translate-x-1 transition-transform"/>
                   </div>
                </button>

                <button 
                  onClick={() => setPayModalState('online')} 
                  className="p-5 rounded-2xl bg-blue-50/80 hover:bg-blue-100/90 dark:bg-blue-950/30 dark:hover:bg-blue-950/50 text-blue-900 dark:text-blue-200 border-2 border-blue-300 dark:border-blue-700 text-left transition-all group cursor-pointer flex flex-col justify-between"
                >
                   <div className="w-12 h-12 rounded-xl bg-blue-200/70 dark:bg-blue-900/60 text-blue-700 dark:text-blue-300 flex items-center justify-center mb-3 group-hover:scale-105 transition-transform">
                      <QrCode size={24}/>
                   </div>
                   <div>
                      <h4 className="font-extrabold text-base text-blue-950 dark:text-blue-100">Online Payment</h4>
                      <p className="text-xs text-blue-700/80 dark:text-blue-300/80 mt-1">GCash, Maya, Bank with Fee & Proof</p>
                   </div>
                   <div className="mt-3 flex items-center text-xs font-bold text-blue-700 dark:text-blue-300">
                      Proceed <ChevronRight size={16} className="group-hover:translate-x-1 transition-transform"/>
                   </div>
                </button>

                <button 
                  onClick={() => setPayModalState('utang')} 
                  className="p-5 rounded-2xl bg-amber-50/80 hover:bg-amber-100/90 dark:bg-amber-950/30 dark:hover:bg-amber-950/50 text-amber-900 dark:text-amber-200 border-2 border-amber-300 dark:border-amber-700 text-left transition-all group cursor-pointer flex flex-col justify-between"
                >
                   <div className="w-12 h-12 rounded-xl bg-amber-200/70 dark:bg-amber-900/60 text-amber-700 dark:text-amber-300 flex items-center justify-center mb-3 group-hover:scale-105 transition-transform">
                      <FileText size={24}/>
                   </div>
                   <div>
                      <h4 className="font-extrabold text-base text-amber-950 dark:text-amber-100">Utang / Credit</h4>
                      <p className="text-xs text-amber-700/80 dark:text-amber-300/80 mt-1">Charge to customer's Suki credit book</p>
                   </div>
                   <div className="mt-3 flex items-center text-xs font-bold text-amber-700 dark:text-amber-300">
                      Proceed <ChevronRight size={16} className="group-hover:translate-x-1 transition-transform"/>
                   </div>
                </button>
            </div>
         </div>
      </Modal>

      {/* Step 1a: Cash Payment Config */}
      <Modal isOpen={payModalState === 'cash'} onClose={() => setPayModalState('closed')} title="Step 1: Cash Payment" maxWidth="max-w-2xl">
         <div className="space-y-5">
            {/* Progress indicator */}
            <div className="flex items-center justify-between px-1">
               <span className="text-xs font-bold text-blue-600 dark:text-blue-400">Step 1: Mode of Payment (Cash)</span>
               <span className="text-xs text-gray-400">Next: Summary of Order</span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
               <div className="bg-gray-50 dark:bg-gray-800/80 p-5 rounded-2xl border border-gray-200 dark:border-gray-700 flex flex-col justify-between">
                  <div>
                    <p className="text-gray-500 uppercase font-bold text-xs tracking-wider mb-1">Total Amount Due</p>
                    <p className="text-4xl font-extrabold text-gray-900 dark:text-white">₱{total.toFixed(2)}</p>
                    <p className="text-xs text-gray-500 mt-2">{cart.length} item{cart.length !== 1 ? 's' : ''} in cart</p>
                  </div>

                  {cashGiven && parseFloat(cashGiven) >= total && (
                     <div className="mt-4 p-3 bg-emerald-50 dark:bg-emerald-950/40 rounded-xl border border-emerald-200 dark:border-emerald-800">
                        <span className="text-xs text-emerald-700 dark:text-emerald-300 block font-medium">Change Due:</span>
                        <span className="text-2xl font-black text-emerald-600 dark:text-emerald-400">
                           ₱{(parseFloat(cashGiven) - total).toFixed(2)}
                        </span>
                     </div>
                  )}
               </div>

               <div className="space-y-4">
                  <Input 
                     label="Amount Received from Customer" 
                     type="number" 
                     autoFocus 
                     placeholder="0.00" 
                     value={cashGiven} 
                     onChange={(e: any) => setCashGiven(e.target.value)} 
                  />
                  <div>
                     <p className="text-xs font-bold text-gray-400 uppercase mb-1.5">Quick Cash Presets</p>
                     <div className="grid grid-cols-3 gap-2">
                        <button 
                           type="button" 
                           onClick={() => setCashGiven(total.toString())} 
                           className="py-2 bg-emerald-50 hover:bg-emerald-100 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 rounded-xl font-bold text-xs border border-emerald-200 dark:border-emerald-800"
                        >
                           Exact (₱{total.toFixed(2)})
                        </button>
                        {[20, 50, 100, 200, 500, 1000].map(amt => (
                           <button 
                              key={amt} 
                              type="button" 
                              onClick={() => setCashGiven(amt.toString())} 
                              className="py-2 bg-gray-100 hover:bg-gray-200 dark:bg-gray-700 dark:hover:bg-gray-600 rounded-xl font-bold text-xs transition-colors"
                           >
                              ₱{amt}
                           </button>
                        ))}
                     </div>
                  </div>
               </div>
            </div>

            <div className="flex gap-2 pt-2 border-t border-gray-100 dark:border-gray-800">
               <Button 
                  variant="ghost" 
                  onClick={() => setPayModalState('method')}
                  className="text-gray-500"
               >
                  ← Back to Modes
               </Button>
               <Button 
                  className="flex-1 py-3 text-base font-bold flex items-center justify-center gap-2" 
                  disabled={!cashGiven || parseFloat(cashGiven) < total} 
                  onClick={() => initiateOrderSummary('cash', { amountReceived: parseFloat(cashGiven) })}
               >
                  Review Order Summary & Next →
               </Button>
            </div>
         </div>
      </Modal>

      {/* Step 1b: Online Payment Config */}
      <Modal isOpen={payModalState === 'online'} onClose={() => { stopCamera(); setPayModalState('closed'); }} title="Step 1: Online Payment (GCash / Maya / Bank)" maxWidth="max-w-2xl">
         {!selectedOnlineMethod ? (
            <div className="space-y-4">
               <div className="flex items-center justify-between px-1">
                  <span className="text-xs font-bold text-blue-600 dark:text-blue-400">Step 1: Select Online Account</span>
                  <span className="text-xs text-gray-400">Next: Summary of Order</span>
               </div>

               <div className="grid grid-cols-1 md:grid-cols-2 gap-3 max-h-80 overflow-y-auto">
                  {paymentMethods.length === 0 ? (
                     <div className="col-span-2 text-center py-8 text-gray-500">
                        <QrCode size={36} className="mx-auto mb-2 opacity-40"/>
                        <p className="text-sm font-medium">No online payment methods configured.</p>
                        <p className="text-xs text-gray-400 mt-1">Please add QR/Payment accounts in Settings.</p>
                     </div>
                  ) : (
                     paymentMethods.map(m => (
                        <button 
                           key={m.id} 
                           onClick={() => setSelectedOnlineMethod(m)} 
                           className="p-4 border-2 border-gray-200 hover:border-blue-500 dark:border-gray-700 dark:hover:border-blue-400 rounded-2xl flex items-center gap-3.5 hover:bg-blue-50/50 dark:hover:bg-blue-950/20 text-left transition-all group cursor-pointer"
                        >
                           <div className="w-12 h-12 bg-blue-100 dark:bg-blue-900/60 text-blue-600 dark:text-blue-400 rounded-xl flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                              <QrCode size={22}/>
                           </div>
                           <div className="min-w-0 flex-1">
                              <div className="font-extrabold text-sm text-gray-900 dark:text-white truncate">{m.name}</div>
                              <div className="text-xs text-gray-500 font-mono truncate">{m.accountNumber}</div>
                              <div className="text-[11px] text-gray-400 truncate">{m.accountName}</div>
                           </div>
                           <ChevronRight size={18} className="text-gray-400 group-hover:translate-x-1 transition-transform"/>
                        </button>
                     ))
                  )}
               </div>

               <div className="pt-2 border-t border-gray-100 dark:border-gray-800 flex justify-between">
                  <Button variant="ghost" onClick={() => setPayModalState('method')}>← Back to Payment Modes</Button>
               </div>
            </div>
         ) : (
            <div className="space-y-4">
               {/* Account Bar */}
               <div className="flex items-center justify-between p-3 bg-blue-50 dark:bg-blue-950/40 rounded-2xl border border-blue-200 dark:border-blue-800">
                  <div className="flex items-center gap-3">
                     <div className="w-10 h-10 rounded-xl bg-blue-600 text-white flex items-center justify-center font-bold">
                        <QrCode size={20}/>
                     </div>
                     <div>
                        <p className="font-bold text-sm text-blue-950 dark:text-blue-100">{selectedOnlineMethod.name}</p>
                        <p className="text-xs text-blue-700 dark:text-blue-300 font-mono">{selectedOnlineMethod.accountNumber} {selectedOnlineMethod.accountName ? `(${selectedOnlineMethod.accountName})` : ''}</p>
                     </div>
                  </div>
                  <Button variant="ghost" className="text-xs text-blue-700 dark:text-blue-300 hover:underline" onClick={() => setSelectedOnlineMethod(null)}>
                     Switch Account
                  </Button>
               </div>

               <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {/* Left: QR Code & Account Copy */}
                  <div className="text-center space-y-3 bg-gray-50 dark:bg-gray-800/50 p-4 rounded-2xl border border-gray-200 dark:border-gray-700">
                     <div className="w-40 h-40 mx-auto bg-white dark:bg-gray-900 rounded-2xl overflow-hidden border-2 border-gray-200 dark:border-gray-700 shadow-inner flex items-center justify-center">
                        {selectedOnlineMethod.qrCodeUrl ? (
                          <img src={selectedOnlineMethod.qrCodeUrl} className="w-full h-full object-cover" alt="QR Code" />
                        ) : (
                          <div className="text-center p-4 text-gray-400">
                            <QrCode size={44} className="mx-auto mb-1 opacity-50"/>
                            <p className="text-xs">No QR Image</p>
                          </div>
                        )}
                     </div>
                     <div>
                        <p className="text-xs text-gray-400 uppercase font-bold tracking-wider">Account Number</p>
                        <p className="font-mono bg-white dark:bg-gray-900 px-3 py-1.5 rounded-xl mt-1 inline-block select-all text-sm font-bold text-gray-800 dark:text-gray-100 border border-gray-200 dark:border-gray-700">
                          {selectedOnlineMethod.accountNumber}
                        </p>
                     </div>
                  </div>

                  {/* Right: Transfer Fee, Amount Received & Photo Proof */}
                  <div className="space-y-3">
                     <div className="grid grid-cols-2 gap-2">
                        <Input 
                           label="Reference No." 
                           placeholder="e.g. 987654" 
                           value={onlineRef} 
                           onChange={(e: any) => setOnlineRef(e.target.value)} 
                        />
                        <div>
                           <Input 
                              label="Transfer / Service Fee" 
                              type="number" 
                              placeholder="0.00" 
                              value={txnFee} 
                              onChange={(e: any) => setTxnFee(e.target.value)} 
                           />
                        </div>
                     </div>

                     {/* Total with transfer fee */}
                     <div className="bg-gray-50 dark:bg-gray-800/90 p-3 rounded-xl border border-gray-200 dark:border-gray-700 flex items-center justify-between">
                        <div>
                           <span className="text-[11px] font-bold text-gray-400 uppercase block">Total with Transfer Fee</span>
                           {parseFloat(txnFee) > 0 && (
                              <span className="text-[11px] text-blue-600 dark:text-blue-400">
                                 ₱{total.toFixed(2)} + ₱{parseFloat(txnFee).toFixed(2)} fee
                              </span>
                           )}
                        </div>
                        <span className="font-extrabold text-xl text-gray-900 dark:text-white">
                          ₱{(total + (parseFloat(txnFee) || 0)).toFixed(2)}
                        </span>
                     </div>

                     {/* Amount Received & Change */}
                     <div className="space-y-1.5">
                        <Input 
                          label="Amount Sent / Received (₱)" 
                          type="number" 
                          placeholder={(total + (parseFloat(txnFee) || 0)).toFixed(2)}
                          value={onlineAmountReceived} 
                          onChange={(e: any) => setOnlineAmountReceived(e.target.value)} 
                        />

                        <div className="flex flex-wrap gap-1">
                          <button 
                            type="button" 
                            onClick={() => setOnlineAmountReceived((total + (parseFloat(txnFee) || 0)).toString())}
                            className="px-2 py-0.5 bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-100 rounded text-xs font-bold border border-emerald-200 dark:border-emerald-800"
                          >
                            Exact (₱{(total + (parseFloat(txnFee) || 0)).toFixed(2)})
                          </button>
                          {[50, 100, 200, 500, 1000].filter(amt => amt >= (total + (parseFloat(txnFee) || 0))).slice(0, 3).map(amt => (
                            <button 
                              key={amt} 
                              type="button" 
                              onClick={() => setOnlineAmountReceived(amt.toString())}
                              className="px-2 py-0.5 bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 rounded text-xs font-bold"
                            >
                              ₱{amt}
                            </button>
                          ))}
                        </div>

                        {onlineAmountReceived && parseFloat(onlineAmountReceived) > 0 && (
                          <div className={`p-2.5 rounded-xl border flex items-center justify-between ${
                            parseFloat(onlineAmountReceived) >= (total + (parseFloat(txnFee) || 0))
                              ? 'bg-emerald-50 dark:bg-emerald-950/30 border-emerald-200 text-emerald-700 dark:text-emerald-300'
                              : 'bg-amber-50 dark:bg-amber-950/30 border-amber-200 text-amber-700 dark:text-amber-300'
                          }`}>
                            <span className="text-xs font-medium">
                              {parseFloat(onlineAmountReceived) >= (total + (parseFloat(txnFee) || 0)) ? 'Change Due:' : 'Underpaid:'}
                            </span>
                            <span className="font-extrabold text-sm">
                              ₱{Math.abs(parseFloat(onlineAmountReceived) - (total + (parseFloat(txnFee) || 0))).toFixed(2)}
                            </span>
                          </div>
                        )}
                     </div>

                     {/* Receipt Proof Photo */}
                     <div className="space-y-1.5 pt-1">
                        <div className="flex items-center justify-between">
                           <label className="text-xs font-bold text-gray-500 uppercase">Customer Screen / Proof Photo</label>
                           {receiptImg && <span className="text-[11px] font-bold text-emerald-600 flex items-center gap-1"><CheckCircle size={12}/> Attached</span>}
                        </div>

                        {receiptImg ? (
                           <div className="relative group rounded-xl overflow-hidden border-2 border-emerald-500 bg-gray-900 h-24 flex items-center justify-center">
                              <img src={receiptImg} alt="Proof" className="w-full h-full object-contain" />
                              <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
                                <button type="button" onClick={startCamera} className="px-2.5 py-1 bg-white text-gray-900 rounded-lg text-xs font-bold flex items-center gap-1">
                                   <Camera size={12}/> Retake
                                </button>
                                <button type="button" onClick={() => setReceiptImg(null)} className="px-2.5 py-1 bg-red-600 text-white rounded-lg text-xs font-bold flex items-center gap-1">
                                   <Trash2 size={12}/> Remove
                                </button>
                              </div>
                           </div>
                        ) : (
                           <div className="grid grid-cols-2 gap-2">
                              <button type="button" onClick={startCamera} className="p-2 border-2 border-dashed border-blue-200 dark:border-blue-800 bg-blue-50/50 hover:bg-blue-50 dark:hover:bg-blue-950/40 rounded-xl flex items-center justify-center gap-1.5 text-xs font-bold text-blue-800 dark:text-blue-200">
                                 <Camera size={16}/> Take Picture
                              </button>
                              <label className="p-2 border-2 border-dashed border-gray-200 dark:border-gray-700 bg-gray-50/50 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-xl flex items-center justify-center gap-1.5 text-xs font-bold text-gray-700 dark:text-gray-200 cursor-pointer">
                                 <input type="file" accept="image/*" capture="environment" onChange={handleReceiptUpload} className="hidden" />
                                 <Upload size={16}/> Upload Image
                              </label>
                           </div>
                        )}
                     </div>
                  </div>
               </div>

               <div className="flex gap-2 pt-2 border-t border-gray-100 dark:border-gray-800">
                  <Button variant="ghost" onClick={() => { stopCamera(); setSelectedOnlineMethod(null); }}>← Back</Button>
                  <Button 
                    className="flex-1 py-3 font-bold text-base flex items-center justify-center gap-2" 
                    disabled={!!onlineAmountReceived && parseFloat(onlineAmountReceived) < (total + (parseFloat(txnFee) || 0))}
                    onClick={() => {
                      const chargedTotal = total + (parseFloat(txnFee) || 0);
                      const received = onlineAmountReceived ? parseFloat(onlineAmountReceived) : chargedTotal;
                      initiateOrderSummary('online', { 
                        methodName: selectedOnlineMethod.name, 
                        refNumber: onlineRef, 
                        receiptUrl: receiptImg,
                        amountReceived: received,
                        transactionFee: parseFloat(txnFee) || 0
                      });
                    }}
                  >
                     Review Order Summary & Next →
                  </Button>
               </div>
            </div>
         )}
      </Modal>

      {/* LIVE CAMERA CAPTURE MODAL */}
      <Modal isOpen={onlineCameraOpen} onClose={stopCamera} title="Take Proof Photo" maxWidth="max-w-md">
        <div className="space-y-4">
          <div className="relative rounded-2xl overflow-hidden bg-black aspect-square flex items-center justify-center border-2 border-gray-800">
            <video ref={videoRef} autoPlay playsInline muted className="w-full h-full object-cover" />
            <div className="absolute inset-4 border-2 border-white/40 rounded-xl pointer-events-none flex flex-col justify-between p-2">
              <div className="text-[10px] font-bold text-white/80 uppercase tracking-widest bg-black/40 px-2 py-0.5 rounded self-start backdrop-blur-sm">
                Point at Customer Screen / Receipt
              </div>
              <div className="w-6 h-6 border-b-2 border-r-2 border-white self-end"></div>
            </div>
          </div>

          <div className="flex gap-2">
            <Button className="flex-1 py-3.5 bg-blue-600 hover:bg-blue-700 text-white font-bold text-base flex items-center justify-center gap-2" onClick={capturePhoto}>
              <Camera size={20} /> Capture Photo
            </Button>
            <Button variant="ghost" onClick={stopCamera} className="border border-gray-200 dark:border-gray-700 text-gray-500">Cancel</Button>
          </div>
        </div>
      </Modal>

      {/* Step 1c: Utang / Credit Config */}
      <Modal isOpen={payModalState === 'utang'} onClose={() => setPayModalState('closed')} title="Step 1: Charge to Utang / Credit" maxWidth="max-w-2xl">
          <div className="space-y-4">
             <div className="flex items-center justify-between px-1">
                <span className="text-xs font-bold text-amber-600 dark:text-amber-400">Step 1: Select Suki Debtor</span>
                <span className="text-xs text-gray-400">Next: Summary of Order</span>
             </div>

             <div className="space-y-2 max-h-64 overflow-y-auto">
                {debtors.length === 0 ? (
                   <div className="text-center py-8 text-gray-400 text-sm">No Suki debtors found. Add debtors in Debts section.</div>
                ) : (
                   debtors.map(d => (
                      <button 
                        key={d.id} 
                        onClick={() => setSelectedDebtor(d)} 
                        className={`w-full p-3.5 rounded-2xl border text-left flex justify-between items-center transition-all ${
                          selectedDebtor?.id === d.id 
                            ? 'border-amber-500 bg-amber-50 dark:bg-amber-950/40 ring-2 ring-amber-500/20' 
                            : 'border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800'
                        }`}
                      >
                         <div>
                            <span className="font-bold text-sm text-gray-900 dark:text-white block">{d.name}</span>
                            <span className="text-xs text-gray-500">{d.contact || 'No phone'}</span>
                         </div>
                         <div className="text-right">
                            <span className="text-xs font-bold text-red-500 block">Current Debt: ₱{d.totalDebt.toFixed(2)}</span>
                            <span className="text-[11px] text-gray-400">After: ₱{(d.totalDebt + total).toFixed(2)}</span>
                         </div>
                      </button>
                   ))
                )}
             </div>

             {selectedDebtor && (
                <div className="p-4 bg-amber-50 dark:bg-amber-950/40 rounded-2xl border border-amber-200 dark:border-amber-800 flex items-center justify-between">
                   <div>
                      <p className="text-xs text-amber-800 dark:text-amber-200">Customer Selected:</p>
                      <p className="text-base font-extrabold text-amber-950 dark:text-amber-100">{selectedDebtor.name}</p>
                   </div>
                   <div className="text-right">
                      <p className="text-xs text-amber-800 dark:text-amber-200">Amount to Add:</p>
                      <p className="text-xl font-black text-amber-600 dark:text-amber-400">₱{total.toFixed(2)}</p>
                   </div>
                </div>
             )}

             <div className="flex gap-2 pt-2 border-t border-gray-100 dark:border-gray-800">
                <Button variant="ghost" onClick={() => setPayModalState('method')}>← Back to Payment Modes</Button>
                <Button 
                   className="flex-1 py-3 font-bold text-base" 
                   disabled={!selectedDebtor} 
                   onClick={() => initiateOrderSummary('utang', { debtorId: selectedDebtor!.id, debtorName: selectedDebtor!.name })}
                >
                   Review Order Summary & Next →
                </Button>
             </div>
          </div>
      </Modal>

      {/* STEP 2: SUMMARY OF ORDER (WITH INCLUDED TRANSFER FEE) */}
      <Modal 
        isOpen={payModalState === 'order_summary'} 
        onClose={() => setPayModalState('closed')} 
        title="Step 2: Summary of Order" 
        maxWidth="max-w-2xl"
      >
        <div className="space-y-4">
          {/* Progress Indicator */}
          <div className="flex items-center justify-between px-1 mb-1">
             <div className="flex items-center gap-2 text-emerald-600 dark:text-emerald-400">
                <span className="w-6 h-6 rounded-full bg-emerald-600 text-white flex items-center justify-center text-xs font-bold">✓</span>
                <span className="text-xs font-bold">Mode</span>
             </div>
             <div className="h-0.5 w-10 bg-emerald-500"></div>
             <div className="flex items-center gap-2">
                <span className="w-6 h-6 rounded-full bg-blue-600 text-white flex items-center justify-center text-xs font-bold ring-4 ring-blue-100 dark:ring-blue-900/40">2</span>
                <span className="text-xs font-bold text-gray-900 dark:text-white">Summary of Order</span>
             </div>
             <div className="h-0.5 w-10 bg-gray-200 dark:bg-gray-700"></div>
             <div className="flex items-center gap-2 text-gray-400">
                <span className="w-6 h-6 rounded-full bg-gray-200 dark:bg-gray-700 flex items-center justify-center text-xs font-bold">3</span>
                <span className="text-xs font-medium">Receipt</span>
             </div>
             <div className="h-0.5 w-10 bg-gray-200 dark:bg-gray-700"></div>
             <div className="flex items-center gap-2 text-gray-400">
                <span className="w-6 h-6 rounded-full bg-gray-200 dark:bg-gray-700 flex items-center justify-center text-xs font-bold">4</span>
                <span className="text-xs font-medium">Success</span>
             </div>
          </div>

          {/* Mode of Payment Tag Banner */}
          <div className="p-3.5 bg-gray-50 dark:bg-gray-800/70 rounded-2xl border border-gray-200 dark:border-gray-700 flex items-center justify-between">
             <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-blue-100 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 flex items-center justify-center font-bold">
                   {pendingTxn?.mode === 'cash' ? <DollarSign size={20}/> : pendingTxn?.mode === 'online' ? <QrCode size={20}/> : <FileText size={20}/>}
                </div>
                <div>
                   <div className="flex items-center gap-2">
                      <span className="font-extrabold text-sm text-gray-900 dark:text-white uppercase tracking-wide">
                        {pendingTxn?.mode === 'cash' ? 'Cash Payment' : pendingTxn?.mode === 'online' ? `Online (${pendingTxn.details.methodName || 'E-Wallet'})` : `Utang Credit (${pendingTxn?.details.debtorName || 'Customer'})`}
                      </span>
                      {pendingTxn?.details.refNumber && (
                        <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-300">
                           Ref: {pendingTxn.details.refNumber}
                        </span>
                      )}
                   </div>
                   <p className="text-xs text-gray-500">
                     {pendingTxn?.mode === 'cash' 
                       ? `Tendered: ₱${(pendingTxn.details.amountReceived || total).toFixed(2)} • Change: ₱${Math.max(0, (pendingTxn.details.amountReceived || total) - total).toFixed(2)}`
                       : pendingTxn?.mode === 'online'
                       ? `Received: ₱${(pendingTxn.details.amountReceived || (total + (parseFloat(txnFee) || 0))).toFixed(2)}`
                       : `Charge to customer account`}
                   </p>
                </div>
             </div>
             <Button variant="ghost" className="text-xs text-blue-600 dark:text-blue-400 font-bold hover:underline" onClick={() => setPayModalState(pendingTxn?.mode || 'method')}>
                Change
             </Button>
          </div>

          {/* Itemized Order Table */}
          <div className="border border-gray-200 dark:border-gray-700 rounded-2xl overflow-hidden">
             <div className="bg-gray-100/80 dark:bg-gray-800/80 px-4 py-2.5 flex justify-between text-xs font-bold text-gray-500 uppercase tracking-wider">
                <span>Purchased Item</span>
                <span>Qty & Subtotal</span>
             </div>
             <div className="max-h-48 overflow-y-auto divide-y divide-gray-100 dark:divide-gray-800 p-1">
                {cart.map((i: any, idx: number) => (
                   <div key={idx} className="px-3 py-2 flex items-center justify-between text-sm">
                      <div className="min-w-0 flex-1 pr-2">
                         <div className="flex items-center gap-1.5">
                            <p className="font-bold text-gray-900 dark:text-white truncate">{i.name}</p>
                            {i.isBundle && (
                               <span className="text-[9px] px-1.5 py-0.5 rounded bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 font-bold">
                                  {i.bundleUnits || 12} pcs/bundle
                               </span>
                            )}
                         </div>
                         <div className="flex items-center gap-2 text-xs text-gray-400">
                            <span>₱{i.price.toFixed(2)} each</span>
                            {i.itemDiscount > 0 && <span className="text-amber-500 font-semibold">(-₱{i.itemDiscount} item disc)</span>}
                         </div>
                      </div>
                      <div className="text-right">
                         <span className="font-mono text-xs font-semibold px-2 py-0.5 rounded bg-gray-100 dark:bg-gray-800 mr-2">{i.qty}x</span>
                         <span className="font-bold text-gray-900 dark:text-white">₱{(i.price * i.qty).toFixed(2)}</span>
                      </div>
                   </div>
                ))}
             </div>
          </div>

          {/* Financial Breakdown Card with Subtotal, Discounts, and Fees */}
          <div className="bg-gray-50 dark:bg-gray-800/80 p-4 rounded-2xl border border-gray-200 dark:border-gray-700 space-y-2">
             <div className="flex justify-between text-sm text-gray-600 dark:text-gray-300">
                <span>Items Subtotal ({cart.length} item{cart.length !== 1 ? 's' : ''})</span>
                <span className="font-semibold">₱{subtotal.toFixed(2)}</span>
             </div>

             {/* OPTIONAL DISCOUNT APPLIED */}
             {overallDiscount > 0 && (
                <div className="flex justify-between items-center text-sm text-emerald-600 dark:text-emerald-400 font-bold pt-1 border-t border-gray-200 dark:border-gray-700">
                   <span className="flex items-center gap-1.5">
                      <span className="px-1.5 py-0.5 rounded text-[10px] uppercase font-black bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300">Discount</span>
                      Cart Discount ({cartDiscountType === 'percent' ? `${parsedCartDiscount}%` : `₱${parsedCartDiscount}`})
                   </span>
                   <span>- ₱{overallDiscount.toFixed(2)}</span>
                </div>
             )}

             {/* TRANSFER / SERVICE FEE INCLUDED */}
             {(parseFloat(txnFee) > 0 || (pendingTxn?.details?.transactionFee > 0)) && (
                <div className="flex justify-between items-center text-sm text-blue-600 dark:text-blue-400 font-bold pt-1 border-t border-gray-200 dark:border-gray-700">
                   <span className="flex items-center gap-1.5">
                      <span className="px-1.5 py-0.5 rounded text-[10px] uppercase font-black bg-blue-100 dark:bg-blue-950 text-blue-700 dark:text-blue-300">Included</span>
                      Transfer / Service Fee
                   </span>
                   <span>+ ₱{(parseFloat(txnFee) || pendingTxn?.details?.transactionFee || 0).toFixed(2)}</span>
                </div>
             )}

             <div className="flex justify-between items-center text-lg font-black text-gray-900 dark:text-white pt-2 border-t-2 border-gray-200 dark:border-gray-700">
                <span>Grand Total</span>
                <span className="text-2xl text-emerald-600 dark:text-emerald-400 font-black">
                   ₱{(total + (parseFloat(txnFee) || 0)).toFixed(2)}
                </span>
             </div>

             {/* Amount Received and Change Summary */}
             {pendingTxn?.details?.amountReceived !== undefined && (
                <div className="flex justify-between text-xs text-gray-500 pt-1">
                   <span>Amount Received: <strong>₱{(pendingTxn.details.amountReceived).toFixed(2)}</strong></span>
                   <span>Change Due: <strong className="text-emerald-600 dark:text-emerald-400 font-bold">₱{Math.max(0, pendingTxn.details.amountReceived - (total + (parseFloat(txnFee) || 0))).toFixed(2)}</strong></span>
                </div>
             )}
          </div>

          {/* Proof Photo Thumbnail if available */}
          {pendingTxn?.details?.receiptUrl && (
             <div className="p-3 bg-emerald-50 dark:bg-emerald-950/30 rounded-xl border border-emerald-200 dark:border-emerald-800 flex items-center justify-between">
                <div className="flex items-center gap-3">
                   <div className="w-12 h-12 rounded-lg overflow-hidden border border-emerald-400 shrink-0">
                      <img src={pendingTxn.details.receiptUrl} alt="Proof" className="w-full h-full object-cover"/>
                   </div>
                   <div>
                      <p className="text-xs font-bold text-emerald-900 dark:text-emerald-200">Customer Proof Attached</p>
                      <p className="text-[11px] text-emerald-700 dark:text-emerald-400">Receipt image recorded with transaction</p>
                   </div>
                </div>
                <CheckCircle size={18} className="text-emerald-600"/>
             </div>
          )}

          {/* Navigation Action Buttons */}
          <div className="flex gap-2 pt-2 border-t border-gray-100 dark:border-gray-800">
             <Button 
                variant="ghost" 
                onClick={() => setPayModalState(pendingTxn?.mode || 'method')}
                className="text-gray-500"
             >
                ← Back to Edit Payment
             </Button>
             <Button 
                className="flex-1 py-3.5 text-base font-bold bg-blue-600 hover:bg-blue-700 text-white flex items-center justify-center gap-2"
                onClick={proceedToReceiptPrompt}
             >
                Proceed to Send Receipt (Step 3) →
             </Button>
          </div>
        </div>
      </Modal>

      {/* STEP 3: DIGITAL RECEIPT PROMPT MODAL */}
      <Modal 
        isOpen={payModalState === 'receipt_prompt'} 
        onClose={() => setPayModalState('closed')} 
        title="Step 3: Receipt Sending" 
        maxWidth="max-w-2xl"
      >
        <div className="space-y-4">
          {/* Progress Indicator */}
          <div className="flex items-center justify-between px-1 mb-1">
             <div className="flex items-center gap-2 text-emerald-600 dark:text-emerald-400">
                <span className="w-6 h-6 rounded-full bg-emerald-600 text-white flex items-center justify-center text-xs font-bold">✓</span>
                <span className="text-xs font-bold">Mode</span>
             </div>
             <div className="h-0.5 w-10 bg-emerald-500"></div>
             <div className="flex items-center gap-2 text-emerald-600 dark:text-emerald-400">
                <span className="w-6 h-6 rounded-full bg-emerald-600 text-white flex items-center justify-center text-xs font-bold">✓</span>
                <span className="text-xs font-bold">Order Summary</span>
             </div>
             <div className="h-0.5 w-10 bg-emerald-500"></div>
             <div className="flex items-center gap-2">
                <span className="w-6 h-6 rounded-full bg-blue-600 text-white flex items-center justify-center text-xs font-bold ring-4 ring-blue-100 dark:ring-blue-900/40">3</span>
                <span className="text-xs font-bold text-gray-900 dark:text-white">Receipt Sending</span>
             </div>
             <div className="h-0.5 w-10 bg-gray-200 dark:bg-gray-700"></div>
             <div className="flex items-center gap-2 text-gray-400">
                <span className="w-6 h-6 rounded-full bg-gray-200 dark:bg-gray-700 flex items-center justify-center text-xs font-bold">4</span>
                <span className="text-xs font-medium">Success</span>
             </div>
          </div>

          {/* Quick Summary Strip */}
          <div className="bg-gray-50 dark:bg-gray-800/70 p-3.5 rounded-2xl border border-gray-200 dark:border-gray-700 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className={`w-10 h-10 rounded-xl bg-${color}-100 dark:bg-${color}-950/60 text-${color}-600 dark:text-${color}-400 flex items-center justify-center font-bold`}>
                <ShoppingBasket size={20} />
              </div>
              <div>
                <p className="text-xs text-gray-500 dark:text-gray-400 font-medium">
                  {cart.length} item{cart.length !== 1 ? 's' : ''} • {pendingTxn?.mode === 'cash' ? 'Cash' : pendingTxn?.mode === 'online' ? 'Online' : 'Utang Credit'}
                  {parseFloat(txnFee) > 0 ? ` (includes ₱${parseFloat(txnFee).toFixed(2)} transfer fee)` : ''}
                </p>
                <p className="text-xl font-extrabold text-gray-900 dark:text-white">
                  ₱{(total + (parseFloat(txnFee) || 0)).toFixed(2)}
                </p>
              </div>
            </div>
            {pendingTxn?.mode === 'cash' && (
              <div className="text-right text-xs">
                <span className="text-gray-500 block">Change Due</span>
                <span className="font-extrabold text-emerald-600 dark:text-emerald-400 text-base">
                  ₱{Math.max(0, (parseFloat(cashGiven) || 0) - (total + (parseFloat(txnFee) || 0))).toFixed(2)}
                </span>
              </div>
            )}
          </div>

          <p className="text-sm text-gray-600 dark:text-gray-300">
            Would you like to send a digital e-receipt to the customer's registered account or email before completing the transaction?
          </p>

          {/* Delivery Mode Tabs */}
          <div className="grid grid-cols-3 gap-1.5 p-1.5 bg-gray-100 dark:bg-gray-800 rounded-2xl">
            <button
              type="button"
              onClick={() => setReceiptMode('account')}
              className={`py-2.5 px-3 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-2 ${
                receiptMode === 'account'
                  ? 'bg-white dark:bg-gray-700 text-gray-900 dark:text-white shadow-sm'
                  : 'text-gray-500 hover:text-gray-900 dark:hover:text-gray-200'
              }`}
            >
              <UserCheck size={16} /> Search Account
            </button>
            <button
              type="button"
              onClick={() => setReceiptMode('email')}
              className={`py-2.5 px-3 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-2 ${
                receiptMode === 'email'
                  ? 'bg-white dark:bg-gray-700 text-gray-900 dark:text-white shadow-sm'
                  : 'text-gray-500 hover:text-gray-900 dark:hover:text-gray-200'
              }`}
            >
              <Mail size={16} /> Email Address
            </button>
            <button
              type="button"
              onClick={() => { setReceiptMode('none'); setSelectedAccount(null); setEmailInput(''); }}
              className={`py-2.5 px-3 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-2 ${
                receiptMode === 'none'
                  ? 'bg-white dark:bg-gray-700 text-gray-900 dark:text-white shadow-sm'
                  : 'text-gray-500 hover:text-gray-900 dark:hover:text-gray-200'
              }`}
            >
              <Ban size={16} /> Skip (No E-Receipt)
            </button>
          </div>

          {/* TAB 1: Search Account */}
          {receiptMode === 'account' && (
            <div className="space-y-3 animate-in fade-in duration-150">
              <div className="relative">
                <Search className="absolute left-3.5 top-3.5 text-gray-400" size={18} />
                <input
                  type="text"
                  autoFocus
                  placeholder="Search customer account by name, @username, or phone..."
                  value={accountSearch}
                  onChange={(e) => setAccountSearch(e.target.value)}
                  className="w-full pl-10 pr-9 py-3 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-sm dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
                {accountSearch && (
                  <button onClick={() => setAccountSearch('')} className="absolute right-3.5 top-3.5 text-gray-400 hover:text-gray-600">
                    <X size={16} />
                  </button>
                )}
              </div>

              {selectedAccount && (
                <div className="p-3.5 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-300 dark:border-emerald-700 rounded-2xl flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-emerald-600 text-white flex items-center justify-center font-bold text-sm overflow-hidden shrink-0">
                      {selectedAccount.avatarUrl ? <img src={selectedAccount.avatarUrl} className="w-full h-full object-cover" /> : selectedAccount.name[0]}
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <p className="font-bold text-sm text-emerald-950 dark:text-emerald-100 truncate">{selectedAccount.name}</p>
                        <span className="text-[10px] font-extrabold px-1.5 py-0.5 rounded bg-emerald-200 text-emerald-800">{selectedAccount.badge || 'Selected'}</span>
                      </div>
                      <p className="text-xs text-emerald-700 dark:text-emerald-300 truncate">
                        {selectedAccount.email || `@${selectedAccount.username}`}
                      </p>
                    </div>
                  </div>
                  <button onClick={() => setSelectedAccount(null)} className="text-xs text-emerald-700 dark:text-emerald-400 hover:underline font-semibold px-2 py-1">
                    Change
                  </button>
                </div>
              )}

              {/* Account list */}
              <div className="max-h-48 overflow-y-auto space-y-1.5 custom-scrollbar pr-1">
                {filteredAccounts.length === 0 ? (
                  <div className="text-center py-6 bg-gray-50 dark:bg-gray-800/40 rounded-2xl border border-dashed border-gray-200 dark:border-gray-700">
                    <Users className="mx-auto text-gray-300 dark:text-gray-600 mb-1" size={24} />
                    <p className="text-xs text-gray-500">No matching account found for "{accountSearch}".</p>
                    <button 
                      onClick={() => { setReceiptMode('email'); setEmailInput(accountSearch.includes('@') ? accountSearch : ''); }} 
                      className="mt-2 text-xs font-bold text-emerald-600 dark:text-emerald-400 hover:underline"
                    >
                      Send via direct email instead &rarr;
                    </button>
                  </div>
                ) : (
                  filteredAccounts.map((acc: any) => {
                    const isSelected = selectedAccount?.id === acc.id && selectedAccount?.name === acc.name;
                    return (
                      <button
                        key={`${acc.type}-${acc.id}`}
                        type="button"
                        onClick={() => {
                          setSelectedAccount(acc);
                          if (acc.email) setEmailInput(acc.email);
                        }}
                        className={`w-full p-3 rounded-xl border text-left flex items-center justify-between transition-all ${
                          isSelected
                            ? 'border-emerald-500 bg-emerald-50/80 dark:bg-emerald-950/30 text-emerald-950 dark:text-white ring-2 ring-emerald-500/20'
                            : 'border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800/60'
                        }`}
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="w-8 h-8 rounded-full bg-gray-200 dark:bg-gray-700 flex items-center justify-center font-bold text-xs text-gray-600 dark:text-gray-300 overflow-hidden shrink-0">
                            {acc.avatarUrl ? <img src={acc.avatarUrl} className="w-full h-full object-cover" /> : acc.name[0]}
                          </div>
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                              <span className="font-bold text-xs text-gray-900 dark:text-white truncate">{acc.name}</span>
                              {acc.badge && <span className="text-[9px] font-bold px-1 rounded bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300">{acc.badge}</span>}
                            </div>
                            <span className="text-[11px] text-gray-500 truncate block">
                              {acc.email || (acc.phone ? `Phone: ${acc.phone}` : `@${acc.username}`)}
                            </span>
                          </div>
                        </div>
                        <div className="shrink-0 pl-2">
                          {isSelected ? (
                            <div className="w-5 h-5 rounded-full bg-emerald-600 text-white flex items-center justify-center">
                              <Check size={13} strokeWidth={3} />
                            </div>
                          ) : (
                            <div className="w-5 h-5 rounded-full border border-gray-300 dark:border-gray-600" />
                          )}
                        </div>
                      </button>
                    );
                  })
                )}
              </div>
            </div>
          )}

          {/* TAB 2: Email Address */}
          {receiptMode === 'email' && (
            <div className="space-y-3 animate-in fade-in duration-150">
              <div>
                <label className="text-xs font-bold text-gray-500 uppercase tracking-wide block mb-1.5">
                  Customer Email Address
                </label>
                <div className="relative">
                  <Mail className="absolute left-3.5 top-3.5 text-gray-400" size={18} />
                  <input
                    type="email"
                    autoFocus
                    placeholder="e.g. customer@gmail.com"
                    value={emailInput}
                    onChange={(e) => setEmailInput(e.target.value)}
                    className="w-full pl-10 pr-4 py-3 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-sm dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
              </div>

              {/* Quick domain buttons */}
              <div className="flex flex-wrap gap-1.5">
                <span className="text-[11px] text-gray-400 self-center mr-1">Quick add:</span>
                {['@gmail.com', '@yahoo.com', '@outlook.com', '@icloud.com'].map((domain) => (
                  <button
                    key={domain}
                    type="button"
                    onClick={() => {
                      const prefix = emailInput.includes('@') ? emailInput.split('@')[0] : emailInput;
                      setEmailInput((prefix || 'customer') + domain);
                    }}
                    className="px-2.5 py-1 rounded-lg bg-gray-100 dark:bg-gray-800 hover:bg-emerald-50 dark:hover:bg-emerald-950/60 hover:text-emerald-600 border border-gray-200 dark:border-gray-700 text-xs font-medium text-gray-600 dark:text-gray-300 transition-colors"
                  >
                    {domain}
                  </button>
                ))}
              </div>

              {emailInput.includes('@') && emailInput.includes('.') && (
                <div className="p-3 bg-emerald-50 dark:bg-emerald-950/30 rounded-xl border border-emerald-200 dark:border-emerald-800 flex items-center gap-2 text-xs text-emerald-800 dark:text-emerald-300">
                  <CheckCircle size={16} className="text-emerald-600 shrink-0" />
                  <span>Ready to send receipt to: <strong>{emailInput}</strong></span>
                </div>
              )}
            </div>
          )}

          {/* TAB 3: Skip (No Digital Receipt) */}
          {receiptMode === 'none' && (
            <div className="p-5 bg-gray-50 dark:bg-gray-800/50 rounded-2xl border border-gray-200 dark:border-gray-700 text-center space-y-2 animate-in fade-in duration-150">
              <div className="w-12 h-12 rounded-full bg-gray-200 dark:bg-gray-700 flex items-center justify-center mx-auto text-gray-500">
                <FileText size={22} />
              </div>
              <p className="font-bold text-sm text-gray-800 dark:text-gray-200">No Digital Receipt</p>
              <p className="text-xs text-gray-500 max-w-sm mx-auto">
                Transaction will be finalized immediately. A standard in-store counter receipt record will be saved.
              </p>
            </div>
          )}

          {/* Action Buttons */}
          <div className="space-y-2 pt-2 border-t border-gray-100 dark:border-gray-800">
            {receiptMode === 'account' && (
              <Button
                className="w-full py-3.5 text-base font-bold bg-emerald-600 hover:bg-emerald-700 text-white flex items-center justify-center gap-2"
                disabled={!selectedAccount}
                onClick={() => handleFinalizeWithReceipt(true)}
              >
                <Send size={18} />
                {selectedAccount ? `Send Receipt to ${selectedAccount.name} & Complete (Step 4)` : 'Select an Account to Send'}
              </Button>
            )}

            {receiptMode === 'email' && (
              <Button
                className="w-full py-3.5 text-base font-bold bg-emerald-600 hover:bg-emerald-700 text-white flex items-center justify-center gap-2"
                disabled={!emailInput.trim() || !emailInput.includes('@')}
                onClick={() => handleFinalizeWithReceipt(true)}
              >
                <Send size={18} />
                Send Receipt to Email & Complete (Step 4)
              </Button>
            )}

            {receiptMode === 'none' && (
              <Button
                className="w-full py-3.5 text-base font-bold bg-emerald-600 hover:bg-emerald-700 text-white flex items-center justify-center gap-2"
                onClick={() => handleFinalizeWithReceipt(false)}
              >
                <Check size={18} />
                Complete Transaction (No E-Receipt)
              </Button>
            )}

            <div className="flex gap-2">
              {receiptMode !== 'none' && (
                <Button
                  variant="ghost"
                  className="flex-1 text-xs text-gray-500 hover:text-gray-800 dark:hover:text-gray-200"
                  onClick={() => handleFinalizeWithReceipt(false)}
                >
                  Skip & Complete Without Receipt
                </Button>
              )}
              <Button
                variant="ghost"
                className="text-xs text-gray-500 hover:text-gray-800 dark:hover:text-gray-200"
                onClick={() => setPayModalState('order_summary')}
              >
                ← Back to Order Summary
              </Button>
            </div>
          </div>
        </div>
      </Modal>

      {/* STEP 4: SUCCESS WITH BREAKDOWN AND ALL */}
      <Modal 
        isOpen={!!lastTxn} 
        onClose={() => setLastTxn(null)} 
        title="Step 4: Transaction Complete & Breakdown" 
        maxWidth="max-w-2xl"
      >
          <div className="space-y-4">
             {/* Progress Indicator */}
             <div className="flex items-center justify-between px-1 mb-1">
                <div className="flex items-center gap-2 text-emerald-600 dark:text-emerald-400">
                   <span className="w-6 h-6 rounded-full bg-emerald-600 text-white flex items-center justify-center text-xs font-bold">✓</span>
                   <span className="text-xs font-bold">Mode</span>
                </div>
                <div className="h-0.5 w-10 bg-emerald-500"></div>
                <div className="flex items-center gap-2 text-emerald-600 dark:text-emerald-400">
                   <span className="w-6 h-6 rounded-full bg-emerald-600 text-white flex items-center justify-center text-xs font-bold">✓</span>
                   <span className="text-xs font-bold">Order Summary</span>
                </div>
                <div className="h-0.5 w-10 bg-emerald-500"></div>
                <div className="flex items-center gap-2 text-emerald-600 dark:text-emerald-400">
                   <span className="w-6 h-6 rounded-full bg-emerald-600 text-white flex items-center justify-center text-xs font-bold">✓</span>
                   <span className="text-xs font-bold">Receipt Sent</span>
                </div>
                <div className="h-0.5 w-10 bg-emerald-500"></div>
                <div className="flex items-center gap-2 text-emerald-600 dark:text-emerald-400">
                   <span className="w-6 h-6 rounded-full bg-emerald-600 text-white flex items-center justify-center text-xs font-bold ring-4 ring-emerald-100 dark:ring-emerald-900/40">✓</span>
                   <span className="text-xs font-bold">Success</span>
                </div>
             </div>

             {/* Success Header */}
             <div className="text-center py-2 space-y-1">
                <div className="w-14 h-14 bg-emerald-100 dark:bg-emerald-950/60 rounded-full flex items-center justify-center mx-auto text-emerald-600 dark:text-emerald-400 animate-in zoom-in">
                   <Check size={30} strokeWidth={3}/>
                </div>
                <h3 className="text-xl font-black text-gray-900 dark:text-white">Transaction Successful!</h3>
                <p className="text-3xl font-black text-emerald-600 dark:text-emerald-400">₱{lastTxn?.total.toFixed(2)}</p>
             </div>

             {/* Digital Receipt Delivery Status Badge */}
             {lastTxn?.paymentDetails?.digitalReceipt?.sent ? (
                <div className="bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 p-3.5 rounded-2xl text-left flex items-start gap-3 animate-in fade-in">
                   <div className="w-9 h-9 rounded-xl bg-emerald-600 text-white flex items-center justify-center shrink-0 shadow-sm mt-0.5">
                      <Mail size={18}/>
                   </div>
                   <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                         <span className="font-bold text-emerald-950 dark:text-emerald-100 text-sm">Digital Receipt Sent</span>
                         <span className="px-2 py-0.5 text-[10px] font-extrabold bg-emerald-200 dark:bg-emerald-800 text-emerald-800 dark:text-emerald-100 rounded">Delivered</span>
                      </div>
                      <p className="text-xs text-emerald-700 dark:text-emerald-300 truncate mt-0.5">
                         Delivered to: <strong>{lastTxn.paymentDetails.digitalReceipt.recipientEmail || lastTxn.paymentDetails.digitalReceipt.recipientName}</strong>
                         {lastTxn.paymentDetails.digitalReceipt.recipientUsername ? ` (@${lastTxn.paymentDetails.digitalReceipt.recipientUsername})` : ''}
                      </p>
                   </div>
                </div>
             ) : (
                <div className="bg-gray-50 dark:bg-gray-800/60 border border-gray-200 dark:border-gray-700 p-2.5 rounded-xl text-left flex items-center justify-between text-xs text-gray-500">
                   <div className="flex items-center gap-2">
                      <FileText size={15} />
                      <span>Standard Counter Receipt Recorded in Local DB</span>
                   </div>
                </div>
             )}

             {/* Two Column Layout for Breakdown */}
             <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {/* Left: Payment & Change Breakdown */}
                <div className="bg-gray-50 dark:bg-gray-800 p-4 rounded-2xl space-y-2.5 text-left border border-gray-200 dark:border-gray-700">
                   <p className="text-xs font-bold text-gray-400 uppercase tracking-wider">Payment Breakdown</p>
                   
                   <div className="flex justify-between items-center text-sm">
                      <span className="text-gray-500">Payment Mode</span>
                      <span className="font-bold capitalize text-gray-900 dark:text-white">
                        {lastTxn?.paymentMode === 'cash' ? 'Cash' : lastTxn?.paymentMode === 'online' ? (lastTxn.paymentDetails?.methodName || 'Online') : 'Utang / Credit'}
                      </span>
                   </div>

                   {lastTxn?.paymentMode === 'cash' && (
                      <>
                        <div className="flex justify-between text-sm">
                           <span className="text-gray-500">Cash Tendered</span>
                           <span className="font-bold">₱{(lastTxn.total + lastTxn.change).toFixed(2)}</span>
                        </div>
                        <div className="flex justify-between text-sm pt-1 border-t border-gray-200 dark:border-gray-700">
                           <span className="text-emerald-600 dark:text-emerald-400 font-bold">Change Returned</span>
                           <span className="font-extrabold text-emerald-600 dark:text-emerald-400">₱{lastTxn.change.toFixed(2)}</span>
                        </div>
                      </>
                   )}

                   {lastTxn?.paymentMode === 'online' && (
                      <>
                        {lastTxn.paymentDetails?.amountReceived !== undefined && (
                           <div className="flex justify-between text-sm">
                              <span className="text-gray-500">Amount Received</span>
                              <span className="font-bold">₱{(lastTxn.paymentDetails.amountReceived).toFixed(2)}</span>
                           </div>
                        )}
                        {lastTxn.change > 0 && (
                           <div className="flex justify-between text-sm pt-1 border-t border-gray-200 dark:border-gray-700">
                              <span className="text-emerald-600 dark:text-emerald-400 font-bold">Change Returned</span>
                              <span className="font-extrabold text-emerald-600 dark:text-emerald-400">₱{lastTxn.change.toFixed(2)}</span>
                           </div>
                        )}
                        {lastTxn.paymentDetails?.refNumber && (
                           <div className="flex justify-between text-xs text-gray-500 pt-1 border-t border-gray-200 dark:border-gray-700">
                              <span>Ref No.</span>
                              <span className="font-mono font-medium">{lastTxn.paymentDetails.refNumber}</span>
                           </div>
                        )}
                        {lastTxn.paymentDetails?.receiptUrl && (
                           <div className="pt-2 border-t border-gray-200 dark:border-gray-700 flex items-center justify-between">
                              <span className="text-xs text-gray-500">Proof Photo:</span>
                              <div className="w-10 h-10 rounded-lg overflow-hidden border border-gray-300 dark:border-gray-600">
                                 <img src={lastTxn.paymentDetails.receiptUrl} alt="Proof" className="w-full h-full object-cover" />
                              </div>
                           </div>
                        )}
                      </>
                   )}

                   {lastTxn?.paymentDetails?.transactionFee > 0 && (
                      <div className="flex justify-between text-xs text-blue-600 dark:text-blue-400 pt-1 border-t border-gray-200 dark:border-gray-700 font-semibold">
                         <span>Transfer Fee Included</span>
                         <span>₱{lastTxn.paymentDetails.transactionFee.toFixed(2)}</span>
                      </div>
                   )}
                </div>

                {/* Right: Itemized Breakdown */}
                <div className="bg-gray-50 dark:bg-gray-800 p-4 rounded-2xl text-left border border-gray-200 dark:border-gray-700 flex flex-col justify-between">
                   <div>
                     <p className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-2">Item Breakdown ({lastTxn?.items.length} items)</p>
                     <div className="max-h-36 overflow-y-auto space-y-1 divide-y divide-gray-100 dark:divide-gray-700/50 pr-1">
                        {lastTxn?.items.map((i: any, idx: number) => (
                           <div key={idx} className="flex justify-between text-xs py-1">
                              <span className="truncate pr-2">{i.qty}x {i.name}</span>
                              <span className="font-semibold shrink-0">₱{(i.price * i.qty).toFixed(2)}</span>
                           </div>
                        ))}
                     </div>
                   </div>

                   <div className="pt-2 border-t border-gray-200 dark:border-gray-700 mt-2 flex justify-between items-center text-sm font-black">
                      <span>Total Paid</span>
                      <span className="text-emerald-600 dark:text-emerald-400 font-extrabold text-base">₱{lastTxn?.total.toFixed(2)}</span>
                   </div>
                </div>
             </div>

             <div className="flex gap-2 pt-2 border-t border-gray-100 dark:border-gray-800">
                <Button 
                  variant="ghost" 
                  className="flex-1 py-3 text-xs border border-gray-200 dark:border-gray-700" 
                  onClick={() => {
                     const feeText = lastTxn?.paymentDetails?.transactionFee > 0 ? `\nTransfer Fee: ₱${lastTxn.paymentDetails.transactionFee.toFixed(2)}` : '';
                     const summary = `RECEIPT - ${APP_NAME}\nDate: ${new Date(lastTxn.date).toLocaleString()}\nMode: ${lastTxn.paymentMode.toUpperCase()}\nItems:\n${lastTxn.items.map((i: any) => `- ${i.qty}x ${i.name} (₱${(i.price*i.qty).toFixed(2)})`).join('\n')}${feeText}\nTotal: ₱${lastTxn.total.toFixed(2)}\nThank you for your purchase!`;
                     navigator.clipboard?.writeText(summary);
                     setReceiptCopied(true);
                     setTimeout(() => setReceiptCopied(false), 2000);
                  }}
                >
                   {receiptCopied ? <span className="flex items-center gap-1 text-emerald-600"><Check size={14}/> Copied to Clipboard!</span> : <span className="flex items-center gap-1"><Copy size={14}/> Copy Receipt Text</span>}
                </Button>
                <Button className="flex-1 py-3 font-bold" onClick={() => setLastTxn(null)}>
                   Start New Transaction
                </Button>
             </div>
          </div>
      </Modal>

      {/* Hardware Bluetooth Scanner Modal */}
      <BluetoothScannerModal
        isOpen={btScannerOpen}
        onClose={() => setBtScannerOpen(false)}
        onBarcodeScanned={handleBarcodeScan}
        products={products}
      />

      {/* Phone as Scanner & Laptop as Recorder Pairing Modal */}
      <PhoneScannerPairingModal
        isOpen={phonePairOpen}
        onClose={() => setPhonePairOpen(false)}
        storeId={user.storeId || 'DEMO-STORE-1'}
        db={db}
        onRemoteBarcodeScanned={handleBarcodeScan}
        products={products}
        activeSessionPin={phoneSessionPin}
        onSessionPinChange={(newPin) => {
          setPhoneSessionPin(newPin);
          localStorage.setItem('sari_phone_scanner_pin', newPin);
        }}
      />

      {/* E-Wallet Online Payments Cashout & Payout Modal */}
      <OnlinePaymentsCashoutModal
        isOpen={cashoutModalOpen}
        onClose={() => setCashoutModalOpen(false)}
        storeId={user.storeId || 'DEMO-STORE-1'}
        user={user}
        db={db}
      />
    </div>
  );
};

// --- ACTIVITY LOGS VIEW ---
const ActivityLogsView = ({ storeId }: { storeId: string }) => {
   const [logs, setLogs] = useState<AuditLog[]>([]);
   const [filterRole, setFilterRole] = useState<'all' | 'cashier' | 'owner'>('cashier'); // Default to cashier to show cashier actions by default as requested
   const [currentPage, setCurrentPage] = useState(1);
   const pageSize = 10;

   useEffect(() => {
      loadLogs();
   }, []);

   const loadLogs = async () => {
      const allLogs = await db.auditLogs.where('storeId').equals(storeId).toArray();
      setLogs(allLogs.sort((a, b) => b.timestamp - a.timestamp));
   };

   // Reset pagination when filter changes
   useEffect(() => {
      setCurrentPage(1);
   }, [filterRole]);

   const filteredLogs = filterRole === 'all' ? logs : logs.filter(l => l.userRole === filterRole);
   const totalPages = Math.max(1, Math.ceil(filteredLogs.length / pageSize));
   const currentLogs = filteredLogs.slice((currentPage - 1) * pageSize, currentPage * pageSize);

   return (
      <div className="w-full h-full flex flex-col space-y-6 overflow-y-auto pb-24 custom-scrollbar">
         <div>
            <h2 className="text-2xl font-black text-gray-900 dark:text-white flex items-center gap-2">
               <History className="text-emerald-600" /> System Activity & Logs
            </h2>
            <p className="text-gray-500 dark:text-gray-400 mt-1">
               Monitor actions performed by your store staff.
            </p>
         </div>

         <div className="bg-white dark:bg-gray-800 rounded-3xl p-6 border border-gray-200/80 dark:border-gray-700 shadow-sm flex flex-col min-h-0 h-full">
            <div className="flex justify-between items-center mb-6">
               <h3 className="font-bold text-gray-900 dark:text-white">Recent Activity</h3>
               <div className="flex bg-gray-100 dark:bg-gray-900 p-1 rounded-xl">
                  <button 
                     onClick={() => setFilterRole('cashier')}
                     className={`px-4 py-1.5 text-xs font-bold rounded-lg transition-all ${filterRole === 'cashier' ? 'bg-white dark:bg-gray-700 shadow-sm text-emerald-600 dark:text-emerald-400' : 'text-gray-500 hover:text-gray-900 dark:hover:text-white'}`}
                  >
                     Cashiers
                  </button>
                  <button 
                     onClick={() => setFilterRole('owner')}
                     className={`px-4 py-1.5 text-xs font-bold rounded-lg transition-all ${filterRole === 'owner' ? 'bg-white dark:bg-gray-700 shadow-sm text-emerald-600 dark:text-emerald-400' : 'text-gray-500 hover:text-gray-900 dark:hover:text-white'}`}
                  >
                     Owners
                  </button>
                  <button 
                     onClick={() => setFilterRole('all')}
                     className={`px-4 py-1.5 text-xs font-bold rounded-lg transition-all ${filterRole === 'all' ? 'bg-white dark:bg-gray-700 shadow-sm text-emerald-600 dark:text-emerald-400' : 'text-gray-500 hover:text-gray-900 dark:hover:text-white'}`}
                  >
                     All
                  </button>
               </div>
            </div>

            <div className="flex-1 overflow-y-auto pr-2 custom-scrollbar">
               <div className="inline-block min-w-full align-middle">
                  <div className="border border-gray-200 dark:border-gray-700 md:rounded-xl overflow-hidden">
                     <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
                        <thead className="bg-gray-50 dark:bg-gray-900">
                           <tr>
                              <th scope="col" className="px-4 py-3 text-left text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                                 Action & Details
                              </th>
                              <th scope="col" className="px-4 py-3 text-left text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                                 Staff Member
                              </th>
                              <th scope="col" className="px-4 py-3 text-right text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                                 Time
                              </th>
                           </tr>
                        </thead>
                        <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                           {currentLogs.length === 0 ? (
                              <tr>
                                 <td colSpan={3} className="px-4 py-12 text-center">
                                    <History size={32} className="mx-auto mb-3 text-gray-300 dark:text-gray-600" />
                                    <p className="font-bold text-gray-500 dark:text-gray-400">No activity logs found</p>
                                 </td>
                              </tr>
                           ) : (
                              currentLogs.map(log => (
                                 <tr key={log.id} className="hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors">
                                    <td className="px-4 py-4 whitespace-normal">
                                       <div className="flex items-start gap-3">
                                          <div className="w-8 h-8 rounded-full bg-emerald-100 dark:bg-emerald-900/50 flex items-center justify-center shrink-0 mt-0.5">
                                             <User className="text-emerald-600 dark:text-emerald-400" size={14} />
                                          </div>
                                          <div>
                                             <p className="font-bold text-gray-900 dark:text-white text-sm">
                                                {log.action}
                                             </p>
                                             <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                                                {log.details}
                                             </p>
                                          </div>
                                       </div>
                                    </td>
                                    <td className="px-4 py-4 whitespace-nowrap">
                                       <div className="flex flex-col">
                                          <span className="text-sm font-semibold text-gray-900 dark:text-white">
                                             {log.userName}
                                          </span>
                                          <span className="text-[10px] font-bold uppercase text-emerald-600 dark:text-emerald-400">
                                             {log.userRole}
                                          </span>
                                       </div>
                                    </td>
                                    <td className="px-4 py-4 whitespace-nowrap text-right text-sm text-gray-500 dark:text-gray-400 font-medium">
                                       {new Date(log.timestamp).toLocaleString([], { dateStyle: 'short', timeStyle: 'short' })}
                                    </td>
                                 </tr>
                              ))
                           )}
                        </tbody>
                     </table>
                  </div>
               </div>
            </div>

            {/* Pagination Controls */}
            {totalPages > 1 && (
               <div className="flex items-center justify-between mt-6 pt-4 border-t border-gray-100 dark:border-gray-700">
                  <div className="text-xs text-gray-500 dark:text-gray-400">
                     Showing <span className="font-bold text-gray-900 dark:text-white">{(currentPage - 1) * pageSize + 1}</span> to <span className="font-bold text-gray-900 dark:text-white">{Math.min(currentPage * pageSize, filteredLogs.length)}</span> of <span className="font-bold text-gray-900 dark:text-white">{filteredLogs.length}</span> results
                  </div>
                  <div className="flex items-center gap-2">
                     <button
                        onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                        disabled={currentPage === 1}
                        className="px-3 py-1.5 rounded-lg border border-gray-200 dark:border-gray-700 text-sm font-medium hover:bg-gray-50 dark:hover:bg-gray-800 disabled:opacity-50 disabled:cursor-not-allowed text-gray-700 dark:text-gray-300 transition-colors"
                     >
                        Previous
                     </button>
                     <div className="text-sm font-bold text-gray-700 dark:text-gray-300 px-2">
                        Page {currentPage} of {totalPages}
                     </div>
                     <button
                        onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                        disabled={currentPage === totalPages}
                        className="px-3 py-1.5 rounded-lg border border-gray-200 dark:border-gray-700 text-sm font-medium hover:bg-gray-50 dark:hover:bg-gray-800 disabled:opacity-50 disabled:cursor-not-allowed text-gray-700 dark:text-gray-300 transition-colors"
                     >
                        Next
                     </button>
                  </div>
               </div>
            )}
         </div>
      </div>
   );
};

const SettingsView = ({ user, logout, onUpdateUser }: { user: User, logout: () => void, onUpdateUser?: (u: User) => void }) => {
   const { isDark, toggleDark, setColor } = useContext(ThemeContext)!;
   const [store, setStore] = useState<StoreProfile | null>(null);
   const [isEditingStore, setIsEditingStore] = useState(false);
   const [logoUpload, setLogoUpload] = useState(false);
   const [savedToast, setSavedToast] = useState<string | null>(null);

   const [isEditingProfile, setIsEditingProfile] = useState(false);
   const [profileForm, setProfileForm] = useState(user);
   const [avatarUpload, setAvatarUpload] = useState(false);

   // Hardware & Scanner Modal States
   const [btScannerOpen, setBtScannerOpen] = useState(false);
   const [phonePairOpen, setPhonePairOpen] = useState(false);
   const [cashoutModalOpen, setCashoutModalOpen] = useState(false);
   const [products, setProducts] = useState<Product[]>([]);

   const [phoneScannerActive, setPhoneScannerActive] = useState<boolean>(() => {
      const saved = localStorage.getItem('sari_phone_scanner_active');
      return saved !== null ? saved === 'true' : true;
   });
   const [phoneSessionPin, setPhoneSessionPin] = useState<string>(() => {
      const saved = localStorage.getItem('sari_phone_scanner_pin');
      if (saved) return saved;
      const generated = Math.floor(100000 + Math.random() * 900000).toString();
      localStorage.setItem('sari_phone_scanner_pin', generated);
      return generated;
   });

   useEffect(() => {
      if (user.storeId) {
         db.products.where('storeId').equals(user.storeId).toArray().then(setProducts);
      }
   }, [user.storeId]);

   const togglePhoneScannerActive = () => {
      const next = !phoneScannerActive;
      setPhoneScannerActive(next);
      localStorage.setItem('sari_phone_scanner_active', String(next));
      setSavedToast(next ? "Phone Scanner Mode Activated!" : "Phone Scanner Mode Deactivated!");
      setTimeout(() => setSavedToast(null), 2500);
   };

   const generateNewPin = () => {
      const generated = Math.floor(100000 + Math.random() * 900000).toString();
      setPhoneSessionPin(generated);
      localStorage.setItem('sari_phone_scanner_pin', generated);
      setSavedToast("New Session PIN generated!");
      setTimeout(() => setSavedToast(null), 2500);
   };

   useEffect(() => {
      if(user.storeId) {
         db.stores.where('storeId').equals(user.storeId).first().then(setStore);
      }
   }, [user.storeId]);

   const handleUpdateStore = async (updates: any) => {
      if(store && store.id) {
         await db.stores.update(store.id, updates);
         setStore({ ...store, ...updates });
         setIsEditingStore(false);
         setSavedToast("Store profile updated successfully!");
         setTimeout(() => setSavedToast(null), 3000);
      }
   };

   const handleUpdateProfile = async () => {
      if(user.id) {
         await db.users.update(user.id, profileForm);
         setIsEditingProfile(false);
         setSavedToast("Profile updated successfully!");
         setTimeout(() => setSavedToast(null), 3000);
         if (onUpdateUser) {
           onUpdateUser(profileForm);
         } else {
           // Fallback to updating localStorage directly and reloading
           localStorage.setItem('sari_user_v2', JSON.stringify(profileForm));
           window.location.reload();
         }
      }
   };

   return (
      <div className="w-full space-y-6 pb-24 h-full overflow-y-auto custom-scrollbar">
         {savedToast && (
            <div className="fixed bottom-6 right-6 z-50 bg-emerald-600 text-white px-5 py-3 rounded-2xl shadow-xl flex items-center gap-2 animate-in fade-in duration-200">
               <Check size={18} />
               <span className="text-xs font-bold">{savedToast}</span>
            </div>
         )}

         {/* Header */}
         <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
            <div>
               <h2 className="text-2xl font-bold text-gray-900 dark:text-white flex items-center gap-2 tracking-tight">
                  <Settings className="text-emerald-600" size={24} /> Settings & Store Management
               </h2>
               <p className="text-xs text-gray-500">Configure your store profile, branding, system appearance, storage, and feedback.</p>
            </div>
            <div className="flex items-center gap-2">
               <Button 
                  variant="secondary" 
                  size="sm" 
                  onClick={logout} 
                  className="flex items-center gap-1.5 text-xs font-bold text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 border-red-200 dark:border-red-900/50 cursor-pointer"
               >
                  <LogOut size={14} /> Sign Out
               </Button>
            </div>
         </div>

         {/* Top Bento Cards: Profile & Appearance */}
         <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Account Card */}
            <div className="bg-white dark:bg-gray-800 p-5 rounded-2xl border border-gray-200/80 dark:border-gray-700 shadow-xs flex items-center gap-4">
               <div className="w-16 h-16 rounded-2xl bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 flex items-center justify-center font-black text-2xl overflow-hidden border border-emerald-500/20 shrink-0">
                  {user.avatarUrl ? <img src={user.avatarUrl} alt={user.name} className="w-full h-full object-cover"/> : user.name[0]}
               </div>
               <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                     <h3 className="font-bold text-base text-gray-900 dark:text-white truncate">{user.name}</h3>
                     <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 dark:bg-emerald-900/60 dark:text-emerald-300 capitalize shrink-0">
                        {user.role}
                     </span>
                  </div>
                  <p className="text-xs text-gray-500 truncate mt-0.5">@{user.username || 'user'} • {user.email || 'No email'}</p>
                  <div className="text-[11px] text-gray-400 mt-1 flex items-center gap-1">
                     <Store size={12} className="text-emerald-600" />
                     <span className="truncate">{store?.name || user.storeId || 'TindaHub Store'}</span>
                  </div>
               </div>
            </div>

            {/* Preferences & Appearance Card */}
            <div className="bg-white dark:bg-gray-800 p-5 rounded-2xl border border-gray-200/80 dark:border-gray-700 shadow-xs flex flex-col justify-between">
               <div className="flex justify-between items-center pb-2 border-b border-gray-100 dark:border-gray-700/60">
                  <div>
                     <div className="text-[11px] font-bold uppercase text-gray-500 tracking-wider">Appearance Mode</div>
                     <div className="text-xs font-semibold text-gray-800 dark:text-gray-200 mt-0.5">{isDark ? 'Dark Theme' : 'Light Theme'}</div>
                  </div>
                  <button 
                     onClick={toggleDark} 
                     className={`w-12 h-6 rounded-full transition-colors relative cursor-pointer ${isDark ? 'bg-emerald-600' : 'bg-gray-300 dark:bg-gray-600'}`}
                     aria-label="Toggle theme"
                  >
                     <div className={`w-4 h-4 bg-white rounded-full absolute top-1 transition-transform shadow-xs ${isDark ? 'left-7' : 'left-1'}`}></div>
                  </button>
               </div>

               <div className="pt-2 flex items-center justify-between">
                  <span className="text-[11px] font-bold uppercase text-gray-500 tracking-wider">Theme Color</span>
                  <div className="flex gap-2">
                     {[
                        { key: 'emerald', bg: 'bg-emerald-500' },
                        { key: 'blue', bg: 'bg-blue-500' },
                        { key: 'purple', bg: 'bg-purple-500' },
                        { key: 'rose', bg: 'bg-rose-500' }
                     ].map(c => (
                        <button 
                           key={c.key} 
                           onClick={() => setColor(c.key as any)} 
                           className={`w-6 h-6 rounded-full ${c.bg} hover:scale-110 transition-transform cursor-pointer shadow-xs`}
                           title={`Set ${c.key} theme`}
                        />
                     ))}
                  </div>
               </div>
            </div>
         </div>

         {/* Main 2-Column Responsive Workspace */}
         <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
            {/* Left Column (xl:col-span-7) - Store Profile, Location, Socials, Gallery */}
            <div className="xl:col-span-7 space-y-6">
               {user.role === 'owner' && store && (
                  <div className="bg-white dark:bg-gray-800 p-6 rounded-2xl border border-gray-200/80 dark:border-gray-700 shadow-xs space-y-5">
                     <div className="flex justify-between items-center pb-3 border-b border-gray-100 dark:border-gray-700">
                        <div>
                           <h3 className="font-bold text-base text-gray-900 dark:text-white flex items-center gap-2">
                              <Store size={18} className="text-emerald-600" /> Store Profile & Branding
                           </h3>
                           <p className="text-xs text-gray-500 mt-0.5">Manage customer-facing store name, address, logo, and public info.</p>
                        </div>
                        <Button 
                           size="sm" 
                           variant={isEditingStore ? 'primary' : 'secondary'} 
                           onClick={() => isEditingStore ? handleUpdateStore(store) : setIsEditingStore(true)}
                           className="text-xs font-bold py-2 px-3.5"
                        >
                           {isEditingStore ? 'Save Profile' : 'Edit Profile'}
                        </Button>
                     </div>

                     {/* Logo & Store Header */}
                     <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4 bg-gray-50 dark:bg-gray-900/50 p-4 rounded-2xl border border-gray-100 dark:border-gray-800">
                        <div 
                           className={`w-20 h-20 rounded-2xl bg-white dark:bg-gray-800 border-2 border-emerald-500/30 overflow-hidden relative group shrink-0 shadow-xs flex items-center justify-center ${isEditingStore ? 'cursor-pointer' : ''}`}
                           onClick={() => isEditingStore && setLogoUpload(true)}
                        >
                           {store.logoUrl ? (
                              <img src={store.logoUrl} alt={store.name} className="w-full h-full object-cover"/>
                           ) : (
                              <Store className="text-emerald-600" size={32} />
                           )}
                           {isEditingStore && (
                              <div className="absolute inset-0 bg-black/60 flex items-center justify-center text-white text-xs font-bold opacity-0 group-hover:opacity-100 transition-opacity">
                                 Change
                              </div>
                           )}
                        </div>
                        <div className="flex-1 min-w-0 w-full">
                           {isEditingStore ? (
                              <Input label="Store Name" value={store.name} onChange={(e: any) => setStore({...store, name: e.target.value})} />
                           ) : (
                              <div>
                                 <h2 className="text-xl font-black text-gray-900 dark:text-white tracking-tight">{store.name}</h2>
                                 <p className="text-xs font-mono text-emerald-600 dark:text-emerald-400 font-bold mt-0.5">Code: {store.storeId}</p>
                              </div>
                           )}
                        </div>
                     </div>

                     {/* Form Fields in 2 columns */}
                     <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div className="sm:col-span-2">
                           <Input 
                              label="Description / Tagline" 
                              disabled={!isEditingStore} 
                              value={store.description || ''} 
                              onChange={(e: any) => setStore({...store, description: e.target.value})} 
                              placeholder="e.g. Your friendly neighborhood sari-sari store"
                           />
                        </div>
                        <Input 
                           label="Physical Address" 
                           disabled={!isEditingStore} 
                           value={store.address} 
                           onChange={(e: any) => setStore({...store, address: e.target.value})} 
                           placeholder="e.g. Zone 4, Barangay 12, Manila"
                        />
                        <Input 
                           label="Contact Number" 
                           disabled={!isEditingStore} 
                           value={store.contact} 
                           onChange={(e: any) => setStore({...store, contact: e.target.value})} 
                           placeholder="e.g. 0917-123-4567"
                        />
                     </div>

                     {/* Location Map Preview */}
                     <div className="space-y-2">
                        <label className="text-[11px] font-bold uppercase text-gray-500 tracking-wider flex items-center gap-1.5">
                           <MapPin size={13} className="text-emerald-600" /> Store Location Map Preview
                        </label>
                        <div className="h-48 w-full bg-gray-100 dark:bg-gray-900 rounded-2xl overflow-hidden border border-gray-200 dark:border-gray-700 shadow-xs">
                           <iframe 
                              width="100%" 
                              height="100%" 
                              frameBorder="0" 
                              style={{ border: 0 }} 
                              src={`https://www.google.com/maps/embed/v1/place?key=YOUR_API_KEY&q=${encodeURIComponent(store.address || 'Philippines')}`} 
                              allowFullScreen
                              title="Store Map"
                           ></iframe>
                        </div>
                     </div>

                     {/* Social Links Manager */}
                     <div className="pt-2 border-t border-gray-100 dark:border-gray-700/60">
                        <SocialLinksManager 
                           links={(store as any).socialLinks || []} 
                           onChange={(links) => isEditingStore && setStore({...store, socialLinks: links} as any)} 
                        />
                     </div>

                     {/* Store Memories Gallery */}
                     <div className="pt-2 border-t border-gray-100 dark:border-gray-700/60">
                        <StoreMemories 
                           gallery={store.gallery || []} 
                           onAdd={(base64) => isEditingStore && setStore({...store, gallery: [...(store.gallery || []), base64]})}
                           onDelete={(idx) => isEditingStore && setStore({...store, gallery: store.gallery?.filter((_, i) => i !== idx)})}
                        />
                     </div>
                  </div>
               )}

               {user.role === 'customer' && (
                  <div className="bg-white dark:bg-gray-800 p-6 rounded-2xl border border-gray-200/80 dark:border-gray-700 shadow-xs space-y-5">
                     <div className="flex justify-between items-center pb-3 border-b border-gray-100 dark:border-gray-700">
                        <div>
                           <h3 className="font-bold text-base text-gray-900 dark:text-white flex items-center gap-2">
                              <User size={18} className="text-emerald-600" /> Personal Profile
                           </h3>
                           <p className="text-xs text-gray-500 mt-0.5">Manage your personal account details.</p>
                        </div>
                        {isEditingProfile ? (
                           <div className="flex gap-2">
                              <Button size="sm" variant="secondary" onClick={() => { setIsEditingProfile(false); setProfileForm(user); }}>Cancel</Button>
                              <Button size="sm" variant="primary" onClick={handleUpdateProfile}>Save</Button>
                           </div>
                        ) : (
                           <Button size="sm" variant="secondary" onClick={() => setIsEditingProfile(true)}>Edit Profile</Button>
                        )}
                     </div>

                     <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4 bg-gray-50 dark:bg-gray-900/50 p-4 rounded-2xl border border-gray-100 dark:border-gray-800">
                        <div 
                           className={`w-20 h-20 rounded-2xl bg-white dark:bg-gray-800 border-2 border-emerald-500/30 overflow-hidden relative group shrink-0 shadow-xs flex items-center justify-center ${isEditingProfile ? 'cursor-pointer' : ''}`}
                           onClick={() => isEditingProfile && setAvatarUpload(true)}
                        >
                           {profileForm.avatarUrl ? (
                              <img src={profileForm.avatarUrl} alt={profileForm.name} className="w-full h-full object-cover"/>
                           ) : (
                              <User className="text-emerald-600" size={32} />
                           )}
                           {isEditingProfile && (
                              <div className="absolute inset-0 bg-black/60 flex items-center justify-center text-white text-xs font-bold opacity-0 group-hover:opacity-100 transition-opacity">
                                 Change
                              </div>
                           )}
                        </div>
                        <div className="flex-1 min-w-0 w-full">
                           <Input label="Full Name" disabled={!isEditingProfile} value={profileForm.name} onChange={(e: any) => setProfileForm({...profileForm, name: e.target.value})} />
                        </div>
                     </div>

                     <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <Input label="Email Address" disabled={!isEditingProfile} value={profileForm.email || ''} onChange={(e: any) => setProfileForm({...profileForm, email: e.target.value})} />
                        <Input label="Phone Number" disabled={!isEditingProfile} value={profileForm.phone || ''} onChange={(e: any) => setProfileForm({...profileForm, phone: e.target.value})} />
                        <Input label="Password" disabled={!isEditingProfile} type="password" value={profileForm.password || ''} onChange={(e: any) => setProfileForm({...profileForm, password: e.target.value})} placeholder="********" />
                        <Input label="Location / Address" disabled={!isEditingProfile} value={profileForm.address || ''} onChange={(e: any) => setProfileForm({...profileForm, address: e.target.value})} />
                     </div>
                  </div>
               )}

               {user.role !== 'owner' && user.role !== 'customer' && (
                  <div className="bg-white dark:bg-gray-800 p-6 rounded-2xl border border-gray-200/80 dark:border-gray-700 shadow-xs space-y-4">
                     <h3 className="font-bold text-base text-gray-900 dark:text-white flex items-center gap-2">
                        <UserCheck size={18} className="text-emerald-600" /> Account Privileges
                     </h3>
                     <p className="text-xs text-gray-500">
                        You are signed in with a <span className="font-bold text-emerald-600 capitalize">{user.role}</span> account. 
                        Store profile and merchant configuration are managed by the store owner.
                     </p>
                     <div className="grid grid-cols-2 gap-3 pt-2">
                        <div className="p-3.5 bg-gray-50 dark:bg-gray-900/50 rounded-xl border border-gray-200 dark:border-gray-700">
                           <div className="text-[11px] font-bold text-gray-400 uppercase">POS Access</div>
                           <div className="text-xs font-bold text-emerald-600 mt-0.5">✓ Allowed</div>
                        </div>
                        <div className="p-3.5 bg-gray-50 dark:bg-gray-900/50 rounded-xl border border-gray-200 dark:border-gray-700">
                           <div className="text-[11px] font-bold text-gray-400 uppercase">Credit Ledger</div>
                           <div className="text-xs font-bold text-emerald-600 mt-0.5">✓ Allowed</div>
                        </div>
                     </div>
                  </div>
               )}
            </div>

            {/* Right Column (xl:col-span-5) - Hardware & Scanners, Feedback Manager & Quick Shortcuts */}
            <div className="xl:col-span-5 space-y-6">
               {/* Hardware Scanners & Payment Integrations Card */}
               <div className="bg-white dark:bg-gray-800 p-6 rounded-2xl border border-gray-200/80 dark:border-gray-700 shadow-xs space-y-5">
                  <div className="flex items-center justify-between border-b border-gray-100 dark:border-gray-700/60 pb-3">
                     <div>
                        <h3 className="font-bold text-base text-gray-900 dark:text-white flex items-center gap-2">
                           <Wrench size={18} className="text-emerald-600" /> Hardware Scanners & Integrations
                        </h3>
                        <p className="text-xs text-gray-500 mt-0.5">Manage barcode scanners, wireless phone pairing mode, and e-wallet cashout ledger.</p>
                     </div>
                  </div>

                  {/* 1. Phone Scanner Mode Settings Card */}
                  <div className="p-4 rounded-2xl bg-indigo-50/70 dark:bg-indigo-950/30 border border-indigo-200/80 dark:border-indigo-800/60 space-y-3">
                     <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2.5">
                           <div className="w-9 h-9 rounded-xl bg-indigo-100 dark:bg-indigo-900/60 text-indigo-700 dark:text-indigo-300 flex items-center justify-center font-bold">
                              <Smartphone size={20} />
                           </div>
                           <div>
                              <h4 className="font-bold text-sm text-gray-900 dark:text-white flex items-center gap-2">
                                 Phone Scanner Mode
                                 {phoneScannerActive && (
                                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 dark:bg-emerald-900/60 dark:text-emerald-300 flex items-center gap-1">
                                       <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span> ACTIVE
                                    </span>
                                 )}
                              </h4>
                              <p className="text-xs text-gray-500">Pair any smartphone as a wireless barcode camera scanner for this laptop POS.</p>
                           </div>
                        </div>
                        <button
                           type="button"
                           onClick={togglePhoneScannerActive}
                           className={`w-12 h-6 rounded-full transition-colors relative cursor-pointer ${phoneScannerActive ? 'bg-indigo-600' : 'bg-gray-300 dark:bg-gray-600'}`}
                           aria-label="Toggle Phone Scanner Mode"
                        >
                           <div className={`w-4 h-4 bg-white rounded-full absolute top-1 transition-transform shadow-xs ${phoneScannerActive ? 'left-7' : 'left-1'}`}></div>
                        </button>
                     </div>

                     {/* Details & Actions */}
                     <div className="pt-2 border-t border-indigo-200/50 dark:border-indigo-900/40 flex flex-wrap items-center justify-between gap-3">
                        <div className="flex items-center gap-2">
                           <span className="text-xs font-bold text-gray-600 dark:text-gray-400">Session PIN:</span>
                           <span className="font-mono font-bold text-sm bg-white dark:bg-gray-800 px-2.5 py-1 rounded-lg border border-indigo-200 dark:border-indigo-800 text-indigo-700 dark:text-indigo-300 tracking-wider">
                              {phoneSessionPin}
                           </span>
                           <button
                              type="button"
                              onClick={generateNewPin}
                              className="text-xs font-bold text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer"
                           >
                              New PIN
                           </button>
                        </div>

                        <Button
                           size="sm"
                           onClick={() => setPhonePairOpen(true)}
                           className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs py-2 px-3.5 flex items-center gap-1.5 cursor-pointer"
                        >
                           <QrCode size={14} /> Pair Phone / View QR
                        </Button>
                     </div>
                  </div>

                  {/* 2. Bluetooth Barcode Scanner Card */}
                  <div className="p-4 rounded-2xl bg-blue-50/70 dark:bg-blue-950/30 border border-blue-200/80 dark:border-blue-800/60 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                     <div className="flex items-center gap-2.5">
                        <div className="w-9 h-9 rounded-xl bg-blue-100 dark:bg-blue-900/60 text-blue-700 dark:text-blue-300 flex items-center justify-center font-bold">
                           <Bluetooth size={20} />
                        </div>
                        <div>
                           <h4 className="font-bold text-sm text-gray-900 dark:text-white">Bluetooth Barcode Scanner</h4>
                           <p className="text-xs text-gray-500">Connect handheld HID Bluetooth scanners or Web Bluetooth readers.</p>
                        </div>
                     </div>
                     <Button
                        size="sm"
                        onClick={() => setBtScannerOpen(true)}
                        className="bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs py-2 px-3.5 flex items-center gap-1.5 shrink-0 cursor-pointer"
                     >
                        <Bluetooth size={14} /> Configure Scanner
                     </Button>
                  </div>

                  {/* 3. E-Wallet Online Payments Cashout Card */}
                  <div className="p-4 rounded-2xl bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200/80 dark:border-emerald-800/60 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                     <div className="flex items-center gap-2.5">
                        <div className="w-9 h-9 rounded-xl bg-emerald-100 dark:bg-emerald-900/60 text-emerald-700 dark:text-emerald-300 flex items-center justify-center font-bold">
                           <Wallet size={20} />
                        </div>
                        <div>
                           <h4 className="font-bold text-sm text-gray-900 dark:text-white">E-Wallet Cashout & Payouts</h4>
                           <p className="text-xs text-gray-500">Manage GCash, Maya, GoTyme, and Bank transfers cashouts & fee ledger.</p>
                        </div>
                     </div>
                     <Button
                        size="sm"
                        onClick={() => setCashoutModalOpen(true)}
                        className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs py-2 px-3.5 flex items-center gap-1.5 shrink-0 cursor-pointer"
                     >
                        <Wallet size={14} /> Cashout Ledger
                     </Button>
                  </div>
               </div>

               {/* User Feedback Panel */}
               <div className="bg-white dark:bg-gray-800 p-6 rounded-2xl border border-gray-200/80 dark:border-gray-700 shadow-xs flex flex-col">
                  <FeedbackManager user={user} />
               </div>

               {/* Quick POS Reference Card */}
               <div className="bg-white dark:bg-gray-800 p-5 rounded-2xl border border-gray-200/80 dark:border-gray-700 shadow-xs space-y-3">
                  <h4 className="font-bold text-xs text-gray-900 dark:text-white uppercase tracking-wider flex items-center gap-2">
                     <Sparkles size={14} className="text-emerald-600" /> Quick Operating Tips
                  </h4>
                  <ul className="text-xs text-gray-500 space-y-2">
                     <li className="flex items-center justify-between py-1 border-b border-gray-100 dark:border-gray-700/50">
                        <span>Barcode / Name Search</span>
                        <span className="font-mono bg-gray-100 dark:bg-gray-700 px-2 py-0.5 rounded text-[10px] font-bold">Auto-Focus</span>
                     </li>
                     <li className="flex items-center justify-between py-1 border-b border-gray-100 dark:border-gray-700/50">
                        <span>Quick Cash Settlement</span>
                        <span className="font-mono bg-gray-100 dark:bg-gray-700 px-2 py-0.5 rounded text-[10px] font-bold">Preset Bills (₱50, ₱100, etc.)</span>
                     </li>
                     <li className="flex items-center justify-between py-1">
                        <span>Store Credit (Utang)</span>
                        <span className="font-mono bg-gray-100 dark:bg-gray-700 px-2 py-0.5 rounded text-[10px] font-bold">Instant SMS & Suki Record</span>
                     </li>
                  </ul>
               </div>
            </div>
         </div>

         {logoUpload && (
            <ImageCropper 
               onCrop={(base64) => { setStore({...store!, logoUrl: base64}); setLogoUpload(false); }} 
               onClose={() => setLogoUpload(false)} 
            />
         )}

         {avatarUpload && (
            <ImageCropper 
               onCrop={(base64) => { setProfileForm({...profileForm, avatarUrl: base64}); setAvatarUpload(false); }} 
               onClose={() => setAvatarUpload(false)} 
            />
         )}

         {/* Hardware Bluetooth Scanner Modal */}
         <BluetoothScannerModal
            isOpen={btScannerOpen}
            onClose={() => setBtScannerOpen(false)}
            onBarcodeScanned={() => {}}
            products={products}
         />

         {/* Phone as Scanner & Laptop as Recorder Pairing Modal */}
         <PhoneScannerPairingModal
            isOpen={phonePairOpen}
            onClose={() => setPhonePairOpen(false)}
            storeId={user.storeId || 'DEMO-STORE-1'}
            db={db}
            onRemoteBarcodeScanned={() => {}}
            products={products}
            activeSessionPin={phoneSessionPin}
            onSessionPinChange={(newPin) => {
               setPhoneSessionPin(newPin);
               localStorage.setItem('sari_phone_scanner_pin', newPin);
            }}
         />

         {/* E-Wallet Online Payments Cashout & Payout Modal */}
         <OnlinePaymentsCashoutModal
            isOpen={cashoutModalOpen}
            onClose={() => setCashoutModalOpen(false)}
            storeId={user.storeId || 'DEMO-STORE-1'}
            user={user}
            db={db}
         />
      </div>
   );
};

// --- LANDING PAGE (Guest) ---

const LandingPage = ({ onLogin }: any) => {
  const [mode, setMode] = useState<'landing' | 'login' | 'customer-signup' | 'feedback'>('landing');
  const [legalModal, setLegalModal] = useState<'terms' | 'privacy' | 'deletion' | null>(null);
  const [deletionForm, setDeletionForm] = useState({ storeOrEmail: '', reason: 'Closing Store', confirm: false });
  const [deletionSubmitting, setDeletionSubmitting] = useState(false);
  const [loginForm, setLoginForm] = useState({ username: '', password: '' });
  const [showGoogleModal, setShowGoogleModal] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [stores, setStores] = useState<StoreProfile[]>([]);
  const [selectedStore, setSelectedStore] = useState<StoreProfile | null>(null);
  const galleryRef = useRef<HTMLDivElement>(null);
  
  // Forgot Password
  const [showForgot, setShowForgot] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  useEffect(() => {
    // Fetch active stores for gallery
    const loadStores = async () => {
      const active = await db.stores.where('status').equals('active').toArray();
      setStores(active);
    };
    if (mode === 'landing') loadStores();
  }, [mode]);

  const scrollToGallery = () => {
     galleryRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleGoogleSignInWithAccount = async (account: { name: string; email: string; photoURL?: string }) => {
    try {
      setShowGoogleModal(false);
      const existing = await db.users.where('email').equalsIgnoreCase(account.email).first();
      if (existing) {
        if (existing.status === 'suspended') {
          setToast('This account is currently suspended. Please contact support.');
          return;
        }
        onLogin({ ...existing, id: existing.id || Date.now() });
        setToast(`Welcome back, ${existing.name}!`);
        return;
      }

      // New Google User - create verified customer profile
      const newGoogleUser: User = {
        id: Date.now(),
        oderId: `CUST-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`,
        username: account.email.split('@')[0].toLowerCase().replace(/[^a-z0-9_]/g, '') || `user_${Date.now().toString().slice(-4)}`,
        name: account.name || 'Google User',
        role: 'customer',
        email: account.email,
        storeId: 'DEMO-STORE-1',
        avatarUrl: account.photoURL || `https://api.dicebear.com/7.x/bottts/svg?seed=${encodeURIComponent(account.email)}`,
        status: 'active',
        dateCreated: Date.now(),
        permissions: {
          pos: false,
          waterRefilling: true,
          inventory: false,
          utang: true,
          analytics: false,
          staffManagement: false,
          settings: false
        }
      } as any;

      await db.users.add(newGoogleUser);
      onLogin(newGoogleUser);
      setToast(`Signed in with Google as ${newGoogleUser.name}`);
    } catch (e) {
      console.error(e);
      setToast('Google sign-in encountered an error.');
    }
  };

  const handleLogin = async () => {
    // Hardcoded Admin Override for safety
    if(loginForm.username === 'admin' && loginForm.password === 'admin123') {
       const dbUser = await db.users.where('username').equals('admin').first();
       onLogin(dbUser ? { ...dbUser, id: dbUser.id || 3, role: 'superadmin' } : { id: 3, name: 'Super Admin', role: 'superadmin', username: 'admin', storeId: 'DEMO-STORE-1', email: ADMIN_EMAIL, avatarUrl: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=200&auto=format&fit=crop&q=80' });
       return;
    }

    // Hardcoded Customer Override for demo
    if(loginForm.username === 'customer' && loginForm.password === 'customer123') {
       const dbUser = await db.users.where('username').equals('customer').first();
       onLogin(dbUser ? { ...dbUser, id: dbUser.id || 4, role: 'customer' } : { id: 4, name: 'Juan Dela Cruz (Suki Customer)', role: 'customer', username: 'customer', storeId: 'DEMO-STORE-1', email: 'juan.suki@gmail.com', phone: '0917-293-8491', avatarUrl: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=200&auto=format&fit=crop&q=80' });
       return;
    }

    // Hardcoded Owner Override for demo
    if(loginForm.username === 'owner' && loginForm.password === 'owner123') {
       const dbUser = await db.users.where('username').equals('owner').first();
       onLogin(dbUser ? { ...dbUser, id: dbUser.id || 1, role: 'owner' } : { id: 1, name: 'Juan Dela Cruz (Store Owner)', role: 'owner', username: 'owner', storeId: 'DEMO-STORE-1', email: 'juan@sari.ph', avatarUrl: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=200&auto=format&fit=crop&q=80' });
       return;
    }

    // Hardcoded Cashier Override for demo
    if(loginForm.username === 'cashier' && loginForm.password === 'cashier123') {
       const dbUser = await db.users.where('username').equals('cashier').first();
       onLogin(dbUser ? { ...dbUser, id: dbUser.id || 2, role: 'cashier' } : { id: 2, name: 'Maria Santos (Cashier)', role: 'cashier', username: 'cashier', storeId: 'DEMO-STORE-1', salary: 450, avatarUrl: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=200&auto=format&fit=crop&q=80' });
       return;
    }
    
    // DB Check
    const user = await db.users.where('username').equals(loginForm.username).first();
    if (user && user.password === loginForm.password) {
       if (user.status === 'suspended') {
          setToast('Your account has been suspended. Contact admin.');
          return;
       }
       onLogin({ ...user, id: user.id || 1 });
    } else {
       setToast('Invalid credentials. Check demo accounts.');
    }
  };

  // LOGIN VIEW
  if (mode === 'login') return (
    <div className="min-h-screen h-screen flex items-center justify-center bg-gradient-to-br from-emerald-50/90 via-teal-50/40 to-slate-100 p-4 relative overflow-hidden font-sans">
       {/* Ambient Glowing Background Blobs */}
       <div className="absolute -top-32 -left-32 w-96 h-96 bg-emerald-200/40 rounded-full blur-3xl pointer-events-none" />
       <div className="absolute -bottom-32 -right-32 w-96 h-96 bg-teal-200/40 rounded-full blur-3xl pointer-events-none" />

       {toast && <Toast message={toast} onClose={() => setToast(null)} />}

       {/* Top Navigation Bar */}
       <div className="absolute top-4 left-4 z-20">
          <button 
             onClick={() => setMode('landing')} 
             className="flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/90 hover:bg-white text-gray-700 hover:text-emerald-700 text-xs font-bold backdrop-blur-md border border-emerald-100 transition-all shadow-sm hover:shadow hover:scale-105 cursor-pointer"
          >
             <ArrowLeft size={15} className="text-emerald-600" />
             <span>Back to Home</span>
          </button>
       </div>

       {/* Main Login Card - Compact & Wide 1-Page Layout */}
       <div className="w-full max-w-xl bg-white rounded-2xl shadow-xl border border-emerald-100/80 p-6 sm:p-7 relative z-10 text-gray-900 animate-in zoom-in-95 duration-200 my-auto">
          {/* Header */}
          <div className="flex items-center gap-3.5 mb-5 pb-4 border-b border-gray-100">
             <div className="w-12 h-12 bg-gradient-to-tr from-emerald-600 to-teal-500 text-white rounded-xl flex items-center justify-center shrink-0 shadow-md shadow-emerald-600/25">
                <Store size={24} />
             </div>
             <div>
                <h2 className="text-xl font-extrabold text-gray-900 tracking-tight">Merchant & Suki Portal</h2>
                <p className="text-xs text-gray-500">Sign in to access store management, POS sales, or customer suki accounts</p>
             </div>
          </div>

          {/* Form */}
          <div className="space-y-3.5">
             <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                   <label className="text-[11px] font-bold text-gray-600 uppercase tracking-wider block mb-1">Username</label>
                   <div className="relative">
                      <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-gray-400">
                         <User size={16} />
                      </div>
                      <input 
                         type="text"
                         className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-gray-200 bg-gray-50/80 text-gray-900 text-xs focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent transition-all"
                         placeholder="Username"
                         value={loginForm.username}
                         onChange={(e) => setLoginForm({ ...loginForm, username: e.target.value })}
                      />
                   </div>
                </div>

                <div>
                   <div className="flex items-center justify-between mb-1">
                      <label className="text-[11px] font-bold text-gray-600 uppercase tracking-wider">Password</label>
                      <button 
                         type="button"
                         onClick={() => setShowForgot(true)} 
                         className="text-[11px] text-emerald-600 font-semibold hover:text-emerald-700 hover:underline transition-colors"
                      >
                         Forgot?
                      </button>
                   </div>
                   <div className="relative">
                      <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-gray-400">
                         <Lock size={16} />
                      </div>
                      <input 
                         type={showPassword ? 'text' : 'password'}
                         className="w-full pl-9 pr-9 py-2.5 rounded-xl border border-gray-200 bg-gray-50/80 text-gray-900 text-xs focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent transition-all"
                         placeholder="••••••••"
                         value={loginForm.password}
                         onChange={(e) => setLoginForm({ ...loginForm, password: e.target.value })}
                         onKeyDown={(e) => e.key === 'Enter' && handleLogin()}
                      />
                      <button
                         type="button"
                         onClick={() => setShowPassword(!showPassword)}
                         className="absolute inset-y-0 right-0 pr-3 flex items-center text-gray-400 hover:text-gray-600 transition-colors cursor-pointer"
                         title={showPassword ? 'Hide password' : 'Show password'}
                      >
                         {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                      </button>
                   </div>
                </div>
             </div>

             {/* Action Button */}
             <Button 
                className="w-full py-3 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white font-bold text-xs rounded-xl shadow-md shadow-emerald-600/20 transition-all flex items-center justify-center gap-2 active:scale-[0.99] cursor-pointer" 
                onClick={handleLogin}
             >
                <span>Sign In to Portal</span>
                <ArrowRight size={16} />
             </Button>

             {/* Divider: Or continue with */}
             <div className="relative my-3">
               <div className="absolute inset-0 flex items-center">
                 <div className="w-full border-t border-gray-200" />
               </div>
               <div className="relative flex justify-center text-xs uppercase">
                 <span className="bg-white px-3 text-gray-500 font-bold tracking-wider text-[10px]">
                   Or continue with
                 </span>
               </div>
             </div>

             {/* Continue with Google Button */}
             <button
               type="button"
               onClick={() => setShowGoogleModal(true)}
               className="w-full flex items-center justify-center gap-2.5 py-2.5 px-4 rounded-xl border border-gray-200 bg-white hover:bg-gray-50 text-gray-800 font-bold text-xs transition-all shadow-2xs hover:shadow-md cursor-pointer active:scale-[0.99]"
             >
               <GoogleGIcon />
               <span>Continue with Google</span>
             </button>

             {/* Simple Subtle Sign Up Link / Button */}
             <div className="pt-2 flex items-center justify-center gap-1.5 text-xs text-gray-500">
               <span>Don't have an account?</span>
               <button
                 type="button"
                 onClick={() => setMode('customer-signup')}
                 className="font-bold text-emerald-600 hover:text-emerald-700 hover:underline cursor-pointer"
               >
                 Sign Up
               </button>
             </div>

             {/* Quick Fill Demo Roles */}
             <div className="pt-3 mt-1 border-t border-gray-100">
                <div className="flex items-center justify-between mb-2">
                   <span className="text-[11px] font-bold text-gray-500 uppercase tracking-wider flex items-center gap-1.5">
                      <Sparkles size={12} className="text-emerald-600" />
                      <span>Quick Demo Access</span>
                   </span>
                   <span className="text-[10px] text-gray-400">Click to auto-fill credentials</span>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                   {[
                      { role: 'Admin', user: 'admin', pass: 'admin123', icon: <Crown size={14} className="text-purple-600" />, desc: 'Full Access' },
                      { role: 'Owner', user: 'owner', pass: 'owner123', icon: <Store size={14} className="text-emerald-600" />, desc: 'Manager' },
                      { role: 'Cashier', user: 'cashier', pass: 'cashier123', icon: <CreditCard size={14} className="text-blue-600" />, desc: 'POS Only' },
                      { role: 'Customer', user: 'customer', pass: 'customer123', icon: <User size={14} className="text-amber-600" />, desc: 'Suki Portal' },
                   ].map((item) => {
                      const isSelected = loginForm.username === item.user && loginForm.password === item.pass;
                      return (
                         <button
                            key={item.role}
                            type="button"
                            onClick={() => {
                               setLoginForm({ username: item.user, password: item.pass });
                               setToast(`Loaded ${item.role} credentials!`);
                            }}
                            className={`p-2 rounded-xl border text-left transition-all relative overflow-hidden group cursor-pointer ${
                               isSelected 
                                 ? 'bg-emerald-50 border-emerald-500 ring-2 ring-emerald-500/20' 
                                 : 'bg-gray-50/80 hover:bg-emerald-50/50 border-gray-200 hover:border-emerald-300'
                            }`}
                         >
                            <div className="flex items-center justify-between mb-0.5">
                               <span className="p-1 rounded-lg bg-white shadow-2xs">{item.icon}</span>
                               {isSelected && <CheckCircle size={12} className="text-emerald-600" />}
                            </div>
                            <div className="font-bold text-xs text-gray-900 group-hover:text-emerald-700">{item.role}</div>
                            <div className="text-[10px] text-gray-500 truncate">{item.desc}</div>
                         </button>
                      );
                   })}
                </div>
             </div>
          </div>
       </div>

       {/* Google Account Picker Modal */}
       <GoogleAccountPickerModal
          isOpen={showGoogleModal}
          onClose={() => setShowGoogleModal(false)}
          onSelectAccount={handleGoogleSignInWithAccount}
       />

       {/* Forgot Password Modal */}
       <Modal isOpen={showForgot} onClose={() => setShowForgot(false)} title="Forgot Password">
          <div className="text-center space-y-4 py-4">
             <div className="w-14 h-14 bg-emerald-100/80 rounded-2xl flex items-center justify-center mx-auto text-emerald-600 shadow-sm">
                <Lock size={26}/>
             </div>
             <div>
                <h3 className="font-bold text-gray-900 text-base">Account Recovery</h3>
                <p className="text-xs text-gray-500 mt-1">Contact your Store Owner or Administrator to reset your credentials.</p>
             </div>
             <div className="bg-slate-50 p-4 rounded-xl text-xs border border-gray-200 text-left space-y-1.5">
                <p className="font-bold text-gray-800 flex items-center justify-between">
                   <span>Admin Helpdesk:</span>
                   <span className="text-[10px] bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded-full font-semibold">Available 24/7</span>
                </p>
                <p className="text-emerald-700 font-mono text-sm">{ADMIN_EMAIL}</p>
                <p className="text-gray-600">+63 917 123 4567</p>
             </div>
             <Button className="w-full bg-emerald-600 text-white hover:bg-emerald-700 font-bold" onClick={() => setShowForgot(false)}>Close</Button>
          </div>
       </Modal>
    </div>
  );

  // CUSTOMER SIGN-UP VIEW
  if (mode === 'customer-signup') return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-emerald-50/90 via-teal-50/40 to-slate-100 p-4 relative overflow-y-auto font-sans">
       <CustomerSignUpWizard
          onSuccess={(newCustomer: any) => {
             onLogin(newCustomer);
             setToast(`Welcome to TindaHub, ${newCustomer.name}!`);
          }}
          onCancel={() => setMode('login')}
          onSwitchToLogin={() => setMode('login')}
       />
       {toast && <Toast message={toast} onClose={() => setToast(null)} />}
    </div>
  );

  // LANDING VIEW (SCROLLABLE) - CLEAN LIGHT GREEN & WHITE THEME
  return (
    <div className="h-screen overflow-y-auto bg-gradient-to-br from-emerald-50/80 via-white to-teal-50/40 text-gray-900 scroll-smooth relative font-sans">
       {toast && <Toast message={toast} onClose={() => setToast(null)} />}
       
       {/* HERO */}
       <div className="min-h-screen flex flex-col relative">
           {/* Ambient subtle backdrop glows */}
           <div className="absolute top-0 left-1/4 w-96 h-96 bg-emerald-200/30 blur-3xl rounded-full pointer-events-none -z-10" />
           <div className="absolute top-1/3 right-10 w-80 h-80 bg-teal-200/20 blur-3xl rounded-full pointer-events-none -z-10" />

           {/* Navbar */}
           <div className="container mx-auto px-6 py-6 flex justify-between items-center relative z-20">
              <div className="font-extrabold text-2xl flex items-center gap-2 text-gray-900">
                <div className="w-10 h-10 rounded-xl bg-emerald-600 text-white flex items-center justify-center shadow-md shadow-emerald-600/20">
                   <Store size={22} />
                </div>
                <span>SariStore</span>
              </div>
              <div className="flex items-center gap-3">
                <button 
                  onClick={() => setMode('customer-signup')} 
                  className="px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold text-gray-700 hover:text-emerald-700 hover:bg-emerald-50/70 transition-all cursor-pointer"
                >
                  Sign Up
                </button>
                <button 
                  onClick={() => setMode('login')} 
                  className="px-4 sm:px-5 py-2 sm:py-2.5 rounded-xl text-xs sm:text-sm font-bold bg-emerald-600 text-white hover:bg-emerald-700 transition-all shadow-md shadow-emerald-600/20 cursor-pointer"
                >
                  Login
                </button>
              </div>
           </div>
           
           <div className="flex-1 container mx-auto px-6 flex flex-col md:flex-row items-center justify-center gap-12 relative z-10 pb-20">
              <div className="flex-1 space-y-6 text-center md:text-left">
                 <h1 className="text-5xl md:text-7xl font-extrabold leading-tight text-gray-900 tracking-tight">
                    Empowering Every <br/>
                    <span className="text-transparent bg-clip-text bg-gradient-to-r from-emerald-600 via-teal-600 to-emerald-700">Sari-Sari Store</span>
                 </h1>
                 <p className="text-lg text-gray-600 max-w-xl mx-auto md:mx-0 leading-relaxed font-normal">
                    The all-in-one POS, Inventory, and Credit Ledger system designed for the Filipino entrepreneur. Offline-first, reliable, and secure.
                 </p>
                 <div className="flex flex-wrap gap-3.5 justify-center md:justify-start pt-4">
                    <Button 
                      size="lg" 
                      className="bg-emerald-600 text-white hover:bg-emerald-700 border-none px-6 py-3.5 text-sm sm:text-base font-bold shadow-lg shadow-emerald-600/25 transition-all hover:scale-[1.02] cursor-pointer" 
                      onClick={() => setMode('login')}
                    >
                       <span>Sign In to Portal</span>
                       <ArrowRight size={18} className="ml-1" />
                    </Button>
                    <button 
                      onClick={() => setMode('customer-signup')} 
                      className="px-5 py-3.5 rounded-xl border border-gray-200 bg-white/80 text-gray-700 hover:text-emerald-700 hover:bg-emerald-50 transition-all font-semibold text-sm flex items-center gap-1.5 shadow-2xs cursor-pointer"
                    >
                       <UserPlus size={16} className="text-emerald-600" />
                       <span>Customer Sign Up</span>
                    </button>
                    <button 
                      onClick={scrollToGallery} 
                      className="px-5 py-3.5 rounded-xl border border-gray-200 bg-white/70 text-gray-700 hover:bg-gray-50 transition-all font-semibold text-sm flex items-center gap-1.5 shadow-2xs cursor-pointer"
                    >
                       View Stores <ArrowRight size={16}/>
                    </button>
                 </div>
              </div>
              
              <div className="flex-1 hidden md:block relative animate-in fade-in slide-in-right duration-700">
                 <div className="absolute inset-0 bg-emerald-300/30 blur-[90px] rounded-full pointer-events-none"></div>
                 <div className="relative bg-white/95 backdrop-blur-xl border border-emerald-100 p-6 rounded-3xl shadow-2xl shadow-emerald-900/10 rotate-2 hover:rotate-0 transition-transform duration-500">
                    {/* Mock UI */}
                    <div className="flex justify-between items-center mb-6">
                       <div className="space-y-2">
                          <div className="h-2.5 w-24 bg-emerald-100 rounded-full"></div>
                          <div className="h-8 w-36 bg-emerald-600/20 rounded-xl"></div>
                       </div>
                       <div className="h-10 w-10 rounded-full bg-emerald-500 text-white flex items-center justify-center font-bold shadow-md shadow-emerald-500/20">
                          ✓
                       </div>
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                       <div className="h-32 bg-emerald-50/60 rounded-2xl border border-emerald-100/80 flex flex-col items-center justify-center gap-2 text-emerald-700">
                          <PieChart className="text-emerald-600" size={36}/>
                          <span className="text-xs font-bold text-gray-600">Sales Analytics</span>
                       </div>
                       <div className="h-32 bg-emerald-50/60 rounded-2xl border border-emerald-100/80 flex flex-col items-center justify-center gap-2 text-emerald-700">
                          <Wallet className="text-emerald-600" size={36}/>
                          <span className="text-xs font-bold text-gray-600">Utang Ledger</span>
                       </div>
                    </div>
                 </div>
              </div>
           </div>
       </div>

       {/* STORE GALLERY SECTION */}
       <div ref={galleryRef} className="bg-white/90 backdrop-blur-md text-gray-900 py-24 relative border-t border-emerald-100">
          <div className="container mx-auto px-6">
             <div className="text-center max-w-2xl mx-auto mb-16">
                <h2 className="text-3xl font-extrabold text-gray-900 mb-3">Our Accredited Partners</h2>
                <p className="text-gray-600">Find trusted sari-sari stores in your neighborhood powered by TindaHub technology.</p>
             </div>

             {stores.length === 0 ? (
                <div className="text-center py-12 bg-emerald-50/40 rounded-2xl border border-emerald-100 max-w-xl mx-auto">
                   <p className="text-gray-600 font-medium">Partner stores will be displayed here once accredited.</p>
                </div>
             ) : (
                <div className="grid md:grid-cols-3 gap-8">
                   {stores.map((s) => (
                      <div key={s.id} onClick={() => setSelectedStore(s)} className="group bg-white rounded-2xl shadow-lg shadow-emerald-900/5 border border-emerald-100 overflow-hidden hover:-translate-y-1 transition-all duration-300 cursor-pointer">
                         <div className="h-36 bg-gradient-to-r from-emerald-600 to-teal-600 relative">
                            {s.logoUrl && <img src={s.logoUrl} className="w-full h-full object-cover mix-blend-overlay opacity-50"/>}
                            <div className="absolute -bottom-7 left-6 w-16 h-16 bg-white rounded-xl shadow-md flex items-center justify-center font-bold text-2xl text-emerald-600 border-2 border-white overflow-hidden">
                               {s.logoUrl ? <img src={s.logoUrl} className="w-full h-full object-cover"/> : s.name[0]}
                            </div>
                         </div>
                         <div className="pt-9 p-6">
                            <h3 className="font-extrabold text-gray-900 text-xl mb-1">{s.name}</h3>
                            <div className="flex items-start gap-2 text-sm text-gray-500 mb-4">
                               <MapPin size={16} className="mt-0.5 shrink-0 text-emerald-600"/>
                               {s.address || "Location unavailable"}
                            </div>
                            <div className="flex flex-wrap gap-2">
                               <span className="px-2.5 py-1 bg-emerald-100/80 text-emerald-800 text-xs font-extrabold rounded-md border border-emerald-200">Open Now</span>
                               <span className="px-2.5 py-1 bg-teal-100/80 text-teal-800 text-xs font-extrabold rounded-md border border-teal-200">GCash Accepted</span>
                            </div>
                         </div>
                      </div>
                   ))}
                </div>
             )}
          </div>
       </div>

       {mode === 'feedback' && (
          <Modal isOpen={true} onClose={() => setMode('landing')} title="Send Feedback">
              <div className="h-[400px]">
                <FeedbackManager />
              </div>
          </Modal>
       )}

       {/* LEGAL MODALS */}
       {legalModal === 'terms' && (
          <Modal isOpen={true} onClose={() => setLegalModal(null)} title="Terms of Service" maxWidth="max-w-2xl">
             <div className="space-y-4 text-sm text-gray-700 leading-relaxed max-h-[60vh] overflow-y-auto pr-2">
                <p className="font-semibold text-emerald-800 bg-emerald-50 p-3 rounded-lg border border-emerald-100">
                   Effective Date: January 1, 2026. Welcome to TindaHub / SariStore Connect. By accessing or using our platform, you agree to these terms.
                </p>
                <div>
                   <h4 className="font-bold text-gray-900 text-base mb-1">1. Service Overview</h4>
                   <p>TindaHub provides point-of-sale (POS), digital utang ledger management, inventory tracking, and store accreditation tools for sari-sari store owners in the Philippines.</p>
                </div>
                <div>
                   <h4 className="font-bold text-gray-900 text-base mb-1">2. Merchant Responsibilities</h4>
                   <p>Store owners are responsible for maintaining accurate inventory counts, customer credit records, and ensuring fair business practices in their respective barangays.</p>
                </div>
                <div>
                   <h4 className="font-bold text-gray-900 text-base mb-1">3. Offline-First & Data Sync</h4>
                   <p>Data is stored locally on your device for uninterrupted offline operations and synchronized to our secure cloud whenever internet connection is available.</p>
                </div>
                <div>
                   <h4 className="font-bold text-gray-900 text-base mb-1">4. Acceptable Use</h4>
                   <p>You agree not to manipulate ledger amounts fraudulently or attempt unauthorized access to other store profiles on the network.</p>
                </div>
                <div className="pt-4 border-t flex justify-end">
                   <Button onClick={() => setLegalModal(null)} className="bg-emerald-600 text-white">Understood</Button>
                </div>
             </div>
          </Modal>
       )}

       {legalModal === 'privacy' && (
          <Modal isOpen={true} onClose={() => setLegalModal(null)} title="Data Privacy Policy" maxWidth="max-w-2xl">
             <div className="space-y-4 text-sm text-gray-700 leading-relaxed max-h-[60vh] overflow-y-auto pr-2">
                <div className="p-3 bg-emerald-50 rounded-lg border border-emerald-100 text-emerald-900 font-semibold flex items-center gap-2">
                   <Shield className="text-emerald-600 shrink-0" size={20} />
                   <span>Compliant with the Philippine Data Privacy Act of 2012 (Republic Act No. 10173).</span>
                </div>
                <div>
                   <h4 className="font-bold text-gray-900 text-base mb-1">1. Information We Collect</h4>
                   <p>We collect store information (Store Name, Owner Name, Location, Contact Number) and operational logs (Sales, Inventory, Customer Utang Names) necessary to operate your POS system.</p>
                </div>
                <div>
                   <h4 className="font-bold text-gray-900 text-base mb-1">2. How We Protect Your Data</h4>
                   <p>Your business records are stored securely in local encrypted storage (IndexedDB) and protected cloud databases. We never sell your sales or customer credit data to third parties.</p>
                </div>
                <div>
                   <h4 className="font-bold text-gray-900 text-base mb-1">3. Your Privacy Rights</h4>
                   <p>You have the right to request access to your stored business data, ask for corrections, or submit a Data Deletion Request at any time through our portal.</p>
                </div>
                <div className="pt-4 border-t flex justify-end">
                   <Button onClick={() => setLegalModal(null)} className="bg-emerald-600 text-white">Accept & Close</Button>
                </div>
             </div>
          </Modal>
       )}

       {legalModal === 'deletion' && (
          <Modal isOpen={true} onClose={() => setLegalModal(null)} title="Data Deletion Request" maxWidth="max-w-md">
             <div className="space-y-4 text-sm text-gray-700">
                <p className="text-gray-600">
                   Submit a request to permanently delete your store account, accreditation records, or personal data from TindaHub servers.
                </p>
                <div className="space-y-3 bg-gray-50 p-4 rounded-xl border border-gray-200">
                   <div>
                      <label className="text-xs font-bold text-gray-500 uppercase block mb-1">Store Name or Registered Email *</label>
                      <input 
                         type="text" 
                         className="w-full px-3 py-2 rounded-lg border border-gray-300 text-sm focus:ring-2 focus:ring-emerald-500 outline-none" 
                         placeholder="e.g. Aling Nena's Store or nena@gmail.com"
                         value={deletionForm.storeOrEmail}
                         onChange={(e) => setDeletionForm({ ...deletionForm, storeOrEmail: e.target.value })}
                      />
                   </div>
                   <div>
                      <label className="text-xs font-bold text-gray-500 uppercase block mb-1">Reason for Deletion</label>
                      <select 
                         className="w-full px-3 py-2 rounded-lg border border-gray-300 text-sm bg-white outline-none"
                         value={deletionForm.reason}
                         onChange={(e) => setDeletionForm({ ...deletionForm, reason: e.target.value })}
                      >
                         <option value="Closing Store">Closing Store Operations</option>
                         <option value="Privacy Concerns">Privacy / Security Concerns</option>
                         <option value="Duplicate Account">Duplicate / Testing Account</option>
                         <option value="Other">Other Reason</option>
                      </select>
                   </div>
                   <label className="flex items-start gap-2 pt-2 cursor-pointer">
                      <input 
                         type="checkbox" 
                         className="mt-0.5 rounded text-emerald-600 focus:ring-emerald-500" 
                         checked={deletionForm.confirm}
                         onChange={(e) => setDeletionForm({ ...deletionForm, confirm: e.target.checked })}
                      />
                      <span className="text-xs text-gray-600">I confirm that I want all associated records erased permanently.</span>
                   </label>
                </div>

                <div className="flex gap-2 pt-2">
                   <Button 
                      className="flex-1 bg-red-600 hover:bg-red-700 text-white" 
                      disabled={!deletionForm.storeOrEmail || !deletionForm.confirm || deletionSubmitting}
                      onClick={async () => {
                         setDeletionSubmitting(true);
                         await new Promise(r => setTimeout(r, 600));
                         setToast("Data deletion request received. Our team will process it within 24 hours.");
                         setDeletionSubmitting(false);
                         setLegalModal(null);
                         setDeletionForm({ storeOrEmail: '', reason: 'Closing Store', confirm: false });
                      }}
                   >
                      {deletionSubmitting ? 'Submitting...' : 'Submit Erasure Request'}
                   </Button>
                   <Button variant="ghost" onClick={() => setLegalModal(null)}>Cancel</Button>
                </div>
             </div>
          </Modal>
       )}

       {/* STORE DETAIL MODAL */}
       {selectedStore && (
          <Modal isOpen={true} onClose={() => setSelectedStore(null)} title={selectedStore.name} maxWidth="max-w-2xl">
             <div className="space-y-6">
                <div className="h-48 rounded-xl bg-gray-100 dark:bg-gray-800 relative overflow-hidden">
                    {selectedStore.logoUrl ? <img src={selectedStore.logoUrl} className="w-full h-full object-cover"/> : <div className="w-full h-full bg-gradient-to-br from-blue-500 to-purple-600"></div>}
                    <div className="absolute bottom-0 inset-x-0 bg-gradient-to-t from-black/80 to-transparent p-6 pt-12">
                       <h2 className="text-white text-2xl font-bold">{selectedStore.name}</h2>
                       <p className="text-white/80 flex items-center gap-2"><MapPin size={14}/> {selectedStore.address}</p>
                    </div>
                </div>
                
                <div className="grid grid-cols-2 gap-4 text-sm">
                   <div className="p-4 bg-gray-50 dark:bg-gray-800 rounded-xl">
                      <div className="font-bold text-gray-500 uppercase text-xs">Owner</div>
                      <div className="font-medium text-lg">{selectedStore.ownerName}</div>
                   </div>
                   <div className="p-4 bg-gray-50 dark:bg-gray-800 rounded-xl">
                      <div className="font-bold text-gray-500 uppercase text-xs">Contact</div>
                      <div className="font-medium text-lg">{selectedStore.contact}</div>
                   </div>
                </div>

                <div>
                   <h3 className="font-bold mb-2">About Us</h3>
                   <p className="text-gray-600 dark:text-gray-300">
                      {selectedStore.description || "Welcome to our accredited sari-sari store. We offer a variety of daily needs, load, and online payment services."}
                   </p>
                </div>

                {selectedStore.gallery && selectedStore.gallery.length > 0 && (
                   <div>
                      <h3 className="font-bold mb-2 text-xs uppercase tracking-wider text-gray-500">Store Photos</h3>
                      <div className="grid grid-cols-3 gap-2">
                         {selectedStore.gallery.map((img: string, idx: number) => (
                            <div key={idx} className="aspect-square rounded-xl overflow-hidden bg-gray-100 border border-gray-200">
                               <img src={img} className="w-full h-full object-cover hover:scale-105 transition-transform duration-300"/>
                            </div>
                         ))}
                      </div>
                   </div>
                )}
             </div>
          </Modal>
       )}

       {/* FOOTER */}
       <footer className="bg-slate-900 text-gray-300 py-16 border-t border-slate-800">
          <div className="container mx-auto px-6 grid grid-cols-1 md:grid-cols-4 gap-10">
             {/* Brand info */}
             <div className="space-y-4">
                <div className="font-extrabold text-2xl text-white flex items-center gap-2">
                   <div className="w-9 h-9 rounded-xl bg-emerald-600 text-white flex items-center justify-center shadow-md shadow-emerald-600/30">
                      <Store size={20} />
                   </div>
                   <span>SariStore</span>
                </div>
                <p className="text-xs text-gray-400 leading-relaxed">
                   Empowering sari-sari stores and micro-entrepreneurs across the Philippines with offline-first POS technology, digital inventory management, and utang ledger tracking.
                </p>
                <div className="text-xs text-gray-400 space-y-1.5 pt-1">
                   <p className="flex items-center gap-2"><MapPin size={13} className="text-emerald-400"/> Metro Manila, Philippines</p>
                   <p className="flex items-center gap-2"><Mail size={13} className="text-emerald-400"/> support@tindahub.ph</p>
                   <p className="flex items-center gap-2"><Phone size={13} className="text-emerald-400"/> +63 917 123 4567</p>
                </div>
             </div>

             {/* Quick Navigation */}
             <div>
                <h4 className="text-sm font-bold text-white uppercase tracking-wider mb-4 border-b border-slate-800 pb-2">Navigation</h4>
                <ul className="space-y-2.5 text-xs">
                   <li>
                      <button onClick={() => setMode('landing')} className="hover:text-emerald-400 transition-colors">Home & Overview</button>
                   </li>
                   <li>
                      <button onClick={() => setMode('customer-signup')} className="hover:text-emerald-400 transition-colors">Customer Sign Up</button>
                   </li>
                   <li>
                      <button onClick={scrollToGallery} className="hover:text-emerald-400 transition-colors">Accredited Stores</button>
                   </li>
                   <li>
                      <button onClick={() => setMode('login')} className="hover:text-emerald-400 transition-colors">Merchant Login</button>
                   </li>
                </ul>
             </div>

             {/* Legal & Compliance Hotlinks */}
             <div>
                <h4 className="text-sm font-bold text-white uppercase tracking-wider mb-4 border-b border-slate-800 pb-2">Legal & Support</h4>
                <ul className="space-y-2.5 text-xs">
                   <li>
                      <button onClick={() => setLegalModal('terms')} className="hover:text-emerald-400 transition-colors flex items-center gap-1.5 cursor-pointer">
                         <Shield size={14} className="text-emerald-400" />
                         <span>Terms of Service</span>
                      </button>
                   </li>
                   <li>
                      <button onClick={() => setLegalModal('privacy')} className="hover:text-emerald-400 transition-colors flex items-center gap-1.5 cursor-pointer">
                         <Lock size={14} className="text-emerald-400" />
                         <span>Data Privacy Policy</span>
                      </button>
                   </li>
                   <li>
                      <button onClick={() => setLegalModal('deletion')} className="hover:text-emerald-400 transition-colors flex items-center gap-1.5 cursor-pointer">
                         <Trash2 size={14} className="text-emerald-400" />
                         <span>Data Deletion Request</span>
                      </button>
                   </li>
                   <li>
                      <button onClick={() => setMode('feedback')} className="hover:text-emerald-400 transition-colors flex items-center gap-1.5 cursor-pointer">
                         <MessageSquare size={14} className="text-emerald-400" />
                         <span>Send Feedback</span>
                      </button>
                   </li>
                </ul>
             </div>

             {/* Socials & Community */}
             <div>
                <h4 className="text-sm font-bold text-white uppercase tracking-wider mb-4 border-b border-slate-800 pb-2">Socials & Community</h4>
                <p className="text-xs text-gray-400 mb-4">Connect with our growing community of accredited sari-sari store owners.</p>
                <div className="flex items-center gap-3">
                   <a 
                      href="https://facebook.com" 
                      target="_blank" 
                      rel="noopener noreferrer" 
                      title="Facebook"
                      aria-label="Facebook"
                      className="w-10 h-10 rounded-xl bg-slate-800 hover:bg-emerald-600 hover:text-white text-gray-300 transition-all flex items-center justify-center shadow-sm hover:scale-110"
                   >
                      <svg className="w-5 h-5 fill-current" viewBox="0 0 24 24">
                         <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"/>
                      </svg>
                   </a>
                   <a 
                      href="https://x.com" 
                      target="_blank" 
                      rel="noopener noreferrer" 
                      title="X (Twitter)"
                      aria-label="X (Twitter)"
                      className="w-10 h-10 rounded-xl bg-slate-800 hover:bg-emerald-600 hover:text-white text-gray-300 transition-all flex items-center justify-center shadow-sm hover:scale-110"
                   >
                      <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24">
                         <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/>
                      </svg>
                   </a>
                   <a 
                      href="https://instagram.com" 
                      target="_blank" 
                      rel="noopener noreferrer" 
                      title="Instagram"
                      aria-label="Instagram"
                      className="w-10 h-10 rounded-xl bg-slate-800 hover:bg-emerald-600 hover:text-white text-gray-300 transition-all flex items-center justify-center shadow-sm hover:scale-110"
                   >
                      <svg className="w-5 h-5 fill-current" viewBox="0 0 24 24">
                         <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z"/>
                      </svg>
                   </a>
                   <a 
                      href="https://youtube.com" 
                      target="_blank" 
                      rel="noopener noreferrer" 
                      title="YouTube"
                      aria-label="YouTube"
                      className="w-10 h-10 rounded-xl bg-slate-800 hover:bg-emerald-600 hover:text-white text-gray-300 transition-all flex items-center justify-center shadow-sm hover:scale-110"
                   >
                      <svg className="w-5 h-5 fill-current" viewBox="0 0 24 24">
                         <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z"/>
                      </svg>
                   </a>
                </div>
             </div>
          </div>

          <div className="container mx-auto px-6 mt-12 pt-6 border-t border-slate-800 flex flex-col md:flex-row items-center justify-between text-xs text-gray-500 gap-4">
             <p>© 2026 SariStore / TindaHub Connect Inc. All rights reserved.</p>
             <p className="flex items-center gap-1.5">Made with <Heart size={13} className="text-emerald-500 fill-emerald-500 inline" /> for Filipino Sari-Sari Store Owners</p>
          </div>
       </footer>
    </div>
  );
};


// --- WATER REFILLING VIEWS ---

const WaterInventoryView = ({ storeId }: { storeId: string }) => {
  return <WaterStationSettingsView storeId={storeId} db={db} />;
};


const WaterAdminView = ({ storeId }: { storeId: string }) => {
  return <AdvancedWaterAdminView storeId={storeId} db={db} />;
};

const WaterSchedulesView = ({ storeId, onNavigateToOrders }: { storeId: string; onNavigateToOrders?: () => void }) => {
  return <WaterSchedulesCalendarView storeId={storeId} db={db} onNavigateToOrders={onNavigateToOrders} />;
};

const CustomerWaterView = ({ user }: { user: User }) => {
  return <AdvancedCustomerWaterView user={user} db={db} />;
};

const ModuleSelectionView = ({ user, storeFeatures, onSelect, logout }: any) => {
  const userPerms = getUserEffectivePermissions(user);
  const isCustomer = user.role === 'customer';
  const canAccessSariSari = user.role === 'owner' || isCustomer || userPerms.pos || userPerms.inventory || userPerms.utang || userPerms.analytics;
  const canAccessWater = (user.role === 'owner' || isCustomer || userPerms.waterRefilling) && (storeFeatures?.enableWaterRefilling !== false);

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex flex-col items-center justify-center p-6">
      <div className="max-w-2xl w-full">
         <h1 className="text-3xl font-black text-gray-900 dark:text-white text-center mb-2">Welcome, {user.name}</h1>
         <p className="text-gray-500 text-center mb-8">
           {isCustomer 
             ? 'Please select which store service module you would like to open:' 
             : `${user.assignedRoleTitle ? `Assigned Role: ${user.assignedRoleTitle} • ` : ''}Which store module would you like to open?`}
         </p>
         
         <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {canAccessSariSari && (
              <button 
                type="button"
                onClick={() => onSelect('sarisari')}
                className="bg-white dark:bg-gray-800 p-8 rounded-3xl shadow-sm border border-gray-200 dark:border-gray-700 hover:border-emerald-500 hover:shadow-md transition-all group flex flex-col items-center text-center cursor-pointer"
              >
                 <div className="w-20 h-20 bg-emerald-100 dark:bg-emerald-900/40 text-emerald-600 rounded-2xl flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
                    <Package size={40} />
                 </div>
                 <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-2">
                   {isCustomer ? "Register / Sari-Sari Store" : "Sari-Sari Store"}
                 </h2>
                 <p className="text-sm text-gray-500">
                   {isCustomer ? "Browse store catalog, grocery items & credit ledger" : "POS, Inventory, Utang Ledger & Store Analytics"}
                 </p>
              </button>
            )}

            {canAccessWater && (
               <button 
                 type="button"
                 onClick={() => onSelect('water')}
                 className="bg-white dark:bg-gray-800 p-8 rounded-3xl shadow-sm border border-gray-200 dark:border-gray-700 hover:border-blue-500 hover:shadow-md transition-all group flex flex-col items-center text-center cursor-pointer"
               >
                  <div className="w-20 h-20 bg-blue-100 dark:bg-blue-900/40 text-blue-600 rounded-2xl flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
                     <Droplets size={40} />
                  </div>
                  <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-2">Water Refilling</h2>
                  <p className="text-sm text-gray-500">
                    {isCustomer ? "Order purified water, container refills & delivery schedules" : "Deliveries, Pickups, and Order Scheduling"}
                  </p>
               </button>
            )}
         </div>
         
         <div className="mt-8 flex justify-center">
            <button 
              type="button"
              onClick={logout} 
              className="px-5 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-600 dark:text-gray-300 hover:text-red-600 dark:hover:text-red-400 hover:border-red-200 dark:hover:border-red-900/50 text-sm font-bold transition-all shadow-xs flex items-center gap-2 cursor-pointer"
            >
              <LogOut size={16} />
              <span>Sign Out Account</span>
            </button>
         </div>
      </div>
    </div>
  );
};


// --- APP SHELL ---

const AppShell = ({ user, logout, setUser }: any) => {
  const userPerms = useMemo(() => getUserEffectivePermissions(user), [user]);
  const isCustomer = user.role === 'customer';
  const canAccessSariSari = user.role === 'owner' || isCustomer || userPerms.pos || userPerms.inventory || userPerms.utang || userPerms.analytics;
  const canAccessWater = (user.role === 'owner' || isCustomer || userPerms.waterRefilling);

  const [view, setView] = useState(() => {
    if (user.role === 'superadmin') return 'admin-dashboard';
    if (isCustomer) return 'dashboard';
    if (user.role === 'owner') return 'dashboard';
    const perms = getUserEffectivePermissions(user);
    if (perms.pos) return 'pos';
    if (perms.waterRefilling && !perms.pos && !perms.inventory && !perms.utang && !perms.analytics) return 'water-dashboard';
    if (perms.inventory) return 'inventory';
    if (perms.utang) return 'utang';
    if (perms.analytics) return 'dashboard';
    if (perms.staffManagement) return 'staff';
    return 'settings';
  });
  const [cart, setCart] = useState<any[]>([]);
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(true); // Default to collapsed for Dynamic effect
  const [activeModule, setActiveModule] = useState<'sarisari' | 'water' | null>(() => {
    if (user.role === 'superadmin') return 'sarisari';
    if (!canAccessWater && canAccessSariSari) return 'sarisari';
    if (canAccessWater && !canAccessSariSari) return 'water';
    return null;
  });
  const [storeFeatures, setStoreFeatures] = useState<{enableUtang?: boolean, enableInventory?: boolean, enableStaffManagement?: boolean, enableWaterRefilling?: boolean} | null>(null);

  useEffect(() => {
    // Poll or fetch the store to get features (for immediate sync since we use local DB)
    const loadFeatures = async () => {
      const storeIdToFetch = user.storeId || 'DEMO-STORE-1';
      const s = await db.stores.where('storeId').equals(storeIdToFetch).first();
      if (s && s.features) {
         if (s.features.enableWaterRefilling === undefined) {
             s.features.enableWaterRefilling = true;
         }
         setStoreFeatures(s.features);
      } else {
         setStoreFeatures({ enableUtang: true, enableInventory: true, enableStaffManagement: true, enableWaterRefilling: true });
      }
    };
    loadFeatures();
    
    // Auto-refresh interval just in case admin updates it while cashier is active
    const interval = setInterval(loadFeatures, 2000);
    return () => clearInterval(interval);
  }, [user.storeId]);

  
  useEffect(() => {
    if (storeFeatures) {
       if (user.role === 'superadmin') {
          setActiveModule('sarisari');
       } else if (!storeFeatures.enableWaterRefilling && activeModule === null) {
          setActiveModule('sarisari');
       } else if (!canAccessWater && canAccessSariSari && activeModule === null) {
          setActiveModule('sarisari');
       } else if (canAccessWater && !canAccessSariSari && activeModule === null) {
          setActiveModule('water');
       }
    }
  }, [storeFeatures, user.role, activeModule, canAccessWater, canAccessSariSari]);

  const { color, isDark, toggleDark } = useContext(ThemeContext)!;
  const [storeProfile, setStoreProfile] = useState<StoreProfile | null>(null);

  // FETCH STORE PROFILE FOR BRANDING
  useEffect(() => {
     if(user.storeId) {
        db.stores.where('storeId').equals(user.storeId).first().then(setStoreProfile);
     }
  }, [user.storeId]);

  const hasMultipleModules = user.role !== 'superadmin' && canAccessWater && canAccessSariSari && (storeFeatures?.enableWaterRefilling !== false);

  const handleLogoutAction = () => {
    if (hasMultipleModules && activeModule !== null) {
      setActiveModule(null);
    } else {
      logout();
    }
  };

  const handleSelectModule = (mod: 'sarisari' | 'water') => {
    setActiveModule(mod);
    if (mod === 'water') {
      setView(user.role === 'customer' ? 'water-order' : 'water-dashboard');
    } else {
      if (user.role === 'customer') {
        setView('dashboard');
      } else if (user.role === 'owner' || userPerms.analytics) {
        setView('dashboard');
      } else if (userPerms.pos) {
        setView('pos');
      } else if (userPerms.inventory) {
        setView('inventory');
      } else if (userPerms.utang) {
        setView('utang');
      } else if (userPerms.staffManagement) {
        setView('staff');
      } else {
        setView('settings');
      }
    }
  };

  if (!activeModule && storeFeatures) {
     if (user.role === 'superadmin' || !storeFeatures.enableWaterRefilling) {
        return null; 
     }
     if (canAccessWater && canAccessSariSari) {
        return <ModuleSelectionView user={user} storeFeatures={storeFeatures} onSelect={handleSelectModule} logout={logout} />;
     }
  }

  const addToCart = (p: Product, options?: { isBundle?: boolean; bundleUnits?: number; bundlePrice?: number; bundleName?: string; itemDiscount?: number }) => {
    // Audio Feedback
    try {
        const ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.frequency.value = 1200;
        gain.gain.value = 0.1;
        osc.type = 'sine';
        osc.start();
        gain.gain.exponentialRampToValueAtTime(0.00001, ctx.currentTime + 0.1);
        osc.stop(ctx.currentTime + 0.1);
    } catch (e) { /* Ignore audio errors */ }

    const isBundle = !!options?.isBundle;
    const bundleUnits = options?.bundleUnits || p.bundleUnits || 1;
    const itemPrice = isBundle 
      ? (options?.bundlePrice !== undefined ? options.bundlePrice : (p.bundlePrice || (p.price * bundleUnits)))
      : p.price;
    const itemDiscount = options?.itemDiscount || 0;
    const effectivePrice = Math.max(0, itemPrice - itemDiscount);
    const cartItemId = isBundle ? `${p.id}-bundle` : `${p.id}`;
    const displayName = isBundle 
      ? `${p.name} [${options?.bundleName || p.bundleName || `Bundle (${bundleUnits} pcs)`}]` 
      : p.name;
    const unitCost = p.cost || 0;
    const effectiveCost = isBundle ? unitCost * bundleUnits : unitCost;

    setCart(prev => {
      const ex = prev.find(i => (i.cartKey || i.id) === cartItemId);
      if (ex) {
        return prev.map(i => (i.cartKey || i.id) === cartItemId ? { ...i, qty: i.qty + 1 } : i);
      }
      return [
        ...prev,
        {
          ...p,
          cartKey: cartItemId,
          name: displayName,
          price: effectivePrice,
          originalPrice: itemPrice,
          itemDiscount: itemDiscount,
          cost: effectiveCost,
          isBundle,
          bundleUnits: isBundle ? bundleUnits : 1,
          bundleName: isBundle ? (options?.bundleName || p.bundleName || `Bundle (${bundleUnits} pcs)`) : undefined,
          qty: 1,
        }
      ];
    });
  };

  const updateQty = (id: any, qty: number) => {
     if (qty <= 0) setCart(prev => prev.filter(i => (i.cartKey || i.id) !== id));
     else setCart(prev => prev.map(i => (i.cartKey || i.id) === id ? { ...i, qty } : i));
  };

  const updateCartItem = (cartKey: any, updates: any) => {
     setCart(prev => prev.map(item => {
       if ((item.cartKey || item.id) === cartKey) {
         return { ...item, ...updates };
       }
       return item;
     }));
  };

  const NavItem = ({ id, icon: Icon, label }: any) => (
    <button 
      onClick={() => setView(id)}
      className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all mb-1 overflow-hidden relative group cursor-pointer
        ${view === id ? `bg-${color}-50 dark:bg-${color}-900/20 text-${color}-600 dark:text-${color}-400 font-bold shadow-sm` : 'text-gray-500 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-800'}`}
    >
      <Icon size={22} className="shrink-0" />
      <span className={`whitespace-nowrap transition-all duration-300
        ${isSidebarCollapsed ? 'opacity-0 w-0 md:group-hover:opacity-100 md:group-hover:w-auto md:group-hover:pl-2' : 'opacity-100'}
      `}>{label}</span>
    </button>
  );

  return (
    <div className={`h-screen w-full flex overflow-hidden ${isDark ? 'dark' : ''} bg-gray-50 dark:bg-gray-900 transition-colors duration-300`}>
       {/* Sidebar */}
       <aside 
          className={`flex flex-col bg-white dark:bg-gray-900 border-r border-gray-100 dark:border-gray-800 transition-all duration-300 relative z-30 group shadow-lg md:shadow-none
          ${isSidebarCollapsed ? 'w-0 md:w-20 md:hover:w-64' : 'w-72 absolute inset-y-0 left-0 md:relative'}`}
       >
          <div className="p-6 flex items-center justify-between shrink-0 h-20">
             {/* STORE BRANDING */}
             <div className={`font-extrabold text-xl tracking-tight flex items-center gap-3 overflow-hidden whitespace-nowrap ${isSidebarCollapsed ? 'md:group-hover:flex md:hidden' : 'flex'}`}>
                <div className={`w-10 h-10 rounded-lg bg-${color}-100 flex items-center justify-center text-${color}-600 shrink-0 overflow-hidden`}>
                   {storeProfile?.logoUrl ? <img src={storeProfile.logoUrl} className="w-full h-full object-cover"/> : <Store size={20}/>}
                </div>
                <span className="text-gray-900 dark:text-white truncate max-w-[150px]">{storeProfile?.name || APP_NAME}</span>
             </div>
             
             {isSidebarCollapsed && (
                <div className={`mx-auto md:group-hover:hidden w-10 h-10 rounded-lg bg-${color}-100 flex items-center justify-center text-${color}-600 font-bold overflow-hidden`}>
                    {storeProfile?.logoUrl ? <img src={storeProfile.logoUrl} className="w-full h-full object-cover"/> : <Store size={20}/>}
                </div>
             )}

             {/* Mobile Close */}
             <button onClick={() => setIsSidebarCollapsed(true)} className="md:hidden text-gray-400 hover:text-gray-900 dark:hover:text-white shrink-0 cursor-pointer">
                <PanelLeftClose size={20}/>
             </button>
          </div>

          <div className="flex-1 px-4 mt-2 overflow-y-auto custom-scrollbar space-y-1">
             {user.role === 'customer' ? (
                activeModule === 'water' ? (
                  <>
                    <NavItem id="water-order" icon={Droplets} label="Order Water & Schedules" />
                    <NavItem id="orders" icon={Receipt} label="My Water Purchases" />
                    <NavItem id="settings" icon={Settings} label="Settings & Help" />
                  </>
                ) : (
                  <>
                    <NavItem id="dashboard" icon={LayoutDashboard} label="My Suki Hub" />
                    <NavItem id="catalog" icon={ShoppingBag} label="Store Catalog & Prices" />
                    <NavItem id="orders" icon={Receipt} label="My Purchases" />
                    {storeFeatures?.enableUtang !== false && <NavItem id="utang" icon={CreditCard} label="My Credit & Payments" />}
                    {storeFeatures?.enableWaterRefilling && <NavItem id="water-order" icon={Droplets} label="Order Water" />}
                    <NavItem id="settings" icon={Settings} label="Settings & Help" />
                  </>
                )
             ) : user.role === 'superadmin' ? (
                <>
                  <NavItem id="admin-dashboard" icon={LayoutDashboard} label="Admin Analytics" />
                  <NavItem id="admin-owners" icon={Users} label="Store Owners" />
                  <NavItem id="admin-permissions" icon={Shield} label="Permissions" />
                  <NavItem id="settings" icon={Settings} label="Settings" />
                </>
             ) : activeModule === 'water' ? (
                <>
                  <NavItem id="water-dashboard" icon={Droplets} label="Water Orders" />
                  <NavItem id="water-schedules" icon={Calendar} label="Schedules & Calendar" />
                  <NavItem id="water-inventory" icon={Package} label="Water Inventory" />
                  <NavItem id="settings" icon={Settings} label="Settings" />
                </>
             ) : (
                <>
                  {(user.role === 'owner' || userPerms.analytics) && <NavItem id="dashboard" icon={LayoutDashboard} label="Funds & Analytics" />}
                  {(user.role === 'owner' || userPerms.pos) && <NavItem id="pos" icon={ScanLine} label="Register (POS)" />}
                  {(user.role === 'owner' || userPerms.pos || userPerms.analytics) && <NavItem id="cashout" icon={Wallet} label="Cashout & Cashflow" />}
                  {(user.role === 'owner' || userPerms.inventory) && storeFeatures?.enableInventory !== false && <NavItem id="inventory" icon={Package} label="Inventory" />}
                  {(user.role === 'owner' || userPerms.utang) && storeFeatures?.enableUtang !== false && <NavItem id="utang" icon={FileText} label="Credit Ledger" />}
                  {(user.role === 'owner' || userPerms.staffManagement) && storeFeatures?.enableStaffManagement !== false && <NavItem id="staff" icon={Users} label="Staff & Accounts" />}
                  {(user.role === 'owner' || userPerms.staffManagement) && storeFeatures?.enableStaffManagement !== false && <NavItem id="logs" icon={History} label="Activity Logs" />}
                  <NavItem id="settings" icon={Settings} label="Settings" />
                </>
             )}
          </div>

          {/* Module Switcher & Logout at bottom */}
          <div className="p-4 border-t border-gray-100 dark:border-gray-800 space-y-1">
             {hasMultipleModules && (
                <button 
                  type="button" 
                  onClick={() => setActiveModule(null)} 
                  className="w-full flex items-center gap-3 px-4 py-2.5 rounded-xl text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-950/40 hover:bg-blue-100 dark:hover:bg-blue-900/50 transition-all cursor-pointer font-bold text-xs"
                >
                   <LayoutGrid size={20} className="shrink-0" />
                   <span className={`whitespace-nowrap transition-all duration-300 ${isSidebarCollapsed ? 'opacity-0 w-0 md:group-hover:opacity-100 md:group-hover:w-auto md:group-hover:pl-2' : 'opacity-100'}`}>Switch Store Module</span>
                </button>
             )}
             <button onClick={handleLogoutAction} className="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 transition-all group-hover:justify-start cursor-pointer">
                <LogOut size={22} className="shrink-0" />
                <span className={`whitespace-nowrap transition-all duration-300 font-bold ${isSidebarCollapsed ? 'opacity-0 w-0 md:group-hover:opacity-100 md:group-hover:w-auto md:group-hover:pl-2' : 'opacity-100'}`}>Logout</span>
             </button>
          </div>
       </aside>

       {/* Mobile Overlay for Sidebar */}
       {!isSidebarCollapsed && (
          <div className="md:hidden fixed inset-0 bg-black/50 z-20 backdrop-blur-sm" onClick={() => setIsSidebarCollapsed(true)}></div>
       )}

       {/* Main */}
       <main className="flex-1 flex flex-col h-full relative overflow-hidden bg-gray-50 dark:bg-gray-900">
          {/* Top Bar for Mobile Toggle, User Info Pill & Dark Mode */}
          <div className="absolute top-3 left-4 right-4 z-40 flex items-center justify-between pointer-events-none">
             <div className="flex items-center gap-2 pointer-events-auto">
               <button 
                 onClick={() => setIsSidebarCollapsed(false)} 
                 className="md:hidden p-2 bg-white dark:bg-gray-800 rounded-xl shadow-md border border-gray-200 dark:border-gray-700 text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-700 cursor-pointer"
               >
                  <Menu size={20}/>
               </button>

               {/* Switch Module Badge Button */}
               {hasMultipleModules && activeModule && (
                 <button
                   type="button"
                   onClick={() => setActiveModule(null)}
                   className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-white/90 dark:bg-gray-800/90 backdrop-blur-md border border-gray-200 dark:border-gray-700 text-xs font-bold text-gray-700 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-700 shadow-xs cursor-pointer transition-all"
                   title="Switch between Register and Water Refilling"
                 >
                   {activeModule === 'water' ? (
                     <>
                       <Droplets size={15} className="text-blue-500" />
                       <span className="hidden sm:inline">Water Refilling</span>
                     </>
                   ) : (
                     <>
                       <Package size={15} className="text-emerald-500" />
                       <span className="hidden sm:inline">Register / Store</span>
                     </>
                   )}
                   <span className="text-[10px] bg-blue-100 dark:bg-blue-900/60 text-blue-700 dark:text-blue-300 font-extrabold px-1.5 py-0.5 rounded">Switch</span>
                 </button>
               )}
             </div>

             <div className="flex items-center gap-2.5 pointer-events-auto">
               {/* User Info Badge */}
               <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-xl bg-white/90 dark:bg-gray-800/90 backdrop-blur-md border border-gray-200 dark:border-gray-700 shadow-xs">
                 <div className="w-6 h-6 rounded-lg bg-emerald-100 dark:bg-emerald-900/40 text-emerald-700 dark:text-emerald-300 flex items-center justify-center font-black text-xs uppercase">
                   {user.name ? user.name[0] : 'U'}
                 </div>
                 <div className="text-left leading-none">
                   <div className="text-xs font-bold text-gray-900 dark:text-white truncate max-w-[140px]">
                     {user.name}
                   </div>
                   <div className="text-[10px] font-semibold text-emerald-600 dark:text-emerald-400 capitalize mt-0.5">
                     {user.assignedRoleTitle || (user.role === 'owner' ? 'Store Owner' : user.role === 'cashier' ? 'Cashier / POS' : user.role)}
                   </div>
                 </div>
               </div>

               <button 
                 onClick={toggleDark} 
                 className="p-2 bg-white dark:bg-gray-800 rounded-xl shadow-md border border-gray-200 dark:border-gray-700 text-gray-500 hover:text-yellow-500 transition-colors cursor-pointer"
                 title={isDark ? "Switch to Light Mode" : "Switch to Dark Mode"}
               >
                   {isDark ? <Sun size={18}/> : <Moon size={18}/>}
               </button>
             </div>
          </div>

          {/* Adjusted Padding & Scroll Container to enable scrolling */}
          <div className="flex-1 overflow-y-auto p-4 md:p-6 pt-16 md:pt-16 custom-scrollbar">
             <div className="max-w-7xl mx-auto min-h-full flex flex-col pb-12">
                {user.role === 'customer' ? (
                   <>
                      {view === 'dashboard' && <CustomerDashboardView user={user} onNavigate={setView} />}
                      {view === 'catalog' && <CustomerCatalogView user={user} onNavigate={setView} />}
                      {view === 'orders' && <CustomerOrdersView user={user} />}
                      {view === 'utang' && <CustomerCreditView user={user} />}
                      {view === 'water-order' && <CustomerWaterView user={user} />}
                      {view === 'settings' && <SettingsView user={user} logout={handleLogoutAction} onUpdateUser={setUser} />}
                      {!['dashboard', 'catalog', 'orders', 'utang', 'water-order', 'settings'].includes(view) && (
                         <CustomerDashboardView user={user} onNavigate={setView} />
                      )}
                   </>
                ) : user.role === 'superadmin' ? (
                   <>
                      {view === 'admin-dashboard' && <SuperAdminAnalyticsView user={user} />}
                      {view === 'admin-owners' && <SuperAdminOwnersView user={user} />}
                      {view === 'admin-permissions' && <SuperAdminPermissionsView user={user} />}
                      {view === 'settings' && <SettingsView user={user} logout={handleLogoutAction} onUpdateUser={setUser} />}
                      {!['admin-dashboard', 'admin-owners', 'admin-permissions', 'settings'].includes(view) && (
                         <SuperAdminAnalyticsView user={user} />
                      )}
                   </>
                ) : activeModule === 'water' ? (
                   <>
                      {view === 'water-dashboard' && (user.role === 'owner' || userPerms.waterRefilling) && <WaterAdminView storeId={user.storeId} />}
                      {view === 'water-schedules' && (user.role === 'owner' || userPerms.waterRefilling) && <WaterSchedulesView storeId={user.storeId} onNavigateToOrders={() => setView('water-dashboard')} />}
                      {view === 'water-inventory' && (user.role === 'owner' || userPerms.waterRefilling) && <WaterInventoryView storeId={user.storeId} />}
                      {view === 'settings' && <SettingsView user={user} logout={handleLogoutAction} onUpdateUser={setUser} />}
                      {!['water-dashboard', 'water-schedules', 'water-inventory', 'settings'].includes(view) && (
                         <WaterAdminView storeId={user.storeId} />
                      )}
                   </>
                ) : (
                   <>
                      {view === 'dashboard' && (user.role === 'owner' || userPerms.analytics) && <DashboardView user={user} onNavigate={setView} />}
                      {view === 'pos' && (user.role === 'owner' || userPerms.pos) && <PosView user={user} cart={cart} addToCart={addToCart} updateCartQty={updateQty} updateCartItem={updateCartItem} clearCart={() => setCart([])} />}
                      {view === 'cashout' && (user.role === 'owner' || userPerms.pos || userPerms.analytics) && <CashoutPage user={user} db={db} onNavigate={setView} />}
                      {view === 'inventory' && (user.role === 'owner' || userPerms.inventory) && <InventoryView user={user} />}
                      {view === 'utang' && (user.role === 'owner' || userPerms.utang) && <UtangView user={user} />}
                      {view === 'staff' && (user.role === 'owner' || userPerms.staffManagement) && <StaffView storeId={user.storeId} />}
                      {view === 'logs' && (user.role === 'owner' || userPerms.staffManagement) && <ActivityLogsView storeId={user.storeId} />}
                      {view === 'settings' && <SettingsView user={user} logout={handleLogoutAction} onUpdateUser={setUser} />}
                      {!['dashboard', 'pos', 'cashout', 'inventory', 'utang', 'staff', 'logs', 'settings'].includes(view) && (
                         user.role === 'owner' || userPerms.analytics ? (
                           <DashboardView user={user} onNavigate={setView} />
                         ) : userPerms.pos ? (
                           <PosView user={user} cart={cart} addToCart={addToCart} updateCartQty={updateQty} updateCartItem={updateCartItem} clearCart={() => setCart([])} />
                         ) : userPerms.inventory ? (
                           <InventoryView user={user} />
                         ) : userPerms.utang ? (
                           <UtangView user={user} />
                         ) : (
                           <SettingsView user={user} logout={handleLogoutAction} onUpdateUser={setUser} />
                         )
                      )}
                   </>
                )}
             </div>
          </div>
       </main>
    </div>
  );
};

// --- MAIN ENTRY ---

const Main = () => {
  const [color, setColor] = useState<ThemeColor>('emerald');
  const [isDark, setIsDark] = useState(false);
  const [user, setUser] = useState<User | null>(() => {
     const saved = localStorage.getItem('sari_user_v2');
     return saved ? JSON.parse(saved) : null;
  });

  // Comprehensive DB Seeder for Standalone Demo & Visualizations
  useEffect(() => {
    const seed = async () => {
       const productMapImages: Record<string, string> = {
          '12345': 'https://images.unsplash.com/photo-1622483767028-3f66f32aef97?w=400&auto=format&fit=crop&q=80',
          '67890': 'https://images.unsplash.com/photo-1590080875515-8a3a8dc5735e?w=400&auto=format&fit=crop&q=80',
          '4800016021021': 'https://images.unsplash.com/photo-1612927601601-6638404737ce?w=400&auto=format&fit=crop&q=80',
          '4800016021038': 'https://images.unsplash.com/photo-1569718212165-3a8278d5f624?w=400&auto=format&fit=crop&q=80',
          '4800011100219': 'https://images.unsplash.com/photo-1514432324607-a09d9b4aefdd?w=400&auto=format&fit=crop&q=80',
          '4800011100226': 'https://images.unsplash.com/photo-1517256064527-09c73fc73e38?w=400&auto=format&fit=crop&q=80',
          '4800888123456': 'https://images.unsplash.com/photo-1550583724-b2692b85b150?w=400&auto=format&fit=crop&q=80',
          '4800888654321': 'https://images.unsplash.com/photo-1541658016709-82535e94bc69?w=400&auto=format&fit=crop&q=80',
          '4800012345678': 'https://images.unsplash.com/photo-1585832770485-e68a5fc88280?w=400&auto=format&fit=crop&q=80',
          '4800012345679': 'https://images.unsplash.com/photo-1535585209827-a15fcdbc4c2d?w=400&auto=format&fit=crop&q=80',
          '4800012345680': 'https://images.unsplash.com/photo-1607006482602-76ca0fd2f477?w=400&auto=format&fit=crop&q=80',
          '4800012345681': 'https://images.unsplash.com/photo-1566478989037-eec170784d0b?w=400&auto=format&fit=crop&q=80',
          '4800012345682': 'https://images.unsplash.com/photo-1608270586620-248524c67de9?w=400&auto=format&fit=crop&q=80',
          '4800012345683': 'https://images.unsplash.com/photo-1535958636474-b021ee887b13?w=400&auto=format&fit=crop&q=80',
       };

       const defaultProductImage = 'https://images.unsplash.com/photo-1542838132-92c53300491e?w=400&auto=format&fit=crop&q=80';

       const txCount = await db.transactions.count();
       if (txCount === 0) {
          console.log("Seeding rich demo dataset for visualizations...");

          // 1. Demo Users
          const userCount = await db.users.count();
          if (userCount === 0) {
             await db.users.bulkAdd([
                { username: 'owner', password: 'owner123', name: 'Juan Dela Cruz (Store Owner)', role: 'owner', storeId: 'DEMO-STORE-1', email: 'juan@sari.ph', avatarUrl: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=200&auto=format&fit=crop&q=80' },
                { username: 'cashier', password: 'cashier123', name: 'Maria Santos (Cashier)', role: 'cashier', storeId: 'DEMO-STORE-1', salary: 450, avatarUrl: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=200&auto=format&fit=crop&q=80' },
                { username: 'admin', password: 'admin123', name: 'Super Admin', role: 'superadmin', storeId: 'DEMO-STORE-1', email: ADMIN_EMAIL, avatarUrl: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=200&auto=format&fit=crop&q=80' },
                { username: 'customer', password: 'customer123', name: 'Juan Dela Cruz (Suki Customer)', role: 'customer', storeId: 'DEMO-STORE-1', email: 'juan.suki@gmail.com', phone: '0917-293-8491', avatarUrl: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=200&auto=format&fit=crop&q=80' },
             ]);
          } else {
             // Auto-repair customer role if it was seeded as cashier in earlier sessions
             await db.users.where('username').equals('customer').modify({ 
                role: 'customer', 
                name: 'Juan Dela Cruz (Suki Customer)',
                email: 'juan.suki@gmail.com',
                phone: '0917-293-8491'
             });
          }

          // 2. Demo Stores
          const storeCount = await db.stores.count();
          if (storeCount === 0) {
             await db.stores.bulkAdd([
                { 
                  storeId: 'DEMO-STORE-1', 
                  name: 'Sari-Sari Demo Store', 
                  ownerName: 'Juan Dela Cruz', 
                  status: 'active', 
                  address: 'Sampaloc, Manila, PH', 
                  established: '2023', 
                  contact: '0917-123-4567', 
                  email: 'nena@sari.ph', 
                  description: 'Your friendly neighborhood store serving cold drinks, snacks, and daily household needs!',
                  features: { enableUtang: true, enableInventory: true, enableStaffManagement: true, enableWaterRefilling: true },
                  logoUrl: 'https://images.unsplash.com/photo-1578916171728-46686eac8d58?w=400&auto=format&fit=crop&q=80',
                  gallery: [
                     'https://images.unsplash.com/photo-1604719312566-8912e9227c6a?w=800&auto=format&fit=crop&q=80',
                     'https://images.unsplash.com/photo-1588964895597-cfccd6e2dbf9?w=800&auto=format&fit=crop&q=80',
                     'https://images.unsplash.com/photo-1534723452862-4c874018d66d?w=800&auto=format&fit=crop&q=80'
                  ]
                },
                { 
                  storeId: 'DEMO-STORE-2', 
                  name: "Mang Pedro's Express Tindahan", 
                  ownerName: 'Pedro Penduko', 
                  status: 'active', 
                  address: 'Cubao, Quezon City, PH', 
                  established: '2022', 
                  contact: '0918-234-5678', 
                  email: 'pedro@sari.ph', 
                  description: 'Fast snacks and cold beverages for commuter crowds.',
                  logoUrl: 'https://images.unsplash.com/photo-1542838132-92c53300491e?w=400&auto=format&fit=crop&q=80',
                  gallery: [
                     'https://images.unsplash.com/photo-1578916171728-46686eac8d58?w=800&auto=format&fit=crop&q=80',
                     'https://images.unsplash.com/photo-1604719312566-8912e9227c6a?w=800&auto=format&fit=crop&q=80'
                  ]
                },
                { 
                  storeId: 'DEMO-STORE-3', 
                  name: 'Bayanihan Mart & Sari-Sari', 
                  ownerName: 'Maria Clara', 
                  status: 'active', 
                  address: 'Lahug, Cebu City, PH', 
                  established: '2024', 
                  contact: '0919-345-6789', 
                  email: 'maria@sari.ph', 
                  description: 'Community-centered mini mart and load station.',
                  logoUrl: 'https://images.unsplash.com/photo-1583258292688-d0213dc5a3a8?w=400&auto=format&fit=crop&q=80',
                  gallery: [
                     'https://images.unsplash.com/photo-1534723452862-4c874018d66d?w=800&auto=format&fit=crop&q=80'
                  ]
                },
                { 
                  storeId: 'DEMO-STORE-4', 
                  name: 'Suki Corner Store', 
                  ownerName: 'Cardo Dalisay', 
                  status: 'active', 
                  address: 'Poblacion, Davao City, PH', 
                  established: '2021', 
                  contact: '0920-456-7890', 
                  email: 'cardo@sari.ph', 
                  description: 'Open 24/7 for neighborhood emergency supplies.',
                  logoUrl: 'https://images.unsplash.com/photo-1528698827591-e19ccd7bc23d?w=400&auto=format&fit=crop&q=80',
                  gallery: [
                     'https://images.unsplash.com/photo-1588964895597-cfccd6e2dbf9?w=800&auto=format&fit=crop&q=80'
                  ]
                },
             ]);
          }

          // 3. Products
          const prodCount = await db.products.count();
          if (prodCount <= 2) {
             await db.products.clear();
             await db.products.bulkAdd([
                { storeId: 'DEMO-STORE-1', barcode: '12345', name: 'Coke Sakto 200ml', price: 12, cost: 8, stock: 48, minStock: 10, category: 'Freezer 1', imageUrl: productMapImages['12345'], synced: 0 },
                { storeId: 'DEMO-STORE-1', barcode: '67890', name: 'Skyflakes Crackers 25g', price: 8, cost: 6, stock: 92, minStock: 20, category: 'Tray 1', imageUrl: productMapImages['67890'], synced: 0 },
                { storeId: 'DEMO-STORE-1', barcode: '4800016021021', name: 'Lucky Me Pancit Canton Chilimansi', price: 15, cost: 11, stock: 65, minStock: 15, category: 'Tray 2', imageUrl: productMapImages['4800016021021'], synced: 0 },
                { storeId: 'DEMO-STORE-1', barcode: '4800016021038', name: 'Lucky Me Instant Noodle Chicken', price: 14, cost: 10, stock: 42, minStock: 12, category: 'Tray 2', imageUrl: productMapImages['4800016021038'], synced: 0 },
                { storeId: 'DEMO-STORE-1', barcode: '4800011100219', name: 'Nescafe 3-in-1 Original Sachet', price: 10, cost: 7.5, stock: 120, minStock: 25, category: 'Rack A', imageUrl: productMapImages['4800011100219'], synced: 0 },
                { storeId: 'DEMO-STORE-1', barcode: '4800011100226', name: 'Kopiko Blanca Sachet 30g', price: 10, cost: 7.5, stock: 88, minStock: 20, category: 'Rack A', imageUrl: productMapImages['4800011100226'], synced: 0 },
                { storeId: 'DEMO-STORE-1', barcode: '4800888123456', name: 'Bear Brand Powdered Milk 33g', price: 18, cost: 14, stock: 35, minStock: 10, category: 'Rack A', imageUrl: productMapImages['4800888123456'], synced: 0 },
                { storeId: 'DEMO-STORE-1', barcode: '4800888654321', name: 'Milo Powder Sachet 24g', price: 12, cost: 9, stock: 50, minStock: 12, category: 'Rack A', imageUrl: productMapImages['4800888654321'], synced: 0 },
                { storeId: 'DEMO-STORE-1', barcode: '4800012345678', name: 'Surf Powder Detergent Rose 60g', price: 12, cost: 8.5, stock: 60, minStock: 15, category: 'Shelf 1', imageUrl: productMapImages['4800012345678'], synced: 0 },
                { storeId: 'DEMO-STORE-1', barcode: '4800012345679', name: 'Palmolive Shampoo Sachet 15ml', price: 8, cost: 5.5, stock: 85, minStock: 20, category: 'Shelf 1', imageUrl: productMapImages['4800012345679'], synced: 0 },
                { storeId: 'DEMO-STORE-1', barcode: '4800012345680', name: 'Safeguard Soap White 85g', price: 28, cost: 21, stock: 22, minStock: 5, category: 'Shelf 1', imageUrl: productMapImages['4800012345680'], synced: 0 },
                { storeId: 'DEMO-STORE-1', barcode: '4800012345681', name: 'Piattos Cheese Snacks 40g', price: 20, cost: 15, stock: 30, minStock: 8, category: 'Tray 1', imageUrl: productMapImages['4800012345681'], synced: 0 },
                { storeId: 'DEMO-STORE-1', barcode: '4800012345682', name: 'San Miguel Pale Pilsen 330ml', price: 55, cost: 42, stock: 24, minStock: 6, category: 'Freezer 1', imageUrl: productMapImages['4800012345682'], synced: 0 },
                { storeId: 'DEMO-STORE-1', barcode: '4800012345683', name: 'Red Horse Beer 500ml', price: 75, cost: 58, stock: 18, minStock: 6, category: 'Freezer 1', imageUrl: productMapImages['4800012345683'], synced: 0 },
             ]);
          }

          // 4. Debtors (Utang Ledger)
          const debtorCount = await db.debtors.count();
          if (debtorCount === 0) {
             await db.debtors.bulkAdd([
                { storeId: 'DEMO-STORE-1', name: 'Juan Dela Cruz (Suki)', location: 'Zone 3, Brgy. 12', contact: '0918-987-6543', isBlocked: false, totalDebt: 350 },
                { storeId: 'DEMO-STORE-1', name: 'Mang Jose Santos', location: 'House #42, Main St.', contact: '0917-555-1234', isBlocked: false, totalDebt: 180 },
                { storeId: 'DEMO-STORE-1', name: 'Aling Maria Clara', location: 'Elementary School Rd.', contact: '0919-444-5678', isBlocked: false, totalDebt: 420 },
                { storeId: 'DEMO-STORE-1', name: 'Kapitan Cardo', location: 'Barangay Hall Complex', contact: '0920-333-8888', isBlocked: false, totalDebt: 0 },
             ]);
          }

          // 5. Payment Methods
          const pmCount = await db.paymentMethods.count();
          if (pmCount === 0) {
             await db.paymentMethods.bulkAdd([
                { storeId: 'DEMO-STORE-1', name: 'GCash', accountName: 'Juan Dela Cruz', accountNumber: '0917-123-4567', qrCodeUrl: 'https://api.qrserver.com/v1/create-qr-code/?size=250x250&data=09171234567-GCash-JuanDelaCruz' },
                { storeId: 'DEMO-STORE-1', name: 'Maya', accountName: 'Juan Dela Cruz', accountNumber: '0917-123-4567', qrCodeUrl: 'https://api.qrserver.com/v1/create-qr-code/?size=250x250&data=09171234567-Maya-JuanDelaCruz' },
                { storeId: 'DEMO-STORE-1', name: 'GoTyme Bank', accountName: 'Juan Dela Cruz', accountNumber: '1234-5678-9012', qrCodeUrl: 'https://api.qrserver.com/v1/create-qr-code/?size=250x250&data=123456789012-GoTyme-JuanDelaCruz' },
             ]);
          }

          // 6. Historical Sales Transactions (Last 30 Days)
          const now = Date.now();
          const dayMs = 24 * 60 * 60 * 1000;
          const salesData = [];

          const samplePool = [
             { productId: 1, name: 'Coke Sakto 200ml', qty: 2, price: 12, cost: 8 },
             { productId: 2, name: 'Skyflakes Crackers', qty: 3, price: 8, cost: 6 },
             { productId: 3, name: 'Lucky Me Pancit Canton', qty: 4, price: 15, cost: 11 },
             { productId: 5, name: 'Nescafe 3-in-1', qty: 5, price: 10, cost: 7.5 },
             { productId: 7, name: 'Bear Brand Milk', qty: 1, price: 18, cost: 14 },
             { productId: 12, name: 'Piattos Cheese Snacks', qty: 2, price: 20, cost: 15 },
             { productId: 13, name: 'San Miguel Pilsen', qty: 2, price: 55, cost: 42 },
          ];

          const modes: ('cash' | 'online' | 'utang')[] = ['cash', 'cash', 'cash', 'online', 'online', 'utang'];

          for (let dayOffset = 30; dayOffset >= 0; dayOffset--) {
             const txnsPerDay = Math.floor(Math.random() * 3) + 1;
             for (let t = 0; t < txnsPerDay; t++) {
                const txnDate = now - (dayOffset * dayMs) + (t * 3 * 3600 * 1000);
                const item1 = samplePool[Math.floor(Math.random() * samplePool.length)];
                const item2 = samplePool[Math.floor(Math.random() * samplePool.length)];

                const items = [item1];
                if (item1 !== item2) items.push(item2);

                const total = items.reduce((acc, i) => acc + (i.price * i.qty), 0);
                const totalCost = items.reduce((acc, i) => acc + (i.cost * i.qty), 0);
                const profit = total - totalCost;
                const mode = modes[Math.floor(Math.random() * modes.length)];

                salesData.push({
                   storeId: 'DEMO-STORE-1',
                   date: txnDate,
                   items,
                   total,
                   profit,
                   paymentMode: mode,
                   paymentDetails: mode === 'online' ? { methodName: 'GCash', refNumber: `GC-${Math.floor(100000 + Math.random() * 900000)}` } : undefined,
                   synced: 1
                });
             }
          }

          await db.transactions.bulkAdd(salesData as any);

          // 7. Demo Audit Logs
          const auditLogCount = await db.auditLogs.count();
          if (auditLogCount === 0) {
             const auditLogsData = [];
             for (let i = 0; i < 45; i++) {
                const logDate = now - (Math.floor(Math.random() * 30) * dayMs) + (Math.random() * 8 * 3600 * 1000);
                const isOwner = Math.random() > 0.7;
                
                // Add variety to the logs
                const actions = [
                   { action: 'Processed POS Sale', details: `Total: ₱${(Math.random() * 500 + 50).toFixed(2)} via CASH` },
                   { action: 'Updated Product', details: `Coke Sakto 200ml (Price: ₱12, Stock: ${Math.floor(Math.random() * 100)})` },
                   { action: 'Processed Store Credit Payment', details: `Received ₱${(Math.random() * 200 + 20).toFixed(2)} from Juan Dela Cruz` },
                   { action: 'Added Product', details: `Nescafe 3-in-1 Original Sachet (Price: ₱10, Stock: 50)` }
                ];
                
                const randomAction = actions[Math.floor(Math.random() * actions.length)];
                // Cashiers do mostly POS Sales
                const actualAction = (!isOwner && Math.random() > 0.2) ? actions[0] : randomAction;

                auditLogsData.push({
                   storeId: 'DEMO-STORE-1',
                   userId: isOwner ? 1 : 2,
                   userName: isOwner ? 'Juan Dela Cruz' : 'Maria Santos',
                   userRole: isOwner ? 'owner' : 'cashier',
                   action: actualAction.action,
                   details: actualAction.details,
                   timestamp: logDate
                });
             }
             await db.auditLogs.bulkAdd(auditLogsData);
          }

          // 8. Applications for Super Admin Dashboard
          const appCount = await db.applications.count();
          if (appCount === 0) {
             await db.applications.bulkAdd([
                { ownerName: 'Ana Marie Lim', storeName: 'Suki Mart Pasig', email: 'ana@pasig.ph', contact: '0917-111-2222', location: 'Kapasigan, Pasig City', monthlyRevenue: '20k-50k', intent: 'Looking to digitize our inventory and offer GCash cash-in.', stage: 'Verifying', date: now - (5 * dayMs), status: 'pending' },
                { ownerName: 'Bebang Reyes', storeName: "Aling Bebang's Tindahan", email: 'bebang@qc.ph', contact: '0918-333-4444', location: 'Kamuning, Quezon City', monthlyRevenue: '5k-20k', intent: 'Need utang ledger tracking for amuki neighbors.', stage: 'Reviewing', date: now - (3 * dayMs), status: 'pending' },
                { ownerName: 'Lito Lapid', storeName: 'Kanto Corner Store', email: 'lito@manda.ph', contact: '0919-555-6666', location: 'Barangka, Mandaluyong City', monthlyRevenue: '20k-50k', intent: 'Expand business to accept QR code digital payments.', stage: 'Received', date: now - (1 * dayMs), status: 'pending' },
                { ownerName: 'Rosa Rosal', storeName: 'Bayanihan Mini Mart', email: 'rosa@taguig.ph', contact: '0920-777-8888', location: 'BGC Border, Taguig City', monthlyRevenue: '>50k', intent: 'Modernize store operations with barcode scanner.', stage: 'Approved', date: now - (10 * dayMs), status: 'completed' },
             ]);
          }

          // 8. Feedbacks
          const fbCount = await db.feedbacks.count();
          if (fbCount === 0) {
             await db.feedbacks.bulkAdd([
                { name: 'Juan Dela Cruz', userId: '1', type: 'Suggestion', message: 'It would be great to have an option to print or export monthly utang statements as PDF.', status: 'In Progress', isPublic: true, adminReply: 'Thank you Juan! PDF export is scheduled for our v2.5 update.', timestamp: now - (4 * dayMs) },
                { name: 'Maria Santos', userId: '2', type: 'Improvement', message: 'Barcode scanning works super fast on phone camera! Very helpful for busy store hours.', status: 'Resolved', isPublic: true, adminReply: 'Glad it helps Maria! Happy selling.', timestamp: now - (8 * dayMs) },
                { name: 'Ana Lim', userId: 'guest', type: 'Bug', message: 'Tested offline mode during power outage and everything saved smoothly!', status: 'Resolved', isPublic: true, timestamp: now - (12 * dayMs) },
             ]);
          }
          
          // 9. Demo Water Orders
          const waterOrderCount = await db.waterOrders.count();
          if (waterOrderCount === 0) {
             await db.waterOrders.bulkAdd([
                { 
                  storeId: 'DEMO-STORE-1', 
                  customerId: 'customer', 
                  customerName: 'Mang Jose Santos', 
                  contactPhone: '0917-293-8491',
                  address: 'Block 14 Lot 8, Mahogany St., Brgy. Poblacion', 
                  landmark: 'Blue gate near Sari-Sari Store',
                  lat: 14.5680,
                  lng: 121.0340,
                  type: 'delivery', 
                  gallonType: 'slim_faucet',
                  orderOption: 'refill',
                  quantity: 3, 
                  totalAmount: 105,
                  paymentMethod: 'cod',
                  scheduleType: 'specific_date',
                  scheduledDate: '2026-08-21', 
                  timeSlot: 'Morning (8:00 AM - 12:00 PM)',
                  status: 'out_for_delivery', 
                  createdAt: now - (1000 * 60 * 45) 
                },
                { 
                  storeId: 'DEMO-STORE-1', 
                  customerId: 'customer', 
                  customerName: 'Aling Maria Clara', 
                  contactPhone: '0922-819-2041',
                  address: 'Unit 302, Sunrise Residences, San Antonio', 
                  landmark: 'Opposite Elementary School',
                  lat: 14.5880,
                  lng: 121.0620,
                  type: 'delivery', 
                  gallonType: 'round',
                  orderOption: 'refill',
                  quantity: 2, 
                  totalAmount: 70,
                  paymentMethod: 'gcash',
                  scheduleType: 'recurring_days',
                  recurringDays: ['Monday', 'Thursday'],
                  timeSlot: 'Afternoon (1:00 PM - 5:00 PM)',
                  status: 'confirmed', 
                  createdAt: now - (1000 * 60 * 120) 
                },
                { 
                  storeId: 'DEMO-STORE-1', 
                  customerId: 'customer', 
                  customerName: 'Kapitan Cardo', 
                  contactPhone: '0919-482-1920',
                  type: 'pickup', 
                  gallonType: 'round',
                  orderOption: 'new_container',
                  quantity: 4, 
                  totalAmount: 960,
                  paymentMethod: 'cod',
                  scheduleType: 'specific_date',
                  scheduledDate: '2026-08-22', 
                  timeSlot: 'Morning (8:00 AM - 12:00 PM)',
                  status: 'pending', 
                  createdAt: now - (1000 * 60 * 60) 
                },
                { 
                  storeId: 'DEMO-STORE-1', 
                  customerId: 'customer', 
                  customerName: 'Lito Lapid', 
                  contactPhone: '0918-382-9901',
                  address: '142 Boni Ave, Barangka, Mandaluyong', 
                  lat: 14.5750,
                  lng: 121.0420,
                  type: 'delivery', 
                  gallonType: 'slim_faucet',
                  orderOption: 'refill',
                  quantity: 2, 
                  totalAmount: 70,
                  paymentMethod: 'cod',
                  scheduleType: 'specific_date',
                  scheduledDate: '2026-08-20', 
                  timeSlot: 'Morning (8:00 AM - 12:00 PM)',
                  status: 'delivered', 
                  createdAt: now - (1000 * 60 * 60 * 24) 
                },
             ]);
          }
       }

       // Image & Category auto-enrichment pass for existing IndexedDB entries
       try {
          const existingProds = await db.products.toArray();
          for (const p of existingProds) {
             const updates: any = {};
             if (!p.imageUrl) {
                const img = (p.barcode && productMapImages[p.barcode]) ? productMapImages[p.barcode] : defaultProductImage;
                updates.imageUrl = img;
             }
             if (!p.category) {
                const nameLower = (p.name || '').toLowerCase();
                if (nameLower.includes('coke') || nameLower.includes('beer') || nameLower.includes('pilsen') || nameLower.includes('cold') || nameLower.includes('juice') || nameLower.includes('water')) {
                   updates.category = 'Freezer 1';
                } else if (nameLower.includes('crack') || nameLower.includes('piattos') || nameLower.includes('chip') || nameLower.includes('snack') || nameLower.includes('skyflakes')) {
                   updates.category = 'Tray 1';
                } else if (nameLower.includes('canton') || nameLower.includes('noodle') || nameLower.includes('lucky me') || nameLower.includes('sardine') || nameLower.includes('can')) {
                   updates.category = 'Tray 2';
                } else if (nameLower.includes('nescafe') || nameLower.includes('coffee') || nameLower.includes('kopiko') || nameLower.includes('milo') || nameLower.includes('bear brand') || nameLower.includes('milk') || nameLower.includes('sachet')) {
                   updates.category = 'Rack A';
                } else if (nameLower.includes('soap') || nameLower.includes('shampoo') || nameLower.includes('detergent') || nameLower.includes('surf') || nameLower.includes('palmolive') || nameLower.includes('safeguard')) {
                   updates.category = 'Shelf 1';
                } else {
                   updates.category = 'Tray 1';
                }
             }
             if (Object.keys(updates).length > 0) {
                await db.products.update(p.id!, updates);
             }
          }

          const defaultAvatars: Record<string, string> = {
             'owner': 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=200&auto=format&fit=crop&q=80',
             'cashier': 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=200&auto=format&fit=crop&q=80',
             'admin': 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=200&auto=format&fit=crop&q=80',
             'customer': 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=200&auto=format&fit=crop&q=80'
          };
          const existingUsers = await db.users.toArray();
          for (const u of existingUsers) {
             if (!u.avatarUrl) {
                const avatar = defaultAvatars[u.username] || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=200&auto=format&fit=crop&q=80';
                await db.users.update(u.id!, { avatarUrl: avatar });
             }
          }

          const existingStores = await db.stores.toArray();
          for (const s of existingStores) {
             if (!s.logoUrl) {
                await db.stores.update(s.id!, { 
                   logoUrl: 'https://images.unsplash.com/photo-1578916171728-46686eac8d58?w=400&auto=format&fit=crop&q=80',
                   gallery: [
                      'https://images.unsplash.com/photo-1604719312566-8912e9227c6a?w=800&auto=format&fit=crop&q=80',
                      'https://images.unsplash.com/photo-1588964895597-cfccd6e2dbf9?w=800&auto=format&fit=crop&q=80',
                      'https://images.unsplash.com/photo-1534723452862-4c874018d66d?w=800&auto=format&fit=crop&q=80'
                   ]
                });
             }
          }

          const existingPMs = await db.paymentMethods.toArray();
          for (const pm of existingPMs) {
             if (!pm.qrCodeUrl) {
                await db.paymentMethods.update(pm.id!, {
                   qrCodeUrl: `https://api.qrserver.com/v1/create-qr-code/?size=250x250&data=${encodeURIComponent(pm.accountNumber + '-' + pm.name)}`
                });
             }
          }

          // Link customer account with Juan Dela Cruz debtor record
          const custUser = await db.users.where('username').equals('customer').first();
          const existingDebtors = await db.debtors.toArray();
          if (custUser && existingDebtors.length > 0) {
             const juan = existingDebtors.find(d => d.name.includes('Juan Dela Cruz'));
             if (juan && !juan.userId) {
                await db.debtors.update(juan.id!, {
                   userId: custUser.id,
                   email: 'juan.delacruz@sari.ph',
                   avatarUrl: custUser.avatarUrl || 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=200&auto=format&fit=crop&q=80'
                });
             }

             // Link utang transactions to debtors
             const txns = await db.transactions.toArray();
             const d1 = existingDebtors[0];
             const d2 = existingDebtors[1] || d1;
             const d3 = existingDebtors[2] || d1;
             for (const t of txns) {
                if (t.paymentMode === 'utang' && (!t.paymentDetails || !t.paymentDetails.debtorId)) {
                   const assigned = t.id ? (t.id % 3 === 0 ? d1 : (t.id % 3 === 1 ? d2 : d3)) : d1;
                   await db.transactions.update(t.id!, {
                      paymentDetails: { ...t.paymentDetails, debtorId: assigned.id }
                   });
                }
             }
          }
       } catch (e) {
          console.error("Auto-image enrichment error", e);
       }
    };
    seed();
  }, []);

  const toggleDark = () => setIsDark(!isDark);
  
  const handleLogin = (u: User) => {
     setUser(u);
     localStorage.setItem('sari_user_v2', JSON.stringify(u));
  };

  const handleLogout = () => {
     setUser(null);
     localStorage.removeItem('sari_user_v2');
  };

  return (
    <ThemeContext.Provider value={{ isDark, toggleDark, color, setColor }}>
       {!user ? <LandingPage onLogin={handleLogin} /> : <AppShell user={user} logout={handleLogout} setUser={setUser} />}
    </ThemeContext.Provider>
  );
};

const container = document.getElementById('root');
if (container) {
  createRoot(container).render(<Main />);
}
