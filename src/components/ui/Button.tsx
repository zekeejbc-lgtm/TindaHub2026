import React, { useContext } from 'react';
import { ThemeContext, THEME_COLORS } from '../../context/ThemeContext';

export const Button = ({ children, onClick, variant = 'primary', className = '', disabled, size = 'md', ...props }: any) => {
  const themeContext = useContext(ThemeContext);
  const color = themeContext?.color || 'emerald';
  const theme = THEME_COLORS[color] || THEME_COLORS.emerald;
  
  const base = "rounded-xl font-medium transition-all active:scale-95 flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed";
  const sizes = { sm: "px-3 py-1.5 text-xs", md: "px-4 py-2.5 text-sm", lg: "px-6 py-3.5 text-base" };
  
  const variants: any = {
    primary: `${theme.primary} text-white ${theme.hover} shadow-lg shadow-${color}-500/30 border border-transparent`,
    secondary: "bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-200 border border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-700",
    danger: "bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400 border border-red-100 dark:border-red-900 hover:bg-red-100 dark:hover:bg-red-900/40",
    ghost: "text-gray-500 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800",
  };

  return (
    <button className={`${base} ${sizes[size]} ${variants[variant]} ${className}`} onClick={onClick} disabled={disabled} {...props}>
      {children}
    </button>
  );
};
