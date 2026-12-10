
import { supabase } from "./supabase.js";

const loginSection = document.getElementById("adminLogin");
const dashboard = document.getElementById("adminDashboard");
const message = document.getElementById("adminMessage");
const content = document.getElementById("adminContent");

let currentUser = null;

const tables = [
    "player_profiles",
    "training_sessions",
    "pitching_goals",
    "mechanics_evaluations"
];

// VERIFY ADMIN
async function verifyAdmin(user) {
    const { data, error } = await supabase
        .from("admin_users")
        .select("user_id")
        .eq("user_id", user.id)
        .maybeSingle();

    if (error || !data) {
        dashboard.hidden = true;
        loginSection.hidden = false;
        message.textContent = "Access denied. Administrator only.";
        return false;
    }

    currentUser = user;
    loginSection.hidden = true;
    dashboard.hidden = false;
    message.textContent = "";

    return true;
}

// TABLE COUNT
async function getTableCount(table) {
    const { count, error } = await supabase
        .from(table)
        .select("*", { count: "exact", head: true });

    return {
        count: count ?? 0,
        error: error?.message ?? null
    };
}

// OVERVIEW
async function loadAdminOverview() {
    content.innerHTML = "<h2>Overview</h2><p>Loading...</p>";

    const { data, error } = await supabase.functions.invoke(
        "admin-overview"
    );

    if (error || !data || data.error) {
        content.textContent =
            "Overview error: " +
            (error?.message || data?.error || "Unknown error");
        return;
    }

    content.innerHTML = `
        <h2>Overview</h2>

        <div class="admin-stat">
            <strong>System status</strong>
            <p>${data.status}</p>
        </div>

        <div class="admin-stat">
            <strong>Administrator</strong>
            <p>Verified</p>
        </div>

        <div class="admin-stat">
            <strong>Total players</strong>
            <p>${data.totalPlayers}</p>
        </div>

        <div class="admin-stat">
            <strong>Last check</strong>
            <p>${new Date(data.checkedAt).toLocaleString()}</p>
        </div>

        <button id="refreshOverview">Refresh</button>
    `;

    document.getElementById("refreshOverview")
        .addEventListener("click", loadAdminOverview);
}

// USERS
async function loadUsers() {
    content.innerHTML = "<h2>Users Management</h2><p>Loading...</p>";

    const result = await getTableCount("player_profiles");

    if (result.error) {
        content.textContent = "Users error: " + result.error;
        return;
    }

    content.innerHTML = `
        <h2>Users Management</h2>

        <div class="admin-stat">
            <strong>Total player profiles</strong>
            <h3>${result.count}</h3>
        </div>

        <p>Profile count visible under your current database permissions.</p>

        <button id="refreshUsers">Refresh</button>
    `;

    document.getElementById("refreshUsers")
        .addEventListener("click", loadUsers);
}

// DATABASE
async function loadDatabase() {
    content.innerHTML = "<h2>Database</h2><p>Checking tables...</p>";

    const results = await Promise.all(
        tables.map(async table => ({
            table,
            ...(await getTableCount(table))
        }))
    );

    content.innerHTML = `
        <h2>Database Management</h2>

        ${results.map(item => `
            <div class="admin-stat">
                <strong>${item.table}</strong>
                <p>${item.error
                    ? "Error: " + item.error
                    : item.count + " records visible"
                }</p>
            </div>
        `).join("")}

        <button id="refreshDatabase">Refresh</button>

        <p class="admin-subtitle">
            Counts reflect records visible under current RLS permissions.
        </p>
    `;

    document.getElementById("refreshDatabase")
        .addEventListener("click", loadDatabase);
}

// SECURITY
function loadSecurity() {
    content.innerHTML = `
        <h2>Security Center</h2>

        <div class="admin-stat">
            <strong>Administrator verification</strong>
            <p>Verified for current session.</p>
        </div>

        <div class="admin-stat">
            <strong>Authentication</strong>
            <p>Supabase Auth</p>
        </div>

        <div class="admin-stat">
            <strong>Admin permissions</strong>
            <p>Membership checked against admin_users.</p>
        </div>

        <div class="admin-stat">
            <strong>Row Level Security</strong>
            <p>Inspect policies directly in Supabase.</p>
        </div>

        <div class="admin-stat">
            <strong>Security reminder</strong>
            <p>Never expose service_role keys in frontend code.</p>
        </div>

        <button id="openSupabaseSecurity">Open Supabase Security</button>
    `;

    document.getElementById("openSupabaseSecurity")
        .addEventListener("click", () => {
            window.open(
                "https://supabase.com/dashboard/project/tiaxydiakaznzmspaafp/auth/policies",
                "_blank",
                "noopener"
            );
        });
}

