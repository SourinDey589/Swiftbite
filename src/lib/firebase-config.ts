
import { initializeApp, getApps, getApp, FirebaseApp } from "firebase/app";
import { getAuth, Auth } from "firebase/auth";
import { getFirestore, Firestore, Timestamp } from "firebase/firestore";

// Hardcoded Firebase configuration - Exported for use in secondary app initialization
export const firebaseConfig = {
  apiKey: "AIzaSyCw1JaaNy0a22UbDEnttVZDRSxKjwqkDkg",
  authDomain: "food-delivery-app-568df.firebaseapp.com",
  projectId: "food-delivery-app-568df",
  storageBucket: "food-delivery-app-568df.firebasestorage.app",
  messagingSenderId: "1068969991950",
  appId: "1:1068969991950:web:c98e5b3dc00eb7787f415f",
  measurementId: "G-352866DX7S"
};

// Singleton pattern to initialize Firebase app
const getFirebaseApp = (): FirebaseApp => {
  if (!getApps().length) {
    return initializeApp(firebaseConfig);
  }
  return getApp();
};

const app = getFirebaseApp();
const auth = getAuth(app);
const firestore = getFirestore(app);

// Export the singleton instances
export { app, auth, firestore, Timestamp };
