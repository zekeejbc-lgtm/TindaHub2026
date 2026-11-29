import React, { useState, useContext } from 'react';
import { Camera, X, Edit, Mail, Phone, Store } from 'lucide-react';
import { ThemeContext, THEME_COLORS } from '../context/ThemeContext';
import { User } from '../types';
import { db } from '../services/db';
import { updateUserProfileFields } from '../firebase';
import { Input, PasswordInput } from '../components/ui/Input';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { Toast } from '../components/ui/Toast';
import { PasswordStrengthIndicator } from '../components/ui/PasswordStrengthIndicator';
import { ImageCropper } from '../components/shared/ImageCropper';

export const ProfileView = ({ user, onUserUpdate }: { user: User, onUserUpdate: (u: User) => void }) => {
  const { color } = useContext(ThemeContext)!;
  const theme = THEME_COLORS[color];
  const [editing, setEditing] = useState(false);
  const [showCropper, setShowCropper] = useState(false);
  const [saving, setSaving] = useState(false);
  const [editData, setEditData] = useState({
    name: user.name || '',
    email: user.email || '',
    contact: user.contact || '',
    password: ''
  });
  const [toast, setToast] = useState<string | null>(null);
  
  const handleAvatarCropped = async (imageUrl: string, directUrl?: string, oderId?: string) => {
    console.log('[Avatar] Cropped result:', { imageUrl, directUrl, oderId });
    
    // Only save valid URLs, not base64 data
    if (imageUrl && imageUrl.startsWith('https://')) {
      try {
        // Update Firebase with the URL only (don't overwrite other fields)
        if (user.email) {
          await updateUserProfileFields(user.email, { avatarUrl: imageUrl });
        }
        
        // Update local Dexie
        if (user.id) {
          await db.users.update(user.id, { avatarUrl: imageUrl });
        }
        
        // Update parent
        onUserUpdate({ ...user, avatarUrl: imageUrl });
        setToast('Profile picture updated!');
      } catch (err) {
        console.error('Failed to save avatar URL:', err);
        setToast('Failed to save profile picture');
      }
    } else if (imageUrl && imageUrl.startsWith('data:')) {
      console.warn('Received base64 data instead of URL - GAS upload may have failed');
      setToast('Upload failed - please try again');
    }
    
    setShowCropper(false);
  };
  
  const saveUser = async () => {
    setSaving(true);
    try {
      const updates: Partial<User> = {
        name: editData.name,
        email: editData.email,
        contact: editData.contact,
      };
      if (editData.password) {
        updates.password = editData.password;
      }
      
      // Update local Dexie
      if (user.id) {
        await db.users.update(user.id, updates);
      }
      
      // Sync to Firebase using update() to merge fields
      if (user.email) {
        await updateUserProfileFields(user.email, {
          name: editData.name,
          contact: editData.contact,
          ...(editData.password ? { password: editData.password } : {})
        });
      }
      
      onUserUpdate({ ...user, ...updates });
      setEditing(false);
      setToast('Profile updated successfully!');
    } catch (err) {
      console.error('Failed to save profile:', err);
      setToast('Failed to update profile');
    }
    setSaving(false);
  };
  
  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <h2 className="text-2xl font-bold text-gray-900 dark:text-white">My Profile</h2>
      
      {/* Avatar Section */}
      <div className="glass-panel p-6 rounded-2xl">
        <div className="flex flex-col sm:flex-row items-center gap-6">
          <div className="relative group">
            <div 
              className="w-28 h-28 rounded-full bg-gradient-to-br from-gray-200 to-gray-300 dark:from-gray-700 dark:to-gray-600 flex items-center justify-center text-4xl font-bold text-gray-500 dark:text-gray-400 overflow-hidden cursor-pointer border-4 border-white dark:border-gray-800 shadow-lg"
              onClick={() => setShowCropper(true)}
            >
              {user.avatarUrl ? (
                <img src={user.avatarUrl} alt={user.name} className="w-full h-full object-cover" />
              ) : (
                user.name?.charAt(0)?.toUpperCase() || 'U'
              )}
              <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                <Camera size={24} className="text-white" />
              </div>
            </div>
          </div>
          <div className="text-center sm:text-left flex-1">
            <h3 className="text-xl font-bold text-gray-900 dark:text-white">{user.name}</h3>
            <p className="text-gray-500 dark:text-gray-400">@{user.username}</p>
            <div className="mt-2 flex flex-wrap gap-2 justify-center sm:justify-start">
              <Badge color={user.role === 'superadmin' ? 'purple' : user.role === 'owner' ? 'blue' : 'green'}>
                {user.role}
              </Badge>
              {user.isActive !== false && <Badge color="green">Active</Badge>}
              {user.oderId && <Badge color="gray">{user.oderId}</Badge>}
            </div>
          </div>
        </div>
      </div>
      
      {/* Details Section */}
      <div className="glass-panel p-6 rounded-2xl space-y-4">
        <div className="flex justify-between items-center">
          <h3 className="font-bold text-gray-700 dark:text-gray-200">Account Details</h3>
          <Button variant="ghost" size="sm" onClick={() => setEditing(!editing)}>
            {editing ? <X size={16} /> : <Edit size={16} />}
            {editing ? 'Cancel' : 'Edit'}
          </Button>
        </div>
        
        {editing ? (
          <div className="space-y-4">
            <Input label="Full Name" value={editData.name} onChange={(e: any) => setEditData({ ...editData, name: e.target.value })} />
            <Input label="Email" type="email" value={editData.email} onChange={(e: any) => setEditData({ ...editData, email: e.target.value })} />
            <Input label="Contact" value={editData.contact} onChange={(e: any) => setEditData({ ...editData, contact: e.target.value })} />
            <PasswordInput label="New Password (optional)" value={editData.password} onChange={(e: any) => setEditData({ ...editData, password: e.target.value })} placeholder="Leave blank to keep current" />
            {editData.password && <PasswordStrengthIndicator password={editData.password} />}
            <Button onClick={saveUser} disabled={saving} className="w-full">
              {saving ? 'Saving...' : 'Save Changes'}
            </Button>
          </div>
        ) : (
          <div className="space-y-3">
            <div className="flex items-center gap-3 p-3 bg-gray-50 dark:bg-gray-800/50 rounded-xl">
              <Mail size={18} className="text-gray-400" />
              <div>
                <p className="text-xs text-gray-400">Email</p>
                <p className="font-medium text-gray-700 dark:text-gray-200">{user.email || 'Not set'}</p>
              </div>
            </div>
            <div className="flex items-center gap-3 p-3 bg-gray-50 dark:bg-gray-800/50 rounded-xl">
              <Phone size={18} className="text-gray-400" />
              <div>
                <p className="text-xs text-gray-400">Contact</p>
                <p className="font-medium text-gray-700 dark:text-gray-200">{user.contact || 'Not set'}</p>
              </div>
            </div>
            <div className="flex items-center gap-3 p-3 bg-gray-50 dark:bg-gray-800/50 rounded-xl">
              <Store size={18} className="text-gray-400" />
              <div>
                <p className="text-xs text-gray-400">Store</p>
                <p className="font-medium text-gray-700 dark:text-gray-200">{user.storeId || 'No store assigned'}</p>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Image Cropper Modal */}
      {showCropper && (
        <ImageCropper
          onCrop={handleAvatarCropped}
          onClose={() => setShowCropper(false)}
          uploadMetadata={{
            action: 'uploadProfileImage',
            data: { userId: user.oderId || user.id, email: user.email }
          }}
          circular={true}
          title="Update Profile Picture"
        />
      )}
      
      {toast && <Toast message={toast} onClose={() => setToast(null)} />}
    </div>
  );
};
