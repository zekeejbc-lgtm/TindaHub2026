import React from 'react';
import { Check, X, AlertTriangle } from 'lucide-react';

export type AvailabilityStatus = 'checking' | 'available' | 'taken' | 'invalid' | null;

export const AvailabilityIndicator = ({ status }: { status: AvailabilityStatus }) => {
  if (!status) return null;
  
  const styles: Record<string, string> = {
    checking: 'text-gray-500',
    available: 'text-green-600',
    taken: 'text-red-600',
    invalid: 'text-yellow-600'
  };
  
  const icons: Record<string, React.ReactNode> = {
    checking: <div className="w-3.5 h-3.5 border-2 border-gray-400 border-t-transparent rounded-full animate-spin" />,
    available: <Check size={14} />,
    taken: <X size={14} />,
    invalid: <AlertTriangle size={14} />
  };
  
  const labels: Record<string, string> = {
    checking: 'Checking...',
    available: 'Available',
    taken: 'Already taken',
    invalid: 'Invalid format'
  };
  
  return (
    <div className={`flex items-center gap-1.5 text-xs font-medium mt-1 ${styles[status]}`}>
      {icons[status]}
      <span>{labels[status]}</span>
    </div>
  );
};
