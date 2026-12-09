# Cloud Functions

Runtime: Node.js 20

Install:
```bash
npm install
```

Deploy from project root:
```bash
firebase deploy --only functions
```

Functions:
- `createApiKey` — authenticated API key creation
- `setApiKeyStatus` — authenticated key enable/disable
- `upiLookup` — API-key protected sandbox lookup

This backend intentionally returns fictional sandbox data only. It does not query real UPI identity databases.
