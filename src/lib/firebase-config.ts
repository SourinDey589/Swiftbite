
import { initializeApp, getApps, FirebaseApp } from "firebase/app";
import { getAuth, Auth } from "firebase/auth";
import { getFirestore, Firestore, Timestamp } from "firebase/firestore";

const essentialClientVars = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
};

let hasConfigError = false;
const errorMessageParts: string[] = [
  "Firebase Configuration Error: One or more essential Firebase environment variables are missing or undefined:"
];
const missingVarNames: string[] = [];

if (!essentialClientVars.apiKey) {
  missingVarNames.push("NEXT_PUBLIC_FIREBASE_API_KEY");
  hasConfigError = true;
}
if (!essentialClientVars.authDomain) {
  missingVarNames.push("NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN");
  hasConfigError = true;
}
if (!essentialClientVars.projectId) {
  missingVarNames.push("NEXT_PUBLIC_FIREBASE_PROJECT_ID");
  hasConfigError = true;
}

if (hasConfigError) {
  errorMessageParts.push(...missingVarNames.map(name => `- ${name}`));
  errorMessageParts.push(
    "Please ensure your .env file (located at the root of your project) is correctly set up with all required NEXT_PUBLIC_FIREBASE_ variables."
  );
  errorMessageParts.push(
    "VERY IMPORTANT: You MUST restart your Next.js development server (e.g., stop and then rerun `npm run dev` or `yarn dev`) after creating or modifying the .env file for the changes to take effect."
  );
  console.error(errorMessageParts.join("\n"));
}

const firebaseConfig = {
  apiKey: essentialClientVars.apiKey,
  authDomain: essentialClientVars.authDomain,
  projectId: essentialClientVars.projectId,
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
  measurementId: process.env.NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID,
};

let app: FirebaseApp;
let auth: Auth;
let firestore: Firestore;

// Initialize Firebase App only if essential configurations are present and no error was logged.
// This helps prevent further Firebase SDK errors if the config is incomplete.
// @ts-ignore app might be used before assignment if config is missing
if (!hasConfigError && essentialClientVars.apiKey && essentialClientVars.authDomain && essentialClientVars.projectId) {
  if (!getApps().length) {
    app = initializeApp(firebaseConfig);
  } else {
    app = getApps()[0];
  }
  auth = getAuth(app);
  firestore = getFirestore(app);
} else if (!hasConfigError) {
  // This case implies essentialClientVars were truthy but hasConfigError was somehow not set.
  // Log a general error that Firebase couldn't initialize, but the specific missing var check failed.
   console.error("Firebase Initialization Failed: Could not initialize Firebase App, Auth, and Firestore due to an unexpected issue with configuration variable checks, even though no specific variables were flagged as missing. Please verify all NEXT_PUBLIC_FIREBASE_ variables in your .env file and restart your server.");
}


export { app, auth, firestore, Timestamp };
