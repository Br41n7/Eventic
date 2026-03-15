import React, { useState, useEffect } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { Ticket, Calendar, MapPin, Download, ExternalLink, Loader2, Heart, History, Sparkles, ShieldCheck, ArrowRight, Store, AlertCircle, CheckCircle2 } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { getUserTickets, getApprovedEvents, applyForSellerStatus } from '../services/supabase';
import { UserProfile, Event } from '../types';
import { CURRENCY } from '../constants';

interface UserDashboardProps {
  user: UserProfile;
  onEventClick?: (event: Event) => void;
  onRefreshUser?: () => void;
}

const UserDashboard: React.FC<UserDashboardProps> = ({ user, onEventClick, onRefreshUser }) => {
  const [tickets, setTickets] = useState<any[]>([]);
  const [favoriteEvents, setFavoriteEvents] = useState<Event[]>([]);
  const [loading, setLoading] = useState(true);
  const [applying, setApplying] = useState(false);
  const [activeTab, setActiveTab] = useState<'tickets' | 'favorites' | 'history' | 'seller'>('tickets');
  const [selectedTicket, setSelectedTicket] = useState<any | null>(null);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [ticketData, allEvents] = await Promise.all([
          getUserTickets(user.id),
          getApprovedEvents()
        ]);
        setTickets(ticketData || []);
        
        if (user.favorites && user.favorites.length > 0) {
          const favs = allEvents.filter(e => user.favorites?.includes(e.id));
          setFavoriteEvents(favs);
        }
      } catch (error) {
        console.error('Error fetching user data:', error);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [user.id, user.favorites]);

  const handleApplySeller = async () => {
    setApplying(true);
    try {
      await applyForSellerStatus(user.id);
      onRefreshUser?.();
    } catch (error) {
      console.error('Error applying for seller status:', error);
    } finally {
      setApplying(false);
    }
  };

  if (loading) return (
    <div className="flex flex-col items-center justify-center py-32 space-y-4">
      <Loader2 className="animate-spin text-brand-500" size={48} />
      <p className="text-zinc-400 font-bold text-xs uppercase tracking-widest animate-pulse">Curating your dashboard...</p>
    </div>
  );

  return (
    <div className="max-w-7xl mx-auto px-6 py-12">
      <div className="mb-16">
        <div className="flex items-center space-x-3 mb-4">
          <div className="bg-brand-500 text-white p-2 rounded-xl shadow-lg shadow-brand-500/20">
            <Sparkles size={20} />
          </div>
          <h2 className="text-4xl md:text-5xl font-serif font-bold text-zinc-900 tracking-tight">Your Experiences</h2>
        </div>
        <p className="text-zinc-400 font-medium mb-10">Manage your bookings, favorites, and history in one place.</p>
        
        <div className="flex flex-wrap gap-2 bg-zinc-100/50 p-1.5 rounded-[2rem] w-fit border border-zinc-100">
          {[
            { id: 'tickets', label: 'My Tickets', icon: Ticket },
            { id: 'favorites', label: 'Favorites', icon: Heart },
            { id: 'history', label: 'History', icon: History },
            { id: 'seller', label: 'Seller Hub', icon: Store }
          ].map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              className={`relative flex items-center gap-2 px-8 py-3.5 rounded-full font-bold text-sm transition-all duration-500 group ${
                activeTab === tab.id 
                  ? 'text-white' 
                  : 'text-zinc-500 hover:text-zinc-900 hover:bg-white/50'
              }`}
            >
              {activeTab === tab.id && (
                <motion.div
                  layoutId="dashboard-tab"
                  className="absolute inset-0 bg-zinc-900 rounded-full shadow-lg shadow-zinc-900/20"
                  transition={{ type: 'spring', bounce: 0.2, duration: 0.6 }}
                />
              )}
              <tab.icon size={18} className="relative z-10" />
              <span className="relative z-10 tracking-tight">{tab.label}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-16">
        <div className="lg:col-span-7 space-y-8">
          <AnimatePresence mode="wait">
            <motion.div
              key={activeTab}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.3 }}
              className="space-y-6"
            >
              {activeTab === 'tickets' && (
                <>
                  {tickets.filter(t => t.status === 'valid').map(ticket => (
                    <motion.div 
                      key={ticket.id}
                      whileHover={{ y: -4 }}
                      onClick={() => setSelectedTicket(ticket)}
                      className={`bg-white p-6 rounded-[2.5rem] border transition-all cursor-pointer flex flex-col md:flex-row gap-8 group ${
                        selectedTicket?.id === ticket.id 
                          ? 'border-brand-500 shadow-[0_32px_64px_-16px_rgba(70,102,237,0.15)] ring-8 ring-brand-50' 
                          : 'border-zinc-100 hover:shadow-xl'
                      }`}
                    >
                      <div className="w-full md:w-48 h-36 rounded-[2rem] overflow-hidden shadow-md">
                        <img src={ticket.events.imageUrl} className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110" alt="" />
                      </div>
                      <div className="flex-1 py-2">
                        <div className="flex justify-between items-start mb-4">
                          <div>
                            <span className="inline-block px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-widest bg-emerald-50 text-emerald-600 border border-emerald-100 mb-2">
                              Active Ticket
                            </span>
                            <h3 className="text-2xl font-bold text-zinc-900 group-hover:text-brand-600 transition-colors">{ticket.events.title}</h3>
                          </div>
                          <div className={`p-3 rounded-2xl transition-all ${selectedTicket?.id === ticket.id ? 'bg-brand-500 text-white' : 'bg-zinc-50 text-zinc-400 group-hover:bg-zinc-100'}`}>
                            <ArrowRight size={20} />
                          </div>
                        </div>
                        <div className="grid grid-cols-2 gap-4 text-xs font-bold text-zinc-400 uppercase tracking-widest">
                          <div className="flex items-center gap-2">
                            <Calendar size={14} className="text-brand-400" />
                            <span>{new Date(ticket.events.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}</span>
                          </div>
                          <div className="flex items-center gap-2">
                            <MapPin size={14} className="text-brand-400" />
                            <span className="truncate">{ticket.events.location}</span>
                          </div>
                        </div>
                      </div>
                    </motion.div>
                  ))}
                  {tickets.filter(t => t.status === 'valid').length === 0 && (
                    <div className="text-center py-32 bg-zinc-50 rounded-[3rem] border border-dashed border-zinc-200">
                      <div className="bg-white w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-6 shadow-sm">
                        <Ticket className="text-zinc-200" size={32} />
                      </div>
                      <p className="text-xl text-zinc-400 font-bold tracking-tight">No active tickets yet.</p>
                      <p className="text-sm text-zinc-300 mt-2">Your next adventure is just a booking away.</p>
                    </div>
                  )}
                </>
              )}

              {activeTab === 'favorites' && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                  {favoriteEvents.map(event => (
                    <motion.div 
                      key={event.id}
                      whileHover={{ y: -8 }}
                      onClick={() => onEventClick?.(event)}
                      className="bg-white p-5 rounded-[2.5rem] border border-zinc-100 hover:shadow-2xl transition-all cursor-pointer group"
                    >
                      <div className="relative h-48 rounded-[2rem] overflow-hidden mb-6 shadow-md">
                        <img src={event.imageUrl} className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110" alt="" />
                        <div className="absolute top-4 right-4">
                          <div className="bg-white/20 backdrop-blur-md border border-white/30 p-2 rounded-xl text-white">
                            <Heart size={16} fill="currentColor" className="text-rose-500" />
                          </div>
                        </div>
                      </div>
                      <h4 className="text-xl font-bold text-zinc-900 group-hover:text-brand-600 transition-colors mb-2">{event.title}</h4>
                      <div className="flex items-center text-xs font-bold text-zinc-400 uppercase tracking-widest">
                        <Calendar size={14} className="mr-2 text-brand-400" />
                        <span>{new Date(event.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}</span>
                      </div>
                    </motion.div>
                  ))}
                  {favoriteEvents.length === 0 && (
                    <div className="col-span-full text-center py-32 bg-zinc-50 rounded-[3rem] border border-dashed border-zinc-200">
                      <div className="bg-white w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-6 shadow-sm">
                        <Heart className="text-zinc-200" size={32} />
                      </div>
                      <p className="text-xl text-zinc-400 font-bold tracking-tight">No favorites yet.</p>
                      <p className="text-sm text-zinc-300 mt-2">Save events you love to see them here.</p>
                    </div>
                  )}
                </div>
              )}

              {activeTab === 'history' && (
                <div className="space-y-4">
                  {tickets.map(ticket => (
                    <motion.div 
                      key={ticket.id} 
                      whileHover={{ x: 4 }}
                      className="bg-white p-6 rounded-[2rem] border border-zinc-50 flex items-center justify-between shadow-sm hover:shadow-md transition-all"
                    >
                      <div className="flex items-center gap-6">
                        <div className={`w-14 h-14 rounded-2xl flex items-center justify-center transition-colors ${ticket.status === 'used' ? 'bg-zinc-100 text-zinc-400' : 'bg-brand-50 text-brand-500'}`}>
                          <History size={24} />
                        </div>
                        <div>
                          <p className="text-lg font-bold text-zinc-900">{ticket.events.title}</p>
                          <p className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest">Purchased {new Date(ticket.created_at || '').toLocaleDateString()}</p>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="text-xl font-bold text-zinc-900 tracking-tighter">{CURRENCY.symbol}{ticket.events.price.toLocaleString()}</p>
                        <span className={`text-[10px] font-bold uppercase tracking-widest px-2 py-0.5 rounded-full border ${
                          ticket.status === 'used' 
                            ? 'bg-zinc-50 text-zinc-400 border-zinc-100' 
                            : 'bg-emerald-50 text-emerald-600 border-emerald-100'
                        }`}>
                          {ticket.status}
                        </span>
                      </div>
                    </motion.div>
                  ))}
                  {tickets.length === 0 && (
                    <div className="text-center py-32 bg-zinc-50 rounded-[3rem] border border-dashed border-zinc-200">
                      <div className="bg-white w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-6 shadow-sm">
                        <History className="text-zinc-200" size={32} />
                      </div>
                      <p className="text-xl text-zinc-400 font-bold tracking-tight">No purchase history.</p>
                    </div>
                  )}
                </div>
              )}

              {activeTab === 'seller' && (
                <div className="bg-white p-10 rounded-[3rem] border border-zinc-100 shadow-xl space-y-8">
                  <div className="flex items-center space-x-4">
                    <div className="bg-brand-50 text-brand-600 p-4 rounded-2xl">
                      <Store size={32} />
                    </div>
                    <div>
                      <h3 className="text-2xl font-bold text-zinc-900">Seller Hub</h3>
                      <p className="text-zinc-400 text-sm font-medium">Host events and earn from your experiences.</p>
                    </div>
                  </div>

                  {user.seller_status === 'approved' ? (
                    <div className="bg-emerald-50 p-8 rounded-[2rem] border border-emerald-100 space-y-4">
                      <div className="flex items-center space-x-3 text-emerald-600">
                        <CheckCircle2 size={24} />
                        <span className="font-bold uppercase tracking-widest text-xs">Approved Seller</span>
                      </div>
                      <p className="text-emerald-900 font-medium">Congratulations! You are an approved seller. You can now switch to the Seller Dashboard to manage your events.</p>
                      <button 
                        onClick={() => window.location.reload()} // Simple way to trigger role change detection
                        className="bg-emerald-600 text-white px-8 py-3 rounded-xl font-bold text-sm hover:bg-emerald-700 transition-all shadow-lg shadow-emerald-600/20"
                      >
                        Go to Seller Dashboard
                      </button>
                    </div>
                  ) : user.seller_status === 'pending' || user.seller_status === 'rejected' ? (
                    <div className="space-y-12">
                      {/* Progress Indicator */}
                      <div className="relative">
                        <div className="absolute top-1/2 left-0 w-full h-0.5 bg-zinc-100 -translate-y-1/2" />
                        <div className="relative flex justify-between">
                          {[
                            { step: 1, label: 'Application', status: 'completed' },
                            { step: 2, label: 'Review', status: user.seller_status === 'pending' ? 'current' : 'completed' },
                            { step: 3, label: 'Decision', status: user.seller_status === 'rejected' ? 'rejected' : 'upcoming' }
                          ].map((s, i) => (
                            <div key={i} className="flex flex-col items-center gap-3 relative z-10">
                              <div className={`w-10 h-10 rounded-full flex items-center justify-center border-4 transition-all duration-500 ${
                                s.status === 'completed' ? 'bg-emerald-500 border-emerald-100 text-white' :
                                s.status === 'current' ? 'bg-white border-brand-500 text-brand-500 animate-pulse' :
                                s.status === 'rejected' ? 'bg-rose-500 border-rose-100 text-white' :
                                'bg-white border-zinc-100 text-zinc-300'
                              }`}>
                                {s.status === 'completed' ? <CheckCircle2 size={18} /> : 
                                 s.status === 'rejected' ? <AlertCircle size={18} /> :
                                 <span className="text-xs font-bold">{s.step}</span>}
                              </div>
                              <span className={`text-[10px] font-bold uppercase tracking-widest ${
                                s.status === 'current' ? 'text-brand-500' : 
                                s.status === 'rejected' ? 'text-rose-500' :
                                s.status === 'completed' ? 'text-emerald-500' : 'text-zinc-300'
                              }`}>{s.label}</span>
                            </div>
                          ))}
                        </div>
                      </div>

                      {user.seller_status === 'pending' ? (
                        <div className="bg-amber-50 p-8 rounded-[2rem] border border-amber-100 space-y-4">
                          <div className="flex items-center space-x-3 text-amber-600">
                            <AlertCircle size={24} />
                            <span className="font-bold uppercase tracking-widest text-xs">Application Under Review</span>
                          </div>
                          <p className="text-amber-900 font-medium">Your application is currently being reviewed. We are verifying your details to ensure a safe community for everyone.</p>
                          <div className="flex items-center space-x-2 text-amber-500 text-[10px] font-bold uppercase tracking-widest">
                            <Loader2 size={14} className="animate-spin" />
                            <span>Estimated time: 24-48 hours</span>
                          </div>
                        </div>
                      ) : (
                        <div className="bg-rose-50 p-8 rounded-[2rem] border border-rose-100 space-y-4">
                          <div className="flex items-center space-x-3 text-rose-600">
                            <AlertCircle size={24} />
                            <span className="font-bold uppercase tracking-widest text-xs">Application Rejected</span>
                          </div>
                          <p className="text-rose-900 font-medium">Unfortunately, your application was not approved. This could be due to incomplete information or not meeting our current seller criteria.</p>
                          <button 
                            onClick={handleApplySeller}
                            disabled={applying}
                            className="bg-rose-600 text-white px-8 py-3 rounded-xl font-bold text-sm hover:bg-rose-700 transition-all shadow-lg shadow-rose-600/20 disabled:opacity-50 flex items-center gap-2"
                          >
                            {applying ? <Loader2 className="animate-spin" size={18} /> : <Store size={18} />}
                            <span>Re-apply with updated info</span>
                          </button>
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="space-y-6">
                      <p className="text-zinc-600 leading-relaxed">
                        Ready to take the next step? Apply to become a seller and start hosting your own premium events. 
                        Our team will review your profile and get back to you within 24-48 hours.
                      </p>
                      <ul className="space-y-3">
                        {[
                          'Host exclusive events for our community',
                          'Manage ticket sales and attendees with ease',
                          'Get paid directly to your wallet',
                          'Access advanced analytics and insights'
                        ].map((item, i) => (
                          <li key={i} className="flex items-center space-x-3 text-zinc-500 text-sm">
                            <CheckCircle2 size={16} className="text-brand-500" />
                            <span>{item}</span>
                          </li>
                        ))}
                      </ul>
                      <button 
                        onClick={handleApplySeller}
                        disabled={applying}
                        className="w-full bg-zinc-900 text-white h-16 rounded-2xl font-bold flex items-center justify-center gap-3 hover:bg-brand-600 transition-all shadow-xl shadow-brand-900/10 active:scale-95 disabled:opacity-50"
                      >
                        {applying ? <Loader2 className="animate-spin" size={20} /> : <Store size={20} />}
                        <span>Apply to become a Seller</span>
                      </button>
                    </div>
                  )}
                </div>
              )}
            </motion.div>
          </AnimatePresence>
        </div>

        <div className="lg:col-span-5">
          <div className="lg:sticky lg:top-32">
            <AnimatePresence mode="wait">
              {selectedTicket ? (
                <motion.div 
                  key={selectedTicket.id}
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  className="bg-white p-10 rounded-[3rem] border border-zinc-100 shadow-[0_40px_80px_-20px_rgba(0,0,0,0.1)] text-center space-y-8"
                >
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center space-x-2 text-brand-600 text-[10px] font-bold uppercase tracking-widest">
                      <ShieldCheck size={14} />
                      <span>Authentic Ticket</span>
                    </div>
                    <div className="text-zinc-300 text-[10px] font-bold uppercase tracking-widest">
                      ID: {selectedTicket.id.slice(0, 8)}
                    </div>
                  </div>

                  <div className="bg-zinc-50 p-8 rounded-[2.5rem] border border-zinc-100 flex justify-center shadow-inner">
                    <QRCodeSVG value={selectedTicket.qr_code} size={220} level="H" includeMargin={true} />
                  </div>

                  <div className="text-left space-y-6">
                    <div className="grid grid-cols-2 gap-8">
                      <div>
                        <p className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest mb-1">Attendee</p>
                        <p className="text-lg font-bold text-zinc-900 tracking-tight">{user.full_name}</p>
                      </div>
                      <div>
                        <p className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest mb-1">Price</p>
                        <p className="text-lg font-bold text-zinc-900 tracking-tight">{CURRENCY.symbol}{selectedTicket.events.price.toLocaleString()}</p>
                      </div>
                    </div>
                    <div className="pt-6 border-t border-zinc-50">
                      <p className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest mb-1">Event</p>
                      <p className="text-xl font-bold text-zinc-900 tracking-tight leading-tight">{selectedTicket.events.title}</p>
                    </div>
                    <div className="grid grid-cols-2 gap-8 pt-6 border-t border-zinc-50">
                      <div>
                        <p className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest mb-1">Date</p>
                        <p className="text-sm font-bold text-zinc-900">{new Date(selectedTicket.events.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}</p>
                      </div>
                      <div className="text-right">
                        <p className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest mb-1">Time</p>
                        <p className="text-sm font-bold text-zinc-900">{selectedTicket.events.time}</p>
                      </div>
                    </div>
                  </div>

                  <button className="w-full bg-zinc-900 text-white h-16 rounded-2xl font-bold flex items-center justify-center gap-3 hover:bg-brand-600 transition-all shadow-xl shadow-brand-900/10 active:scale-95">
                    <Download size={20} />
                    <span>Download Ticket</span>
                  </button>
                  
                  <p className="text-[10px] font-bold text-zinc-300 uppercase tracking-widest">
                    Scan this QR code at the entrance
                  </p>
                </motion.div>
              ) : (
                <motion.div 
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="bg-zinc-50/50 p-12 rounded-[3rem] border border-dashed border-zinc-200 text-center flex flex-col items-center justify-center min-h-[400px]"
                >
                  <div className="bg-white w-16 h-16 rounded-full flex items-center justify-center mb-6 shadow-sm">
                    <Ticket className="text-zinc-200" size={24} />
                  </div>
                  <p className="text-zinc-400 font-bold text-sm uppercase tracking-widest">Select a ticket to view details</p>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>
    </div>
  );
};

export default UserDashboard;
