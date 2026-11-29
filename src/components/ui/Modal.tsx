import React, { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';

interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title?: React.ReactNode;
  subtitle?: React.ReactNode;
  children?: React.ReactNode;
  maxWidth?: string; // tailwind width constraint classes e.g. 'max-w-lg', 'max-w-2xl', 'max-w-4xl'
  footer?: React.ReactNode;
  hideHeader?: boolean;
}

export const Modal = ({ 
  isOpen, 
  onClose, 
  title, 
  subtitle,
  children, 
  maxWidth = 'max-w-lg',
  footer,
  hideHeader = false
}: ModalProps) => {
  // Lock body scroll when modal is open
  useEffect(() => {
    if (!isOpen) return;
    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = originalOverflow;
    };
  }, [isOpen]);

  // Handle escape key
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return createPortal(
    <div className="fixed inset-0 z-[9999] overflow-y-auto custom-scrollbar flex min-h-full items-center justify-center p-3 sm:p-5 md:p-6 animate-in fade-in duration-200">
      {/* Backdrop with enhanced blur */}
      <div 
        className="fixed inset-0 bg-slate-950/75 dark:bg-black/85 backdrop-blur-md transition-opacity" 
        onClick={onClose}
        aria-hidden="true"
      />
      
      {/* Modal Dialog Card */}
      <div 
        className={`relative w-full ${maxWidth} max-h-[calc(100vh-2.5rem)] sm:max-h-[calc(100vh-3.5rem)] bg-white dark:bg-gray-900 rounded-3xl shadow-2xl border border-gray-100/90 dark:border-gray-800 flex flex-col my-auto z-10 overflow-hidden animate-in zoom-in-95 duration-150`}
        onClick={e => e.stopPropagation()}
      >
        {/* Modal Header */}
        {!hideHeader && (
          <div className="flex items-start justify-between gap-3 p-4 sm:p-5 border-b border-gray-100 dark:border-gray-800 bg-gray-50/70 dark:bg-gray-850/70 shrink-0">
            <div className="min-w-0 flex-1">
              {typeof title === 'string' ? (
                <h3 className="text-base sm:text-lg font-black text-gray-900 dark:text-white truncate">
                  {title}
                </h3>
              ) : (
                title
              )}
              {subtitle && (
                <div className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                  {subtitle}
                </div>
              )}
            </div>
            <button 
              type="button"
              onClick={onClose} 
              className="p-2 rounded-xl bg-gray-100 hover:bg-gray-200 dark:bg-gray-800 dark:hover:bg-gray-700 text-gray-500 hover:text-gray-900 dark:text-gray-400 dark:hover:text-white flex-shrink-0 transition-colors cursor-pointer"
              title="Close modal (Esc)"
            >
              <X size={18} />
            </button>
          </div>
        )}

        {/* Modal Scrollable Body */}
        <div className="flex-1 min-h-0 overflow-y-auto overflow-x-hidden custom-scrollbar p-4 sm:p-6">
          {children}
        </div>

        {/* Modal Footer */}
        {footer && (
          <div className="p-4 sm:p-5 border-t border-gray-100 dark:border-gray-800 bg-gray-50/70 dark:bg-gray-850/70 shrink-0 flex items-center justify-end gap-2">
            {footer}
          </div>
        )}
      </div>
    </div>,
    document.body
  );
};

