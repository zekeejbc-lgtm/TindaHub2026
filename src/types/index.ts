export type Role = 'superadmin' | 'co-admin' | 'owner' | 'manager' | 'cashier' | 'staff' | 'customer' | 'water_operator' | 'inventory_clerk' | 'credit_officer';
export type AppStage = 'Received' | 'Reviewing' | 'Verifying' | 'Onboarding' | 'Approved' | 'Rejected';

export interface UserPermissions {
  pos?: boolean;              // Point of Sale & Cashier Register
  waterRefilling?: boolean;   // Water Refilling Station & Orders Dispatch
  printingServices?: boolean; // Printing Services, File Requests & Customizations
  inventory?: boolean;        // Products Catalog & Inventory Restocking
  utang?: boolean;            // Utang / Credit Ledger & Collections
  analytics?: boolean;        // Financial Analytics & Profit Reports
  staffManagement?: boolean;  // Staff & Account Management
  settings?: boolean;         // Store Settings & Help
}

export type StaffRolePreset = 'cashier' | 'water_operator' | 'inventory_clerk' | 'credit_officer' | 'manager' | 'custom';

export type AppModuleKey = 'dashboard' | 'inventory' | 'pos' | 'transactions' | 'utang' | 'cashout' | 'staff' | 'water' | 'printing' | 'settings' | 'profile';

export interface RoleModuleAccessConfig {
  owner: AppModuleKey[];
  cashier: AppModuleKey[];
  customer: AppModuleKey[];
  staff: AppModuleKey[];
}

export interface ModuleMaintenanceItem {
  key: AppModuleKey;
  name: string;
  isMaintenance: boolean;
  reason?: string;
  estimatedTime?: string;
  updatedAt?: number;
  updatedBy?: string;
}

export interface PlatformModuleSettings {
  roleAccess: RoleModuleAccessConfig;
  maintenance: Record<AppModuleKey, ModuleMaintenanceItem>;
}

export interface User {
  id?: number;
  oderId?: string; // Unique user ID: SSTU-YYYY-XXXX (synced with GAS & Firebase)
  username: string;
  password?: string;
  name: string;
  role: Role;
  assignedRoleTitle?: string; // e.g. "Water Station Operator", "POS Cashier", "Inventory Supervisor"
  permissions?: UserPermissions;
  allowedModules?: AppModuleKey[]; // e.g. ['pos', 'water', 'inventory', 'utang', 'cashout', 'transactions']
  storeId?: string;
  salary?: number;
  avatarUrl?: string;
  email?: string;
  contact?: string; // Phone number
  phone?: string; // Alias for phone number
  address?: string; // Full home/residential address
  isActive?: boolean;
  isProtected?: boolean; // True for protected superadmins
  status?: 'active' | 'suspended';
  customId?: string;
  passwordResetToken?: string;
  passwordResetSentAt?: number;
  dateCreated?: number;
}

export interface StoreProfile {
  id?: number;
  storeId: string;
  name: string;
  ownerName: string;
  established?: string;
  status: 'active' | 'banned' | 'closed' | 'suspended' | 'maintenance' | 'frozen';
  subscriptionStatus?: 'active' | 'trial' | 'overdue' | 'frozen';
  isFrozen?: boolean;
  freezeReason?: string;
  freezeNotes?: string;
  frozenAt?: number;
  monthlyPlanFee?: number;
  lastPaymentDate?: number;
  nextBillingDate?: number;
  logoUrl?: string;
  storeImageUrl?: string; // Picture of the store
  address?: string;
  province?: string;
  city?: string;
  barangay?: string;
  purok?: string;
  googleMapsLink?: string;
  contact?: string;
  email?: string;
  monthlyRevenue?: string;
  intent?: string;
  gallery?: string[]; // Array of image URLs
  galleryMeta?: { title: string; description: string; imageDriveId: string; date: number }[]; // Moments metadata
  description?: string;
  socialLinks?: string[]; // Array of social media URLs
  features?: {
    enableUtang?: boolean;
    enableInventory?: boolean;
    enableStaffManagement?: boolean;
    enableWaterRefilling?: boolean;
    enablePrinting?: boolean;
    enableCashout?: boolean;
  };
}

// Memory/Album interface for store memories
export interface StoreMemory {
  id?: number;
  storeId: string;
  title: string;
  description?: string;
  date: number;
  images: string[]; // Array of image URLs
}

