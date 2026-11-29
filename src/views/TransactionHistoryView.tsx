import React from 'react';
import { User } from '../types';
import { TransactionHistoryTable } from '../components/TransactionHistoryTable';

interface TransactionHistoryViewProps {
  user: User;
}

export const TransactionHistoryView: React.FC<TransactionHistoryViewProps> = ({ user }) => {
  return (
    <div className="space-y-6">
      <TransactionHistoryTable 
        storeId={user.storeId} 
        userRole={user.role} 
        maxHeight="max-h-[560px]"
      />
    </div>
  );
};
