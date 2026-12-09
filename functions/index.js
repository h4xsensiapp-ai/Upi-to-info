const { onRequest } = require("firebase-functions/v2/https");
const { defineSecret } = require("firebase-functions/params");
const admin = require("firebase-admin");
const crypto = require("crypto");
const cors = require("cors");

admin.initializeApp();

const db = admin.firestore();
const corsHandler = cors({
    origin: true,
    methods: ["POST", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization", "X-API-Key"]
});

const DAILY_LIMIT = 1000;
const TOTAL_LIMIT = 100000;
const MAX_BODY_BYTES = 10 * 1024;

function sendJson(res, status, payload) {
    res.status(status).set("Cache-Control", "no-store").json(payload);
}

function sha256(value) {
    return crypto.createHash("sha256").update(value).digest("hex");
}

function getBearerToken(req) {
    const header = req.get("Authorization") || "";
    return header.startsWith("Bearer ") ? header.slice(7) : "";
}

async function requireUser(req) {
    const token = getBearerToken(req);
    if (!token) {
        const error = new Error("Authentication required.");
        error.status = 401;
        throw error;
    }

    try {
        return await admin.auth().verifyIdToken(token);
    } catch (error) {
        const authError = new Error("Invalid or expired login session.");
        authError.status = 401;
        throw authError;
    }
}

function checkMethod(req, res) {
    if (req.method === "OPTIONS") {
        res.status(204).send("");
        return false;
    }

    if (req.method !== "POST") {
        sendJson(res, 405, { error: "Method not allowed. Use POST." });
        return false;
    }

    const length = Number(req.get("content-length") || 0);
    if (length > MAX_BODY_BYTES) {
        sendJson(res, 413, { error: "Request body is too large." });
        return false;
    }

    return true;
}

exports.createApiKey = onRequest({ region: "us-central1", cors: true }, async (req, res) => {
    corsHandler(req, res, async () => {
        if (!checkMethod(req, res)) return;

        try {
            const user = await requireUser(req);
            const label = String(req.body?.label || "My API key").trim().slice(0, 40);
            const rawKey = `h4x_${crypto.randomBytes(32).toString("hex")}`;
            const keyHash = sha256(rawKey);
            const keyRef = db.collection("apiKeys").doc(keyHash);

            await keyRef.create({
                ownerUid: user.uid,
                label: label || "My API key",
                keyHash,
                status: "active",
                createdAt: admin.firestore.FieldValue.serverTimestamp(),
                requestCount: 0,
                dailyLimit: DAILY_LIMIT,
                totalLimit: TOTAL_LIMIT
            });

            sendJson(res, 201, {
                success: true,
                apiKey: rawKey,
                message: "Copy this key now. It will not be displayed again."
            });
        } catch (error) {
            sendJson(res, error.status || 500, { error: error.message || "Server error." });
        }
    });
});

exports.setApiKeyStatus = onRequest({ region: "us-central1", cors: true }, async (req, res) => {
    corsHandler(req, res, async () => {
        if (!checkMethod(req, res)) return;

        try {
            const user = await requireUser(req);
            const keyId = String(req.body?.keyId || "");
            const status = String(req.body?.status || "");

            if (!/^[a-f0-9]{64}$/.test(keyId) || !["active", "disabled"].includes(status)) {
                return sendJson(res, 400, { error: "Invalid key ID or status." });
            }

            const ref = db.collection("apiKeys").doc(keyId);
            const snapshot = await ref.get();

            if (!snapshot.exists || snapshot.data().ownerUid !== user.uid) {
                return sendJson(res, 404, { error: "API key not found." });
            }

            await ref.update({
                status,
                updatedAt: admin.firestore.FieldValue.serverTimestamp()
            });

            sendJson(res, 200, { success: true, status });
        } catch (error) {
            sendJson(res, error.status || 500, { error: error.message || "Server error." });
        }
    });
});

exports.upiLookup = onRequest({ region: "us-central1", cors: true }, async (req, res) => {
    corsHandler(req, res, async () => {
        if (!checkMethod(req, res)) return;

        let ownerUid = null;
        let upiId = "";
        let logStatus = "error";
        let logMessage = "Request failed.";
        let keyHash = null;

        try {
            const rawKey = String(req.get("X-API-Key") || "");
            upiId = String(req.body?.upiId || "").trim().toLowerCase();

            if (!rawKey || rawKey.length > 100) {
                const error = new Error("A valid X-API-Key header is required.");
                error.status = 401;
                throw error;
            }

            if (!/^[a-z0-9._-]{2,80}@[a-z0-9.-]{2,40}$/.test(upiId)) {
                const error = new Error("Invalid UPI ID format.");
                error.status = 400;
                throw error;
            }

            keyHash = sha256(rawKey);
            const keyRef = db.collection("apiKeys").doc(keyHash);
            const keySnapshot = await keyRef.get();

            if (!keySnapshot.exists) {
                const error = new Error("API key is not valid.");
                error.status = 401;
                throw error;
            }

            const keyData = keySnapshot.data();
            ownerUid = keyData.ownerUid;

            if (keyData.status !== "active") {
                const error = new Error("API key is disabled.");
                error.status = 403;
                throw error;
            }

            const usageRef = db.collection("usage").doc(ownerUid);
            const todayKey = new Date().toISOString().slice(0, 10);
            const dailyRef = usageRef.collection("days").doc(todayKey);

            await db.runTransaction(async (transaction) => {
                const [keyDoc, dailyDoc, usageDoc] = await Promise.all([
                    transaction.get(keyRef),
                    transaction.get(dailyRef),
                    transaction.get(usageRef)
                ]);

                if (!keyDoc.exists || keyDoc.data().status !== "active") {
                    const error = new Error("API key is disabled or missing.");
                    error.status = 403;
                    throw error;
                }

                const dailyCount = dailyDoc.exists ? Number(dailyDoc.data().count || 0) : 0;
                const totalCount = usageDoc.exists ? Number(usageDoc.data().totalCount || 0) : 0;

                if (dailyCount >= DAILY_LIMIT || totalCount >= TOTAL_LIMIT) {
                    const error = new Error("API usage limit reached.");
                    error.status = 429;
                    throw error;
                }

                transaction.set(dailyRef, {
                    count: dailyCount + 1,
                    updatedAt: admin.firestore.FieldValue.serverTimestamp()
                }, { merge: true });

                transaction.set(usageRef, {
                    totalCount: totalCount + 1,
                    updatedAt: admin.firestore.FieldValue.serverTimestamp()
                }, { merge: true });

                transaction.update(keyRef, {
                    requestCount: admin.firestore.FieldValue.increment(1),
                    lastUsedAt: admin.firestore.FieldValue.serverTimestamp()
                });
            });

            const demoRecords = {
                "demo@upi": {
                    upiId: "demo@upi",
                    provider: "H4X DEEP Sandbox",
                    verified: true,
                    dataType: "fictional_demo_record"
                },
                "shop@upi": {
                    upiId: "shop@upi",
                    provider: "H4X DEEP Sandbox",
                    verified: true,
                    dataType: "fictional_demo_record"
                }
            };

            const record = demoRecords[upiId] || null;
            logStatus = "success";
            logMessage = record ? "Sandbox record found." : "No sandbox record found.";

            sendJson(res, 200, {
                success: true,
                mode: "sandbox",
                upiId,
                found: Boolean(record),
                data: record,
                message: logMessage,
                privacyNotice: "This endpoint does not disclose real account-holder identity or bank information."
            });
        } catch (error) {
            logStatus = "error";
            logMessage = error.message || "Request failed.";
            sendJson(res, error.status || 500, { success: false, error: logMessage });
        } finally {
            if (ownerUid) {
                try {
                    await db.collection("requestLogs").add({
                        ownerUid,
                        upiId: upiId.slice(0, 100),
                        keyHash,
                        status: logStatus,
                        message: logMessage.slice(0, 180),
                        createdAt: admin.firestore.FieldValue.serverTimestamp()
                    });
                } catch (logError) {
                    console.error("Could not write request log:", logError);
                }
            }
        }
    });
});
