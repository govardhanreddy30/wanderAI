import React, { createContext, useContext, useEffect, useState } from 'react';
import { 
  User, 
  onAuthStateChanged, 
  signInWithPopup, 
  signOut as fbSignOut, 
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  updateProfile
} from 'firebase/auth';
import { 
  collection, 
  doc, 
  setDoc, 
  getDoc, 
  getDocs, 
  deleteDoc, 
  query, 
  orderBy, 
  serverTimestamp 
} from 'firebase/firestore';
import { auth, googleAuthProvider, db, validateFirestoreConnection } from '../lib/firebase';
import { TripItinerary } from '../types/trip';

export interface SavedTripRecord {
  id: string;
  userId: string;
  destination: string;
  startingLocation: string;
  totalDays: number;
  summary: string;
  itinerary: TripItinerary;
  groundingSources?: Array<{ title?: string; uri?: string; type?: 'search' | 'maps' }>;
  createdAt: string;
}

interface AuthContextType {
  currentUser: User | null;
  loading: boolean;
  signInWithGoogle: () => Promise<void>;
  signInWithDemoUser: (email?: string) => Promise<void>;
  loginWithEmail: (email: string, password: string) => Promise<void>;
  signupWithEmail: (email: string, password: string, displayName?: string) => Promise<void>;
  logout: () => Promise<void>;
  savedTrips: SavedTripRecord[];
  saveTripToFirestore: (itinerary: TripItinerary, groundingSources?: any[]) => Promise<string | null>;
  deleteSavedTrip: (tripId: string) => Promise<void>;
  refreshSavedTrips: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [savedTrips, setSavedTrips] = useState<SavedTripRecord[]>([]);

  useEffect(() => {
    validateFirestoreConnection();

    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      setCurrentUser(user);
      if (user) {
        // Sync user profile to Firestore
        try {
          const userRef = doc(db, 'users', user.uid);
          await setDoc(userRef, {
            userId: user.uid,
            email: user.email || '',
            displayName: user.displayName || user.email?.split('@')[0] || 'Traveler',
            photoURL: user.photoURL || '',
            updatedAt: new Date().toISOString()
          }, { merge: true });

          await loadSavedTrips(user.uid);
        } catch (e) {
          console.error("Error updating user profile in Firestore:", e);
        }
      } else {
        setSavedTrips([]);
      }
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const loadSavedTrips = async (uid: string) => {
    try {
      const tripsRef = collection(db, 'users', uid, 'savedTrips');
      const q = query(tripsRef, orderBy('createdAt', 'desc'));
      const snapshot = await getDocs(q);
      const list: SavedTripRecord[] = [];
      snapshot.forEach(docSnap => {
        list.push({ id: docSnap.id, ...docSnap.data() } as SavedTripRecord);
      });
      setSavedTrips(list);
    } catch (e) {
      console.error("Error loading saved trips from Firestore:", e);
    }
  };

  const signInWithGoogle = async () => {
    try {
      await signInWithPopup(auth, googleAuthProvider);
    } catch (e: any) {
      console.error("Google sign in error:", e);
      throw e;
    }
  };

  const signInWithDemoUser = async (email = "test.traveler.demo@gmail.com") => {
    try {
      const password = "TravelDemo12345!";
      try {
        await signInWithEmailAndPassword(auth, email, password);
      } catch (signInErr: any) {
        if (signInErr.code === 'auth/user-not-found' || signInErr.code === 'auth/invalid-credential') {
          try {
            const res = await createUserWithEmailAndPassword(auth, email, password);
            await updateProfile(res.user, { displayName: "Govardhan Reddy (Demo)" });
          } catch (createErr: any) {
            if (createErr.code === 'auth/email-already-in-use') {
              // Account already created, proceed with sign-in
              await signInWithEmailAndPassword(auth, email, password);
            } else {
              throw createErr;
            }
          }
        } else {
          throw signInErr;
        }
      }
    } catch (err: any) {
      console.warn("Demo user authentication notice:", err?.message || err);
    }
  };

  const loginWithEmail = async (email: string, password: string) => {
    try {
      await signInWithEmailAndPassword(auth, email, password);
    } catch (e: any) {
      console.error("Login with email error:", e);
      throw e;
    }
  };

  const signupWithEmail = async (email: string, password: string, displayName?: string) => {
    try {
      const res = await createUserWithEmailAndPassword(auth, email, password);
      if (displayName) {
        await updateProfile(res.user, { displayName });
      }
    } catch (e: any) {
      console.error("Signup with email error:", e);
      throw e;
    }
  };

  const logout = async () => {
    await fbSignOut(auth);
  };

  const saveTripToFirestore = async (itinerary: TripItinerary, groundingSources: any[] = []): Promise<string | null> => {
    if (!currentUser) return null;
    try {
      const tripId = `trip_${Date.now()}`;
      const tripRef = doc(db, 'users', currentUser.uid, 'savedTrips', tripId);
      const newRecord: SavedTripRecord = {
        id: tripId,
        userId: currentUser.uid,
        destination: itinerary.destination,
        startingLocation: itinerary.startingLocation,
        totalDays: itinerary.totalDays,
        summary: itinerary.summary,
        itinerary,
        groundingSources,
        createdAt: new Date().toISOString()
      };
      await setDoc(tripRef, newRecord);
      setSavedTrips(prev => [newRecord, ...prev]);
      return tripId;
    } catch (e) {
      console.error("Failed to save trip to Firestore:", e);
      return null;
    }
  };

  const deleteSavedTrip = async (tripId: string) => {
    if (!currentUser) return;
    try {
      await deleteDoc(doc(db, 'users', currentUser.uid, 'savedTrips', tripId));
      setSavedTrips(prev => prev.filter(t => t.id !== tripId));
    } catch (e) {
      console.error("Failed to delete trip from Firestore:", e);
    }
  };

  const refreshSavedTrips = async () => {
    if (currentUser) {
      await loadSavedTrips(currentUser.uid);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        currentUser,
        loading,
        signInWithGoogle,
        signInWithDemoUser,
        loginWithEmail,
        signupWithEmail,
        logout,
        savedTrips,
        saveTripToFirestore,
        deleteSavedTrip,
        refreshSavedTrips
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
