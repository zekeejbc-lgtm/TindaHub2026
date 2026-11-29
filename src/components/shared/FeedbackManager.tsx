import React, { useState, useEffect } from 'react';
import { Send } from 'lucide-react';
import { User, Feedback } from '../../types';
import { db } from '../../services/db';
import { Input, Select } from '../ui/Input';
import { Button } from '../ui/Button';
import { Badge } from '../ui/Badge';
import { Modal } from '../ui/Modal';

export const FeedbackManager = ({ user }: { user?: User }) => {
  const [feedbacks, setFeedbacks] = useState<Feedback[]>([]);
  const [newFeedback, setNewFeedback] = useState({ type: 'Suggestion', message: '' });
  const [replyText, setReplyText] = useState('');
  const [selectedFeedback, setSelectedFeedback] = useState<Feedback | null>(null);
  const isAdmin = user?.role === 'superadmin';

  useEffect(() => { load(); }, [user]);
  
  const load = async () => {
    // If admin, show all. If user, show own + public.
    const all = await db.feedbacks.orderBy('timestamp').reverse().toArray();
    if (isAdmin) {
       setFeedbacks(all);
    } else {
       setFeedbacks(all.filter(f => f.isPublic || f.userId === user?.id?.toString() || f.userId === 'guest'));
    }
  };

  const handleSubmit = async () => {
     if(!newFeedback.message) return;
     await db.feedbacks.add({
       name: user?.name || 'Guest',
       userId: user?.id?.toString() || 'guest',
       type: newFeedback.type as any,
       message: newFeedback.message,
       status: 'New',
       isPublic: false,
       timestamp: Date.now()
     });
     setNewFeedback({ type: 'Suggestion', message: '' });
     alert("Feedback Sent!");
     load();
  };

  const handleUpdate = async (id: number, updates: any) => {
    await db.feedbacks.update(id, updates);
    load();
    setSelectedFeedback(null);
  };

  return (
     <div className="space-y-6 h-full flex flex-col">
        <h2 className="text-xl font-bold text-gray-900 dark:text-white">Feedback & Support</h2>
        
        {/* Submit Form */}
        <div className="glass-panel p-4 rounded-xl space-y-3 shrink-0">
           <h3 className="font-bold text-sm text-gray-700 dark:text-gray-200">Submit Feedback</h3>
           <div className="flex flex-col gap-2">
              <div className="flex gap-2">
                <Select value={newFeedback.type} onChange={(e: any) => setNewFeedback({...newFeedback, type: e.target.value})}>
                   <option>Bug</option>
                   <option>Improvement</option>
                   <option>Suggestion</option>
                   <option>Complaint</option>
                </Select>
                <Input className="flex-1" placeholder="Describe your issue or idea..." value={newFeedback.message} onChange={(e: any) => setNewFeedback({...newFeedback, message: e.target.value})} />
              </div>
              <Button onClick={handleSubmit} className="w-full">Send Feedback <Send size={18}/></Button>
           </div>
        </div>

        {/* List */}
        <div className="space-y-3 flex-1 overflow-y-auto custom-scrollbar">
           {feedbacks.length === 0 && <div className="text-center text-gray-400 py-4">No feedback yet.</div>}
           {feedbacks.map(f => (
              <div key={f.id} className="glass-panel p-4 rounded-xl flex flex-col gap-2 border-l-4 border-l-transparent hover:border-l-blue-500 transition-all">
                 <div className="flex justify-between items-start">
                    <div>
                       <div className="flex items-center gap-2">
                          <Badge color={f.type === 'Bug' ? 'red' : f.type === 'Improvement' ? 'green' : 'blue'}>{f.type}</Badge>
                          <span className="font-bold text-sm text-gray-800 dark:text-gray-200">{f.name}</span>
                          <span className="text-xs text-gray-500">{f.timestamp ? new Date(f.timestamp).toLocaleDateString() : ''}</span>
                       </div>
                       <p className="mt-2 text-sm text-gray-700 dark:text-gray-300">{f.message}</p>
                    </div>
                    <div className="text-right">
                       <Badge color={f.status === 'Resolved' ? 'green' : 'yellow'}>{f.status}</Badge>
                    </div>
                 </div>
                 
                 {f.adminReply && (
                    <div className="bg-gray-50 dark:bg-gray-800 p-3 rounded-lg text-sm mt-2 border-l-4 border-blue-500">
                       <span className="font-bold block text-blue-600 text-xs uppercase mb-1">Admin Reply</span>
                       <p className="text-gray-700 dark:text-gray-300">{f.adminReply}</p>
                    </div>
                 )}

                 {isAdmin && (
                    <div className="flex gap-2 mt-2 pt-2 border-t border-gray-100 dark:border-gray-700 justify-end">
                       <Button size="sm" variant="ghost" onClick={() => setSelectedFeedback(f)}>Manage / Reply</Button>
                    </div>
                 )}
              </div>
           ))}
        </div>

        <Modal isOpen={!!selectedFeedback} onClose={() => setSelectedFeedback(null)} title="Manage Feedback">
           <div className="space-y-4">
              <p className="text-sm bg-gray-50 dark:bg-gray-800 p-3 rounded italic text-gray-700 dark:text-gray-300">"{selectedFeedback?.message}"</p>
              <div className="space-y-2">
                 <label className="text-xs font-bold uppercase text-gray-500">Reply Message</label>
                 <textarea className="w-full p-2 border rounded-xl dark:bg-gray-800 dark:border-gray-700 dark:text-white" rows={3} value={replyText} onChange={e => setReplyText(e.target.value)} placeholder="Type your response..."></textarea>
              </div>
              <div className="flex justify-between items-center bg-gray-100 dark:bg-gray-800 p-3 rounded-lg">
                  <label className="flex items-center gap-2 text-sm font-bold text-gray-700 dark:text-gray-300">
                     <input type="checkbox" checked={selectedFeedback?.isPublic || false} onChange={e => handleUpdate(selectedFeedback!.id!, { isPublic: e.target.checked })} />
                     Publicly Visible
                  </label>
                  <Select value={selectedFeedback?.status} onChange={(e: any) => handleUpdate(selectedFeedback!.id!, { status: e.target.value })}>
                     <option>New</option>
                     <option>In Progress</option>
                     <option>Resolved</option>
                  </Select>
              </div>
              <Button className="w-full" onClick={() => handleUpdate(selectedFeedback!.id!, { adminReply: replyText })}>Update & Send Reply</Button>
           </div>
        </Modal>
     </div>
  );
};
