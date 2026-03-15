
import React, { useState, useMemo, useEffect } from 'react';
import Navbar from './components/Navbar';
import Hero from './components/Hero';
import EventCard from './components/EventCard';
import EventDetails from './components/EventDetails';
import SellTicketForm from './components/SellTicketForm';
import Auth from './components/Auth';
import UserDashboard from './components/UserDashboard';
import SellerDashboard from './components/SellerDashboard';
import AdminDashboard from './components/AdminDashboard';
import { INITIAL_EVENTS, CATEGORIES } from './constants';
import { View, Event, UserProfile } from './types';
import { CURRENCY } from './constants';
import { searchEventsIntelligently } from './services/geminiService';
import { Loader2 } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { supabase, getApprovedEvents, getCurrentUser, toggleFavorite } from './services/supabase';
import { Toaster, toast } from 'react-hot-toast';

declare global {
  interface Window {
    PaystackPop: any;
  }
}

const App: React.FC = () => {
  const [currentView, setView] = useState<View>('home');
  const [events, setEvents] = useState<Event[]>([]);
  const [user, setUser] = useState<UserProfile | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedEvent, setSelectedEvent] = useState<Event | null>(null);
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [isSearching, setIsSearching] = useState(false);
  const [aiSearchResults, setAiSearchResults] = useState<string[] | null>(null);

  useEffect(() => {
    const initApp = async () => {
      try {
        const [profile, approvedEvents] = await Promise.all([
          getCurrentUser(),
          getApprovedEvents()
        ]);
        setUser(profile);
        setEvents(approvedEvents);
      } catch (error) {
        console.error('Error initializing app:', error);
        setEvents(INITIAL_EVENTS as any);
      } finally {
        setIsLoading(false);
      }
    };

    initApp();

    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (_event, session) => {
      if (session) {
        const profile = await getCurrentUser();
        setUser(profile);
      } else {
        setUser(null);
      }
    });

    return () => subscription.unsubscribe();
  }, []);

  const filteredEvents = useMemo(() => {
    let result = events;
    
    if (selectedCategory !== 'All') {
      result = result.filter(e => e.category === selectedCategory);
    }
    
    if (aiSearchResults) {
      result = result.filter(e => aiSearchResults.includes(e.id));
    } else if (searchQuery) {
      const q = searchQuery.toLowerCase();
      result = result.filter(e => 
        e.title.toLowerCase().includes(q) || 
        e.description.toLowerCase().includes(q) ||
        e.tags.some(t => t.toLowerCase().includes(q))
      );
    }
    
    return result;
  }, [events, selectedCategory, searchQuery, aiSearchResults]);

  const handleSearch = async (query: string) => {
    setSearchQuery(query);
    setView('explore');
    
    if (query.trim().length > 3) {
      setIsSearching(true);
      const matchedIds = await searchEventsIntelligently(query, events);
      setAiSearchResults(matchedIds);
      setIsSearching(false);
    } else {
      setAiSearchResults(null);
    }
  };

  const handleRefreshUser = async () => {
    const profile = await getCurrentUser();
    setUser(profile);
  };

  const handleToggleFavorite = async (e: React.MouseEvent | string, eventId?: string) => {
    if (typeof e !== 'string') e.stopPropagation();
    const id = typeof e === 'string' ? e : eventId;
    if (!id) return;

    if (!user) {
      setView('auth');
      return;
    }

    try {
      const newFavorites = await toggleFavorite(user.id, id, user.favorites || []);
      setUser(prev => prev ? { ...prev, favorites: newFavorites } : null);
      const isNowFavorite = newFavorites.includes(id);
      toast.success(isNowFavorite ? 'Added to favorites' : 'Removed from favorites');
    } catch (error) {
      toast.error('Failed to update favorites');
    }
  };

  const handleEventClick = (event: Event) => {
    setSelectedEvent(event);
    setView('event-details');
    window.scrollTo(0, 0);
  };

  const handleBookTicket = (event: Event) => {
    if (!user) {
      setView('auth');
      return;
    }

    const publicKey = import.meta.env.VITE_PAYSTACK_PUBLIC_KEY;
    
    if (!window.PaystackPop) {
      alert('Paystack payment gateway is still loading. Please wait a moment and try again.');
      return;
    }

    if (!publicKey) {
      alert('Paystack public key is not configured.');
      return;
    }

    const handler = window.PaystackPop.setup({
      key: publicKey,
      email: user.email,
      amount: event.price * 100,
      currency: CURRENCY.code,
      ref: 'EVT-' + Math.floor((Math.random() * 1000000000) + 1),
      metadata: {
        eventId: event.id,
        userId: user.id
      },
      callback: async (response: any) => {
        try {
          const verifyRes = await fetch('/api/verify-payment', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ 
              reference: response.reference,
              eventId: event.id,
              userId: user.id
            }),
          });
          
          const verifyData = await verifyRes.json();
          
          if (verifyData.success) {
            alert(`Success! Your ticket for ${event.title} is confirmed.`);
            setView('user-dashboard');
          } else {
            alert('Payment verification failed.');
          }
        } catch (err) {
          console.error('Verification error:', err);
          alert('An error occurred during payment verification.');
        }
      },
      onClose: () => {
        alert('Transaction was not completed.');
      }
    });

    handler.openIframe();
  };

  const renderContent = () => {
    if (isLoading) {
      return (
        <div className="min-h-[60vh] flex items-center justify-center">
          <Loader2 className="animate-spin text-indigo-600" size={48} />
        </div>
      );
    }

    switch (currentView) {
      case 'home':
        return (
          <>
            <Hero onSearch={handleSearch} />
            <div className="max-w-7xl mx-auto px-6 py-20">
              <div className="flex items-center justify-between mb-12">
                <h2 className="text-4xl font-serif font-bold text-gray-900">Featured Events</h2>
                <button 
                  onClick={() => setView('explore')}
                  className="text-indigo-600 font-bold hover:underline"
                >
                  View All
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
                {events.slice(0, 4).map(event => (
                  <EventCard 
                    key={event.id} 
                    event={event} 
                    onClick={handleEventClick}
                    isFavorite={user?.favorites?.includes(event.id)}
                    onToggleFavorite={(e, id) => handleToggleFavorite(e, id)}
                  />
                ))}
              </div>
            </div>
          </>
        );
      case 'explore':
        return (
          <div className="max-w-7xl mx-auto px-6 py-12">
            <div className="mb-12">
              <h2 className="text-4xl font-serif font-bold text-gray-900 mb-8">Discover Your Next Experience</h2>
              <div className="flex flex-wrap gap-4 mb-8">
                {['All', ...CATEGORIES].map(cat => (
                  <button
                    key={cat}
                    onClick={() => setSelectedCategory(cat)}
                    className={`px-6 py-2 rounded-full font-medium transition-all ${
                      selectedCategory === cat 
                        ? 'bg-black text-white shadow-lg' 
                        : 'bg-white text-gray-500 border border-gray-200 hover:border-black'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
              {isSearching && (
                <div className="flex items-center space-x-2 text-indigo-600 mb-6 font-medium animate-pulse">
                  <Loader2 className="animate-spin" size={20} />
                  <span>Gemini is curating results based on your vibe...</span>
                </div>
              )}
            </div>
            
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-8">
              {filteredEvents.map(event => (
                <EventCard 
                  key={event.id} 
                  event={event} 
                  onClick={handleEventClick}
                  isFavorite={user?.favorites?.includes(event.id)}
                  onToggleFavorite={(e, id) => handleToggleFavorite(e, id)}
                />
              ))}
              {filteredEvents.length === 0 && (
                <div className="col-span-full py-20 text-center">
                  <p className="text-2xl text-gray-400 font-medium">No events found matching your criteria.</p>
                  <button 
                    onClick={() => {setSearchQuery(''); setAiSearchResults(null); setSelectedCategory('All');}}
                    className="mt-4 text-indigo-600 font-bold hover:underline"
                  >
                    Clear filters
                  </button>
                </div>
              )}
            </div>
          </div>
        );
      case 'auth':
        return (
          <div className="py-12">
            <Auth onSuccess={() => setView('home')} />
          </div>
        );
      case 'create-event':
        return (
          <div className="py-12">
            <SellTicketForm onEventCreated={(newEvent) => {
              setEvents(prev => [newEvent, ...prev]);
              setView('seller-dashboard');
            }} />
          </div>
        );
      case 'user-dashboard':
        return user ? (
          <div className="py-12">
            <UserDashboard user={user} onEventClick={handleEventClick} onRefreshUser={handleRefreshUser} />
          </div>
        ) : <Auth onSuccess={(mockUser) => {
          if (mockUser) setUser(mockUser);
          setView('user-dashboard');
        }} />;
      case 'seller-dashboard':
        return user ? (
          <div className="py-12">
            <SellerDashboard user={user} onCreateEvent={() => setView('create-event')} />
          </div>
        ) : <Auth onSuccess={(mockUser) => {
          if (mockUser) setUser(mockUser);
          setView('seller-dashboard');
        }} />;
      case 'admin-dashboard':
        return user?.role === 'super_admin' ? (
          <div className="py-12">
            <AdminDashboard />
          </div>
        ) : <Auth onSuccess={(mockUser) => {
          if (mockUser) setUser(mockUser);
          setView('admin-dashboard');
        }} />;
      case 'event-details':
        return selectedEvent ? (
          <div className="py-12">
            <EventDetails 
              event={selectedEvent} 
              onBack={() => setView('explore')} 
              onBook={handleBookTicket}
              isFavorite={user?.favorites?.includes(selectedEvent.id)}
              onToggleFavorite={(id) => handleToggleFavorite(id)}
            />
          </div>
        ) : null;
      default:
        return null;
    }
  };

  return (
    <div className="min-h-screen bg-[#fcfcfc]">
      <Toaster position="top-right" />
      <Navbar currentView={currentView} setView={setView} user={user} />
      <main className="pt-20">
        <AnimatePresence mode="wait">
          <motion.div
            key={currentView}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.3, ease: 'easeOut' }}
          >
            {renderContent()}
          </motion.div>
        </AnimatePresence>
      </main>
      
      <footer className="bg-white border-t border-gray-100 py-12 px-6">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row justify-between items-center gap-8">
          <div className="flex items-center space-x-2">
            <div className="bg-black text-white p-2 rounded-lg">
              <span className="font-bold text-lg">E</span>
            </div>
            <span className="text-xl font-serif font-bold">Eventic</span>
          </div>
          <p className="text-gray-400 text-sm">© 2024 Eventic Premium. All rights reserved.</p>
          <div className="flex space-x-6 text-sm font-medium text-gray-500">
            <a href="#" className="hover:text-black transition-colors">Privacy</a>
            <a href="#" className="hover:text-black transition-colors">Terms</a>
            <a href="#" className="hover:text-black transition-colors">Help</a>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default App;
