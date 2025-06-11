"use client";

import type { User as FirebaseUser } from "firebase/auth";
import { onAuthStateChanged } from "firebase/auth";
import type { ReactNode } from "react";
import React, { createContext, useEffect, useState } from "react";
import { auth } from "@/lib/firebase-config";
import type { User } from "@/types";
import { getUserDocument } from "@/data/db"; // Import getUserDocument

interface AuthContextType {
  user: User | null;
  loading: boolean;
  isLoggedIn: boolean;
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
            // User exists in Auth and Firestore profile exists
            setUser({
              ...firestoreUser, // Has uid, fullName, phone, isAdmin, createdAt (from Firestore)
              email: firebaseUser.email, // Ensure email from Auth is primary
              displayName: firebaseUser.displayName || firestoreUser.fullName || '', // Prefer Auth displayName, fallback to Firestore fullName
            });
          } else {
            // User exists in Auth, but no Firestore profile (e.g., signup process interrupted)
            // This case should be rare if signup completes fully.
            console.warn(`User ${firebaseUser.uid} authenticated but no Firestore profile found. Defaulting to basic profile with no admin rights.`);
            setUser({
              uid: firebaseUser.uid,
              email: firebaseUser.email,
              displayName: firebaseUser.displayName,
              isAdmin: false, // Default to non-admin
              fullName: '',
              phone: '',
              // createdAt will be undefined
            });
          }
        } catch (error) {
          console.error("AuthProvider: Error fetching user document from Firestore:", error);
          // Fallback to auth-only user data if Firestore fetch fails
          setUser({
            uid: firebaseUser.uid,
            email: firebaseUser.email,
            displayName: firebaseUser.displayName,
            isAdmin: false, // Default to non-admin on error
            fullName: '',
            phone: '',
            // createdAt will be undefined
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

  return (
    <AuthContext.Provider value={{ user, loading, isLoggedIn }}>
      {children}
    </AuthContext.Provider>
  );
}
