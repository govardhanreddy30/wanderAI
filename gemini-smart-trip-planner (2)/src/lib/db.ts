import { initializeApp } from 'firebase/app';
import { getFirestore, collection, addDoc, getDocs, query, where, doc, getDoc, updateDoc } from 'firebase/firestore';
import { getAuth } from 'firebase/auth';
import { firebaseConfig } from '../firebaseConfig';

// Initialize Firebase
const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);

// Data Models
export interface Trip {
  id?: string;
  userId: string;
  destination: string;
  startDate: string;
  endDate: string;
  status: 'planning' | 'booked' | 'completed';
  createdAt: number;
  itinerary: any[]; // The AI generated or modified itinerary
  bookings: string[]; // References to booking IDs
}

export interface Booking {
  id?: string;
  tripId: string;
  userId: string;
  type: 'flight' | 'hotel' | 'bus';
  providerId: string; // The real PNR or Confirmation from Amadeus/Booking.com
  status: 'pending' | 'confirmed' | 'cancelled';
  details: any;
  price: number;
  createdAt: number;
}

// Database Service Functions
export const tripService = {
  // Create a new trip
  async createTrip(trip: Omit<Trip, 'id' | 'createdAt'>) {
    const tripsRef = collection(db, 'trips');
    const newTrip = {
      ...trip,
      createdAt: Date.now()
    };
    const docRef = await addDoc(tripsRef, newTrip);
    return { id: docRef.id, ...newTrip };
  },

  // Get all trips for a user
  async getUserTrips(userId: string) {
    const tripsRef = collection(db, 'trips');
    const q = query(tripsRef, where("userId", "==", userId));
    const snapshot = await getDocs(q);
    return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Trip));
  },

  // Update a trip (e.g. saving the itinerary after AI generation)
  async updateTrip(tripId: string, updates: Partial<Trip>) {
    const tripRef = doc(db, 'trips', tripId);
    await updateDoc(tripRef, updates);
  }
};

export const bookingService = {
  // Save a verified booking
  async saveBooking(booking: Omit<Booking, 'id' | 'createdAt'>) {
    const bookingsRef = collection(db, 'bookings');
    const newBooking = {
      ...booking,
      createdAt: Date.now()
    };
    const docRef = await addDoc(bookingsRef, newBooking);
    return { id: docRef.id, ...newBooking };
  },

  // Get bookings for a specific trip
  async getTripBookings(tripId: string) {
    const bookingsRef = collection(db, 'bookings');
    const q = query(bookingsRef, where("tripId", "==", tripId));
    const snapshot = await getDocs(q);
    return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Booking));
  }
};
