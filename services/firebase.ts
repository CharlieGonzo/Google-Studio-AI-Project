import { initializeApp } from 'firebase/app';
import { 
  getAuth, 
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  updateProfile,
  signOut as firebaseSignOut
} from 'firebase/auth';
import { 
  getFirestore, 
  collection, 
  addDoc, 
  setDoc,
  doc,
  query, 
  where, 
  onSnapshot, 
  serverTimestamp,
  Timestamp
} from 'firebase/firestore';
import { Interaction, UserProfile } from '../types';
import { User } from 'firebase/auth';

// Helper for safe environment variable access (works in browser & Node/Builds)
const getEnv = (key: string) => {
  // @ts-ignore: Handle Vite/Modern browsers
  if (typeof import.meta !== 'undefined' && import.meta.env && import.meta.env[key]) {
    // @ts-ignore
    return import.meta.env[key];
  }
  // Handle Webpack/Node
  if (typeof process !== 'undefined' && process.env && process.env[key]) {
    return process.env[key];
  }
  return '';
};

// Configuration loaded from environment variables
const firebaseConfig = {
    apiKey: getEnv('VITE_apiKey'),
  authDomain: getEnv('VITE_authDomain'),
  projectId: getEnv('VITE_projectId'),
  storageBucket: getEnv('VITE_storageBucket'),
  messagingSenderId: getEnv('VITE_messagingSenderId'),
  appId: getEnv('VITE_appId'),
  measurementId: getEnv('VITE_measurementId') 
};

export const isFirebaseConfigured = !!firebaseConfig.apiKey;

let app;
let auth: any;
let db: any;

// Only initialize if config is present to avoid "auth/invalid-api-key" crash
if (isFirebaseConfigured) {
  try {
    app = initializeApp(firebaseConfig);
    auth = getAuth(app);
    db = getFirestore(app);
  } catch (error) {
    console.error("Failed to initialize Firebase:", error);
  }
}

export { auth, db };

// Auth Helpers

export const signUpWithEmail = async (email: string, password: string, displayName: string) => {
  if (!auth) throw new Error("Firebase is not configured.");
  try {
    const userCredential = await createUserWithEmailAndPassword(auth, email, password);
    await updateProfile(userCredential.user, { displayName });
    await syncUser(userCredential.user);
    return userCredential.user;
  } catch (error) {
    console.error("Error signing up:", error);
    throw error;
  }
};

export const signInWithEmail = async (email: string, password: string) => {
  if (!auth) throw new Error("Firebase is not configured.");
  try {
    const userCredential = await signInWithEmailAndPassword(auth, email, password);
    await syncUser(userCredential.user);
    return userCredential.user;
  } catch (error) {
    console.error("Error signing in:", error);
    throw error;
  }
};

export const signOut = () => {
  if (!auth) return Promise.resolve();
  return firebaseSignOut(auth);
};

// Firestore Helpers

export const syncUser = async (user: User) => {
  if (!db) return;
  const userRef = doc(db, 'users', user.uid);
  const userData: UserProfile = {
    uid: user.uid,
    email: user.email,
    displayName: user.displayName,
    createdAt: serverTimestamp() as Timestamp
  };
  
  await setDoc(userRef, userData, { merge: true });
};

export const logInteraction = async (
  userId: string, 
  prompt: string, 
  response: string, 
  sessionId: string,
  title?: string
) => {
  if (!db) return;
  const interactionsRef = collection(db, 'sessions');
  
  await addDoc(interactionsRef, {
    userId,
    prompt,
    response,
    createdAt: serverTimestamp(),
    metadata: {
      sessionId,
      title: title || 'Untitled',
      model: 'gemini-2.5-flash'
    }
  });
};

export const subscribeToInteractions = (userId: string, callback: (interactions: Interaction[]) => void) => {
  if (!db) return () => {}; // Return no-op unsubscribe
  
  const q = query(
    collection(db, 'sessions'),
    where('userId', '==', userId)
  );

  return onSnapshot(q, (snapshot) => {
    const interactions = snapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    })) as Interaction[];

    interactions.sort((a, b) => {
      const timeA = a.createdAt?.seconds ?? Date.now() / 1000;
      const timeB = b.createdAt?.seconds ?? Date.now() / 1000;
      return timeA - timeB;
    });

    callback(interactions);
  });
};