export interface Application {
  id?: number;
  ownerName: string;
  storeName: string;
  email: string;
  contact: string;
  location: string;
  province?: string;
  city?: string;
  barangay?: string;
  purok?: string;
  googleMapsLink?: string;
  storeImageUrl?: string;
  logoUrl?: string;
  monthlyRevenue: string;
  intent: string;
  stage: AppStage;
  date: number;
  notes?: string; // Admin notes
  status: 'pending' | 'completed';
  description?: string;
  socialLinks?: string[]; // Array of social media URLs
}

export interface AccountApplication {
  id?: number;
  storeId: string;
  name: string;
  email: string;
  password: string; // Will be hashed or handled securely
  role: 'owner' | 'manager' | 'staff';
  contact?: string;
  status: 'pending' | 'approved' | 'rejected';
  date: number;
  notes?: string; // Admin notes
}

export interface Feedback {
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

export interface Product {
  id?: number;
  storeId: string;
  barcode: string;
  name: string;
  price: number;
  cost: number;
  stock: number;
  minStock: number;
  imageUrl?: string;
  synced: number;
}

export interface CartItem extends Product {
  qty: number;
}

export interface Debtor {
  id?: number;
  storeId: string;
  name: string;
  location: string;
  contact: string;
  isBlocked: boolean;
  totalDebt: number;
}

export interface PaymentMethod {
  id?: number;
  storeId: string;
  name: string;
  accountName: string;
  accountNumber: string;
  qrCodeUrl?: string;
}

export interface SalesTransaction {
  id?: number;
  storeId: string;
  date: number;
  items: { productId: number; name: string; qty: number; price: number; cost: number }[];
  total: number;
  profit: number;
  paymentMode: 'cash' | 'online' | 'utang' | 'debt_payment';
  paymentDetails?: {
    methodName?: string;
    refNumber?: string;
    receiptUrl?: string;
    debtorId?: number;
    amountPaid?: number; // For debt repayment
    transactionFee?: number;
    amountReceived?: number;
  };
  synced: number;
}

export interface WaterContainerOption {
  id: string;
  name: string;
  description: string;
  capacity: string;
  newContainerPrice: number;
  stock?: number;
  iconType?: 'slim' | 'round' | 'dispenser' | 'bottle' | 'custom';
  enabled: boolean;
}

export interface WaterServiceOption {
  id: string;
  name: string;
  description: string;
  priceType: 'base_refill' | 'container_plus_water' | 'fixed_price' | 'deposit';
  fixedPrice?: number;
  badge?: string;
  enabled: boolean;
}

export interface WaterAddonOption {
  id: string;
  name: string;
  description: string;
  price: number;
  category?: 'hygiene' | 'accessory' | 'mineral' | 'equipment';
  stock?: number;
  enabled: boolean;
}

export interface WaterQuantitySettings {
  minQuantity: number;
  maxQuantity: number;
  defaultQuantity: number;
  quickPresets: number[];
  baseRefillPrice: number;
  deliveryFee: number;
  freeDeliveryMinGallons: number;
  rushFee?: number;
}

export interface WaterRider {
  id: string;
  storeId: string;
  name: string;
  phone: string;
  vehicleType: 'motorcycle_sidecar' | 'tricycle' | 'ebike' | 'multicab' | 'bicycle' | 'custom';
  vehicleName?: string;
  plateNumber?: string;
  status: 'available' | 'on_delivery' | 'off_duty';
  activeDeliveriesCount?: number;
  totalDeliveriesCompleted?: number;
  notes?: string;
  createdAt: number;
}

export interface WaterStationSettings {
  id?: number;
  storeId: string;
  stationName: string;
  address: string;
  contactPhone: string;
  emergencyPhone?: string;
  lat: number;
  lng: number;
  containers: WaterContainerOption[];
  serviceOptions: WaterServiceOption[];
  addons: WaterAddonOption[];
  quantityRules: WaterQuantitySettings;
  timeSlots: string[];
  riders?: WaterRider[];
  updatedAt?: number;
}

export interface WaterOrder {
  id?: number;
  storeId: string;
  customerId: string;
  customerName: string;
  contactPhone?: string;
  type: 'delivery' | 'pickup';
  gallonType?: string;
  orderOption?: string;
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
  riderId?: string;
  riderName?: string;
  riderPhone?: string;
  riderVehicle?: string;
  riderPlate?: string;
  isAdvancedDelivery?: boolean;
  advancedFromDate?: string;
  createdAt: number;
}

// ==================== PRINTING SERVICES MODULE TYPES ====================

export type PrinterHardwareStatus = 'online' | 'busy' | 'paper_low' | 'out_of_paper' | 'ink_low' | 'maintenance' | 'offline';

export interface PrintColorOption {
  id: string;
  name: string;
  description: string;
  pricePerPage: number;
  enabled: boolean;
  colorType: 'bw' | 'color' | 'photo';
}

export interface PrintPaperSizeOption {
  id: string;
  name: string;
  dimension: string;
  priceDelta: number; // additional cost per page relative to base
  enabled: boolean;
  sizeKey: 'short' | 'a4' | 'long' | 'photo_4r' | 'photo_a4' | 'sticker';
}

export interface PrintPaperTypeOption {
  id: string;
  name: string;
  gsm: string;
  additionalCost: number;
  enabled: boolean;
  typeKey: 'regular_70gsm' | 'thick_80gsm' | 'special_board' | 'photo_glossy' | 'sticker_matte';
}

export interface PrintFinishingOption {
  id: string;
  name: string;
  category: 'binding' | 'lamination' | 'stapling' | 'cutting' | 'folder' | 'rush';
  price: number;
  description: string;
  enabled: boolean;
}

export interface PrintingSettings {
  id?: number;
  storeId: string;
  isServiceActive: boolean;
  acceptingOnlineRequests: boolean;
  printerName: string;
  printerModel?: string;
  printerStatus: PrinterHardwareStatus;
  statusMessage?: string;
  paperTrayStatus?: {
    shortLevel: number; // 0 - 100%
    a4Level: number;
    longLevel: number;
    photoLevel: number;
  };
  inkLevels?: {
    black: number; // 0 - 100%
    cyan: number;
    magenta: number;
    yellow: number;
  };
  colorOptions: PrintColorOption[];
  paperSizes: PrintPaperSizeOption[];
  paperTypes: PrintPaperTypeOption[];
  finishingOptions: PrintFinishingOption[];
  backToBackDiscountPercentage?: number; // e.g. 10% discount for duplex
  minPagesPerJob?: number;
  maxPagesPerJob?: number;
  rushFeeAmount?: number;
  pickupInstructions?: string;
  gcashNumber?: string;
  gcashName?: string;
  mayaNumber?: string;
  mayaName?: string;
  updatedAt?: number;
}

export interface PrintFileItem {
  id: string;
  name: string;
  size: number;
  type: string;
  url?: string; // base64 or preview data
  pageCount?: number;
  previewUrl?: string;
}

export type PrintJobStatus = 
  | 'received' 
  | 'in_queue' 
  | 'printing' 
  | 'ready_for_pickup' 
  | 'completed' 
  | 'cancelled';

export interface PrintJobTimelineEvent {
  status: PrintJobStatus;
  title: string;
  timestamp: number;
  description?: string;
  actor?: string;
}

export interface PrintJobRequest {
  id?: number;
  jobCode: string; // e.g. PRN-2026-0042
  storeId: string;
  customerId?: string;
  customerName: string;
  customerContact: string;
  customerEmail?: string;
  files: PrintFileItem[];
  colorMode: 'bw' | 'color' | 'photo';
  colorName?: string;
  paperSize: 'short' | 'a4' | 'long' | 'photo_4r' | 'photo_a4' | 'sticker';
  paperSizeName?: string;
  paperType: 'regular_70gsm' | 'thick_80gsm' | 'special_board' | 'photo_glossy' | 'sticker_matte';
  paperTypeName?: string;
  printSides: 'single' | 'double';
  copies: number;
  pageRange?: string; // "All" or "1-5, 8"
  pageCountPerCopy: number;
  totalCalculatedPages: number; // pageCountPerCopy * copies
  finishingAddons: string[]; // IDs of selected finishing options
  finishingDetails?: { id: string; name: string; price: number }[];
  customerNotes?: string;
  basePrintPrice: number;
  finishingPrice: number;
  rushFee: number;
  totalAmount: number;
  paymentMode: 'cash' | 'gcash' | 'maya' | 'utang';
  paymentStatus: 'unpaid' | 'paid' | 'charged_to_utang';
  paymentRef?: string;
  status: PrintJobStatus;
  timeline: PrintJobTimelineEvent[];
  pickupLockerOrTray?: string; // e.g. "Tray #2 (Counter Front)", "Locker B"
  estimatedReadyTime?: string;
  readyAt?: number;
  completedAt?: number;
  staffNotes?: string;
  assignedStaff?: string;
  createdAt: number;
}


