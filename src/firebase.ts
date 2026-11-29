import { initializeApp } from 'firebase/app';
import { getDatabase, ref, set, get, child, query, orderByChild, equalTo, onValue, off, update } from 'firebase/database';
import { getAuth, GoogleAuthProvider, signInWithPopup } from 'firebase/auth';

const rawConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  measurementId: import.meta.env.VITE_FIREBASE_MEASUREMENT_ID,
  databaseURL: import.meta.env.VITE_FIREBASE_DATABASE_URL,
};

// Basic required keys
const required = ['apiKey','authDomain','projectId','appId'];
const missing = required.filter(k => !rawConfig[k as keyof typeof rawConfig]);

let app: ReturnType<typeof initializeApp> | null = null;
let auth: ReturnType<typeof getAuth> | null = null;
export let firebaseReady = false;
let dbRTDB: ReturnType<typeof getDatabase> | null = null;

// Backend connection explicitly disabled for offline demo mode
console.log('[firebase] Backend connections disabled for offline demo mode');
firebaseReady = false;

export { app, auth };
export async function getIdToken(): Promise<string> {
  if (!firebaseReady || !auth) throw new Error('Firebase not initialized');
  const user = auth.currentUser;
  if (!user) throw new Error('Not signed in');
  return user.getIdToken();
}

export async function signInWithGoogle() {
  if (!firebaseReady || !auth) throw new Error('Google sign-in unavailable (missing Firebase config)');
  const provider = new GoogleAuthProvider();
  const result = await signInWithPopup(auth, provider);
  return result.user;
}

// Helper to sanitize email for Firebase path (dots not allowed)
function sanitizeEmail(email: string): string {
  return email.toLowerCase().replace(/\./g, ',');
}

// Helper to restore email from sanitized version
function restoreEmail(sanitized: string): string {
  return sanitized.replace(/,/g, '.');
}

// --- Realtime Database user profile helpers ---
export async function upsertUserProfile(email: string, data: any) {
  if (!firebaseReady || !dbRTDB) {
    console.warn('[upsertUserProfile] Realtime Database not ready');
    throw new Error('Realtime Database not configured');
  }
  const id = sanitizeEmail(email);
  const userRef = ref(dbRTDB, `user_profiles/${id}`);
  console.log('[upsertUserProfile] Saving:', id, data);
  console.log('[upsertUserProfile] Realtime Database instance:', dbRTDB);
  
  const timeoutPromise = new Promise((_, reject) => 
    setTimeout(() => reject(new Error('Realtime Database write timeout after 10s - check your Firebase rules or network')), 10000)
  );
  
  // Strip undefined values to satisfy RTDB validation
  const safeData: any = {};
  for (const [k, v] of Object.entries(data || {})) {
    if (v !== undefined) safeData[k] = v;
  }
  if (safeData.storeId === undefined) {
    // Ensure storeId is at least an empty string for indexing consistency
    safeData.storeId = '';
  }
  try {
    await Promise.race([
      set(userRef, { email: id, ...safeData }),
      timeoutPromise
    ]);
    console.log('[upsertUserProfile] [OK] Saved successfully');
  } catch (e: any) {
    console.error('[upsertUserProfile] [ERROR]:', e);
    if (e?.code === 'PERMISSION_DENIED') {
      throw new Error('Realtime Database permission denied - check Firebase Security Rules');
    }
    throw e;
  }
}

// Update only specific fields without overwriting the entire record
export async function updateUserProfileFields(email: string, fields: Record<string, any>) {
  if (!firebaseReady || !dbRTDB) {
    console.warn('[updateUserProfileFields] Realtime Database not ready');
    throw new Error('Realtime Database not configured');
  }
  const id = sanitizeEmail(email);
  const userRef = ref(dbRTDB, `user_profiles/${id}`);
  console.log('[updateUserProfileFields] Updating:', id, fields);
  
  const timeoutPromise = new Promise((_, reject) => 
    setTimeout(() => reject(new Error('Realtime Database update timeout after 10s')), 10000)
  );
  
  // Strip undefined values
  const safeFields: any = {};
  for (const [k, v] of Object.entries(fields || {})) {
    if (v !== undefined) safeFields[k] = v;
  }
  
  try {
    await Promise.race([
      update(userRef, safeFields),
      timeoutPromise
    ]);
    console.log('[updateUserProfileFields] [OK] Updated successfully');
  } catch (e: any) {
    console.error('[updateUserProfileFields] [ERROR]:', e);
    if (e?.code === 'PERMISSION_DENIED') {
      throw new Error('Realtime Database permission denied - check Firebase Security Rules');
    }
    throw e;
  }
}

