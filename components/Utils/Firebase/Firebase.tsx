import { useEffect, useState } from "react";
import { getApp, getApps, initializeApp } from "firebase/app";
import { getFirestore, type Firestore } from "firebase/firestore";
import {
  createUserWithEmailAndPassword,
  getAuth,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  sendPasswordResetEmail,
  signOut,
  type User,
  GoogleAuthProvider,
  signInWithPopup,
  type Auth,
} from "firebase/auth";

const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY || "",
  authDomain: "progresspal-fb266.firebaseapp.com",
  projectId: "progresspal-fb266",
  storageBucket: "progresspal-fb266.appspot.com",
  messagingSenderId: "660604516688",
  appId: "1:660604516688:web:7daa3f2ffe09b3a1a8d455",
  measurementId: "G-G8HZMMD2KV",
};

// Firebase browser services are initialized only in the browser. Next.js imports
// this module during server-side rendering and static page generation as well.
const app = typeof window !== "undefined"
  ? (getApps().length ? getApp() : initializeApp(firebaseConfig))
  : null;
export const db = app ? getFirestore(app) : (null as unknown as Firestore);
export const auth = app ? getAuth(app) : (null as unknown as Auth);
export default db;

export function signUp(email: string, password: string) {
  return createUserWithEmailAndPassword(auth, email, password);
}

export function logIn(email: string, password: string) {
  return signInWithEmailAndPassword(auth, email, password);
}

export function resetPassword(email: string) {
  return sendPasswordResetEmail(auth, email);
}

export function Logout() {
  return signOut(auth);
}

export function googleAuth() {
  return signInWithPopup(auth, new GoogleAuthProvider());
}

export function UseAuth() {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  useEffect(() => onAuthStateChanged(auth, setCurrentUser), []);
  return currentUser;
}
