export const MAX_SEATS_PER_BOOKING = 6;

export const SEAT_STATUS = {
  AVAILABLE: 'available',
  SOLD: 'sold',
  HELD: 'held',
  SELECTED: 'selected',
};

export const SEAT_LEGEND = [
  {
    status: SEAT_STATUS.AVAILABLE,
    label: 'Available',
    colorHex: '#22c55e',
    bgClass: 'bg-emerald-500',
    ringClass: 'ring-emerald-500/40',
    description: 'Ready to select',
  },
  {
    status: SEAT_STATUS.SOLD,
    label: 'Sold / Occupied',
    colorHex: '#ef4444',
    bgClass: 'bg-red-500',
    ringClass: 'ring-red-500/40',
    description: 'Unavailable',
  },
  {
    status: SEAT_STATUS.HELD,
    label: 'Held by Another',
    colorHex: '#eab308',
    bgClass: 'bg-amber-400',
    ringClass: 'ring-amber-400/40',
    description: 'Temporarily reserved',
  },
  {
    status: SEAT_STATUS.SELECTED,
    label: 'Selected by You',
    colorHex: '#3b82f6',
    bgClass: 'bg-blue-500',
    ringClass: 'ring-blue-500/40',
    description: 'In your selection',
  },
];

export const EVENT_CATEGORIES = [
  { id: 'all', label: 'All Concerts' },
  { id: 'electronic', label: 'Electronic & Synth' },
  { id: 'rock', label: 'Arena Rock' },
  { id: 'pop', label: 'Pop & Stadium' },
  { id: 'hiphop', label: 'Hip-Hop & R&B' },
  { id: 'indie', label: 'Indie & Alternative' },
  { id: 'orchestral', label: 'Orchestral & Live Score' },
];

export const PAYMENT_METHODS = [
  {
    id: 'demo_card',
    label: 'Demo Credit / Debit Card',
    subtitle: 'Simulated Visa •••• 4242 authorization',
  },
  {
    id: 'demo_upi',
    label: 'Demo UPI Instant Pay',
    subtitle: 'Simulated UPI handle verification',
  },
];
