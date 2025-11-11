
import { initializeApp, getApps, getApp, FirebaseApp } from "firebase/app";
import { getAuth, Auth } from "firebase/auth";
import { getFirestore, Firestore } from "firebase/firestore";
import { firebaseConfig } from "@/lib/firebase-config";
import { useFirebase, useFirebaseApp, useFirestore, useAuth } from './provider';

// This function initializes Firebase and returns the app, auth, and firestore instances.
// It's safe to call on both server and client.
export function initializeFirebase(): { app: FirebaseApp; auth: Auth; firestore: Firestore } {
  if (getApps().length === 0) {
    const app = initializeApp(firebaseConfig);
    const auth = getAuth(app);
    const firestore = getFirestore(app);
    return { app, auth, firestore };
  } else {
    const app = getApp();
    const auth = getAuth(app);
    const firestore = getFirestore(app);
    return { app, auth, firestore };
  }
}

// Export the provider and hooks
export { FirebaseProvider } from './provider';
export { FirebaseClientProvider } from './client-provider';

// Export the hooks for convenience
export { useFirebase, useFirebaseApp, useFirestore, useAuth };
