import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";

const firebaseConfig = {
    apiKey: "AIzaSyCpGX6N5Z4zBcrlgq37oEjb_ek1llNeThA",
    authDomain: "alpharot-e5307.firebaseapp.com",
    projectId: "alpharot-e5307",
    storageBucket: "alpharot-e5307.firebasestorage.app",
    messagingSenderId: "120070578542",
    appId: "1:120070578542:web:489ddb1869a414f89c217f",
    measurementId: "G-8H0RKGWKQQ"
};

const app = initializeApp(firebaseConfig);

export const auth = getAuth(app);

export const db = getFirestore(app);

export default app;
