import { initializeApp } from 'firebase/app'
import { getFirestore } from 'firebase/firestore'
import { getAuth } from 'firebase/auth'

const firebaseConfig = {
  apiKey: "AIzaSyDZAL1vOAcw_POwvHOZBexraMftsGxARhs",
  authDomain: "sunday-school-attendance-10b13.firebaseapp.com",
  projectId: "sunday-school-attendance-10b13",
  storageBucket: "sunday-school-attendance-10b13.firebasestorage.app",
  messagingSenderId: "225174268220",
  appId: "1:225174268220:web:3d26f0e9c2d3b3a8455639",
}

const app = initializeApp(firebaseConfig)
export const db = getFirestore(app)
export const auth = getAuth(app)