// DEPLOYMENTS
function loadDeployments() {
    content.innerHTML = `
        <h2>Deployments</h2>

        <div class="admin-stat">
            <strong>Hosting provider</strong>
            <p>Vercel</p>
        </div>

        <div class="admin-stat">
            <strong>Production application</strong>
            <p>baseball-performance-tracker-pho7.vercel.app</p>
        </div>

        <div class="admin-stat">
            <strong>Deployment monitoring</strong>
            <p>Check build status, deployment history and runtime logs in Vercel.</p>
        </div>

        <button id="openVercel">Open Vercel</button>
        <button id="openProduction">Open Live App</button>
    `;

    document.getElementById("openVercel")
        .addEventListener("click", () => {
            window.open("https://vercel.com/dashboard", "_blank", "noopener");
        });

    document.getElementById("openProduction")
        .addEventListener("click", () => {
            window.open(
                "https://baseball-performance-tracker-pho7.vercel.app/",
                "_blank",
                "noopener"
            );
        });
}

// GITHUB
function loadGitHub() {
    content.innerHTML = `
        <h2>GitHub</h2>

        <div class="admin-stat">
            <strong>Repository</strong>
            <p>wisinrojas23/baseball-performance-tracker</p>
        </div>

        <div class="admin-stat">
            <strong>Source control</strong>
            <p>GitHub</p>
        </div>

        <p>Inspect source code, commits, branches and project changes.</p>

        <button id="openGitHub">Open Repository</button>
    `;

    document.getElementById("openGitHub")
        .addEventListener("click", () => {
            window.open(
                "https://github.com/wisinrojas23/baseball-performance-tracker",
                "_blank",
                "noopener"
            );
        });
}

// LOGS
function loadLogs() {
    content.innerHTML = `
        <h2>Logs Center</h2>

        <div class="admin-stat">
            <strong>Browser logs</strong>
            <p>Inspect errors in browser Developer Tools.</p>
        </div>

        <div class="admin-stat">
            <strong>Supabase logs</strong>
            <p>Inspect database and Edge Function logs.</p>
        </div>

        <div class="admin-stat">
            <strong>Vercel logs</strong>
            <p>Inspect deployment and application logs.</p>
        </div>

        <button id="openSupabaseLogs">Supabase Logs</button>
        <button id="openVercelLogs">Vercel Dashboard</button>
    `;

    document.getElementById("openSupabaseLogs")
        .addEventListener("click", () => {
            window.open(
                "https://supabase.com/dashboard/project/tiaxydiakaznzmspaafp/logs/explorer",
                "_blank",
                "noopener"
            );
        });

    document.getElementById("openVercelLogs")
        .addEventListener("click", () => {
            window.open("https://vercel.com/dashboard", "_blank", "noopener");
        });
}

// MONITORING
async function loadMonitoring() {
    content.innerHTML = "<h2>Monitoring</h2><p>Checking application...</p>";

    const { data, error } = await supabase.functions.invoke(
        "admin-overview"
    );

    if (error || !data || data.error) {
        content.textContent =
            "Monitoring error: " +
            (error?.message || data?.error || "Unknown error");
        return;
    }

    content.innerHTML = `
        <h2>Application Monitoring</h2>

        <div class="admin-stat">
            <strong>Supabase Edge Function</strong>
            <p>${data.status}</p>
        </div>

        <div class="admin-stat">
            <strong>Administrator access</strong>
            <p>${data.admin ? "Verified" : "Not verified"}</p>
        </div>

        <div class="admin-stat">
            <strong>Player profiles</strong>
            <p>${data.totalPlayers}</p>
        </div>

        <div class="admin-stat">
            <strong>Last health check</strong>
            <p>${new Date(data.checkedAt).toLocaleString()}</p>
        </div>

        <button id="refreshMonitoring">Run Check Again</button>
    `;

    document.getElementById("refreshMonitoring")
        .addEventListener("click", loadMonitoring);
}

// NAVIGATION
const panels = {
    overview: loadAdminOverview,
    users: loadUsers,
    database: loadDatabase,
    security: loadSecurity,
    deployments: loadDeployments,
    github: loadGitHub,
    logs: loadLogs,
    monitoring: loadMonitoring
};

document.querySelectorAll("[data-panel]").forEach(button => {
    button.addEventListener("click", async () => {
        const panel = button.dataset.panel;

        if (panels[panel]) {
            await panels[panel]();
        }
    });
});

// LOGIN - FORM
document.getElementById("adminLoginForm")
    .addEventListener("submit", async event => {
        event.preventDefault();

        const email = document.getElementById("adminEmail").value;
        const password = document.getElementById("adminPassword").value;

        message.textContent = "Signing in...";

        const { data, error } = await supabase.auth.signInWithPassword({
            email,
            password
        });

        if (error) {
            message.textContent = error.message;
            return;
        }

        const isAdmin = await verifyAdmin(data.user);

        if (isAdmin) {
            await loadAdminOverview();
        }
    });

// LOGOUT
document.getElementById("adminLogoutButton")
    .addEventListener("click", async () => {
        await supabase.auth.signOut();

        currentUser = null;
        dashboard.hidden = true;
        loginSection.hidden = false;
        message.textContent = "Session closed.";
    });

// RESTORE SESSION
const { data: { session } } = await supabase.auth.getSession();

if (session) {
    const isAdmin = await verifyAdmin(session.user);

    if (isAdmin) {
        await loadAdminOverview();
    }
}
