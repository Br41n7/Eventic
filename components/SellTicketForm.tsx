
import React, { useState } from 'react';
import { Sparkles, Loader2, Image as ImageIcon, Calendar, MapPin, DollarSign, Users, Tag, X, ArrowRight, ShieldCheck, Zap } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { enhanceEventDetails } from '../services/geminiService';
import { createEvent, supabase } from '../services/supabase';
import { EventStatus } from '../types';

interface SellTicketFormProps {
  onEventCreated: (event: any) => void;
}

const SellTicketForm: React.FC<SellTicketFormProps> = ({ onEventCreated }) => {
  const [loading, setLoading] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [tagInput, setTagInput] = useState('');
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    date: '',
    time: '',
    location: '',
    price: '',
    capacity: '',
    category: 'Music',
    tags: [] as string[],
    imageUrl: ''
  });

  const handleAIHelp = async () => {
    if (!formData.title || !formData.description) {
      alert("Please provide at least a title and a brief description for AI to help.");
      return;
    }
    setLoading(true);
    const enhanced = await enhanceEventDetails(formData.title, formData.description);
    if (enhanced) {
      setFormData(prev => ({
        ...prev,
        title: enhanced.title,
        description: enhanced.description,
        price: enhanced.suggestedPrice.toString(),
        tags: enhanced.tags
      }));
    }
    setLoading(false);
  };

  const handleAddTag = (e: React.KeyboardEvent | React.MouseEvent) => {
    if ('key' in e && e.key !== 'Enter') return;
    e.preventDefault();
    
    const tag = tagInput.trim();
    if (tag && !formData.tags.includes(tag)) {
      setFormData(prev => ({
        ...prev,
        tags: [...prev.tags, tag]
      }));
      setTagInput('');
    }
  };

  const removeTag = (tagToRemove: string) => {
    setFormData(prev => ({
      ...prev,
      tags: prev.tags.filter(tag => tag !== tagToRemove)
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('User not found');

      const eventToSave = {
        seller_id: user.id,
        title: formData.title,
        description: formData.description,
        date: formData.date,
        time: formData.time,
        location: formData.location,
        price: parseFloat(formData.price),
        capacity: parseInt(formData.capacity),
        category: formData.category,
        tags: formData.tags,
        imageUrl: formData.imageUrl || `https://picsum.photos/seed/${formData.title}/800/600`,
        ticketsSold: 0,
        organizer: user.user_metadata.full_name || 'You',
        status: 'pending' as EventStatus
      };
      
      const savedEvent = await createEvent(eventToSave);
      onEventCreated(savedEvent);
      alert('Event Created Successfully! It is now pending approval from the admin.');
    } catch (error) {
      console.error('Error creating event:', error);
      alert('Failed to create event. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-6 py-12">
      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="mb-16"
      >
        <div className="flex items-center space-x-3 mb-4">
          <div className="bg-brand-500 text-white p-2 rounded-xl shadow-lg shadow-brand-500/20">
            <Zap size={20} />
          </div>
          <h2 className="text-4xl md:text-5xl font-serif font-bold text-zinc-900 tracking-tight">Host an Event</h2>
        </div>
        <p className="text-zinc-400 font-medium max-w-xl">Reach thousands of event-goers and manage your sales with our premium platform tools.</p>
      </motion.div>

      <form onSubmit={handleSubmit} className="space-y-12">
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="bg-white p-10 rounded-[3rem] border border-zinc-100 shadow-[0_32px_64px_-16px_rgba(0,0,0,0.05)] space-y-10"
        >
          <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
            <div className="md:col-span-2 space-y-3">
              <label className="block text-[10px] font-bold text-zinc-400 uppercase tracking-widest ml-1">Event Title</label>
              <input
                required
                type="text"
                value={formData.title}
                onChange={e => setFormData({ ...formData, title: e.target.value })}
                className="w-full px-8 py-5 rounded-2xl bg-zinc-50 border-none focus:ring-2 focus:ring-brand-500/20 outline-none transition-all text-zinc-900 font-bold text-lg placeholder:text-zinc-300"
                placeholder="Ex: Underwater Disco Party"
              />
            </div>

            <div className="md:col-span-2 space-y-3">
              <div className="flex items-center justify-between">
                <label className="block text-[10px] font-bold text-zinc-400 uppercase tracking-widest ml-1">Event Description</label>
                <button
                  type="button"
                  onClick={handleAIHelp}
                  disabled={loading}
                  className="flex items-center space-x-2 text-brand-600 hover:text-brand-700 font-bold text-[10px] uppercase tracking-widest transition-all disabled:opacity-50 group"
                >
                  {loading ? <Loader2 size={14} className="animate-spin" /> : <Sparkles size={14} className="group-hover:rotate-12 transition-transform" />}
                  <span>Enhance with Gemini AI</span>
                </button>
              </div>
              <textarea
                required
                rows={5}
                value={formData.description}
                onChange={e => setFormData({ ...formData, description: e.target.value })}
                className="w-full px-8 py-5 rounded-2xl bg-zinc-50 border-none focus:ring-2 focus:ring-brand-500/20 outline-none transition-all text-zinc-600 font-medium leading-relaxed placeholder:text-zinc-300"
                placeholder="What makes your event special? Tell your future attendees all about it..."
              />
            </div>

            <div className="space-y-3">
              <label className="block text-[10px] font-bold text-zinc-400 uppercase tracking-widest ml-1 flex items-center gap-2">
                <Calendar size={14} /> Date
              </label>
              <input
                required
                type="date"
                value={formData.date}
                onChange={e => setFormData({ ...formData, date: e.target.value })}
                className="w-full px-8 py-5 rounded-2xl bg-zinc-50 border-none focus:ring-2 focus:ring-brand-500/20 outline-none transition-all text-zinc-900 font-bold"
              />
            </div>

            <div className="space-y-3">
              <label className="block text-[10px] font-bold text-zinc-400 uppercase tracking-widest ml-1">Time</label>
              <input
                required
                type="time"
                value={formData.time}
                onChange={e => setFormData({ ...formData, time: e.target.value })}
                className="w-full px-8 py-5 rounded-2xl bg-zinc-50 border-none focus:ring-2 focus:ring-brand-500/20 outline-none transition-all text-zinc-900 font-bold"
              />
            </div>

            <div className="md:col-span-2 space-y-3">
              <label className="block text-[10px] font-bold text-zinc-400 uppercase tracking-widest ml-1 flex items-center gap-2">
                <MapPin size={14} /> Location
              </label>
              <input
                required
                type="text"
                value={formData.location}
                onChange={e => setFormData({ ...formData, location: e.target.value })}
                className="w-full px-8 py-5 rounded-2xl bg-zinc-50 border-none focus:ring-2 focus:ring-brand-500/20 outline-none transition-all text-zinc-900 font-bold placeholder:text-zinc-300"
                placeholder="Venue name or address"
              />
            </div>

            <div className="space-y-3">
              <label className="block text-[10px] font-bold text-zinc-400 uppercase tracking-widest ml-1 flex items-center gap-2">
                <DollarSign size={14} /> Ticket Price ($)
              </label>
              <input
                required
                type="number"
                value={formData.price}
                onChange={e => setFormData({ ...formData, price: e.target.value })}
                className="w-full px-8 py-5 rounded-2xl bg-zinc-50 border-none focus:ring-2 focus:ring-brand-500/20 outline-none transition-all text-zinc-900 font-bold text-xl placeholder:text-zinc-300"
                placeholder="0.00"
              />
            </div>

            <div className="space-y-3">
              <label className="block text-[10px] font-bold text-zinc-400 uppercase tracking-widest ml-1 flex items-center gap-2">
                <Users size={14} /> Capacity
              </label>
              <input
                required
                type="number"
                value={formData.capacity}
                onChange={e => setFormData({ ...formData, capacity: e.target.value })}
                className="w-full px-8 py-5 rounded-2xl bg-zinc-50 border-none focus:ring-2 focus:ring-brand-500/20 outline-none transition-all text-zinc-900 font-bold text-xl placeholder:text-zinc-300"
                placeholder="Max attendees"
              />
            </div>

            <div className="md:col-span-2 space-y-3">
              <label className="block text-[10px] font-bold text-zinc-400 uppercase tracking-widest ml-1 flex items-center gap-2">
                <ImageIcon size={14} /> Event Image URL
              </label>
              <input
                type="url"
                value={formData.imageUrl}
                onChange={e => setFormData({ ...formData, imageUrl: e.target.value })}
                className="w-full px-8 py-5 rounded-2xl bg-zinc-50 border-none focus:ring-2 focus:ring-brand-500/20 outline-none transition-all text-zinc-900 font-medium text-sm placeholder:text-zinc-300"
                placeholder="https://example.com/image.jpg (Optional)"
              />
              <p className="mt-2 text-[10px] text-zinc-400 font-medium italic">If left blank, a beautiful random image will be generated for you.</p>
            </div>

            <div className="md:col-span-2 space-y-6">
              <label className="block text-[10px] font-bold text-zinc-400 uppercase tracking-widest ml-1 flex items-center gap-2">
                <Tag size={14} /> Tags
              </label>
              <div className="space-y-6">
                <div className="relative">
                  <input
                    type="text"
                    value={tagInput}
                    onChange={e => setTagInput(e.target.value)}
                    onKeyDown={handleAddTag}
                    className="w-full px-8 py-5 rounded-2xl bg-zinc-50 border-none focus:ring-2 focus:ring-brand-500/20 outline-none transition-all pr-32 text-zinc-900 font-bold"
                    placeholder="Add tags (press Enter)"
                  />
                  <button
                    type="button"
                    onClick={handleAddTag}
                    className="absolute right-3 top-1/2 -translate-y-1/2 bg-zinc-900 text-white px-6 py-2.5 rounded-xl text-[10px] font-bold uppercase tracking-widest hover:bg-brand-500 transition-all shadow-lg shadow-zinc-900/10"
                  >
                    Add Tag
                  </button>
                </div>
                
                <div className="flex flex-wrap gap-3">
                  <AnimatePresence>
                    {formData.tags.map(tag => (
                      <motion.span 
                        key={tag} 
                        initial={{ opacity: 0, scale: 0.8 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0, scale: 0.8 }}
                        className="inline-flex items-center gap-2 px-5 py-2.5 bg-brand-50 text-brand-600 rounded-xl text-xs font-bold uppercase tracking-widest border border-brand-100 group"
                      >
                        #{tag}
                        <button
                          type="button"
                          onClick={() => removeTag(tag)}
                          className="p-1 hover:bg-brand-100 rounded-full transition-colors"
                        >
                          <X size={12} />
                        </button>
                      </motion.span>
                    ))}
                  </AnimatePresence>
                  {formData.tags.length === 0 && (
                    <p className="text-[10px] text-zinc-400 font-bold uppercase tracking-widest ml-1">No tags added yet.</p>
                  )}
                </div>
              </div>
            </div>
          </div>

          <div className="pt-10 border-t border-zinc-50">
            <div className="flex items-center justify-between mb-8">
              <div className="flex items-center space-x-2 text-emerald-600">
                <ShieldCheck size={16} />
                <span className="text-[10px] font-bold uppercase tracking-widest">Secure Listing</span>
              </div>
              <p className="text-[10px] text-zinc-400 font-medium italic">Your event will be reviewed by our team before going live.</p>
            </div>
            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full bg-zinc-900 text-white h-20 rounded-[2rem] font-bold text-xl hover:bg-brand-500 transition-all shadow-2xl shadow-zinc-900/10 active:scale-[0.98] disabled:opacity-50 flex items-center justify-center space-x-3 group"
            >
              {isSubmitting ? (
                <Loader2 className="animate-spin" size={24} />
              ) : (
                <>
                  <span>Launch Event</span>
                  <ArrowRight size={24} className="group-hover:translate-x-1 transition-transform" />
                </>
              )}
            </button>
          </div>
        </motion.div>
      </form>
    </div>
  );
};

export default SellTicketForm;
