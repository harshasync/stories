import { initializeApp } from "firebase/app";
import { getAnalytics } from "firebase/analytics";

const firebaseConfig = {
  apiKey: "AIzaSyDX62kQHang5k-UrVNbjM4DQrBcRxiSgmo",
  authDomain: "harshabooks.firebaseapp.com",
  projectId: "harshabooks",
  storageBucket: "harshabooks.firebasestorage.app",
  messagingSenderId: "74109478687",
  appId: "1:74109478687:web:b555b903e41c54cad0f22a",
  measurementId: "G-5ZCF5JT7Y7",
};

export const app = initializeApp(firebaseConfig);
export const analytics =
  typeof window !== "undefined" ? getAnalytics(app) : null;
