
"use client";

import type { User as FirebaseUser } from "firebase/auth";
import { onAuthStateChanged } from "firebase/auth";
import type { ReactNode } from "react";
import React, { createContext, useEffect, useState, useCallback } from "react";
import { initializeFirebase } from "@/firebase";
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
  refreshUser: () => Promise<void>; // Add refresh function
}

export const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const { firestore, auth } = initializeFirebase();
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [firebaseUser, setFirebaseUser] = useState<FirebaseUser | null>(null);

  const refreshUser = useCallback(async () => {
    if (firebaseUser) {
      setLoading(true);
      try {
        const firestoreUser = await getUserDocument(firestore, firebaseUser.uid);
        if (firestoreUser) {
           setUser({
            ...firestoreUser,
            email: firebaseUser.email, 
            photoURL: firestoreUser.photoURL || firebaseUser.photoURL,
            displayName: firebaseUser.displayName || firestoreUser.fullName || '',
            role: firestoreUser.role || 'customer',
            availabilityStatus: firestoreUser.availabilityStatus || (firestoreUser.role === 'agent' ? 'offline' : undefined),
          });
        }
      } catch (error) {
        console.error("refreshUser: Error fetching user document:", error);
      } finally {
        setLoading(false);
      }
    }
  }, [firebaseUser, firestore]);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (fbUser) => {
      setFirebaseUser(fbUser);
    });
    return () => unsubscribe();
  }, [auth]);

  useEffect(() => {
    const updateUserState = async () => {
      if (firebaseUser) {
        setLoading(true);
        try {
          const firestoreUser = await getUserDocument(firestore, firebaseUser.uid);
          if (firestoreUser) {
            setUser({
              ...firestoreUser,
              email: firebaseUser.email,
              photoURL: firestoreUser.photoURL || firebaseUser.photoURL,
              displayName: firebaseUser.displayName || firestoreUser.fullName || '',
              role: firestoreUser.role || 'customer',
              availabilityStatus: firestoreUser.availabilityStatus || (firestoreUser.role === 'agent' ? 'offline' : undefined),
            });
          } else {
            console.warn(`User ${firebaseUser.uid} authenticated but no Firestore profile found.`);
            setUser(null);
          }
        } catch (error) {
          console.error("AuthProvider: Error fetching user document from Firestore:", error);
          setUser(null);
        } finally {
            setLoading(false);
        }
      } else {
        setUser(null);
        setLoading(false);
      }
    };

    updateUserState();
  }, [firebaseUser, firestore]);


  const isLoggedIn = !!user;
  const isAdmin = user?.role === 'admin';
  const isAgent = user?.role === 'agent';
  const isRestaurantOwner = user?.role === 'restaurant';

  return (
    <AuthContext.Provider value={{ user, loading, isLoggedIn, isAdmin, isAgent, isRestaurantOwner, refreshUser }}>
      <FirebaseErrorListener />
      {children}
    </AuthContext.Provider>
  );
}
