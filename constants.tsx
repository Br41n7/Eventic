
import { Event } from './types';

export const INITIAL_EVENTS: Event[] = [
  {
    id: '1',
    seller_id: 'admin',
    title: 'Modern Jazz Nights',
    description: 'An evening of contemporary jazz featuring the best local ensembles in an intimate rooftop setting.',
    date: '2024-06-15',
    time: '20:00',
    location: 'Horizon Rooftop Lounge, NY',
    price: 45,
    category: 'Music',
    imageUrl: 'https://picsum.photos/seed/jazz/800/600',
    organizer: 'Soul Notes Ent.',
    capacity: 100,
    ticketsSold: 82,
    tags: ['Jazz', 'Nightlife', 'Live Music'],
    status: 'approved'
  },
  {
    id: '2',
    seller_id: 'admin',
    title: 'Tech Summit 2024',
    description: 'Explore the future of AI, Quantum Computing, and sustainable technology with world-renowned speakers.',
    date: '2024-07-20',
    time: '09:00',
    location: 'Metropolitan Convention Center',
    price: 299,
    category: 'Technology',
    imageUrl: 'https://picsum.photos/seed/tech/800/600',
    organizer: 'FutureStream',
    capacity: 1500,
    ticketsSold: 1200,
    tags: ['Technology', 'Networking', 'AI'],
    status: 'approved'
  },
  {
    id: '3',
    seller_id: 'admin',
    title: 'Culinary Masterclass',
    description: 'Learn the secrets of French pastry from Chef Marcelle. A hands-on experience with premium ingredients.',
    date: '2024-06-25',
    time: '14:00',
    location: 'Le Gourmet Studio',
    price: 150,
    category: 'Food',
    imageUrl: 'https://picsum.photos/seed/food/800/600',
    organizer: 'The Cookery School',
    capacity: 20,
    ticketsSold: 18,
    tags: ['Cooking', 'Workshop', 'Fine Dining'],
    status: 'approved'
  },
  {
    id: '4',
    seller_id: 'admin',
    title: 'Neon Art Gala',
    description: 'Immerse yourself in a world of light and color at this exclusive digital art exhibition.',
    date: '2024-08-10',
    time: '18:30',
    location: 'District Gallery',
    price: 35,
    category: 'Art',
    imageUrl: 'https://picsum.photos/seed/art/800/600',
    organizer: 'District Creators',
    capacity: 300,
    ticketsSold: 145,
    tags: ['Art', 'Digital', 'Exhibition'],
    status: 'approved'
  }
];

export const CATEGORIES = ['Music', 'Technology', 'Food', 'Art', 'Business', 'Sports', 'Wellness'];

export const CURRENCY = {
  symbol: '₦',
  code: 'NGN'
};
