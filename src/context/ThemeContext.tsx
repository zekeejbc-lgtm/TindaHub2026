import React, { createContext, useState, useEffect, ReactNode } from 'react';

export type ThemeColor = 'emerald' | 'blue' | 'purple' | 'rose';

export const THEME_COLORS: any = {
  emerald: { primary: 'bg-emerald-600', hover: 'hover:bg-emerald-700', text: 'text-emerald-600', ring: 'focus:ring-emerald-500', light: 'bg-emerald-50', border: 'border-emerald-200', hex: '#059669' },
  blue: { primary: 'bg-blue-600', hover: 'hover:bg-blue-700', text: 'text-blue-600', ring: 'focus:ring-blue-500', light: 'bg-blue-50', border: 'border-blue-200', hex: '#2563eb' },
  purple: { primary: 'bg-purple-600', hover: 'hover:bg-purple-700', text: 'text-purple-600', ring: 'focus:ring-purple-500', light: 'bg-purple-50', border: 'border-purple-200', hex: '#7c3aed' },
  rose: { primary: 'bg-rose-600', hover: 'hover:bg-rose-700', text: 'text-rose-600', ring: 'focus:ring-rose-500', light: 'bg-rose-50', border: 'border-rose-200', hex: '#e11d48' },
};

interface ThemeContextType {
  isDark: boolean;
  toggleDark: () => void;
  color: string;
  setColor: (color: string) => void;
}

export const ThemeContext = createContext<ThemeContextType>({
  isDark: false,
  toggleDark: () => {},
  color: 'emerald',
  setColor: () => {}
});

export const ThemeProvider = ({ children }: { children: ReactNode }) => {
  const [isDark, setIsDark] = useState(false);
  const [color, setColor] = useState('emerald');

  useEffect(() => {
    const savedTheme = localStorage.getItem('tindahub_theme');
    if (savedTheme) {
      try {
        const parsed = JSON.parse(savedTheme);
        setIsDark(parsed.isDark);
        setColor(parsed.color || 'emerald');
      } catch (e) {
        console.error('Failed to parse theme', e);
      }
    } else if (window.matchMedia('(prefers-color-scheme: dark)').matches) {
      setIsDark(true);
    }
  }, []);

  useEffect(() => {
    if (isDark) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
    localStorage.setItem('tindahub_theme', JSON.stringify({ isDark, color }));
  }, [isDark, color]);

  const toggleDark = () => setIsDark(!isDark);

  return (
    <ThemeContext.Provider value={{ isDark, toggleDark, color, setColor }}>
      {children}
    </ThemeContext.Provider>
  );
};
