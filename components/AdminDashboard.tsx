import React, { useState, useEffect } from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell, PieChart, Pie } from 'recharts';
import { Users, Calendar, DollarSign, ShieldAlert, CheckCircle, XCircle, Settings, TrendingUp, QrCode, Sparkles, ShieldCheck, Trash2, ArrowUpRight, Zap } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { supabase, getAllEvents, getAllSellers, getPlatformSettings, updatePlatformSettings, updateUserStatus, updateEventStatus, deleteEvent, getPendingWithdrawals, approveWithdrawal } from '../services/supabase';
import { Event, UserProfile, PlatformSettings, EventStatus } from '../types';
import { CURRENCY } from '../constants';
import { toast } from 'react-hot-toast';
import TicketScanner from './TicketScanner';

const AdminDashboard: React.FC = () => {
  const [events, setEvents] = useState<Event[]>([]);
  const [sellers, setSellers] = useState<UserProfile[]>([]);
  const [withdrawals, setWithdrawals] = useState<any[]>([]);
  const [settings, setSettings] = useState<PlatformSettings | null>(null);
  const [loading, setLoading] = useState(true);
  const [isEditingCommission, setIsEditingCommission] = useState(false);
  const [newCommission, setNewCommission] = useState<number>(10);
  const [showScanner, setShowScanner] = useState(false);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [evs, sels, sets, withs] = await Promise.all([
          getAllEvents(),
          getAllSellers(),
          getPlatformSettings(),
          getPendingWithdrawals()
        ]);
        setEvents(evs);
        setSellers(sels);
        setSettings(sets);
        setWithdrawals(withs || []);
        setNewCommission(sets?.commission_percentage || 10);
      } catch (error) {
        console.error('Error fetching admin data:', error);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  const stats = {
    totalRevenue: events.reduce((acc, e) => acc + (e.ticketsSold * e.price), 0),
    totalTickets: events.reduce((acc, e) => acc + e.ticketsSold, 0),
    totalSellers: sellers.filter(s => s.role === 'seller').length,
    pendingEvents: events.filter(e => e.status === 'pending').length,
    pendingSellers: sellers.filter(s => s.seller_status === 'pending').length,
    pendingWithdrawals: withdrawals.length,
    platformEarnings: events.reduce((acc, e) => acc + (e.ticketsSold * e.price * (settings?.commission_percentage || 10) / 100), 0)
  };

  const handleApproveEvent = async (eventId: string) => {
    try {
      await updateEventStatus(eventId, 'approved');
      setEvents(prev => prev.map(e => e.id === eventId ? { ...e, status: 'approved' } : e));
      toast.success('Event approved');
    } catch (error) {
      toast.error('Failed to approve event');
    }
  };

  const handleRejectEvent = async (eventId: string) => {
    try {
      await updateEventStatus(eventId, 'rejected');
      setEvents(prev => prev.map(e => e.id === eventId ? { ...e, status: 'rejected' } : e));
      toast.success('Event rejected');
    } catch (error) {
      toast.error('Failed to reject event');
    }
  };

  const handleDeleteEvent = async (eventId: string) => {
    if (!confirm('Are you sure you want to delete this event? This action cannot be undone.')) return;
    try {
      await deleteEvent(eventId);
      setEvents(prev => prev.filter(e => e.id !== eventId));
      toast.success('Event deleted');
    } catch (error) {
      toast.error('Failed to delete event');
    }
  };

  const handleApproveSeller = async (sellerId: string) => {
    try {
      await updateUserStatus(sellerId, 'active');
      setSellers(prev => prev.map(s => s.id === sellerId ? { ...s, status: 'active' } : s));
      toast.success('Seller account approved');
    } catch (error) {
      toast.error('Failed to approve seller');
    }
  };

  const handleRejectSeller = async (sellerId: string) => {
    try {
      await updateUserStatus(sellerId, 'suspended');
      setSellers(prev => prev.map(s => s.id === sellerId ? { ...s, status: 'suspended' } : s));
      toast.success('Seller account rejected');
    } catch (error) {
      toast.error('Failed to reject seller');
    }
  };

  const handleUpdateCommission = async () => {
    try {
      await updatePlatformSettings(newCommission);
      setSettings(prev => prev ? { ...prev, commission_percentage: newCommission } : null);
      setIsEditingCommission(false);
      toast.success('Commission updated');
    } catch (error) {
      toast.error('Failed to update commission');
    }
  };

  const handleApproveWithdrawal = async (withdrawalId: string) => {
    try {
      await approveWithdrawal(withdrawalId);
      setWithdrawals(prev => prev.filter(w => w.id !== withdrawalId));
      toast.success('Withdrawal approved and paid');
    } catch (error) {
      toast.error('Failed to approve withdrawal');
    }
  };

  if (loading) return (
    <div className="flex flex-col items-center justify-center py-32 space-y-4">
      <TrendingUp className="animate-spin text-brand-500" size={48} />
      <p className="text-zinc-400 font-bold text-xs uppercase tracking-widest animate-pulse">Accessing platform core...</p>
    </div>
  );

  return (
    <div className="max-w-7xl mx-auto px-6 py-12">
      <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center mb-16 gap-8">
        <div>
          <div className="flex items-center space-x-3 mb-4">
            <div className="bg-brand-500 text-white p-2 rounded-xl shadow-lg shadow-brand-500/20">
              <ShieldCheck size={20} />
            </div>
            <h2 className="text-4xl md:text-5xl font-serif font-bold text-zinc-900 tracking-tight">Platform Overview</h2>
          </div>
          <p className="text-zinc-400 font-medium">Global control center for Eventic experiences and operations.</p>
        </div>
        <div className="flex flex-wrap gap-4 w-full lg:w-auto">
          <button 
            onClick={() => setShowScanner(!showScanner)}
            className={`flex-1 lg:flex-none flex items-center justify-center gap-3 px-8 py-4 rounded-2xl font-bold transition-all duration-500 shadow-xl ${
              showScanner 
                ? 'bg-brand-500 text-white shadow-brand-500/20' 
                : 'bg-white text-zinc-900 border border-zinc-100 hover:bg-zinc-50'
            }`}
          >
            <QrCode size={20} />
            <span className="text-sm uppercase tracking-widest">{showScanner ? 'Close Scanner' : 'Verify Ticket'}</span>
          </button>
          
          <div className="flex-1 lg:flex-none">
            {isEditingCommission ? (
              <motion.div 
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                className="flex items-center gap-3 bg-white p-2 pl-4 rounded-2xl border border-brand-500 shadow-xl shadow-brand-500/10"
              >
                <div className="flex items-center gap-1">
                  <input 
                    type="number" 
                    value={newCommission} 
                    onChange={(e) => setNewCommission(Number(e.target.value))}
                    className="w-12 bg-transparent border-none focus:ring-0 font-bold text-brand-600 text-lg p-0"
                  />
                  <span className="text-zinc-400 font-bold">%</span>
                </div>
                <button 
                  onClick={handleUpdateCommission}
                  className="bg-brand-500 text-white px-4 py-2 rounded-xl text-xs font-bold hover:bg-brand-600 transition-colors"
                >
                  Save
                </button>
                <button 
                  onClick={() => setIsEditingCommission(false)}
                  className="text-zinc-300 hover:text-zinc-500 p-1 transition-colors"
                >
                  <XCircle size={20} />
                </button>
              </motion.div>
            ) : (
              <button 
                onClick={() => setIsEditingCommission(true)}
                className="w-full flex items-center justify-center gap-3 bg-zinc-900 text-white px-8 py-4 rounded-2xl font-bold hover:bg-brand-600 transition-all shadow-xl shadow-zinc-900/10 group"
              >
                <Settings size={20} className="group-hover:rotate-90 transition-transform" />
                <span className="text-sm uppercase tracking-widest">Fee: {settings?.commission_percentage}%</span>
              </button>
            )}
          </div>
        </div>
      </div>

      <AnimatePresence>
        {showScanner && (
          <motion.div 
            initial={{ opacity: 0, height: 0, y: -20 }}
            animate={{ opacity: 1, height: 'auto', y: 0 }}
            exit={{ opacity: 0, height: 0, y: -20 }}
            className="mb-16 overflow-hidden"
          >
            <div className="bg-white p-8 rounded-[3rem] border border-zinc-100 shadow-2xl">
              <TicketScanner />
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8 mb-16">
        {[
          { label: 'Total Revenue', value: `${CURRENCY.symbol}${stats.totalRevenue.toLocaleString()}`, icon: DollarSign, color: 'text-brand-500', bg: 'bg-brand-50' },
          { label: 'Platform Earnings', value: `${CURRENCY.symbol}${stats.platformEarnings.toLocaleString()}`, icon: TrendingUp, color: 'text-emerald-500', bg: 'bg-emerald-50' },
          { label: 'Total Sellers', value: stats.totalSellers, icon: Users, color: 'text-rose-500', bg: 'bg-rose-50' },
          { label: 'Pending Requests', value: stats.pendingEvents + stats.pendingSellers + stats.pendingWithdrawals, icon: ShieldAlert, color: 'text-amber-500', bg: 'bg-amber-50' }
        ].map((stat, i) => (
          <motion.div 
            key={i} 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 * i }}
            className="bg-white p-8 rounded-[2.5rem] border border-zinc-100 shadow-[0_32px_64px_-16px_rgba(0,0,0,0.05)] hover:shadow-xl transition-all duration-500"
          >
            <div className={`w-14 h-14 ${stat.bg} ${stat.color} rounded-2xl flex items-center justify-center mb-6`}>
              <stat.icon size={28} />
            </div>
            <p className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest mb-1">{stat.label}</p>
            <p className="text-3xl font-bold text-zinc-900 tracking-tight">{stat.value}</p>
          </motion.div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 mb-16">
        <motion.div 
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          className="bg-white p-10 rounded-[3rem] border border-zinc-100 shadow-[0_32px_64px_-16px_rgba(0,0,0,0.05)]"
        >
          <div className="flex items-center justify-between mb-8">
            <h3 className="text-2xl font-bold text-zinc-900 tracking-tight">Event Requests</h3>
            <span className="bg-amber-50 text-amber-600 px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-widest border border-amber-100">
              {stats.pendingEvents} Pending
            </span>
          </div>
          <div className="space-y-4">
            {events.filter(e => e.status === 'pending').slice(0, 5).map(event => (
              <motion.div 
                key={event.id} 
                whileHover={{ x: 4 }}
                className="flex items-center justify-between p-5 bg-zinc-50 rounded-[2rem] border border-zinc-100 group"
              >
                <div className="flex items-center gap-5">
                  <div className="w-14 h-14 rounded-2xl overflow-hidden shadow-sm group-hover:scale-110 transition-transform duration-500">
                    <img src={event.imageUrl} className="w-full h-full object-cover" alt="" />
                  </div>
                  <div>
                    <p className="font-bold text-zinc-900 text-lg tracking-tight">{event.title}</p>
                    <p className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest">{event.organizer} • {CURRENCY.symbol}{event.price.toLocaleString()}</p>
                  </div>
                </div>
                <div className="flex gap-2">
                  <button onClick={() => handleApproveEvent(event.id)} className="p-3 bg-white text-emerald-600 hover:bg-emerald-600 hover:text-white rounded-xl transition-all shadow-sm" title="Approve">
                    <CheckCircle size={20} />
                  </button>
                  <button onClick={() => handleRejectEvent(event.id)} className="p-3 bg-white text-rose-600 hover:bg-rose-600 hover:text-white rounded-xl transition-all shadow-sm" title="Reject">
                    <XCircle size={20} />
                  </button>
                </div>
              </motion.div>
            ))}
            {stats.pendingEvents === 0 && (
              <div className="text-center py-12">
                <div className="bg-zinc-50 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4">
                  <Zap className="text-zinc-200" size={24} />
                </div>
                <p className="text-zinc-400 font-bold text-sm uppercase tracking-widest">All caught up!</p>
              </div>
            )}
          </div>
        </motion.div>

        <motion.div 
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          className="bg-white p-10 rounded-[3rem] border border-zinc-100 shadow-[0_32px_64px_-16px_rgba(0,0,0,0.05)]"
        >
          <div className="flex items-center justify-between mb-8">
            <h3 className="text-2xl font-bold text-zinc-900 tracking-tight">Seller Requests</h3>
            <span className="bg-brand-50 text-brand-600 px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-widest border border-brand-100">
              {stats.pendingSellers} Pending
            </span>
          </div>
          <div className="space-y-4">
            {sellers.filter(s => s.seller_status === 'pending').slice(0, 5).map(seller => (
              <motion.div 
                key={seller.id} 
                whileHover={{ x: 4 }}
                className="flex items-center justify-between p-5 bg-zinc-50 rounded-[2rem] border border-zinc-100 group"
              >
                <div className="flex items-center gap-5">
                  <div className="w-14 h-14 rounded-2xl bg-brand-500 text-white flex items-center justify-center font-bold text-xl shadow-lg shadow-brand-500/20 group-hover:scale-110 transition-transform duration-500">
                    {seller.full_name.charAt(0)}
                  </div>
                  <div>
                    <p className="font-bold text-zinc-900 text-lg tracking-tight">{seller.full_name}</p>
                    <p className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest">{seller.email}</p>
                  </div>
                </div>
                <div className="flex gap-2">
                  <button onClick={() => handleApproveSeller(seller.id)} className="p-3 bg-white text-emerald-600 hover:bg-emerald-600 hover:text-white rounded-xl transition-all shadow-sm" title="Approve">
                    <CheckCircle size={20} />
                  </button>
                  <button onClick={() => handleRejectSeller(seller.id)} className="p-3 bg-white text-rose-600 hover:bg-rose-600 hover:text-white rounded-xl transition-all shadow-sm" title="Reject">
                    <XCircle size={20} />
                  </button>
                </div>
              </motion.div>
            ))}
            {stats.pendingSellers === 0 && (
              <div className="text-center py-12">
                <div className="bg-zinc-50 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4">
                  <Users className="text-zinc-200" size={24} />
                </div>
                <p className="text-zinc-400 font-bold text-sm uppercase tracking-widest">No pending sellers</p>
              </div>
            )}
          </div>
        </motion.div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-12 mb-16">
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-white p-10 rounded-[3rem] border border-zinc-100 shadow-[0_32px_64px_-16px_rgba(0,0,0,0.05)]"
        >
          <div className="flex items-center justify-between mb-8">
            <h3 className="text-2xl font-bold text-zinc-900 tracking-tight">Withdrawals</h3>
            <span className="bg-emerald-50 text-emerald-600 px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-widest border border-emerald-100">
              {stats.pendingWithdrawals} Pending
            </span>
          </div>
          <div className="space-y-4">
            {withdrawals.map(w => (
              <div key={w.id} className="p-5 bg-zinc-50 rounded-[2rem] border border-zinc-100 flex items-center justify-between">
                <div>
                  <p className="font-bold text-zinc-900">{w.profiles?.full_name}</p>
                  <p className="text-xl font-bold text-brand-600 tracking-tighter">{CURRENCY.symbol}{w.amount.toLocaleString()}</p>
                </div>
                <button 
                  onClick={() => handleApproveWithdrawal(w.id)}
                  className="p-3 bg-white text-emerald-600 hover:bg-emerald-600 hover:text-white rounded-xl transition-all shadow-sm"
                >
                  <CheckCircle size={20} />
                </button>
              </div>
            ))}
            {stats.pendingWithdrawals === 0 && (
              <div className="text-center py-12">
                <p className="text-zinc-400 font-bold text-sm uppercase tracking-widest">No pending withdrawals</p>
              </div>
            )}
          </div>
        </motion.div>

        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="lg:col-span-2 bg-white p-10 rounded-[3rem] border border-zinc-100 shadow-[0_32px_64px_-16px_rgba(0,0,0,0.05)]"
        >
          <div className="flex items-center justify-between mb-10">
            <h3 className="text-2xl font-bold text-zinc-900 tracking-tight">Event Management</h3>
          <div className="flex items-center space-x-2 text-zinc-400 text-[10px] font-bold uppercase tracking-widest">
            <Sparkles size={14} />
            <span>Global Listings</span>
          </div>
        </div>
        
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest border-b border-zinc-50">
                <th className="pb-6 pl-2">Event</th>
                <th className="pb-6">Organizer</th>
                <th className="pb-6">Status</th>
                <th className="pb-6">Total Sales</th>
                <th className="pb-6 text-right pr-2">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-50">
              {events.map(event => (
                <tr key={event.id} className="group hover:bg-zinc-50/50 transition-all duration-300">
                  <td className="py-6 pl-2">
                    <div className="flex items-center gap-4">
                      <div className="w-14 h-14 rounded-2xl overflow-hidden shadow-sm group-hover:scale-110 transition-transform duration-500">
                        <img src={event.imageUrl} className="w-full h-full object-cover" alt="" />
                      </div>
                      <div>
                        <p className="font-bold text-zinc-900 text-lg tracking-tight leading-tight">{event.title}</p>
                        <p className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest">{new Date(event.date).toLocaleDateString()}</p>
                      </div>
                    </div>
                  </td>
                  <td className="py-6 text-zinc-500 font-medium text-sm">{event.organizer}</td>
                  <td className="py-6">
                    <span className={`inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-[10px] font-bold uppercase tracking-widest border ${
                      event.status === 'approved' ? 'bg-emerald-50 text-emerald-600 border-emerald-100' :
                      event.status === 'pending' ? 'bg-amber-50 text-amber-600 border-amber-100' :
                      'bg-rose-50 text-rose-600 border-rose-100'
                    }`}>
                      {event.status}
                    </span>
                  </td>
                  <td className="py-6 font-bold text-zinc-900 text-lg tracking-tighter">{CURRENCY.symbol}{(event.ticketsSold * event.price).toLocaleString()}</td>
                  <td className="py-6 text-right pr-2">
                    <button 
                      onClick={() => handleDeleteEvent(event.id)}
                      className="p-3 text-zinc-300 hover:text-rose-600 hover:bg-rose-50 rounded-xl transition-all opacity-0 group-hover:opacity-100"
                      title="Delete Event"
                    >
                      <Trash2 size={20} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </motion.div>
    </div>
  </div>
);
};

export default AdminDashboard;
