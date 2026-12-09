/*
    H4X DEEP Firebase configuration.

    Replace the values below with the Web App configuration shown in:
    Firebase Console > Project settings > General > Your apps.

    Firebase web config is public client configuration. Never put a service
    account JSON, private key, database password or Admin SDK credential here.
*/

export const firebaseConfig = {
    apiKey: "YOUR_FIREBASE_WEB_API_KEY",
    authDomain: "YOUR_PROJECT_ID.firebaseapp.com",
    projectId: "YOUR_PROJECT_ID",
    storageBucket: "YOUR_PROJECT_ID.firebasestorage.app",
    messagingSenderId: "YOUR_MESSAGING_SENDER_ID",
    appId: "YOUR_FIREBASE_APP_ID"
};

/*
    After deploying the Firebase Function, paste its HTTPS URL here.
    Example:
    https://us-central1-YOUR_PROJECT_ID.cloudfunctions.net/upiLookup
*/
export const API_ENDPOINT = "YOUR_DEPLOYED_UPI_FUNCTION_URL";
