import React, { useContext } from 'react';
import { ThemeContext, THEME_COLORS } from '../context/ThemeContext';
import { User } from '../types';
import { SimpleChart } from '../components/ui/SimpleChart';
import { FeedbackManager } from '../components/shared/FeedbackManager';
import { TransactionHistoryTable } from '../components/TransactionHistoryTable';

export const DashboardView = ({ user }: { user: User }) => {
  const { color } = useContext(ThemeContext)!;
  const theme = THEME_COLORS[color];
  
  return (
    <div className="space-y-6">
      <div className="glass-panel p-6 rounded-3xl">
        <h2 className="text-xl font-bold text-gray-900 dark:text-white">Welcome back, {user.name}</h2>
        <p className="text-gray-600 dark:text-gray-300">Store analytics and performance overview.</p>
        <SimpleChart data={[12, 8, 15, 10, 18, 12, 20]} color={color} />
      </div>

      <div className="glass-panel p-6 rounded-3xl">
        <TransactionHistoryTable 
          storeId={user.storeId} 
          userRole={user.role} 
          embedded={true}
          maxHeight="max-h-[460px]"
        />
      </div>

      <FeedbackManager user={user} />
    </div>
  );
};
