import Dexie, { Table } from 'dexie';
import { 
  User, StoreProfile, Application, AccountApplication, Product, 
  SalesTransaction, Debtor, PaymentMethod, Feedback, StoreMemory,
  PrintJobRequest, PrintingSettings, WaterOrder, WaterStationSettings
} from '../types';

export class SariSariDB extends Dexie {
  users!: Table<User>;
  stores!: Table<StoreProfile>;
  applications!: Table<Application>;
  accountApplications!: Table<AccountApplication>;
  products!: Table<Product>;
  sales!: Table<SalesTransaction>;
  debtors!: Table<Debtor>;
  paymentMethods!: Table<PaymentMethod>;
  feedbacks!: Table<Feedback>;
  storeMemories!: Table<StoreMemory>;
  remoteScans!: Table<any>;
  cashouts!: Table<any>;
  waterOrders!: Table<WaterOrder>;
  waterSettings!: Table<WaterStationSettings>;
  printJobs!: Table<PrintJobRequest>;
  printingSettings!: Table<PrintingSettings>;

  constructor() {
    super('SariSariConnectV5');
    
    // Define schema with version 9 supporting water and printing services
    this.version(9).stores({
      users: '++id, username, storeId, email, oderId',
      stores: '++id, &storeId, status, name',
      applications: '++id, status, storeName, stage',
      accountApplications: '++id, status, storeId, email, date',
      products: '++id, storeId, barcode, name',
      sales: '++id, storeId, date, paymentMode',
      debtors: '++id, storeId, name',
      paymentMethods: '++id, storeId',
      feedbacks: '++id, status, isPublic, timestamp',
      storeMemories: '++id, storeId, date',
      remoteScans: '++id, storeId, sessionCode, barcode, timestamp',
      cashouts: '++id, storeId, date, paymentMethodId, senderType, status',
      waterOrders: '++id, storeId, customerId, status, createdAt',
      waterSettings: '++id, &storeId',
      printJobs: '++id, &jobCode, storeId, customerId, status, createdAt, paymentStatus',
      printingSettings: '++id, &storeId'
    });
  }
}

export const db = new SariSariDB();
