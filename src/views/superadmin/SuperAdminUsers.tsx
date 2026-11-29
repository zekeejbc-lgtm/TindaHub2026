import React, { useState, useEffect } from 'react';
import { Search, Trash2, Shield, Ban, CheckCircle } from 'lucide-react';
import { User } from '../../types';
import { db } from '../../services/db';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { Toast } from '../../components/ui/Toast';

export const SuperAdminUsers = () => {
  const [users, setUsers] = useState<User[]>([]);
  const [search, setSearch] = useState('');
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    loadUsers();
  }, []);

  const loadUsers = async () => {
    const all = await db.users.toArray();
    setUsers(all);
  };

  const toggleStatus = async (user: User) => {
    if (user.isProtected) {
      setToast('Cannot modify protected user');
      return;
    }
    await db.users.update(user.id!, { isActive: !user.isActive });
    setToast(`User ${user.isActive ? 'suspended' : 'activated'}`);
    loadUsers();
  };

  const handleDelete = async (user: User) => {
    if (user.isProtected) {
      setToast('Cannot delete protected user');
      return;
    }
    if (confirm(`Are you sure you want to delete ${user.name}?`)) {
      await db.users.delete(user.id!);
      setToast('User deleted');
      loadUsers();
    }
  };

  const filteredUsers = users.filter(u => 
    u.name.toLowerCase().includes(search.toLowerCase()) || 
    u.email?.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold text-gray-900 dark:text-white">User Management</h2>
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={20} />
          <input 
            type="text" 
            placeholder="Search users..." 
            className="pl-10 pr-4 py-2 rounded-lg border border-gray-200 dark:border-gray-700 dark:bg-gray-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </div>

      <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm overflow-hidden">
        <table className="w-full text-left">
          <thead className="bg-gray-50 dark:bg-gray-700/50 text-gray-500 dark:text-gray-400 text-sm uppercase">
            <tr>
              <th className="p-4">User</th>
              <th className="p-4">Role</th>
              <th className="p-4">Store ID</th>
              <th className="p-4">Status</th>
              <th className="p-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100 dark:divide-gray-700">
            {filteredUsers.map(u => (
              <tr key={u.id} className="hover:bg-gray-50 dark:hover:bg-gray-700/30">
                <td className="p-4">
                  <div>
                    <p className="font-bold text-gray-900 dark:text-white">{u.name}</p>
                    <p className="text-xs text-gray-500">{u.email}</p>
                  </div>
                </td>
                <td className="p-4"><Badge color="blue">{u.role}</Badge></td>
                <td className="p-4 font-mono text-sm text-gray-500">{u.storeId || '-'}</td>
                <td className="p-4">
                  <Badge color={u.isActive ? 'green' : 'red'}>{u.isActive ? 'Active' : 'Suspended'}</Badge>
                </td>
                <td className="p-4 text-right">
                  <div className="flex justify-end gap-2">
                    {!u.isProtected && (
                      <>
                        <Button size="sm" variant="secondary" onClick={() => toggleStatus(u)}>
                          {u.isActive ? <Ban size={16} /> : <CheckCircle size={16} />}
                        </Button>
                        <Button size="sm" variant="danger" onClick={() => handleDelete(u)}>
                          <Trash2 size={16} />
                        </Button>
                      </>
                    )}
                    {u.isProtected && <Shield size={16} className="text-blue-500" />}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {toast && <Toast message={toast} onClose={() => setToast(null)} />}
    </div>
  );
};
