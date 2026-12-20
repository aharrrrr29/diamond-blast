// Import the functions you need from the SDKs you need
import { initializeApp } from "firebase/app";
import { getAnalytics } from "firebase/analytics";
// TODO: Add SDKs for Firebase products that you want to use
// https://firebase.google.com/docs/web/setup#available-libraries

// Your web app's Firebase configuration
// For Firebase JS SDK v7.20.0 and later, measurementId is optional
const firebaseConfig = {
  apiKey: "AIzaSyC9no-EAYwDikPvGCd2QkvGSNp0TS7XU3U",
  authDomain: "diamond-blast-5b79d.firebaseapp.com",
  projectId: "diamond-blast-5b79d",
  storageBucket: "diamond-blast-5b79d.firebasestorage.app",
  messagingSenderId: "756391202436",
  appId: "1:756391202436:web:bd8a4d7cc59b774a603cd1",
  measurementId: "G-PH8PNRCGQV"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const analytics = getAnalytics(app);
