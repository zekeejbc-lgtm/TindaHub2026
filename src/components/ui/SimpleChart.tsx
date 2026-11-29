import React from 'react';
import { THEME_COLORS } from '../../context/ThemeContext';

export const SimpleChart = ({ data, color }: { data: number[], color: string }) => {
  const max = Math.max(...data, 1);
  const theme = THEME_COLORS[color] || THEME_COLORS.emerald;
  
  return (
    <div className="h-32 flex items-end gap-1 mt-4">
      {data.map((val, i) => (
        <div key={i} className="flex-1 flex flex-col justify-end group relative">
          <div 
            className={`w-full ${theme.primary} rounded-t-sm opacity-60 group-hover:opacity-100 transition-all`} 
            style={{ height: `${(val / max) * 100}%` }}
          ></div>
          <div className="absolute -top-8 left-1/2 -translate-x-1/2 bg-gray-800 text-white text-[10px] px-2 py-1 rounded opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap z-10">
            ₱{val.toLocaleString()}
          </div>
        </div>
      ))}
    </div>
  );
};
