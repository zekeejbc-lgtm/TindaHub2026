import React from 'react';
import { User, Role } from '../../types';

export const RoleGuard = ({ user, allowed, children }: { user: User; allowed: Role[]; children: React.ReactNode }) => {
   if (!allowed.includes(user.role)) {
      return (
         <div className="h-full flex items-center justify-center">
            <div className="text-center bg-white dark:bg-gray-800 border border-gray-100 dark:border-gray-700 p-8 rounded-2xl">
               <div className="text-2xl font-extrabold mb-2">403</div>
               <div className="text-gray-500">You don't have access to this section.</div>
            </div>
         </div>
      );
   }
   return <>{children}</>;
};
