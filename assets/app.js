import { initializeApp } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js";
import {
    getAuth,
    createUserWithEmailAndPassword,
    signInWithEmailAndPassword,
    signOut,
    onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js";
import {
    getFirestore,
    collection,
    query,
    where,
    orderBy,
    limit,
    getDocs
} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";
import { firebaseConfig, API_ENDPOINT } from "./firebase-config.js";

const configReady = firebaseConfig.apiKey !== "YOUR_FIREBASE_WEB_API_KEY"
    && firebaseConfig.projectId !== "YOUR_PROJECT_ID";

let app = null;
let auth = null;
let db = null;
let currentUser = null;
let latestNewKey = "";

if (configReady) {
    app = initializeApp(firebaseConfig);
    auth = getAuth(app);
    db = getFirestore(app);
    document.getElementById("project-name").textContent = firebaseConfig.projectId;
    document.getElementById("endpoint-state").textContent =
        API_ENDPOINT.startsWith("https://") ? "Configured" : "Not configured";
    onAuthStateChanged(auth, async (user) => {
        currentUser = user;
        updateAuthUI();
        if (user) {
            await loadDashboardData();
        } else {
            clearDashboard();
        }
    });
} else {
    document.getElementById("auth-message").textContent =
        "Firebase config pending: edit assets/firebase-config.js first.";
}

function setMessage(id, message, isError = false) {
    const element = document.getElementById(id);
    element.textContent = message;
    element.style.color = isError ? "#ff7185" : "#37d6a0";
}

function updateAuthUI() {
    document.getElementById("auth-status").textContent = currentUser
        ? currentUser.email
        : "Not connected";
    document.getElementById("account-email").textContent = currentUser
        ? currentUser.email
        : "Not signed in";
    document.getElementById("signout-button").hidden = !currentUser;
}

function clearDashboard() {
    document.getElementById("stat-keys").textContent = "—";
    document.getElementById("stat-today").textContent = "—";
    document.getElementById("stat-total").textContent = "—";
    document.getElementById("keys-table").innerHTML =
        '<tr><td colspan="4" class="empty-cell">Sign in to load your keys.</td></tr>';
    document.getElementById("logs-table").innerHTML =
        '<tr><td colspan="4" class="empty-cell">Sign in to load request logs.</td></tr>';
}

window.signInUser = async function () {
    if (!auth) return setMessage("auth-message", "Firebase config is not set.", true);
    const email = document.getElementById("email").value.trim();
    const password = document.getElementById("password").value;
    if (!email || !password) return setMessage("auth-message", "Enter email and password.", true);

    try {
        await signInWithEmailAndPassword(auth, email, password);
        setMessage("auth-message", "Signed in successfully.");
    } catch (error) {
        setMessage("auth-message", error.message, true);
    }
};

window.createAccount = async function () {
    if (!auth) return setMessage("auth-message", "Firebase config is not set.", true);
    const email = document.getElementById("email").value.trim();
    const password = document.getElementById("password").value;
    if (!email || password.length < 6) {
        return setMessage("auth-message", "Enter a valid email and password of at least 6 characters.", true);
    }

    try {
        await createUserWithEmailAndPassword(auth, email, password);
        setMessage("auth-message", "Account created. You are signed in.");
    } catch (error) {
        setMessage("auth-message", error.message, true);
    }
};

window.signOutUser = async function () {
    if (auth) await signOut(auth);
};

window.showPage = function (pageName) {
    document.querySelectorAll(".page").forEach((page) => page.classList.remove("active"));
    document.querySelectorAll(".nav-link").forEach((button) => button.classList.remove("active"));

    const page = document.getElementById(`page-${pageName}`);
    if (page) page.classList.add("active");

    const nav = document.querySelector(`[data-page="${pageName}"]`);
    if (nav) nav.classList.add("active");

    const titles = {
        overview: "Overview",
        keys: "API Keys",
        playground: "Playground",
        docs: "Documentation",
        logs: "Request Logs",
        account: "Account"
    };
    document.getElementById("page-title").textContent = titles[pageName] || "Dashboard";
    document.getElementById("sidebar").classList.remove("open");
};

window.toggleSidebar = function () {
    document.getElementById("sidebar").classList.toggle("open");
};

function getFunctionUrl(functionName) {
    return API_ENDPOINT.replace(/\\/upiLookup\\/?$/, `/${functionName}`);
}

window.createApiKey = async function () {
    if (!currentUser) return alert("Please sign in first.");

    try {
        const token = await currentUser.getIdToken();
        const response = await fetch(getFunctionUrl("createApiKey"), {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "Authorization": `Bearer ${token}`
            },
            body: JSON.stringify({ label: "My API key" })
        });

        const result = await response.json();
        if (!response.ok) throw new Error(result.error || "Could not create API key.");

        latestNewKey = result.apiKey;
        document.getElementById("new-key-value").textContent = latestNewKey;
        document.getElementById("new-key-box").hidden = false;
        await loadDashboardData();
    } catch (error) {
        alert(error.message);
    }
};