export async function getUserProfile(email: string) {
  if (!firebaseReady || !dbRTDB) return null;
  const id = sanitizeEmail(email);
  const userRef = ref(dbRTDB, `user_profiles/${id}`);
  const snapshot = await get(userRef);
  if (snapshot.exists()) {
    const data = snapshot.val();
    return { ...data, email: restoreEmail(data.email || email) };
  }
  return null;
}

export async function fetchUserProfilesByStore(storeId: string) {
  if (!firebaseReady || !dbRTDB) return [] as any[];
  const usersRef = ref(dbRTDB, 'user_profiles');
  const storeQuery = query(usersRef, orderByChild('storeId'), equalTo(storeId));
  const snapshot = await get(storeQuery);
  
  if (!snapshot.exists()) return [];
  const users: any[] = [];
  snapshot.forEach((childSnapshot) => {
    const data = childSnapshot.val();
    const restoredEmail = restoreEmail(data.email || childSnapshot.key!);
    users.push({ 
      ...data,
      email: restoredEmail 
    });
  });
  return users;
}

export async function fetchAllUserProfiles() {
  if (!firebaseReady || !dbRTDB) {
    console.warn('[fetchAllUserProfiles] Realtime Database not ready');
    return [] as any[];
  }
  
  console.log('[fetchAllUserProfiles] Fetching all profiles...');
  const timeoutPromise = new Promise((_, reject) => 
    setTimeout(() => reject(new Error('Realtime Database read timeout after 10s')), 10000)
  );
  
  try {
    const usersRef = ref(dbRTDB, 'user_profiles');
    const snapshot = await Promise.race([
      get(usersRef),
      timeoutPromise
    ]) as any;
    
    if (!snapshot.exists()) {
      console.log('[fetchAllUserProfiles] [OK] No profiles found');
      return [];
    }
    
    const profiles: any[] = [];
    snapshot.forEach((childSnapshot: any) => {
      const data = childSnapshot.val();
      const restoredEmail = restoreEmail(data.email || childSnapshot.key);
      profiles.push({ 
        ...data,
        email: restoredEmail 
      });
    });
    console.log('[fetchAllUserProfiles] [OK] Loaded', profiles.length, 'profiles');
    return profiles;
  } catch (e: any) {
    console.error('[fetchAllUserProfiles] [ERROR]:', e);
    if (e?.code === 'PERMISSION_DENIED') {
      throw new Error('Realtime Database permission denied - check Firebase Security Rules');
    }
    throw e;
  }
}

// --- Store management helpers ---
export async function upsertStore(storeId: string, data: any) {
  if (!firebaseReady || !dbRTDB) {
    console.warn('[upsertStore] Realtime Database not ready');
    throw new Error('Realtime Database not configured');
  }
  const storeRef = ref(dbRTDB, `stores/${storeId}`);
  console.log('[upsertStore] Saving:', storeId, data);
  
  const timeoutPromise = new Promise((_, reject) => 
    setTimeout(() => reject(new Error('Realtime Database write timeout after 10s')), 10000)
  );
  
  try {
    await Promise.race([
      set(storeRef, { storeId, ...data }),
      timeoutPromise
    ]);
    console.log('[upsertStore] [OK] Saved successfully');
  } catch (e: any) {
    console.error('[upsertStore] [ERROR]:', e);
    if (e?.code === 'PERMISSION_DENIED') {
      throw new Error('Realtime Database permission denied - check Firebase Security Rules');
    }
    throw e;
  }
}

