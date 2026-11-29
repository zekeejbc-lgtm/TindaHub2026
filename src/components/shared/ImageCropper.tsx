import React, { useState, useRef } from 'react';
import { createPortal } from 'react-dom';
import { Upload, X, AlertTriangle, AlertCircle, Check, ChevronRight } from 'lucide-react';
import { Button } from '../ui/Button';
import { ImageService } from '../../services/ImageService';

export const ImageCropper = ({ 
  onCrop, 
  onClose, 
  uploadMetadata,
  circular = false,
  title = 'Upload Image',
  skipUpload = false
}: { 
  onCrop: (imageUrl: string, directUrl?: string, oderId?: string) => void, 
  onClose: () => void, 
  uploadMetadata?: { action: string; data: any },
  circular?: boolean,
  title?: string,
  skipUpload?: boolean
}) => {
  const [imageSrc, setImageSrc] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  // Progress toast state
  const [progressStep, setProgressStep] = useState(-1);
  const [progressError, setProgressError] = useState(false);
  const isStoreImage = title.toLowerCase().includes('store');
  const progressTitle = isStoreImage ? 'Uploading Store Image' : 'Updating Profile Picture';
  const progressSteps = ['Preparing image...', 'Uploading to cloud...', isStoreImage ? 'Saving image...' : 'Saving to profile...', 'Complete!'];

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    setError(null);
    if(e.target.files && e.target.files.length > 0) {
       const file = e.target.files[0];
       
       // Validate file
       const validation = ImageService.validateImage(file);
       if (!validation.valid) {
         setError(validation.error || 'Invalid file');
         return;
       }
       
       const base64 = await ImageService.convertToBase64(file);
       setImageSrc(base64);
    }
  };

  const handleUpload = async () => {
    if(!imageSrc) return;
    
    // If skipUpload, just return the data URL immediately without uploading
    if (skipUpload) {
      onCrop(imageSrc);
      return;
    }
    
    setUploading(true);
    setProgressStep(0);
    setProgressError(false);
    
    try {
      // Step 1: Preparing image
      await new Promise(r => setTimeout(r, 300));
      setProgressStep(1);
      
      // Step 2: Upload to cloud
      if (uploadMetadata) {
        console.log('Uploading to GAS...', uploadMetadata);
        const result = await ImageService.uploadToGAS(imageSrc, uploadMetadata.action, uploadMetadata.data);
        console.log('GAS Result:', result);
        
        setProgressStep(2);
        
        // Step 3: Saving to profile
        await new Promise(r => setTimeout(r, 300));
        
        if (result && result.directImageUrl) {
          setProgressStep(3);
          // Small delay to show "Complete!"
          await new Promise(r => setTimeout(r, 500));
          setProgressStep(-1);
          onCrop(result.directImageUrl, result.directImageUrl, result.oderId);
        } else {
          setProgressError(true);
          setError('Upload failed. Check console for details.');
          setTimeout(() => setProgressStep(-1), 2000);
        }
      } else {
        setProgressStep(3);
        await new Promise(r => setTimeout(r, 500));
        setProgressStep(-1);
        onCrop(imageSrc);
      }
    } catch (err) {
      console.error('Upload error:', err);
      setProgressError(true);
      setError('Failed to upload image');
      setTimeout(() => setProgressStep(-1), 2000);
    }
    
    setUploading(false);
  };

  return createPortal(
    <div className="fixed inset-0 z-[130] bg-black/90 flex items-center justify-center p-4" onClick={onClose}>
       <div className="bg-white dark:bg-gray-900 rounded-2xl w-full max-w-md p-6 space-y-4" onClick={e => e.stopPropagation()}>
          <div className="flex items-center justify-between">
            <h3 className="text-xl font-bold text-gray-900 dark:text-white">{title}</h3>
            <button onClick={onClose} className="p-2 rounded-lg bg-gray-100 dark:bg-gray-800 text-gray-500 hover:text-gray-800 dark:hover:text-white">
              <X size={18} />
            </button>
          </div>
          
          {error && (
            <div className="bg-red-50 dark:bg-red-900/30 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-300 px-4 py-2 rounded-xl text-sm flex items-center gap-2">
              <AlertTriangle size={16}/> {error}
            </div>
          )}
          
          {!imageSrc ? (
             <div 
               onClick={() => fileInputRef.current?.click()} 
               className="border-2 border-dashed border-gray-300 dark:border-gray-700 rounded-2xl h-64 flex flex-col items-center justify-center cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
             >
                <Upload size={40} className="text-gray-400 mb-2"/>
                <p className="text-gray-600 dark:text-gray-300 font-medium text-sm">Click to select image</p>
                <p className="text-gray-400 text-xs mt-1">JPG/PNG, max 10MB</p>
                <input 
                  ref={fileInputRef} 
                  type="file" 
                  accept="image/jpeg,image/png,image/jpg" 
                  className="hidden" 
                  onChange={handleFileChange}
                />
             </div>
          ) : (
             <div className="space-y-4">
                {/* Preview - shows image as-is */}
                <div className="flex justify-center">
                   <img 
                     src={imageSrc} 
                     className={`max-h-64 max-w-full object-contain ${circular ? 'rounded-full' : 'rounded-xl'}`}
                     alt="Preview"
                   />
                </div>
                
                <div className="flex gap-2">
                   <Button variant="secondary" onClick={() => { setImageSrc(null); setError(null); }} className="flex-1" disabled={uploading}>
                     Change
                   </Button>
                   <Button onClick={handleUpload} className="flex-1" disabled={uploading}>
                     {uploading ? 'Processing...' : skipUpload ? 'Select' : 'Upload'}
                   </Button>
                </div>
             </div>
          )}
          
          {/* Progress Toast inside modal */}
          {progressStep >= 0 && (
            <div className={`mt-4 p-4 rounded-xl border ${progressError ? 'bg-red-50 dark:bg-red-900/20 border-red-200 dark:border-red-800' : 'bg-emerald-50 dark:bg-emerald-900/20 border-emerald-200 dark:border-emerald-800'}`}>
              <div className="flex items-center gap-2 mb-3">
                {progressError ? (
                  <AlertCircle size={18} className="text-red-500" />
                ) : progressStep === progressSteps.length - 1 ? (
                  <Check size={18} className="text-emerald-500" />
                ) : (
                  <div className="w-4 h-4 border-2 border-emerald-500 border-t-transparent rounded-full animate-spin" />
                )}
                <span className={`text-sm font-semibold ${progressError ? 'text-red-700 dark:text-red-300' : 'text-emerald-700 dark:text-emerald-300'}`}>
                  {progressError ? 'Upload Failed' : progressTitle}
                </span>
              </div>
              <div className="space-y-1.5">
                {progressSteps.map((step, i) => (
                  <div key={i} className={`flex items-center gap-2 text-xs transition-all duration-300 ${
                    i < progressStep ? 'text-emerald-600 dark:text-emerald-400' : 
                    i === progressStep ? (progressError ? 'text-red-600 dark:text-red-400' : 'text-emerald-700 dark:text-emerald-300 font-medium') : 
                    'text-gray-400'
                  }`}>
                    {i < progressStep ? (
                      <Check size={12} className="text-emerald-500" />
                    ) : i === progressStep ? (
                      progressError ? <X size={12} className="text-red-500" /> : <ChevronRight size={12} />
                    ) : (
                      <span className="w-3 h-3 rounded-full bg-gray-200 dark:bg-gray-700" />
                    )}
                    <span>{step}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
       </div>
    </div>,
    document.body
  );
};
