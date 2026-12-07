import { useEffect, useState } from "react";
import { getApp, getApps, initializeApp } from "firebase/app";
import { getFirestore } from "firebase/firestore";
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
} from "firebase/auth";

const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: "progresspal-fb266.firebaseapp.com",
  projectId: "progresspal-fb266",
  storageBucket: "progresspal-fb266.appspot.com",
  messagingSenderId: "660604516688",
  appId: "1:660604516688:web:7daa3f2ffe09b3a1a8d455",
  measurementId: "G-G8HZMMD2KV",
};

const app = getApps().length ? getApp() : initializeApp(firebaseConfig);
export const db = getFirestore(app);
export const auth = getAuth(app);
export default db;

export function signUp(email: string, password: string) {
  return createUserWithEmailAndPassword(auth, email, password);
}

export function logIn(email: string, password: string) {
  return signInWithEmailAndPassword(auth, email, password);
}

export function resetPassword(email: string) {\n  return sendPasswordResetEmail(auth, email);\n}\n\nexport function Logout() {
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