export async function deleteStore(storeId: string) {
  if (!firebaseReady || !dbRTDB) {
    console.warn('[deleteStore] Realtime Database not ready');
    return;
  }
  const storeRef = ref(dbRTDB, `stores/${storeId}`);
  try {
    await set(storeRef, null);
    console.log('[deleteStore] [OK] Deleted successfully');
  } catch (e: any) {
    console.error('[deleteStore] [ERROR]:', e);
    throw e;
  }
}

export async function deleteUserProfile(email: string) {
  if (!firebaseReady || !dbRTDB) {
    console.warn('[deleteUserProfile] Realtime Database not ready');
    return;
  }
  const id = sanitizeEmail(email);
  const userRef = ref(dbRTDB, `user_profiles/${id}`);
  try {
    await set(userRef, null);
    console.log('[deleteUserProfile] [OK] Deleted successfully:', email);
  } catch (e: any) {
    console.error('[deleteUserProfile] [ERROR]:', e);
    throw e;
  }
}

export async function fetchAllStores() {
  if (!firebaseReady || !dbRTDB) return [] as any[];
  
  const timeoutPromise = new Promise((_, reject) => 
    setTimeout(() => reject(new Error('Realtime Database read timeout after 10s')), 10000)
  );
  
  try {
    const storesRef = ref(dbRTDB, 'stores');
    const snapshot = await Promise.race([
      get(storesRef),
      timeoutPromise
    ]) as any;
    
    if (!snapshot.exists()) {
      console.log('[fetchAllStores] [OK] No stores found');
      return [];
    }
    
    const stores: any[] = [];
    snapshot.forEach((childSnapshot: any) => {
      const data = childSnapshot.val();
      stores.push(data);
    });
    console.log('[fetchAllStores] [OK] Loaded', stores.length, 'stores');
    return stores;
  } catch (e: any) {
    console.error('[fetchAllStores] [ERROR]:', e);
    throw e;
  }
}

// --- Real-time listener for user profiles ---
export function subscribeToUserProfiles(callback: (profiles: any[]) => void): () => void {
  if (!firebaseReady || !dbRTDB) {
    console.warn('[subscribeToUserProfiles] Realtime Database not ready');
    return () => {};
  }
  
  const usersRef = ref(dbRTDB, 'user_profiles');
  
  const listener = onValue(usersRef, (snapshot) => {
    const profiles: any[] = [];
    if (snapshot.exists()) {
      snapshot.forEach((childSnapshot: any) => {
        const data = childSnapshot.val();
        const restoredEmail = restoreEmail(data.email || childSnapshot.key);
        profiles.push({ 
          ...data,
          email: restoredEmail // Must come after ...data to override sanitized email
        });
      });
    }
    console.log('[subscribeToUserProfiles] [UPDATE] Real-time update:', profiles.length, 'profiles');
    callback(profiles);
  }, (error) => {
    console.error('[subscribeToUserProfiles] [ERROR]:', error);
    // Don't throw - let the component handle fallback to local data
    callback([]);
  });

  // Return unsubscribe function
  return () => {
    off(usersRef, 'value', listener);
    console.log('[subscribeToUserProfiles] [DISCONNECTED] Unsubscribed');
  };
}

// --- Application management helpers ---
export async function upsertApplication(appId: string, data: any) {
  if (!firebaseReady || !dbRTDB) {
    console.warn('[upsertApplication] Realtime Database not ready');
    throw new Error('Realtime Database not configured');
  }
  const appRef = ref(dbRTDB, `applications/${appId}`);
  console.log('[upsertApplication] Saving:', appId, data);
  
  const timeoutPromise = new Promise((_, reject) => 
    setTimeout(() => reject(new Error('Realtime Database write timeout after 10s')), 10000)
  );
  
  // Strip undefined values
  const safeData: any = {};
  for (const [k, v] of Object.entries(data || {})) {
    if (v !== undefined) safeData[k] = v;
  }
  
  try {
    await Promise.race([
      set(appRef, { appId, ...safeData }),
      timeoutPromise
    ]);
    console.log('[upsertApplication] [OK] Saved successfully');
  } catch (e: any) {
    console.error('[upsertApplication] [ERROR]:', e);
    if (e?.code === 'PERMISSION_DENIED') {
      throw new Error('Realtime Database permission denied - check Firebase Security Rules');
    }
    throw e;
  }
}

