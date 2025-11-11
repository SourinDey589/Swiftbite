
import { initializeApp, getApps, getApp, FirebaseApp } from "firebase/app";
import { getAuth, Auth } from "firebase/auth";
import { getFirestore, Firestore, Timestamp } from "firebase/firestore";

// This is safe to expose on the client-side
export const firebaseConfig = {
  apiKey: "AIzaSyCw1JaaNy0a22UbDEnttVZDRSxKjwqkDkg",
  authDomain: "food-delivery-app-568df.firebaseapp.com",
  projectId: "food-delivery-app-568df",
  storageBucket: "food-delivery-app-568df.firebasestorage.app",
  messagingSenderId: "1068969991950",
  appId: "1:1068969991950:web:c98e5b3dc00eb7787f415f",
  measurementId: "G-352866DX7S"
};

// Singleton instances
let app: FirebaseApp;
let auth: Auth;
let firestore: Firestore;

function initializeServices() {
  if (!getApps().length) {
    app = initializeApp(firebaseConfig);
  } else {
    app = getApp();
  }
  auth = getAuth(app);
  firestore = getFirestore(app);
}

// Initialize services immediately
initializeServices();

// Export the singleton instances for client-side use
export { app, auth, firestore, Timestamp };
