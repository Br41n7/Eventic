
import React, { useState } from 'react';
import { Search, Sparkles, ArrowRight } from 'lucide-react';
import { motion } from 'motion/react';

interface HeroProps {
  onSearch: (query: string) => void;
}

const Hero: React.FC<HeroProps> = ({ onSearch }) => {
  const [query, setQuery] = useState('');

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    onSearch(query);
  };

  return (
    <div className="relative min-h-[90vh] flex items-center justify-center overflow-hidden bg-white">
      {/* Background Elements */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-[-10%] right-[-10%] w-[50%] h-[50%] bg-brand-100 rounded-full blur-[120px] opacity-40 animate-pulse" />
        <div className="absolute bottom-[-10%] left-[-10%] w-[40%] h-[40%] bg-indigo-100 rounded-full blur-[100px] opacity-30" />
        <div className="absolute top-[20%] left-[10%] w-[10%] h-[10%] bg-rose-100 rounded-full blur-[60px] opacity-20" />
      </div>
      
      <div className="relative z-10 max-w-6xl mx-auto px-6 text-center">
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="inline-flex items-center space-x-2 px-4 py-2 rounded-full bg-brand-50 text-brand-700 font-semibold text-sm mb-8 border border-brand-100 shadow-sm"
        >
          <Sparkles size={16} className="text-brand-500" />
          <span>Curated Experiences for the Modern Explorer</span>
        </motion.div>
        
        <motion.h1 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.1 }}
          className="text-6xl md:text-8xl lg:text-9xl font-serif font-bold text-zinc-900 mb-8 leading-[0.9] tracking-tight"
        >
          Discovery <br />
          <span className="text-transparent bg-clip-text bg-gradient-to-r from-brand-600 via-indigo-500 to-rose-500">Awaits.</span>
        </motion.h1>
        
        <motion.p 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.2 }}
          className="text-xl md:text-2xl text-zinc-500 mb-12 max-w-2xl mx-auto leading-relaxed font-light"
        >
          The premier destination for the world's most exclusive events. From intimate jazz bars to global tech summits.
        </motion.p>

        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.6, delay: 0.3 }}
        >
          <form onSubmit={handleSearch} className="relative max-w-3xl mx-auto group">
            <div className="absolute inset-y-0 left-6 flex items-center pointer-events-none text-zinc-400 group-focus-within:text-brand-500 transition-colors">
              <Search size={24} />
            </div>
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Try 'Jazz in New York' or 'AI conferences'..."
              className="w-full bg-white border border-zinc-200 h-20 pl-16 pr-40 rounded-3xl text-xl focus:ring-8 focus:ring-brand-50 focus:border-brand-500 outline-none transition-all shadow-2xl shadow-brand-900/5 placeholder:text-zinc-300"
            />
            <button 
              type="submit"
              className="absolute right-3 top-1/2 -translate-y-1/2 bg-zinc-900 text-white px-8 h-14 rounded-2xl font-bold hover:bg-brand-600 transition-all shadow-lg flex items-center space-x-2 active:scale-95"
            >
              <span>Search</span>
              <ArrowRight size={18} />
            </button>
          </form>
        </motion.div>

        <motion.div 
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.6, delay: 0.4 }}
          className="mt-12 flex flex-wrap justify-center gap-4 text-sm text-zinc-400"
        >
          <span className="font-medium">Trending:</span>
          {['Nightlife', 'Workshops', 'Concerts', 'Exhibitions'].map(tag => (
            <button 
              key={tag}
              onClick={() => onSearch(tag)}
              className="px-4 py-1.5 rounded-full border border-zinc-100 hover:border-brand-200 hover:bg-brand-50 hover:text-brand-600 transition-all font-medium"
            >
              {tag}
            </button>
          ))}
        </motion.div>
      </div>
    </div>
  );
};

export default Hero;
