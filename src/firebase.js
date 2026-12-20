
import { initializeApp } from "firebase/app";
import {
  getAuth,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  onAuthStateChanged
} from "firebase/auth";

import {
  getFirestore,
  doc,
  setDoc,
  getDoc
} from "firebase/firestore";

// GANTI KONFIGURASI INI DENGAN KONFIGURASI FIREBASE MILIKMU.
const firebaseConfig = {
  apiKey: "ISI_API_KEY",
  authDomain: "ISI_PROJECT_ID.firebaseapp.com",
  projectId: "ISI_PROJECT_ID",
  storageBucket: "ISI_PROJECT_ID.firebasestorage.app",
  messagingSenderId: "ISI_SENDER_ID",
  appId: "ISI_APP_ID"
};

const app = initializeApp(firebaseConfig);

export const auth = getAuth(app);
export const db = getFirestore(app);

export async function registerPlayer(email, password) {
  const result = await createUserWithEmailAndPassword(
    auth,
    email,
    password
  );

  await setDoc(doc(db, "players", result.user.uid), {
    email: result.user.email,
    score: 0,
    level: 1,
    createdAt: new Date().toISOString()
  });

  return result.user;
}

export async function loginPlayer(email, password) {
  const result = await signInWithEmailAndPassword(
    auth,
    email,
    password
  );

  return result.user;
}

export async function logoutPlayer() {
  return signOut(auth);
}

export function watchLogin(callback) {
  return onAuthStateChanged(auth, callback);
}

export async function savePlayerScore(user, score, level) {
  if (!user) return;

  await setDoc(
    doc(db, "players", user.uid),
    {
      email: user.email,
      score,
      level,
      updatedAt: new Date().toISOString()
    },
    { merge: true }
  );
}

export async function getPlayerData(user) {
  if (!user) return null;

  const snapshot = await getDoc(
    doc(db, "players", user.uid)
  );

  return snapshot.exists() ? snapshot.data() : null;
}
