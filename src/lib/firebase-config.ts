
import { initializeApp, getApps, FirebaseApp } from "firebase/app";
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

let app: FirebaseApp;
let auth: Auth;
let firestore: Firestore;

// Ensure all essential keys are present in the hardcoded config
if (
  !firebaseConfig.apiKey ||
  !firebaseConfig.authDomain ||
  !firebaseConfig.projectId
) {
  console.error(
    "Firebase Hardcoded Configuration Error: One or more essential Firebase configuration values (apiKey, authDomain, projectId) are missing in the hardcoded firebaseConfig object in src/lib/firebase-config.ts."
  );
  // To prevent further errors, we don't initialize Firebase if essential config is missing
  // @ts-ignore app, auth, firestore will not be assigned and will remain undefined
} else {
  if (!getApps().length) {
    app = initializeApp(firebaseConfig);
  } else {
    app = getApps()[0];
  }
  auth = getAuth(app);
  firestore = getFirestore(app);
}

export { app, auth, firestore, Timestamp };
