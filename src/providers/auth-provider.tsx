
"use client";

import type { User as FirebaseUser } from "firebase/auth";
import { onAuthStateChanged } from "firebase/auth";
import type { ReactNode } from "react";
import React, { createContext, useEffect, useState } from "react";
import { auth } from "@/lib/firebase-config";
import type { User, UserRole, AgentAvailabilityStatus } from "@/types"; // Updated import
import { getUserDocument } from "@/data/db";

interface AuthContextType {
  user: User | null;
  loading: boolean;
  isLoggedIn: boolean;
  isAdmin: boolean; // Derived property for convenience
  isAgent: boolean; // Derived property
  isRestaurantOwner: boolean; // Derived property
}

export const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser: FirebaseUser | null) => {
      if (firebaseUser) {
        try {
          const firestoreUser = await getUserDocument(firebaseUser.uid);
          if (firestoreUser) {
            setUser({
              ...firestoreUser,
              email: firebaseUser.email, 
              displayName: firebaseUser.displayName || firestoreUser.fullName || '',
              // Ensure role is correctly typed if coming from Firestore
              role: firestoreUser.role || 'customer', // Default to customer if role is somehow missing
              availabilityStatus: firestoreUser.availabilityStatus || (firestoreUser.role === 'agent' ? 'offline' : undefined),
            });
          } else {
            console.warn(`User ${firebaseUser.uid} authenticated but no Firestore profile found. Defaulting to basic customer profile.`);
            setUser({
              uid: firebaseUser.uid,
              email: firebaseUser.email,
              displayName: firebaseUser.displayName,
              fullName: '',
              phone: '',
              role: 'customer', // Default role
              // availabilityStatus will be undefined
            });
          }
        } catch (error) {
          console.error("AuthProvider: Error fetching user document from Firestore:", error);
          setUser({
            uid: firebaseUser.uid,
            email: firebaseUser.email,
            displayName: firebaseUser.displayName,
            fullName: '',
            phone: '',
            role: 'customer', // Default role on error
          });
        }
      } else {
        setUser(null);
      }
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const isLoggedIn = !!user;
  const isAdmin = user?.role === 'admin';
  const isAgent = user?.role === 'agent';
  const isRestaurantOwner = user?.role === 'restaurant';

  return (
    <AuthContext.Provider value={{ user, loading, isLoggedIn, isAdmin, isAgent, isRestaurantOwner }}>
      {children}
    </AuthContext.Provider>
  );
}
