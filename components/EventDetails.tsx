
import React from 'react';
import { Calendar, MapPin, Clock, Share2, Heart, Ticket, Users, ArrowLeft, ShieldCheck, Zap } from 'lucide-react';
import { motion } from 'motion/react';
import { Event } from '../types';
import { CURRENCY } from '../constants';

interface EventDetailsProps {
  event: Event;
  onBack: () => void;
  onBook: (event: Event) => void;
  isFavorite?: boolean;
  onToggleFavorite?: (eventId: string) => void;
}

const EventDetails: React.FC<EventDetailsProps> = ({ event, onBack, onBook, isFavorite, onToggleFavorite }) => {
  const handleShare = () => {
    navigator.clipboard.writeText(`${window.location.origin}/#event-${event.id}`);
    alert('Link copied to clipboard!');
  };

  return (
    <div className="max-w-7xl mx-auto px-6 py-12">
      <motion.button 
        initial={{ opacity: 0, x: -20 }}
        animate={{ opacity: 1, x: 0 }}
        onClick={onBack}
        className="flex items-center space-x-2 text-zinc-400 hover:text-zinc-900 transition-all mb-12 group"
      >
        <div className="p-2 rounded-full group-hover:bg-zinc-100 transition-colors">
          <ArrowLeft size={20} />
        </div>
        <span className="font-bold text-sm uppercase tracking-widest">Back to events</span>
      </motion.button>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-16">
        {/* Left Column: Content */}
        <div className="lg:col-span-7 space-y-12">
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="relative aspect-[16/10] rounded-[3rem] overflow-hidden shadow-[0_40px_80px_-20px_rgba(0,0,0,0.15)] group"
          >
            <img src={event.imageUrl} alt={event.title} className="w-full h-full object-cover transition-transform duration-1000 group-hover:scale-105" />
            <div className="absolute inset-0 bg-gradient-to-t from-zinc-900/40 to-transparent" />
            
            <div className="absolute top-8 right-8 flex space-x-4">
              <button 
                onClick={handleShare}
                className="bg-white/20 backdrop-blur-md border border-white/30 p-4 rounded-[1.5rem] hover:bg-white hover:text-zinc-900 text-white transition-all shadow-xl"
              >
                <Share2 size={22} />
              </button>
              <button 
                onClick={() => onToggleFavorite?.(event.id)}
                className={`backdrop-blur-md border p-4 rounded-[1.5rem] transition-all shadow-xl ${
                  isFavorite 
                    ? 'bg-rose-500 border-rose-400 text-white' 
                    : 'bg-white/20 border-white/30 text-white hover:bg-white hover:text-zinc-900'
                }`}
              >
                <Heart size={22} fill={isFavorite ? 'currentColor' : 'none'} />
              </button>
            </div>
          </motion.div>

          <div className="space-y-8">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 }}
            >
              <div className="flex items-center space-x-3 mb-6">
                <span className="px-4 py-1.5 rounded-full bg-brand-50 text-brand-600 text-[10px] font-bold uppercase tracking-[0.2em] border border-brand-100">
                  {event.category}
                </span>
                <div className="flex items-center space-x-1 text-emerald-600 text-[10px] font-bold uppercase tracking-[0.2em]">
                  <ShieldCheck size={14} />
                  <span>Verified Event</span>
                </div>
              </div>
              <h1 className="text-5xl md:text-7xl font-serif font-bold text-zinc-900 leading-[0.95] tracking-tighter mb-8">
                {event.title}
              </h1>
              <p className="text-xl md:text-2xl text-zinc-500 leading-relaxed font-light">
                {event.description}
              </p>
            </motion.div>

            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.2 }}
              className="flex flex-wrap gap-3"
            >
              {event.tags.map(tag => (
                <span key={tag} className="px-5 py-2 bg-zinc-100 rounded-2xl text-xs font-bold text-zinc-500 hover:bg-zinc-200 transition-colors cursor-default">
                  #{tag}
                </span>
              ))}
            </motion.div>
          </div>
        </div>

        {/* Right Column: Booking Sidebar */}
        <div className="lg:col-span-5">
          <motion.div 
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.3 }}
            className="lg:sticky lg:top-32 space-y-8"
          >
            <div className="bg-white rounded-[3rem] border border-zinc-100 shadow-[0_32px_64px_-16px_rgba(0,0,0,0.08)] p-10 space-y-10">
              <div className="grid grid-cols-1 gap-8">
                <div className="flex items-center space-x-5 group">
                  <div className="bg-brand-50 p-4 rounded-[1.5rem] text-brand-600 group-hover:bg-brand-500 group-hover:text-white transition-all duration-500">
                    <Calendar size={24} />
                  </div>
                  <div>
                    <p className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest mb-1">Date</p>
                    <p className="text-lg font-bold text-zinc-900">
                      {new Date(event.date).toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}
                    </p>
                  </div>
                </div>

                <div className="flex items-center space-x-5 group">
                  <div className="bg-rose-50 p-4 rounded-[1.5rem] text-rose-600 group-hover:bg-rose-500 group-hover:text-white transition-all duration-500">
                    <Clock size={24} />
                  </div>
                  <div>
                    <p className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest mb-1">Time</p>
                    <p className="text-lg font-bold text-zinc-900">{event.time}</p>
                  </div>
                </div>

                <div className="flex items-center space-x-5 group">
                  <div className="bg-indigo-50 p-4 rounded-[1.5rem] text-indigo-600 group-hover:bg-indigo-500 group-hover:text-white transition-all duration-500">
                    <MapPin size={24} />
                  </div>
                  <div>
                    <p className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest mb-1">Location</p>
                    <p className="text-lg font-bold text-zinc-900">{event.location}</p>
                  </div>
                </div>
              </div>

              <div className="pt-10 border-t border-zinc-50">
                <div className="flex justify-between items-end mb-8">
                  <div>
                    <p className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest mb-2">Price Per Ticket</p>
                    <p className="text-5xl font-bold text-zinc-900 tracking-tighter">
                      {event.price === 0 ? 'Free' : `${CURRENCY.symbol}${event.price.toLocaleString()}`}
                    </p>
                  </div>
                  <div className="text-right">
                    <div className="flex items-center justify-end space-x-1 text-rose-500 text-[10px] font-bold uppercase tracking-widest mb-2">
                      <Zap size={12} fill="currentColor" />
                      <span>Selling Fast</span>
                    </div>
                    <p className="text-lg font-bold text-zinc-900">{event.capacity - event.ticketsSold} Left</p>
                  </div>
                </div>

                <button 
                  onClick={() => onBook(event)}
                  className="w-full bg-zinc-900 text-white h-20 rounded-[2rem] font-bold text-xl hover:bg-brand-600 transition-all shadow-2xl shadow-brand-900/20 flex items-center justify-center space-x-3 active:scale-95 group"
                >
                  <Ticket size={24} className="group-hover:rotate-12 transition-transform" />
                  <span>Secure Your Spot</span>
                </button>
                
                <div className="mt-6 flex items-center justify-center space-x-2 text-zinc-400">
                  <ShieldCheck size={14} />
                  <p className="text-[10px] font-medium uppercase tracking-widest">
                    100% Secure Checkout
                  </p>
                </div>
              </div>
            </div>
            
            <div className="p-8 bg-zinc-50 rounded-[2.5rem] border border-zinc-100 flex items-center justify-between">
              <div className="flex items-center space-x-4">
                <div className="flex -space-x-3">
                  {[1, 2, 3, 4].map(i => (
                    <div key={i} className="w-10 h-10 rounded-full border-2 border-white bg-zinc-200 overflow-hidden">
                      <img src={`https://i.pravatar.cc/100?u=${event.id}${i}`} alt="Attendee" referrerPolicy="no-referrer" />
                    </div>
                  ))}
                </div>
                <div>
                  <p className="text-sm font-bold text-zinc-900">
                    +{event.ticketsSold} Attending
                  </p>
                  <p className="text-[10px] text-zinc-400 font-medium uppercase tracking-widest">
                    Join the community
                  </p>
                </div>
              </div>
              <div className="bg-white p-3 rounded-2xl shadow-sm">
                <Users size={20} className="text-zinc-400" />
              </div>
            </div>
          </motion.div>
        </div>
      </div>
    </div>
  );
};

export default EventDetails;