export async function fetchAllApplications() {
  if (!firebaseReady || !dbRTDB) return [] as any[];
  
  const timeoutPromise = new Promise((_, reject) => 
    setTimeout(() => reject(new Error('Realtime Database read timeout after 10s')), 10000)
  );
  
  try {
    const appsRef = ref(dbRTDB, 'applications');
    const snapshot = await Promise.race([
      get(appsRef),
      timeoutPromise
    ]) as any;
    
    if (!snapshot.exists()) {
      console.log('[fetchAllApplications] [OK] No applications found');
      return [];
    }
    
    const apps: any[] = [];
    snapshot.forEach((childSnapshot: any) => {
      const data = childSnapshot.val();
      apps.push(data);
    });
    console.log('[fetchAllApplications] [OK] Loaded', apps.length, 'applications');
    return apps;
  } catch (e: any) {
    console.error('[fetchAllApplications] [ERROR]:', e);
    throw e;
  }
}

export async function deleteApplication(appId: string) {
  if (!firebaseReady || !dbRTDB) {
    console.warn('[deleteApplication] Realtime Database not ready');
    return;
  }
  const appRef = ref(dbRTDB, `applications/${appId}`);
  try {
    await set(appRef, null);
    console.log('[deleteApplication] [OK] Deleted successfully');
  } catch (e: any) {
    console.error('[deleteApplication] [ERROR]:', e);
    throw e;
  }
}

// --- Account Application management helpers ---
export async function upsertAccountApplication(appId: string, data: any) {
  if (!firebaseReady || !dbRTDB) {
    console.warn('[upsertAccountApplication] Realtime Database not ready');
    throw new Error('Realtime Database not configured');
  }
  const appRef = ref(dbRTDB, `account_applications/${appId}`);
  console.log('[upsertAccountApplication] Saving:', appId, data);
  
  const timeoutPromise = new Promise((_, reject) => 
    setTimeout(() => reject(new Error('Realtime Database write timeout after 10s')), 10000)
  );
  
  // Strip undefined values
  const safeData: any = {};
  for (const [k, v] of Object.entries(data || {})) {
    if (v !== undefined) safeData[k] = v;
  }
  
  try {
    await Promise.race([
      set(appRef, { appId, ...safeData }),
      timeoutPromise
    ]);
    console.log('[upsertAccountApplication] [OK] Saved successfully');
  } catch (e: any) {
    console.error('[upsertAccountApplication] [ERROR]:', e);
    if (e?.code === 'PERMISSION_DENIED') {
      throw new Error('Realtime Database permission denied - check Firebase Security Rules');
    }
    throw e;
  }
}

export async function fetchAllAccountApplications() {
  if (!firebaseReady || !dbRTDB) return [] as any[];
  
  const timeoutPromise = new Promise((_, reject) => 
    setTimeout(() => reject(new Error('Realtime Database read timeout after 10s')), 10000)
  );
  
  try {
    const appsRef = ref(dbRTDB, 'account_applications');
    const snapshot = await Promise.race([
      get(appsRef),
      timeoutPromise
    ]) as any;
    
    if (!snapshot.exists()) {
      console.log('[fetchAllAccountApplications] [OK] No account applications found');
      return [];
    }
    
    const apps: any[] = [];
    snapshot.forEach((childSnapshot: any) => {
      const data = childSnapshot.val();
      apps.push(data);
    });
    console.log('[fetchAllAccountApplications] [OK] Loaded', apps.length, 'account applications');
    return apps;
  } catch (e: any) {
    console.error('[fetchAllAccountApplications] [ERROR]:', e);
    throw e;
  }
}

export async function deleteAccountApplication(appId: string) {
  if (!firebaseReady || !dbRTDB) {
    console.warn('[deleteAccountApplication] Realtime Database not ready');
    return;
  }
  const appRef = ref(dbRTDB, `account_applications/${appId}`);
  try {
    await set(appRef, null);
    console.log('[deleteAccountApplication] [OK] Deleted successfully');
  } catch (e: any) {
    console.error('[deleteAccountApplication] [ERROR]:', e);
    throw e;
  }
}
