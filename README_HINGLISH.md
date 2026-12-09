# H4X DEEP UPI INFO API — GitHub Pages + Firebase

**Owner:** @h4xdeep  
**Channel:** @h4xsensi

Ye project GitHub Pages par frontend aur Firebase Cloud Functions par backend chalane ke liye banaya gaya hai. HTML, CSS aur JavaScript files readable multi-line format mein hain.

## Important limitation

Ye project **sandbox/demo API** hai. Ye kisi real UPI ID ka account-holder name, phone number, bank account, address ya private identity data retrieve nahi karta. `demo@upi` aur `shop@upi` fictional sample records hain. Real UPI identity lookup ke liye unauthorized scraping ya private data access implement nahi kiya gaya hai.

## Project files

- `index.html` — dashboard UI
- `assets/style.css` — responsive design
- `assets/app.js` — frontend logic
- `assets/firebase-config.js` — Firebase web configuration
- `functions/index.js` — secure Firebase backend
- `firestore.rules` — owner-only read rules
- `database.rules.json` — Realtime Database deny-by-default rules
- `firebase.json` — Firebase deployment configuration

## A. Firebase setup (one-time)

1. Firebase Console open karo: https://console.firebase.google.com/
2. New project banao.
3. Project ke andar Web App add karo.
4. Web App config se `apiKey`, `projectId`, `messagingSenderId`, `appId` copy karo.
5. `assets/firebase-config.js` open karke placeholder values replace karo.
6. Firebase Authentication > Sign-in method mein **Email/Password** enable karo.
7. Firestore Database create karo. Production mode select kar sakte ho; rules deployment included hai.

Firebase project banana aur web config copy karna account-specific step hai. Code bina tumhare Firebase project ke valid project credentials create nahi kar sakta.

## B. Termux se Firebase backend deploy

Termux mein:

```bash
pkg update -y
pkg install nodejs-lts git -y
npm install -g firebase-tools
```

Project folder mein jao, phir:

```bash
cd H4X_DEEP_UPI_INFO_API
firebase login
firebase use --add
```

Prompt par apna Firebase project select karo aur alias `default` rakho.

Functions dependencies install karo:

```bash
cd functions
npm install
cd ..
```

Backend aur Firestore rules deploy karo:

```bash
firebase deploy --only functions,firestore:rules
```

Firebase Cloud Functions deployment ke liye project par billing plan upgrade (Blaze) required ho sakta hai. Deployment se pehle Firebase console mein current billing requirement check karo.

Deploy ke baad Firebase CLI teen HTTPS function URLs show karega:
- `createApiKey`
- `setApiKeyStatus`
- `upiLookup`

`assets/firebase-config.js` mein `API_ENDPOINT` ko `upiLookup` URL se replace karo. Frontend ke API key management calls URL ke last segment ko `createApiKey` aur `setApiKeyStatus` se replace karte hain, isliye function URLs same region/project mein deploy hone chahiye. Is project mein teeno functions same region mein deploy hote hain.

## C. GitHub Pages

1. GitHub par repository banao.
2. Is project ke files repository ke root mein upload/push karo.
3. Repository Settings > Pages kholo.
4. Build and deployment mein **Deploy from a branch** choose karo.
5. Branch `main`, folder `/ (root)` select karo.
6. Save karo. GitHub Pages ka public URL Pages settings mein dikhega.

GitHub Pages static HTML/CSS/JS host karta hai; ye PHP ya Node backend execute nahi karta. Backend Firebase par run hota hai.

## D. API usage

Request:

```bash
curl -X POST "YOUR_UPILOOKUP_FUNCTION_URL" \
  -H "Content-Type: application/json" \
  -H "X-API-Key: YOUR_API_KEY" \
  -d '{"upiId":"demo@upi"}'
```

Allowed demo IDs:
- `demo@upi`
- `shop@upi`

Any other syntactically valid ID returns `found: false`.

## E. Security notes

- Firebase Admin SDK is used only in Cloud Functions.
- API keys are random and stored as SHA-256 hashes.
- Firestore client writes are denied.
- Users can read only their own key and log documents.
- API quotas are enforced transactionally.
- Do not upload service-account JSON or private credentials to GitHub.
- Firebase web config is client-side configuration, but still configure Firebase Authentication and API restrictions where appropriate.
- Set Firebase budget alerts and monitor function usage.

## Troubleshooting

**Firebase config pending:** Edit `assets/firebase-config.js`.

**Missing or insufficient permissions:** Deploy `firestore.rules` and ensure the user is signed in.

**API key request fails:** Deploy Functions and set the correct `API_ENDPOINT`.

**Function deploy fails:** Check Node.js version, Firebase CLI login, selected project, billing status and `functions/package.json`.

**GitHub Pages shows 404:** Confirm `index.html` is in the selected branch and root folder.
