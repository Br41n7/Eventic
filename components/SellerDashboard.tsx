import React, { useState, useEffect } from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { Plus, DollarSign, Ticket, TrendingUp, Clock, CheckCircle, XCircle, QrCode, Sparkles, ArrowUpRight, ShieldCheck, Wallet as WalletIcon, Loader2 } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { supabase, getSellerEvents, getWallet, requestWithdrawal } from '../services/supabase';
import { Event, Wallet, UserProfile } from '../types';
import { CURRENCY } from '../constants';
import TicketScanner from './TicketScanner';

interface SellerDashboardProps {
  user: UserProfile;
  onCreateEvent: () => void;
}

const SellerDashboard: React.FC<SellerDashboardProps> = ({ user, onCreateEvent }) => {
  const [events, setEvents] = useState<Event[]>([]);
  const [wallet, setWallet] = useState<Wallet | null>(null);
  const [loading, setLoading] = useState(true);
  const [withdrawing, setWithdrawing] = useState(false);
  const [showScanner, setShowScanner] = useState(false);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [evs, wal] = await Promise.all([
          getSellerEvents(user.id),
          getWallet(user.id)
        ]);
        setEvents(evs);
        setWallet(wal);
      } catch (error) {
        console.error('Error fetching seller data:', error);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [user.id]);

  const stats = {
    totalSales: events.reduce((acc, e) => acc + (e.ticketsSold * e.price), 0),
    totalTickets: events.reduce((acc, e) => acc + e.ticketsSold, 0),
    activeEvents: events.filter(e => e.status === 'approved').length,
    pendingEvents: events.filter(e => e.status === 'pending').length
  };

  const handleWithdraw = async () => {
    if (!wallet || wallet.balance <= 0) return;
    setWithdrawing(true);
    try {
      await requestWithdrawal(user.id, wallet.balance);
      alert('Withdrawal request submitted!');
    } catch (error) {
      console.error('Withdrawal error:', error);
    } finally {
      setWithdrawing(false);
    }
  };

  if (loading) return (
    <div className="flex flex-col items-center justify-center py-32 space-y-4">
      <TrendingUp className="animate-spin text-brand-500" size={48} />
      <p className="text-zinc-400 font-bold text-xs uppercase tracking-widest animate-pulse">Loading your seller hub...</p>
    </div>
  );

  return (
    <div className="max-w-7xl mx-auto px-6 py-12">
      <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center mb-16 gap-8">
        <div>
          <div className="flex items-center space-x-3 mb-4">
            <div className="bg-brand-500 text-white p-2 rounded-xl shadow-lg shadow-brand-500/20">
              <Sparkles size={20} />
            </div>
            <h2 className="text-4xl md:text-5xl font-serif font-bold text-zinc-900 tracking-tight">Seller Hub</h2>
          </div>
          <p className="text-zinc-400 font-medium">Manage your events, track performance, and grow your community.</p>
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
            <span className="text-sm uppercase tracking-widest">{showScanner ? 'Close Scanner' : 'Scan Tickets'}</span>
          </button>
          <button 
            onClick={onCreateEvent}
            className="flex-1 lg:flex-none flex items-center justify-center gap-3 bg-zinc-900 text-white px-8 py-4 rounded-2xl font-bold hover:bg-brand-600 transition-all shadow-xl shadow-zinc-900/10 group"
          >
            <Plus size={20} className="group-hover:rotate-90 transition-transform" />
            <span className="text-sm uppercase tracking-widest">Create Event</span>
          </button>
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
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-zinc-900 p-8 rounded-[2.5rem] text-white shadow-2xl shadow-zinc-900/20 relative overflow-hidden group"
        >
          <div className="absolute top-0 right-0 p-8 opacity-10 group-hover:scale-110 transition-transform duration-700">
            <WalletIcon size={120} />
          </div>
          <div className="relative z-10">
            <div className="bg-white/10 w-12 h-12 rounded-2xl flex items-center justify-center mb-6 backdrop-blur-md border border-white/10">
              <DollarSign size={24} className="text-brand-400" />
            </div>
            <p className="text-zinc-400 text-[10px] font-bold uppercase tracking-widest mb-1">Available Balance</p>
            <h4 className="text-4xl font-bold mb-8 tracking-tighter">{CURRENCY.symbol}{wallet?.balance.toLocaleString() || '0'}</h4>
            <button 
              onClick={handleWithdraw}
              disabled={withdrawing || !wallet || wallet.balance <= 0}
              className="w-full bg-brand-500 text-white h-14 rounded-2xl font-bold text-xs uppercase tracking-widest hover:bg-brand-400 transition-all disabled:opacity-50 flex items-center justify-center gap-2 group/btn"
            >
              {withdrawing ? (
                <Loader2 className="animate-spin" size={16} />
              ) : (
                <>
                  <span>Withdraw Funds</span>
                  <ArrowUpRight size={16} className="group-hover/btn:translate-x-0.5 group-hover/btn:-translate-y-0.5 transition-transform" />
                </>
              )}
            </button>
          </div>
        </motion.div>

        {[
          { label: 'Total Sales', value: `${CURRENCY.symbol}${stats.totalSales.toLocaleString()}`, icon: TrendingUp, color: 'text-brand-500', bg: 'bg-brand-50' },
          { label: 'Tickets Sold', value: stats.totalTickets, icon: Ticket, color: 'text-rose-500', bg: 'bg-rose-50' },
          { label: 'Active Events', value: stats.activeEvents, icon: CheckCircle, color: 'text-emerald-500', bg: 'bg-emerald-50' }
        ].map((stat, i) => (
          <motion.div 
            key={i} 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 * (i + 1) }}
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

      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.4 }}
        className="bg-white p-10 rounded-[3rem] border border-zinc-100 shadow-[0_32px_64px_-16px_rgba(0,0,0,0.05)]"
      >
        <div className="flex items-center justify-between mb-10">
          <h3 className="text-2xl font-bold text-zinc-900 tracking-tight">Your Events</h3>
          <div className="flex items-center space-x-2 text-zinc-400 text-[10px] font-bold uppercase tracking-widest">
            <ShieldCheck size={14} />
            <span>Verified Listings</span>
          </div>
        </div>
        
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest border-b border-zinc-50">
                <th className="pb-6 pl-2">Event Details</th>
                <th className="pb-6">Date</th>
                <th className="pb-6">Price</th>
                <th className="pb-6">Sales Performance</th>
                <th className="pb-6 text-right pr-2">Status</th>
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
                      <span className="font-bold text-zinc-900 text-lg tracking-tight">{event.title}</span>
                    </div>
                  </td>
                  <td className="py-6 text-zinc-500 font-medium text-sm">
                    {new Date(event.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                  </td>
                  <td className="py-6 font-bold text-zinc-900 text-lg tracking-tighter">{CURRENCY.symbol}{event.price.toLocaleString()}</td>
                  <td className="py-6">
                    <div className="space-y-2 max-w-[160px]">
                      <div className="flex justify-between text-[10px] font-bold uppercase tracking-widest">
                        <span className="text-zinc-900">{event.ticketsSold} Sold</span>
                        <span className="text-zinc-400">{Math.round((event.ticketsSold / event.capacity) * 100)}%</span>
                      </div>
                      <div className="h-1.5 w-full bg-zinc-100 rounded-full overflow-hidden">
                        <motion.div 
                          initial={{ width: 0 }}
                          animate={{ width: `${(event.ticketsSold / event.capacity) * 100}%` }}
                          transition={{ duration: 1, delay: 0.5 }}
                          className="h-full bg-brand-500 rounded-full"
                        />
                      </div>
                    </div>
                  </td>
                  <td className="py-6 text-right pr-2">
                    <span className={`inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-[10px] font-bold uppercase tracking-widest border ${
                      event.status === 'approved' ? 'bg-emerald-50 text-emerald-600 border-emerald-100' :
                      event.status === 'pending' ? 'bg-amber-50 text-amber-600 border-amber-100' :
                      'bg-rose-50 text-rose-600 border-rose-100'
                    }`}>
                      {event.status === 'approved' ? <CheckCircle size={12} /> :
                       event.status === 'pending' ? <Clock size={12} /> :
                       <XCircle size={12} />}
                      {event.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {events.length === 0 && (
            <div className="text-center py-20">
              <div className="bg-zinc-50 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4">
                <Ticket className="text-zinc-200" size={24} />
              </div>
              <p className="text-zinc-400 font-bold text-sm uppercase tracking-widest">No events created yet.</p>
              <button 
                onClick={onCreateEvent}
                className="mt-4 text-brand-600 font-bold text-sm hover:underline"
              >
                Create your first event
              </button>
            </div>
          )}
        </div>
      </motion.div>
    </div>
  );
};

export default SellerDashboard;
