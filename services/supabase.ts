import { createClient } from '@supabase/supabase-js';
import { Event, UserProfile, Order, Ticket, Withdrawal, PlatformSettings, Wallet, EventStatus } from '../types';
import { INITIAL_EVENTS } from '../constants';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || 'https://placeholder.supabase.co';
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY || 'placeholder';

if (!import.meta.env.VITE_SUPABASE_URL || !import.meta.env.VITE_SUPABASE_ANON_KEY) {
  console.warn('Supabase credentials missing. Database features will not work.');
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

// --- Auth Helpers ---
export const getCurrentUser = async () => {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;

  const { data: profile } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', user.id)
    .single();

  return profile as UserProfile;
};

// --- Event Helpers ---
export const getApprovedEvents = async () => {
  try {
    const { data, error } = await supabase
      .from('events')
      .select('*')
      .eq('status', 'approved')
      .order('date', { ascending: true });
    
    if (error || !data || data.length === 0) return INITIAL_EVENTS as Event[];
    return data as Event[];
  } catch (e) {
    return INITIAL_EVENTS as Event[];
  }
};

export const getAllEvents = async () => {
  try {
    const { data, error } = await supabase
      .from('events')
      .select('*')
      .order('created_at', { ascending: false });
    
    if (error || !data || data.length === 0) return INITIAL_EVENTS as Event[];
    return data as Event[];
  } catch (e) {
    return INITIAL_EVENTS as Event[];
  }
};

export const getSellerEvents = async (sellerId: string) => {
  try {
    const { data, error } = await supabase
      .from('events')
      .select('*')
      .eq('seller_id', sellerId)
      .order('created_at', { ascending: false });
    
    if (error || !data || data.length === 0) {
      // Return mock events for the mock seller
      return INITIAL_EVENTS.filter(e => e.seller_id === 'admin') as Event[];
    }
    return data as Event[];
  } catch (e) {
    return INITIAL_EVENTS.filter(e => e.seller_id === 'admin') as Event[];
  }
};

export const createEvent = async (eventData: Partial<Event>) => {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error('Not authenticated');

  const response = await fetch('/api/events/create', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ eventData, userId: user.id }),
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error || 'Failed to create event');
  }
  
  const data = await response.json();
  return data.event as Event;
};

export const updateEventStatus = async (eventId: string, status: EventStatus) => {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error('Not authenticated');

  const response = await fetch('/api/admin/update-event-status', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ eventId, status, adminId: user.id }),
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error || 'Failed to update event status');
  }
  return response.json();
};

export const deleteEvent = async (eventId: string) => {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error('Not authenticated');

  const response = await fetch(`/api/admin/events/${eventId}?adminId=${user.id}`, {
    method: 'DELETE',
  });
  
  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error || 'Failed to delete event');
  }
  return response.json();
};

// --- Booking & Ticket Helpers ---
export const getUserTickets = async (userId: string) => {
  const { data, error } = await supabase
    .from('tickets')
    .select('*, events(*)')
    .eq('user_id', userId);
  
  if (error) throw error;
  return data;
};

// --- Wallet & Withdrawal Helpers ---
export const getWallet = async (userId: string) => {
  try {
    const { data, error } = await supabase
      .from('wallets')
      .select('*')
      .eq('user_id', userId)
      .single();
    
    if (error || !data) return { user_id: userId, balance: 1250 } as Wallet;
    return data as Wallet;
  } catch (e) {
    return { user_id: userId, balance: 1250 } as Wallet;
  }
};

export const requestWithdrawal = async (sellerId: string, amount: number) => {
  const response = await fetch('/api/withdrawals/request', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ userId: sellerId, amount }),
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error || 'Failed to request withdrawal');
  }
  
  const data = await response.json();
  return data.withdrawal as Withdrawal;
};

export const getPlatformSettings = async () => {
  try {
    const { data, error } = await supabase
      .from('platform_settings')
      .select('*')
      .single();
    
    if (error || !data) return { commission_percentage: 10 } as PlatformSettings;
    return data as PlatformSettings;
  } catch (e) {
    return { commission_percentage: 10 } as PlatformSettings;
  }
};

export const updatePlatformSettings = async (commission: number) => {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error('Not authenticated');

  const response = await fetch('/api/admin/update-settings', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ commission, adminId: user.id }),
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error || 'Failed to update platform settings');
  }
  return response.json();
};

// --- Admin Helpers ---
export const getAllSellers = async () => {
  const { data, error } = await supabase
    .from('profiles')
    .select('*')
    .or('role.eq.seller,seller_status.eq.pending');
  
  if (error) throw error;
  return data as UserProfile[];
};

export const updateUserStatus = async (userId: string, status: 'pending' | 'active' | 'suspended') => {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error('Not authenticated');

  const response = await fetch('/api/admin/approve-seller', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ 
      userId, 
      status: status === 'active' ? 'approved' : 'rejected', 
      adminId: user.id 
    }),
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error || 'Failed to update user status');
  }
  return response.json();
};

// --- User Features ---
export const toggleFavorite = async (userId: string, eventId: string, currentFavorites: string[]) => {
  const isFavorite = currentFavorites.includes(eventId);
  const newFavorites = isFavorite 
    ? currentFavorites.filter(id => id !== eventId)
    : [...currentFavorites, eventId];

  const { error } = await supabase
    .from('profiles')
    .update({ favorites: newFavorites })
    .eq('id', userId);
  
  if (error) throw error;
  return newFavorites;
};

export const applyForSellerStatus = async (userId: string) => {
  const { error } = await supabase
    .from('profiles')
    .update({ seller_status: 'pending' })
    .eq('id', userId);
  
  if (error) throw error;
  return true;
};

export const getPendingWithdrawals = async () => {
  const { data, error } = await supabase
    .from('withdrawals')
    .select('*, profiles(full_name, email)')
    .eq('status', 'pending');
  
  if (error) throw error;
  return data;
};

export const approveWithdrawal = async (withdrawalId: string) => {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error('Not authenticated');

  const response = await fetch('/api/admin/approve-withdrawal', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ withdrawalId, adminId: user.id }),
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error || 'Failed to approve withdrawal');
  }
  return response.json();
};

export const verifyTicket = async (ticketId: string) => {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error('Not authenticated');

  const response = await fetch('/api/tickets/verify', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ ticketId, verifierId: user.id }),
  });

  if (!response.ok) {
    const error = await response.json();
    return { success: false, message: error.error || 'Failed to verify ticket' };
  }
  
  const data = await response.json();
  return { success: true, message: 'Ticket verified successfully', ticket: data.ticket };
};
