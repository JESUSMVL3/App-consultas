import { initializeApp } from 'firebase/app';
import { getDatabase } from 'firebase/database';

const firebaseConfig = {
  apiKey: "AIzaSyCCZDD-tlpF6-q_PyK6jgvVBA6RCtCnCFU",
  authDomain: "consulta-9102f.firebaseapp.com",
  databaseURL: "https://consulta-9102f-default-rtdb.firebaseio.com",
  projectId: "consulta-9102f",
  storageBucket: "consulta-9102f.appspot.com",  // Cambiado a .appspot.com
  messagingSenderId: "226346818554",
  appId: "1:226346818554:web:0561f264188904fc2b2243"
};

// Inicializa Firebase
const app = initializeApp(firebaseConfig);
const database = getDatabase(app);

export { database };