import React, { useEffect } from 'react';
import { Check, AlertTriangle, X } from 'lucide-react';

export const Toast = ({ message, onClose, type = 'info' }: { message: string, onClose: () => void, type?: 'success' | 'error' | 'info' }) => {
  useEffect(() => {
    const timer = setTimeout(onClose, 3000);
    return () => clearTimeout(timer);
  }, [onClose]);

  const isSuccess = type === 'success' || message.toLowerCase().includes('success');
  const isError = type === 'error' || message.toLowerCase().includes('failed') || message.toLowerCase().includes('error');

  return (
    <div className={`fixed bottom-6 right-6 z-[9999] ${isSuccess ? 'bg-emerald-600' : isError ? 'bg-red-600' : 'bg-gray-900'} text-white px-6 py-3 rounded-xl shadow-2xl flex items-center gap-3 animate-in slide-in-from-bottom-5`}>
      {isSuccess ? <Check size={20} className="text-white"/> : <AlertTriangle size={20} className={isError ? "text-white" : "text-yellow-400"}/>}
      <span className="font-medium">{message}</span>
    </div>
  );
};

export const ProgressToast = ({ steps, currentStep, isError, title }: { steps: string[], currentStep: number, isError?: boolean, title?: string }) => {
  const allDone = currentStep >= steps.length - 1 && !isError;
  return (
    <div className="fixed bottom-6 right-6 z-[9999] bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 px-6 py-5 rounded-2xl shadow-2xl min-w-[340px] animate-in slide-in-from-bottom-5">
      {title && (
        <div className={`text-sm font-bold mb-4 pb-3 border-b border-gray-100 dark:border-gray-700 flex items-center gap-2 ${
          allDone ? 'text-green-600 dark:text-green-400' : 
          isError ? 'text-red-600 dark:text-red-400' : 
          'text-gray-700 dark:text-gray-200'
        }`}>
          {allDone && <Check size={16} />}{isError && <X size={16} />}{title}
        </div>
      )}
      <div className="space-y-3">
        {steps.map((step, idx) => {
          const isDone = idx < currentStep;
          const isCurrent = idx === currentStep;
          const isPending = idx > currentStep;
          return (
            <div key={idx} className="flex items-center gap-3">
              <div className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 transition-all duration-300 ${
                isDone ? 'bg-green-500 text-white scale-100' : 
                isCurrent && isError ? 'bg-red-500 text-white animate-pulse' :
                isCurrent ? 'bg-blue-500 text-white animate-pulse scale-110' : 
                'bg-gray-200 dark:bg-gray-700 text-gray-400 scale-90'
              }`}>
                {isDone ? <Check size={14}/> : isError && isCurrent ? <X size={14}/> : <span className="text-xs font-bold">{idx + 1}</span>}
              </div>
              <span className={`text-sm font-medium transition-all duration-300 ${
                isDone ? 'text-green-600 dark:text-green-400' : 
                isCurrent && isError ? 'text-red-600 dark:text-red-400 font-bold' :
                isCurrent ? 'text-blue-600 dark:text-blue-400 font-bold' : 
                'text-gray-400'
              }`}>
                {step}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
};
