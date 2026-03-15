
import React from 'react';
import { MapPin, Calendar, Clock, ArrowRight, Heart, Share2, Sparkles } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { Event } from '../types';
import { CURRENCY } from '../constants';

interface EventCardProps {
  event: Event;
  onClick: (event: Event) => void;
  isFavorite?: boolean;
  onToggleFavorite?: (e: React.MouseEvent, eventId: string) => void;
}

const EventCard: React.FC<EventCardProps> = ({ event, onClick, isFavorite, onToggleFavorite }) => {
  const handleShare = (e: React.MouseEvent) => {
    e.stopPropagation();
    navigator.clipboard.writeText(`${window.location.origin}/#event-${event.id}`);
    alert('Event link copied to clipboard!');
  };

  return (
    <motion.div 
      initial={{ opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      whileHover={{ y: -12 }}
      transition={{ type: 'spring', stiffness: 300, damping: 25 }}
      className="group bg-white rounded-[2.5rem] overflow-hidden border border-zinc-100 transition-all duration-500 hover:shadow-[0_40px_80px_-20px_rgba(0,0,0,0.12)] cursor-pointer relative"
      onClick={() => onClick(event)}
    >
      <div className="relative aspect-[4/5] overflow-hidden">
        <img 
          src={event.imageUrl} 
          alt={event.title}
          className="w-full h-full object-cover transition-transform duration-[1.5s] ease-out group-hover:scale-110"
        />
        
        {/* Dynamic Gradient Overlay */}
        <div className="absolute inset-0 bg-gradient-to-t from-zinc-900/95 via-zinc-900/40 to-transparent opacity-70 group-hover:opacity-90 transition-opacity duration-700" />
        <div className="absolute inset-0 bg-gradient-to-b from-zinc-900/40 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-700" />
        
        {/* Category Badge */}
        <div className="absolute top-6 left-6">
          <motion.div 
            whileHover={{ scale: 1.05 }}
            className="bg-white/10 backdrop-blur-xl border border-white/20 px-4 py-2 rounded-2xl text-[10px] font-bold uppercase tracking-[0.2em] text-white flex items-center gap-2 shadow-lg"
          >
            <Sparkles size={12} className="text-brand-400" />
            {event.category}
          </motion.div>
        </div>
        
        {/* Interactive Actions */}
        <div className="absolute top-6 right-6 flex flex-col gap-3 translate-x-16 group-hover:translate-x-0 transition-transform duration-500 ease-out">
          <motion.button 
            whileHover={{ scale: 1.1 }}
            whileTap={{ scale: 0.9 }}
            onClick={handleShare}
            className="bg-white/10 backdrop-blur-xl border border-white/20 p-3 rounded-2xl text-white hover:bg-white hover:text-zinc-900 transition-all shadow-xl"
          >
            <Share2 size={18} />
          </motion.button>
          <motion.button 
            whileHover={{ scale: 1.1 }}
            whileTap={{ scale: 0.9 }}
            onClick={(e) => onToggleFavorite?.(e, event.id)}
            className={`backdrop-blur-xl border p-3 rounded-2xl transition-all shadow-xl ${
              isFavorite 
                ? 'bg-rose-500 border-rose-400 text-white' 
                : 'bg-white/10 border-white/20 text-white hover:bg-white hover:text-zinc-900'
            }`}
          >
            <Heart size={18} fill={isFavorite ? 'currentColor' : 'none'} />
          </motion.button>
        </div>

        {/* Content Overlay */}
        <div className="absolute bottom-6 left-6 right-6 transform translate-y-2 group-hover:translate-y-0 transition-transform duration-500">
          <div className="flex items-center space-x-3 text-white/90 text-[10px] font-bold uppercase tracking-widest mb-3">
            <div className="flex items-center gap-1.5">
              <Calendar size={14} className="text-brand-400" />
              <span>{new Date(event.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}</span>
            </div>
            <span className="opacity-30">|</span>
            <div className="flex items-center gap-1.5">
              <Clock size={14} className="text-brand-400" />
              <span>{event.time}</span>
            </div>
          </div>
          
          <h3 className="text-2xl md:text-3xl font-bold text-white mb-4 leading-tight group-hover:text-brand-300 transition-colors tracking-tight">
            {event.title}
          </h3>

          <div className="flex items-center justify-between">
            <div className="flex items-center text-white/70 text-xs font-medium">
              <MapPin size={14} className="mr-1.5 flex-shrink-0 text-brand-400" />
              <span className="truncate max-w-[140px]">{event.location}</span>
            </div>
            <div className="bg-brand-500 text-white px-5 py-2 rounded-2xl text-sm font-bold shadow-2xl shadow-brand-500/30 border border-brand-400/20">
              {event.price === 0 ? 'Free' : `${CURRENCY.symbol}${event.price.toLocaleString()}`}
            </div>
          </div>
        </div>
      </div>
      
      {/* Footer / Social Proof */}
      <div className="p-6 bg-zinc-50/50 flex items-center justify-between border-t border-zinc-100">
        <div className="flex -space-x-3">
          {[1,2,3].map(i => (
            <motion.div 
              key={i} 
              whileHover={{ y: -4, zIndex: 10 }}
              className="w-10 h-10 rounded-full border-2 border-white bg-zinc-200 overflow-hidden shadow-sm"
            >
              <img src={`https://i.pravatar.cc/100?u=${event.id}${i}`} alt="Attendee" referrerPolicy="no-referrer" className="w-full h-full object-cover" />
            </motion.div>
          ))}
          <div className="w-10 h-10 rounded-full border-2 border-white bg-zinc-900 flex items-center justify-center text-[10px] font-bold text-white shadow-sm">
            +12
          </div>
        </div>
        <div className="flex flex-col items-end">
          <div className="text-[10px] font-bold uppercase tracking-widest text-zinc-400 mb-1">
            {event.capacity - event.ticketsSold} Spots Left
          </div>
          <div className="w-24 h-1 bg-zinc-200 rounded-full overflow-hidden">
            <motion.div 
              initial={{ width: 0 }}
              whileInView={{ width: `${((event.capacity - event.ticketsSold) / event.capacity) * 100}%` }}
              transition={{ duration: 1.5, ease: 'easeOut' }}
              className="h-full bg-brand-500"
            />
          </div>
        </div>
      </div>
    </motion.div>
  );
};

export default EventCard;
