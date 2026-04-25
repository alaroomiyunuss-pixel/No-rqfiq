export type UserRole = 'GUEST' | 'TRAVELER' | 'DRIVER' | 'COMPANY' | 'ADMIN';

export interface User {
  id: string;
  name: string;
  email: string;
  phone: string;
  role: UserRole;
  verified: boolean;
  avatar?: string;
  vehicleType?: string; // Only for Drivers
  companyName?: string; // Only for Companies
  commercialReg?: string; // Only for Companies
}

export interface Trip {
  id: string;
  driverId: string;
  driverName: string;
  driverRating: number;
  vehicleType: 'CAR' | 'BUS';
  origin: string;
  destination: string;
  date: string; // ISO Date string
  time: string;
  price: number;
  availableSeats: number;
  totalSeats: number;
  stops: string[];
  luggagePolicy: string;
  meetingPoint: string;
  status: 'SCHEDULED' | 'COMPLETED' | 'CANCELLED';
  description?: string;
}

export interface Booking {
  id: string;
  tripId: string;
  travelerId: string;
  seats: number;
  totalPrice: number;
  status: 'PENDING_PAYMENT' | 'CONFIRMED' | 'CANCELLED';
  bookingDate: string;
}

export interface ChatMessage {
  id: string;
  sender: 'user' | 'ai' | 'system';
  text: string;
  timestamp: Date;
}