window.copyNewKey = async function () {
    if (!latestNewKey) return;
    await navigator.clipboard.writeText(latestNewKey);
    alert("API key copied. Store it safely; it will not be shown again.");
};

window.loadDashboardData = async function () {
    if (!currentUser || !db) return;

    try {
        const uid = currentUser.uid;
        const keysQuery = query(
            collection(db, "apiKeys"),
            where("ownerUid", "==", uid),
            orderBy("createdAt", "desc"),
            limit(50)
        );
        const logsQuery = query(
            collection(db, "requestLogs"),
            where("ownerUid", "==", uid),
            orderBy("createdAt", "desc"),
            limit(50)
        );

        const [keySnapshot, logSnapshot] = await Promise.all([
            getDocs(keysQuery),
            getDocs(logsQuery)
        ]);

        document.getElementById("stat-keys").textContent = keySnapshot.size;
        document.getElementById("stat-total").textContent = logSnapshot.size;
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        const todayCount = logSnapshot.docs.filter((doc) => {
            const date = doc.data().createdAt?.toDate?.();
            return date && date >= today;
        }).length;
        document.getElementById("stat-today").textContent = todayCount;

        renderKeys(keySnapshot.docs);
        renderLogs(logSnapshot.docs);
    } catch (error) {
        console.error(error);
        alert(`Dashboard data load failed: ${error.message}`);
    }
};

function renderKeys(documents) {
    const tbody = document.getElementById("keys-table");
    if (!documents.length) {
        tbody.innerHTML = '<tr><td colspan="4" class="empty-cell">No API keys created yet.</td></tr>';
        return;
    }

    tbody.innerHTML = documents.map((document) => {
        const data = document.data();
        const date = data.createdAt?.toDate?.().toLocaleString() || "—";
        const status = data.status || "active";
        const safeId = document.id.replace(/[^a-zA-Z0-9_-]/g, "");
        return `
            <tr>
                <td>${escapeHTML(data.label || "API key")}</td>
                <td><span class="status-pill">${escapeHTML(status)}</span></td>
                <td>${escapeHTML(date)}</td>
                <td><button class="button button-outline button-small" onclick="toggleKeyStatus('${safeId}', '${status}')">${status === "active" ? "Disable" : "Enable"}</button></td>
            </tr>
        `;
    }).join("");
}

function renderLogs(documents) {
    const tbody = document.getElementById("logs-table");
    if (!documents.length) {
        tbody.innerHTML = '<tr><td colspan="4" class="empty-cell">No request activity yet.</td></tr>';
        return;
    }

    tbody.innerHTML = documents.map((document) => {
        const data = document.data();
        const date = data.createdAt?.toDate?.().toLocaleString() || "—";
        return `
            <tr>
                <td>${escapeHTML(date)}</td>
                <td>${escapeHTML(data.upiId || "—")}</td>
                <td>${escapeHTML(data.status || "—")}</td>
                <td>${escapeHTML(data.message || "—")}</td>
            </tr>
        `;
    }).join("");
}

function escapeHTML(value) {
    return String(value).replace(/[&<>"']/g, (character) => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    })[character]);
}

window.toggleKeyStatus = async function (keyId, currentStatus) {
    if (!currentUser) return;
    try {
        const token = await currentUser.getIdToken();
        const response = await fetch(getFunctionUrl("setApiKeyStatus"), {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "Authorization": `Bearer ${token}`
            },
            body: JSON.stringify({
                keyId,
                status: currentStatus === "active" ? "disabled" : "active"
            })
        });
        const result = await response.json();
        if (!response.ok) throw new Error(result.error || "Could not update key.");
        await loadDashboardData();
    } catch (error) {
        alert(error.message);
    }
};

window.runPlayground = async function () {
    const apiKey = document.getElementById("playground-key").value.trim();
    const upiId = document.getElementById("upi-id").value.trim();
    const output = document.getElementById("playground-output");

    if (!API_ENDPOINT.startsWith("https://")) {
        return setMessage("playground-message", "Set API_ENDPOINT in assets/firebase-config.js first.", true);
    }
    if (!apiKey || !upiId) {
        return setMessage("playground-message", "Enter both API key and UPI ID.", true);
    }

    output.textContent = "Loading...";
    try {
        const response = await fetch(API_ENDPOINT, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "X-API-Key": apiKey
            },
            body: JSON.stringify({ upiId })
        });
        const result = await response.json();
        output.textContent = JSON.stringify(result, null, 4);
        setMessage("playground-message", response.ok ? "Request completed." : "Request returned an error.", !response.ok);
    } catch (error) {
        output.textContent = JSON.stringify({ error: error.message }, null, 4);
        setMessage("playground-message", error.message, true);
    }
};
