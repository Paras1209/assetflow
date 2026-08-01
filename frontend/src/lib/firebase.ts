import { initializeApp } from 'firebase/app';
import { getAuth, connectAuthEmulator } from 'firebase/auth';
import { getFirestore, connectFirestoreEmulator } from 'firebase/firestore';
import { getStorage, connectStorageEmulator } from 'firebase/storage';

// Firebase configuration for demo / local / production environment
const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || 'demo-key',
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || 'demo-assetflow.firebaseapp.com',
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || 'demo-assetflow',
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || 'demo-assetflow.appspot.com',
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || '000000000000',
  appId: import.meta.env.VITE_FIREBASE_APP_ID || '1:000000000000:web:demo'
};

// Initialize Firebase App
const app = initializeApp(firebaseConfig);

// Initialize Firebase Services
export const auth = getAuth(app);
export const db = getFirestore(app);
export const storage = getStorage(app);

// Check if Local Emulators should be used
const isEmulatorEnv = import.meta.env.VITE_USE_FIREBASE_EMULATOR === 'true' ||
  (firebaseConfig.projectId && firebaseConfig.projectId.startsWith('demo-'));

if (isEmulatorEnv) {
  const host = import.meta.env.VITE_FIREBASE_EMULATOR_HOST || 'localhost';
  const authPort = Number(import.meta.env.VITE_FIREBASE_AUTH_EMULATOR_PORT) || 9099;
  const firestorePort = Number(import.meta.env.VITE_FIREBASE_FIRESTORE_EMULATOR_PORT) || 8080;
  const storagePort = Number(import.meta.env.VITE_FIREBASE_STORAGE_EMULATOR_PORT) || 9199;

  // Connect Firebase Auth SDK to Local Emulator
  connectAuthEmulator(auth, `http://${host}:${authPort}`, { disableWarnings: true });

  // Connect Firestore SDK to Local Emulator
  connectFirestoreEmulator(db, host, firestorePort);

  // Connect Cloud Storage SDK to Local Emulator
  connectStorageEmulator(storage, host, storagePort);

  console.log(`[Firebase] Connected to Local Emulators (Project: ${firebaseConfig.projectId})`);
}

export default app;
