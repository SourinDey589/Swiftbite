
'use client';

import { createContext, useContext, ReactNode } from 'react';
import { FirebaseApp } from 'firebase/app';
import { Auth } from 'firebase/auth';
import { Firestore } from 'firebase/firestore';
import { initializeFirebase } from '.'; // Import the server-safe initializer

// Define the context type
interface FirebaseContextType {
  app: FirebaseApp;
  auth: Auth;
  firestore: Firestore;
}

// Create the context. It's initialized with null, but the provider will ensure it's available.
const FirebaseContext = createContext<FirebaseContextType | null>(null);

// This is the main provider component.
export function FirebaseProvider({
  children,
  app,
  auth,
  firestore,
}: {
  children: ReactNode;
  app?: FirebaseApp;
  auth?: Auth;
  firestore?: Firestore;
}) {
  // If the props are provided, use them. Otherwise, initialize.
  // This allows the server to pass down the initialized instances.
  const services = app && auth && firestore
    ? { app, auth, firestore }
    : initializeFirebase();

  return (
    <FirebaseContext.Provider value={services}>
      {children}
    </FirebaseContext.Provider>
  );
}

// Custom hook to access the entire Firebase context
export function useFirebase() {
  const context = useContext(FirebaseContext);
  if (!context) {
    throw new Error('useFirebase must be used within a FirebaseProvider');
  }
  return context;
}

// Custom hooks for individual services
export function useFirebaseApp() {
  return useFirebase().app;
}

export function useAuth() {
  return useFirebase().auth;
}

export function useFirestore() {
  return useFirebase().firestore;
}
