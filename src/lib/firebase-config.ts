
import { initializeApp, getApps, FirebaseApp } from "firebase/app";
import { getAuth, Auth } from "firebase/auth";
import { getFirestore, Firestore, Timestamp } from "firebase/firestore";

const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
  measurementId: process.env.NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID,
};

// Check if essential Firebase config values are present
if (!firebaseConfig.apiKey || !firebaseConfig.authDomain || !firebaseConfig.projectId) {
  console.error(
    "Firebase Configuration Error: Essential Firebase environment variables (NEXT_PUBLIC_FIREBASE_API_KEY, NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN, NEXT_PUBLIC_FIREBASE_PROJECT_ID) are missing. " +
    "Please ensure your .env file is correctly set up with all required NEXT_PUBLIC_FIREBASE_ variables and that the Next.js development server has been restarted if you recently created or modified the .env file."
  );
}

let app: FirebaseApp;
let auth: Auth;
let firestore: Firestore;

// Initialize Firebase App only if essential configurations are present
// This helps prevent further errors if the config is incomplete.
// @ts-ignore app might be used before assignment if config is missing, but the console error should be the primary focus.
if (firebaseConfig.apiKey && firebaseConfig.authDomain && firebaseConfig.projectId) {
  if (!getApps().length) {
    app = initializeApp(firebaseConfig);
  } else {
    app = getApps()[0];
  }

  auth = getAuth(app);
  firestore = getFirestore(app);
} else {
  // If essential config is missing, app, auth, and firestore will remain undefined or uninitialized.
  // Operations using them will fail, which aligns with "auth...not found" errors.
  // The console error message above is the primary guidance for the user.
  // To satisfy TypeScript and export requirements, we might need to assign them default/error values,
  // but for now, the console error should direct the user to the root cause.
  console.error("Firebase App, Auth, and Firestore could not be initialized due to missing configuration. Please check your .env file and restart your server.");
}

export { app, auth, firestore, Timestamp };
