import React, { useState, useEffect } from 'react';
import { Search, Check, X, Eye, MapPin, Store } from 'lucide-react';
import { Application, AppStage } from '../../types';
import { db } from '../../services/db';
import { upsertApplication } from '../../firebase';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { Modal } from '../../components/ui/Modal';
import { Toast } from '../../components/ui/Toast';

export const SuperAdminApplications = () => {
  const [applications, setApplications] = useState<Application[]>([]);
  const [search, setSearch] = useState('');
  const [selectedApp, setSelectedApp] = useState<Application | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    loadApplications();
  }, []);

  const loadApplications = async () => {
    const all = await db.applications.orderBy('date').reverse().toArray();
    setApplications(all);
  };

  const updateStage = async (app: Application, stage: AppStage) => {
    try {
      const updated = { ...app, stage };
      await db.applications.update(app.id!, { stage });
      await upsertApplication(`${app.storeName}-${app.date}`, updated);
      setToast(`Application moved to ${stage}`);
      loadApplications();
      setSelectedApp(null);
    } catch (err) {
      console.error(err);
      setToast('Failed to update application');
    }
  };

  const filteredApps = applications.filter(a => 
    a.storeName.toLowerCase().includes(search.toLowerCase()) || 
    a.ownerName.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold text-gray-900 dark:text-white">Store Applications</h2>
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={20} />
          <input 
            type="text" 
            placeholder="Search applications..." 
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
              <th className="p-4">Store</th>
              <th className="p-4">Owner</th>
              <th className="p-4">Location</th>
              <th className="p-4">Stage</th>
              <th className="p-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100 dark:divide-gray-700">
            {filteredApps.map(a => (
              <tr key={a.id} className="hover:bg-gray-50 dark:hover:bg-gray-700/30">
                <td className="p-4 font-bold text-gray-900 dark:text-white">{a.storeName}</td>
                <td className="p-4 text-gray-600 dark:text-gray-300">{a.ownerName}</td>
                <td className="p-4 text-sm text-gray-500">{a.city}, {a.province}</td>
                <td className="p-4"><Badge color="blue">{a.stage}</Badge></td>
                <td className="p-4 text-right">
                  <Button size="sm" variant="ghost" onClick={() => setSelectedApp(a)}>
                    <Eye size={16} className="mr-1" /> View
                  </Button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <Modal isOpen={!!selectedApp} onClose={() => setSelectedApp(null)} title="Application Details">
        {selectedApp && (
          <div className="space-y-6">
            <div className="flex items-center gap-4">
              <div className="w-16 h-16 bg-gray-100 dark:bg-gray-700 rounded-xl flex items-center justify-center overflow-hidden">
                {selectedApp.logoUrl ? <img src={selectedApp.logoUrl} className="w-full h-full object-cover" /> : <Store size={24} />}
              </div>
              <div>
                <h3 className="text-xl font-bold text-gray-900 dark:text-white">{selectedApp.storeName}</h3>
                <p className="text-gray-500">{selectedApp.ownerName}</p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4 text-sm">
              <div className="p-3 bg-gray-50 dark:bg-gray-700/30 rounded-lg">
                <p className="text-xs text-gray-400 uppercase font-bold mb-1">Contact</p>
                <p>{selectedApp.email}</p>
                <p>{selectedApp.contact}</p>
              </div>
              <div className="p-3 bg-gray-50 dark:bg-gray-700/30 rounded-lg">
                <p className="text-xs text-gray-400 uppercase font-bold mb-1">Location</p>
                <p>{selectedApp.purok}, {selectedApp.barangay}</p>
                <p>{selectedApp.city}, {selectedApp.province}</p>
              </div>
            </div>

            <div className="space-y-2">
              <p className="text-sm font-bold">Current Stage: <Badge color="blue">{selectedApp.stage}</Badge></p>
              <div className="flex flex-wrap gap-2">
                {['Received', 'Reviewing', 'Verifying', 'Onboarding', 'Approved', 'Rejected'].map((stage) => (
                  <button
                    key={stage}
                    onClick={() => updateStage(selectedApp, stage as AppStage)}
                    className={`px-3 py-1 rounded-full text-xs font-bold border transition-colors ${selectedApp.stage === stage ? 'bg-blue-600 text-white border-blue-600' : 'border-gray-200 text-gray-500 hover:border-blue-400'}`}
                  >
                    {stage}
                  </button>
                ))}
              </div>
            </div>

            {selectedApp.googleMapsLink && (
              <div className="aspect-video bg-gray-100 rounded-xl overflow-hidden">
                <iframe 
                  src={selectedApp.googleMapsLink} 
                  width="100%" 
                  height="100%" 
                  style={{ border: 0 }} 
                  allowFullScreen 
                  loading="lazy"
                />
              </div>
            )}
          </div>
        )}
      </Modal>

      {toast && <Toast message={toast} onClose={() => setToast(null)} />}
    </div>
  );
};
