/*
    H4X DEEP Firebase configuration.

    Replace the values below with the Web App configuration shown in:
    Firebase Console > Project settings > General > Your apps.

    Firebase web config is public client configuration. Never put a service
    account JSON, private key, database password or Admin SDK credential here.
*/

const firebaseConfig = {
  apiKey: "AIzaSyCPEHxqTNOeFj7f4L9nNhXVqX1G_bQb2-M",
  authDomain: "api-14645.firebaseapp.com",
  projectId: "api-14645",
  storageBucket: "api-14645.firebasestorage.app",
  messagingSenderId: "399519506774",
  appId: "1:399519506774:web:368cb4f05704a9096f36f7",
  measurementId: "G-6GGNNX3HN4"
};

/*
    After deploying the Firebase Function, paste its HTTPS URL here.
    Example:
    https://us-central1-YOUR_PROJECT_ID.cloudfunctions.net/upiLookup
*/
export const API_ENDPOINT = "YOUR_DEPLOYED_UPI_FUNCTION_URL";
