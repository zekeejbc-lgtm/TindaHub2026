import { auth } from '../firebase';

// GAS Web App URL (fallback if env var not set)
const GAS_URL = (import.meta as any)?.env?.VITE_GAS_URL || 'https://script.google.com/macros/s/AKfycbwS7x8gmWo44NKnt2dqFnMI5i365Lcrmk_ybllRREXkBsmmYvMlpAYKNTMXNMQfdA/exec';

// Image validation constants
const MAX_IMAGE_SIZE = 10 * 1024 * 1024; // 10MB
const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/jpg'];

export const ImageService = {
  validateImage: (file: File): { valid: boolean; error?: string } => {
    if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
      return { valid: false, error: 'Only JPG and PNG images are allowed' };
    }
    if (file.size > MAX_IMAGE_SIZE) {
      return { valid: false, error: 'Image must be less than 10MB' };
    }
    return { valid: true };
  },
  
  convertToBase64: (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = () => resolve(reader.result as string);
      reader.onerror = error => reject(error);
    });
  },
  
  // Convert canvas to base64 (for cropped images)
  canvasToBase64: (canvas: HTMLCanvasElement, mimeType = 'image/jpeg', quality = 0.92): string => {
    return canvas.toDataURL(mimeType, quality);
  },
  
  uploadToGAS: async (base64: string, action: string, metadata: any): Promise<{ publicLink: string; driveFileId: string; directImageUrl: string; oderId?: string } | null> => {
    if (!GAS_URL) {
      console.warn('GAS URL not configured');
      return null;
    }
    
    try {
      const idToken = auth?.currentUser ? await auth.currentUser.getIdToken() : 'anonymous';
      
      console.log('[GAS] Uploading:', { action, metadata, baseLength: base64.length });
      
      const res = await fetch(GAS_URL, {
        method: 'POST',
        redirect: 'follow', // Important for GAS redirects
        body: JSON.stringify({
          action,
          imageBase64: base64,
          idToken,
          ...metadata
        })
      });
      
      console.log('[GAS] Response status:', res.status);
      
      // GAS might return a redirect, handle response text
      const text = await res.text();
      console.log('[GAS] Response text:', text.substring(0, 500));
      
      let data;
      try {
        data = JSON.parse(text);
      } catch (e) {
        console.error('Failed to parse GAS response:', text);
        throw new Error('Invalid response from server');
      }
      
      if (data.error) {
        console.error('GAS returned error:', data.error);
        throw new Error(data.error);
      }
      
      console.log('[GAS] Upload success:', data);
      
      return { 
        publicLink: data.publicLink || '', 
        driveFileId: data.driveFileId || '',
        directImageUrl: data.directImageUrl || (data.driveFileId ? `https://drive.google.com/thumbnail?id=${data.driveFileId}&sz=w1000` : ''),
        oderId: data.oderId || data.userId || undefined
      };
    } catch (err) {
      console.error('GAS upload error:', err);
      return null;
    }
  },
  
  // Sync a user to GAS profiles sheet (creates row with userId from Firebase)
  // This should be called after creating a user locally with a generated ID
  syncUserToSheet: async (userId: string, email: string, name?: string): Promise<{ success: boolean; exists: boolean } | null> => {
    if (!GAS_URL) {
      console.warn('GAS URL not configured');
      return null;
    }
    
    try {
      const idToken = auth?.currentUser ? await auth.currentUser.getIdToken() : 'anonymous';
      
      console.log('[GAS] Syncing user to GAS sheet:', { userId, email });
      
      const res = await fetch(GAS_URL, {
        method: 'POST',
        redirect: 'follow',
        body: JSON.stringify({
          action: 'syncUserToSheet',
          userId,
          email,
          name: name || '',
          idToken
        })
      });
      
      const text = await res.text();
      let data;
      try {
        data = JSON.parse(text);
      } catch (e) {
        console.error('Failed to parse GAS response:', text);
        return null;
      }
      
      if (data.error) {
        console.error('GAS returned error:', data.error);
        return null;
      }
      
      console.log('[GAS] syncUserToSheet success:', data);
      return { 
        success: true,
        exists: data.exists || false
      };
    } catch (err) {
      console.error('GAS syncUserToSheet error:', err);
      return null;
    }
  },
  
  // Create a user in GAS with the userId from Firebase (syncs to profiles sheet)
  createUserInGAS: async (email: string, userId?: string): Promise<{ oderId: string; exists: boolean } | null> => {
    if (!GAS_URL) {
      console.warn('GAS URL not configured');
      return null;
    }
    
    // If no userId provided, we can't create the user in GAS anymore
    // The app should generate the ID locally first
    if (!userId) {
      console.warn('No userId provided - user should be created locally first');
      return null;
    }
    
    try {
      const idToken = auth?.currentUser ? await auth.currentUser.getIdToken() : 'anonymous';
      
      console.log('[GAS] Creating user in GAS:', { email, userId });
      
      const res = await fetch(GAS_URL, {
        method: 'POST',
        redirect: 'follow',
        body: JSON.stringify({
          action: 'createUser',
          email,
          userId, // Send the userId from Firebase
          idToken
        })
      });
      
      const text = await res.text();
      let data;
      try {
        data = JSON.parse(text);
      } catch (e) {
        console.error('Failed to parse GAS response:', text);
        return null;
      }
      
      if (data.error) {
        console.error('GAS returned error:', data.error);
        return null;
      }
      
      console.log('[GAS] createUser success:', data);
      return { 
        oderId: data.userId || userId,
        exists: data.exists || false
      };
    } catch (err) {
      console.error('GAS createUser error:', err);
      return null;
    }
  }
};

export const formatCurrency = (amount: number) => {
  return new Intl.NumberFormat('en-PH', { style: 'currency', currency: 'PHP' }).format(amount);
};
