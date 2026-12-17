import firebase from 'firebase/compat/app';
import 'firebase/compat/firestore';
import 'firebase/compat/storage';


// ■接続先は .env.local（本番は Netlify の環境変数）から読む。見本は .env.example
const firebaseConfig = JSON.parse(process.env.VUE_APP_FIREBASE_CONFIG || "{}");

firebase.initializeApp(firebaseConfig);

const db = firebase.firestore();
const storage = firebase.storage();

export { firebase, storage };
export default db;