
export type UserRole = 'super_admin' | 'seller' | 'user';

export type View = 
  | 'home' 
  | 'explore' 
  | 'event-details' 
  | 'auth'
  | 'user-dashboard' 
  | 'seller-dashboard' 
  | 'admin-dashboard'
  | 'create-event'
  | 'withdrawals';

export type EventStatus = 'pending' | 'approved' | 'rejected' | 'cancelled';

export interface Event {
  id: string;
  seller_id: string;
  title: string;
  description: string;
  date: string;
  time: string;
  location: string;
  price: number;
  category: string;
  imageUrl: string;
  organizer: string;
  capacity: number;
  ticketsSold: number;
  tags: string[];
  status: EventStatus;
  created_at?: string;
}

export interface Ticket {
  id: string;
  event_id: string;
  user_id: string;
  qr_code: string;
  status: 'valid' | 'used';
  created_at?: string;
}

export interface Order {
  id: string;
  user_id: string;
  event_id: string;
  amount: number;
  commission: number;
  seller_earning: number;
  paystack_ref: string;
  status: 'success' | 'failed';
  created_at?: string;
}

export interface UserProfile {
  id: string;
  email: string;
  full_name: string;
  role: UserRole;
  status: 'pending' | 'active' | 'suspended';
  seller_status?: 'none' | 'pending' | 'approved' | 'rejected';
  favorites?: string[]; // Array of event IDs
  created_at?: string;
}

export interface Wallet {
  id: string;
  user_id: string;
  balance: number;
  updated_at?: string;
}

export interface Withdrawal {
  id: string;
  seller_id: string;
  amount: number;
  status: 'pending' | 'approved' | 'paid' | 'rejected';
  created_at?: string;
}

export interface PlatformSettings {
  id: string;
  commission_percentage: number;
}
