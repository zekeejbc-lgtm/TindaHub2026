import { db } from './db';

export type PasswordStrength = 'weak' | 'fair' | 'good' | 'strong';

export const ValidationHelpers = {
  // Email validation
  isValidEmail: (email: string): boolean => {
    if (!email) return false;
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email.trim().toLowerCase());
  },

  // Phone number validation (Philippine format)
  isValidPhoneNumber: (phone: string): boolean => {
    if (!phone) return false;
    const cleaned = phone.replace(/\s/g, '');
    // 11 digits starting with 0 (e.g., 09622328290)
    const phoneRegex11Digits = /^0\d{10}$/;
    // +63 format (e.g., +63 962 232 8290 or +639622328290)
    const phoneRegexPlus63 = /^\+63\d{10}$/;
    const phoneRegexFormatted = /^\+63\s?\d{3}\s?\d{3}\s?\d{4}$/;
    return phoneRegex11Digits.test(cleaned) || phoneRegexPlus63.test(cleaned) || phoneRegexFormatted.test(phone);
  },

  // Password validation (minimum 6 characters)
  isValidPassword: (password: string): boolean => {
    return password && password.length >= 6;
  },

  // Password strength checker
  getPasswordStrength: (password: string): { strength: PasswordStrength; score: number; feedback: string[] } => {
    if (!password) return { strength: 'weak', score: 0, feedback: ['Password is required'] };
    
    let score = 0;
    const feedback: string[] = [];
    
    // Length checks
    if (password.length >= 6) score += 1;
    else feedback.push('At least 6 characters');
    
    if (password.length >= 8) score += 1;
    if (password.length >= 12) score += 1;
    
    // Character type checks
    if (/[a-z]/.test(password)) score += 1;
    else feedback.push('Add lowercase letters');
    
    if (/[A-Z]/.test(password)) score += 1;
    else feedback.push('Add uppercase letters');
    
    if (/[0-9]/.test(password)) score += 1;
    else feedback.push('Add numbers');
    
    if (/[!@#$%^&*(),.?":{}|<>_\-+=\[\]\\;'/`~]/.test(password)) score += 1;
    else feedback.push('Add special characters (!@#$%...)');
    
    // Common password patterns to avoid (returns weak if matched)
    const commonPatterns = [
      'password', '123456', 'qwerty', 'abc123', 'letmein', 'welcome',
      'admin', 'login', 'master', 'hello', 'monkey', 'dragon',
      '111111', '000000', 'password1', 'password123', '123123',
      'iloveyou', 'sunshine', 'princess', 'football', 'baseball',
      'passw0rd', 'shadow', 'ashley', 'michael', 'batman'
    ];
    
    const lowerPassword = password.toLowerCase();
    if (commonPatterns.some(p => lowerPassword.includes(p))) {
      return { strength: 'weak', score: 1, feedback: ['Password is too common or predictable'] };
    }
    
    // Sequential characters check
    if (/(.)\1{2,}/.test(password)) {
      score = Math.max(score - 2, 1);
      feedback.push('Avoid repeating characters');
    }
    
    // Determine strength
    let strength: PasswordStrength;
    if (score <= 2) strength = 'weak';
    else if (score <= 4) strength = 'fair';
    else if (score <= 6) strength = 'good';
    else strength = 'strong';
    
    return { strength, score, feedback };
  },

  // Check if password is strong enough (at least fair)
  isPasswordStrongEnough: (password: string): { valid: boolean; message: string; strength: PasswordStrength } => {
    const { strength, feedback } = ValidationHelpers.getPasswordStrength(password);
    if (strength === 'weak') {
      return { 
        valid: false, 
        message: feedback.length > 0 ? feedback[0] : 'Password is too weak',
        strength 
      };
    }
    return { valid: true, message: '', strength };
  },

  // Username validation (alphanumeric, underscores, 3-30 chars)
  isValidUsername: (username: string): boolean => {
    if (!username) return false;
    const usernameRegex = /^[a-zA-Z0-9_]{3,30}$/;
    return usernameRegex.test(username.trim());
  },

  // Check email availability in local DB
  checkEmailAvailability: async (email: string, excludeId?: number): Promise<{available: boolean; message: string}> => {
    if (!email) return { available: true, message: '' };
    const normalizedEmail = email.trim().toLowerCase();
    
    // Check users table
    const existingUser = await db.users.filter(u => (u.email || '').toLowerCase() === normalizedEmail).first();
    if (existingUser && existingUser.id !== excludeId) {
      return { available: false, message: 'This email is already registered' };
    }
    
    // Check stores table
    const existingStore = await db.stores.filter(s => (s.email || '').toLowerCase() === normalizedEmail).first();
    if (existingStore) {
      return { available: false, message: 'This email is already registered to a store' };
    }
    
    // Check store applications (pending)
    const pendingStoreApp = await db.applications.filter(a => (a.email || '').toLowerCase() === normalizedEmail && a.status === 'pending').first();
    if (pendingStoreApp) {
      return { available: false, message: 'This email has a pending store application' };
    }
    
    // Check account applications (pending)
    const pendingAccApp = await db.accountApplications.filter(a => (a.email || '').toLowerCase() === normalizedEmail && a.status === 'pending').first();
    if (pendingAccApp) {
      return { available: false, message: 'This email has a pending account application' };
    }
    
    return { available: true, message: '' };
  },

  // Check username availability in local DB
  checkUsernameAvailability: async (username: string, excludeId?: number): Promise<{available: boolean; message: string}> => {
    if (!username) return { available: true, message: '' };
    const normalizedUsername = username.trim().toLowerCase();
    const existing = await db.users.where('username').equals(normalizedUsername).first();
    if (existing && existing.id !== excludeId) {
      return { available: false, message: 'This username is already taken' };
    }
    return { available: true, message: '' };
  },

  // Check contact number availability (optional - for stores)
  checkContactAvailability: async (contact: string, storeId?: string): Promise<{available: boolean; message: string}> => {
    if (!contact) return { available: true, message: '' };
    const cleaned = contact.replace(/\s/g, '');
    const existingStore = await db.stores.filter(s => {
      const storeContact = (s.contact || '').replace(/\s/g, '');
      return storeContact.includes(cleaned) || cleaned.includes(storeContact);
    }).first();
    if (existingStore && existingStore.storeId !== storeId) {
      return { available: false, message: 'This contact number is already registered to another store' };
    }
    return { available: true, message: '' };
  },
  
  // Generate user ID locally (SSTU-YYYY-XXXX format)
  generateUserId: async (): Promise<string> => {
    const year = new Date().getFullYear();
    const prefix = `SSTU-${year}-`;
    const allUsers = await db.users.toArray();
    const currentYearUsers = allUsers.filter(u => u.oderId?.startsWith(prefix));
    const nextNumber = currentYearUsers.length + 1;
    return `${prefix}${String(nextNumber).padStart(4, '0')}`;
  }
};
