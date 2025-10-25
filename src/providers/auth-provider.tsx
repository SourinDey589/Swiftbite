
"use client";

import type { User as FirebaseUser } from "firebase/auth";
import { onAuthStateChanged } from "firebase/auth";
import type { ReactNode } from "react";
import React, { createContext, useEffect, useState } from "react";
import { auth } from "@/lib/firebase-config";
import type { User } from "@/types";
import { getUserDocument } from "@/data/db";
import { FirebaseErrorListener } from "@/components/firebase-error-listener";

interface AuthContextType {
  user: User | null;
  loading: boolean;
  isLoggedIn: boolean;
  isAdmin: boolean;
  isAgent: boolean;
  isRestaurantOwner: boolean;
}

export const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser: FirebaseUser | null) => {
      setLoading(true); // Set loading to true whenever auth state might change
      if (firebaseUser) {
        try {
          const firestoreUser = await getUserDocument(firebaseUser.uid);
          if (firestoreUser) {
            setUser({
              ...firestoreUser,
              email: firebaseUser.email, 
              displayName: firebaseUser.displayName || firestoreUser.fullName || '',
              role: firestoreUser.role || 'customer',
              availabilityStatus: firestoreUser.availabilityStatus || (firestoreUser.role === 'agent' ? 'offline' : undefined),
            });
          } else {
            // This case might happen if a user is created in Auth but the Firestore doc fails.
            // It's safer to treat them as logged out or having a minimal profile.
            console.warn(`User ${firebaseUser.uid} authenticated but no Firestore profile found.`);
            setUser(null);
          }
        } catch (error) {
          console.error("AuthProvider: Error fetching user document from Firestore:", error);
          setUser(null); // Log out user on error to prevent inconsistent state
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
      <FirebaseErrorListener />
      {children}
    </AuthContext.Provider>
  );
}
