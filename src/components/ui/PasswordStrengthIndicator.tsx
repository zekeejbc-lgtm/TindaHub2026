import React from 'react';
import { ValidationHelpers } from '../../services/ValidationHelpers';

export const PasswordStrengthIndicator = ({ password }: { password: string }) => {
  if (!password) return null;
  
  const { strength, feedback } = ValidationHelpers.getPasswordStrength(password);
  
  const colors = {
    weak: 'bg-red-500',
    fair: 'bg-yellow-500',
    good: 'bg-blue-500',
    strong: 'bg-green-500'
  };
  
  const widths = {
    weak: 'w-1/4',
    fair: 'w-2/4',
    good: 'w-3/4',
    strong: 'w-full'
  };
  
  const labels = {
    weak: 'Weak',
    fair: 'Fair',
    good: 'Good',
    strong: 'Strong'
  };
  
  return (
    <div className="mt-1 space-y-1">
      <div className="flex items-center gap-2">
        <div className="flex-1 h-1.5 bg-gray-200 dark:bg-gray-700 rounded-full overflow-hidden">
          <div className={`h-full ${colors[strength]} ${widths[strength]} transition-all duration-300`} />
        </div>
        <span className={`text-xs font-medium ${
          strength === 'weak' ? 'text-red-500' :
          strength === 'fair' ? 'text-yellow-600' :
          strength === 'good' ? 'text-blue-500' :
          'text-green-500'
        }`}>
          {labels[strength]}
        </span>
      </div>
      {strength === 'weak' && feedback.length > 0 && (
        <p className="text-xs text-red-500">{feedback[0]}</p>
      )}
    </div>
  );
};
