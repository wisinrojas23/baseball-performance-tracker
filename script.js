
import { supabase } from "./supabase.js";

// APPLICATION DATA
let sessions = [];
let personalBest = 0;
let velocityGoal = 0;
let velocityChart;
let editingIndex = null;
let currentUser = null;


// AUTHENTICATION: CREATE ACCOUNT
async function signUp() {
    const email = document.getElementById("email").value.trim();
    const password = document.getElementById("password").value;
    const message = document.getElementById("authMessage");

    if (!email || !password) {
        message.textContent = "Enter your email and password.";
        return;
    }

    if (password.length < 6) {
        message.textContent = "Password must have at least 6 characters.";
        return;
    }

    message.textContent = "Creating account...";

    const { data, error } = await supabase.auth.signUp({
        email,
        password
    });

    if (error) {
        message.textContent = error.message;
        return;
    }

    if (data.session) {
        message.textContent = "Account created successfully!";
        await loadUser(data.user);
    } else {
        message.textContent =
            "Account created! Check your email to confirm your account.";
    }
}


// AUTHENTICATION: LOGIN
async function signIn() {
    const email = document.getElementById("email").value.trim();
    const password = document.getElementById("password").value;
    const message = document.getElementById("authMessage");

    if (!email || !password) {
        message.textContent = "Enter your email and password.";
        return;
    }

    message.textContent = "Logging in...";

    const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password
    });

    if (error) {
        message.textContent = error.message;
        return;
    }

    message.textContent = "Login successful!";
    await loadUser(data.user);
}


// AUTHENTICATION: LOGOUT
async function signOut() {
    const { error } = await supabase.auth.signOut();

    if (error) {
        alert(error.message);
        return;
    }

    currentUser = null;
    sessions = [];
    personalBest = 0;
    velocityGoal = 0;

    document.getElementById("playerSection").style.display = "none";
    document.getElementById("authSection").style.display = "block";
    document.getElementById("authMessage").textContent =
        "You have logged out.";

    updateStats();
    displayHistory();
    displayChart();
}


// LOAD USER
async function loadUser(user) {
    if (!user) return;

    currentUser = user;
    window.isAdmin = false;

    const { data: adminRecord, error: adminError } = await supabase
        .from("admin_users")
        .select("user_id")
        .eq("user_id", user.id)
        .maybeSingle();

    if (adminError) {
        console.error("Admin permission check failed:", adminError.message);
    } else {
        window.isAdmin = !!adminRecord;
    }

    console.log("Admin access:", window.isAdmin);

    document.getElementById("authSection").style.display = "none";
    document.getElementById("playerSection").style.display = "block";

    document.getElementById("userEmail").textContent =
        "Logged in as: " + user.email;

    await loadProfile();
    await loadGoal();
    await loadTrainings();
    await loadMechanics();
}


// LOAD PLAYER PROFILE
async function loadProfile() {
    if (!currentUser) return;

    const { data, error } = await supabase
        .from("player_profiles")
        .select("*")
        .eq("user_id", currentUser.id)
        .maybeSingle();

    if (error) {
        console.error("Error loading profile:", error.message);
        document.getElementById("profileMessage").textContent =
            "Could not load profile: " + error.message;
        return;
    }

    if (!data) return;

    document.getElementById("playerName").value = data.player_name || "";
    document.getElementById("playerPosition").value = data.position || "";
    document.getElementById("playerThrows").value = data.throws || "";
    document.getElementById("playerHeight").value = data.height || "";
    document.getElementById("playerWeight").value = data.weight ?? "";
    document.getElementById("playerTeam").value = data.team || "";
    document.getElementById("graduationYear").value =
        data.graduation_year ?? "";

    document.getElementById("profileMessage").textContent =
        "Profile loaded successfully!";
}


// SAVE PLAYER PROFILE
async function saveProfile() {
    if (!currentUser) {
        alert("Please log in first.");
        return;
    }

    const weightInput = document.getElementById("playerWeight").value;
    const yearInput = document.getElementById("graduationYear").value;

    const profile = {
        user_id: currentUser.id,
        player_name: document.getElementById("playerName").value.trim(),
        position: document.getElementById("playerPosition").value,
        throws: document.getElementById("playerThrows").value,
        height: document.getElementById("playerHeight").value.trim(),
        weight: weightInput ? Number(weightInput) : null,
        team: document.getElementById("playerTeam").value.trim(),
        graduation_year: yearInput ? Number(yearInput) : null,
        updated_at: new Date().toISOString()
    };

    const message = document.getElementById("profileMessage");

    if (weightInput && Number(weightInput) <= 0) {
        message.textContent = "Enter a valid weight.";
        return;
    }

    if (yearInput && Number(yearInput) < 1900) {
        message.textContent = "Enter a valid graduation year.";
        return;
    }

    message.textContent = "Saving profile...";

    const { error } = await supabase
        .from("player_profiles")
        .upsert(profile);

    if (error) {
        message.textContent = "Error: " + error.message;
        console.error(error);
        return;
    }

    message.textContent = "Profile saved successfully!";
}


// LOAD TRAININGS
async function loadTrainings() {
    if (!currentUser) return;

    const { data, error } = await supabase
        .from("training_sessions")
        .select("*")
        .order("training_date", { ascending: true });

    if (error) {
        console.error("Error loading trainings:", error.message);
        alert("Could not load training sessions: " + error.message);
        return;
    }

    sessions = data.map(session => ({
        id: session.id,
        date: session.training_date,
        pitches: session.pitches,
        velocity: Number(session.velocity)
    }));

    personalBest = sessions.length > 0
        ? Math.max(...sessions.map(session => session.velocity))
        : 0;

    updateStats();
    displayHistory();
    displayChart();
}


// CALCULATE AVERAGE OF THREE PITCHES
function calculateAverage() {
    const pitch1 = Number(document.getElementById("pitch1").value);
    const pitch2 = Number(document.getElementById("pitch2").value);
    const pitch3 = Number(document.getElementById("pitch3").value);

    if (pitch1 <= 0 || pitch2 <= 0 || pitch3 <= 0) {
        alert("Enter all three velocities");
        return;
    }

    const average = (pitch1 + pitch2 + pitch3) / 3;

    document.getElementById("result").textContent =
        "Average Velocity: " + average.toFixed(1) + " MPH";
}


// SAVE TRAINING
async function saveTraining() {
    if (!currentUser) {
        alert("Please log in first.");
        return;
    }

    const date = document.getElementById("trainingDate").value;
    const pitches = Number(document.getElementById("pitches").value);
    const velocity = Number(document.getElementById("trainingVelocity").value);

    if (!date || pitches <= 0 || velocity <= 0) {
        alert("Complete all fields");
        return;
    }

    const { error } = await supabase
        .from("training_sessions")
        .insert({
            user_id: currentUser.id,
            training_date: date,
            pitches,
            velocity
        });

    if (error) {
        alert("Error saving training: " + error.message);
        return;
    }

    document.getElementById("savedMessage").textContent =
        "Training saved successfully!";

    document.getElementById("trainingDate").value = "";
    document.getElementById("pitches").value = "";
    document.getElementById("trainingVelocity").value = "";

    await loadTrainings();
}


// EDIT TRAINING
function editTraining(index) {
    editingIndex = index;
    const session = sessions[index];

    document.getElementById("editDate").value = session.date;
    document.getElementById("editPitches").value = session.pitches;
    document.getElementById("editVelocity").value = session.velocity;
    document.getElementById("editForm").style.display = "block";
}


// UPDATE TRAINING
async function updateTraining() {
    if (editingIndex === null) return;

    const session = sessions[editingIndex];
    const date = document.getElementById("editDate").value;
    const pitches = Number(document.getElementById("editPitches").value);
    const velocity = Number(document.getElementById("editVelocity").value);

    if (!date || pitches <= 0 || velocity <= 0) {
        alert("Complete all fields");
        return;
    }

    const { error } = await supabase
        .from("training_sessions")
        .update({
            training_date: date,
            pitches,
            velocity
        })
        .eq("id", session.id);

    if (error) {
        alert("Error updating training: " + error.message);
        return;
    }

    editingIndex = null;
    document.getElementById("editForm").style.display = "none";
    document.getElementById("savedMessage").textContent =
        "Training updated successfully!";

    await loadTrainings();
}


// CANCEL EDIT
function cancelEdit() {
    editingIndex = null;
    document.getElementById("editForm").style.display = "none";
}


// DELETE TRAINING
async function deleteTraining(index) {
    const session = sessions[index];

    if (!confirm("Delete this training session?")) return;

    const { error } = await supabase
        .from("training_sessions")
        .delete()
        .eq("id", session.id);

    if (error) {
        alert("Error deleting training: " + error.message);
        return;
    }

    await loadTrainings();
}


// DISPLAY HISTORY
function displayHistory() {
    const history = document.getElementById("history");
    history.innerHTML = "";

    sessions.forEach((session, index) => {
        const item = document.createElement("li");

        item.textContent =
            session.date + " - " +
            session.pitches + " pitches - " +
            session.velocity + " MPH ";

        const editButton = document.createElement("button");
        editButton.textContent = "Edit";
        editButton.onclick = () => editTraining(index);

        const deleteButton = document.createElement("button");
        deleteButton.textContent = "Delete";
        deleteButton.onclick = () => deleteTraining(index);

        item.appendChild(editButton);
        item.appendChild(deleteButton);
        history.appendChild(item);
    });
}


// SHOW PERSONAL BEST
function showPersonalBest() {
    document.getElementById("personalBest").textContent =
        "Personal Best: " + personalBest.toFixed(1) + " MPH";
}


// BEST TRAINING
function calculateBestTraining() {
    const best = sessions.length
        ? Math.max(...sessions.map(session => session.velocity))
        : 0;

    document.getElementById("bestTraining").textContent =
        "Best Training: " + best.toFixed(1) + " MPH";
}


// AVERAGE TRAINING VELOCITY
function calculateAverageTrainingVelocity() {
    const average = sessions.length
        ? sessions.reduce((sum, session) => sum + session.velocity, 0) / sessions.length
        : 0;

    document.getElementById("averageVelocity").textContent =
        "Average Velocity: " + average.toFixed(1) + " MPH";
}


// VELOCITY PROGRESS
function calculateProgress() {
    const progressElement = document.getElementById("progress");

    if (sessions.length < 2) {
        progressElement.textContent = "Progress: Need 2 training sessions";
        return;
    }

    const firstVelocity = sessions[0].velocity;
    const best = Math.max(...sessions.map(session => session.velocity));
    const improvement = best - firstVelocity;

    progressElement.textContent =
        "Progress: " + improvement.toFixed(1) + " MPH";
}


// TOTAL PITCHES
function calculateTotalPitches() {
    const total = sessions.reduce(
        (sum, session) => sum + Number(session.pitches), 0
    );

    document.getElementById("totalPitches").textContent =
        "Total Pitches: " + total;
}


// DATE HELPERS: MONDAY TO SUNDAY
function getWeekStart(date) {
    const start = new Date(date);
    const day = start.getDay();
    const difference = day === 0 ? 6 : day - 1;

    start.setDate(start.getDate() - difference);
    start.setHours(0, 0, 0, 0);

    return start;
}


// WEEKLY PITCHES
function calculateWeeklyPitches() {
    const startOfWeek = getWeekStart(new Date());
    const endOfToday = new Date();
    endOfToday.setHours(23, 59, 59, 999);

    const weeklySessions = sessions.filter(session => {
        const date = new Date(session.date + "T00:00:00");
        return date >= startOfWeek && date <= endOfToday;
    });

    const total = weeklySessions.reduce(
        (sum, session) => sum + Number(session.pitches), 0
    );

    document.getElementById("weeklyPitches").textContent =
        "Weekly Pitches: " + total;
}


// WEEKLY STATISTICS
function calculateWeeklyStats() {
    const today = new Date();
    const thisWeekStart = getWeekStart(today);

    const lastWeekStart = new Date(thisWeekStart);
    lastWeekStart.setDate(lastWeekStart.getDate() - 7);

    const thisWeekSessions = sessions.filter(session => {
        const date = new Date(session.date + "T00:00:00");
        return date >= thisWeekStart && date <= today;
    });

    const lastWeekSessions = sessions.filter(session => {
        const date = new Date(session.date + "T00:00:00");
        return date >= lastWeekStart && date < thisWeekStart;
    });

    const weeklyBest = thisWeekSessions.length
        ? Math.max(...thisWeekSessions.map(session => session.velocity))
        : 0;

    const weeklyAverage = thisWeekSessions.length
        ? thisWeekSessions.reduce(
            (sum, session) => sum + session.velocity, 0
        ) / thisWeekSessions.length
        : 0;

    const weeklySessions = thisWeekSessions.length;

    const lastWeekBest = lastWeekSessions.length
        ? Math.max(...lastWeekSessions.map(session => session.velocity))
        : 0;

    const improvement = thisWeekSessions.length && lastWeekSessions.length
        ? weeklyBest - lastWeekBest
        : null;

    document.getElementById("weeklyBest").textContent =
        weeklyBest.toFixed(1) + " MPH";

    document.getElementById("weeklyAverage").textContent =
        weeklyAverage.toFixed(1) + " MPH";

    document.getElementById("weeklySessions").textContent =
        weeklySessions;

    document.getElementById("weeklyImprovement").textContent =
        improvement === null
            ? "Need 2 weeks of data"
            : (improvement > 0 ? "+" : "") + improvement.toFixed(1) + " MPH";
}


// SAVE GOAL TO SUPABASE
async function saveGoal() {
    if (!currentUser) {
        alert("Please log in first.");
        return;
    }

    const goalInput = document.getElementById("velocityGoal");
    const newGoal = Number(goalInput.value);

    if (!goalInput.value || newGoal <= 0) {
        alert("Enter a valid velocity goal");
        return;
    }

    const { error } = await supabase
        .from("pitching_goals")
        .upsert({
            user_id: currentUser.id,
            velocity_goal: newGoal,
            updated_at: new Date().toISOString()
        });

    if (error) {
        alert("Error saving goal: " + error.message);
        return;
    }

    velocityGoal = newGoal;
    updateGoalProgress();

    document.getElementById("goalProgress").textContent =
        "Goal saved successfully!";
}


// LOAD GOAL FROM SUPABASE
async function loadGoal() {
    if (!currentUser) return;

    const { data, error } = await supabase
        .from("pitching_goals")
        .select("velocity_goal")
        .eq("user_id", currentUser.id)
        .maybeSingle();

    if (error) {
        console.error("Error loading goal:", error.message);
        alert("Could not load pitching goal: " + error.message);
        return;
    }

    velocityGoal = data ? Number(data.velocity_goal) : 0;

    document.getElementById("velocityGoal").value =
        velocityGoal > 0 ? velocityGoal : "";

    updateGoalProgress();
}


// UPDATE PITCHING DEVELOPMENT / VELOCITY ROADMAP
function updatePitchingDevelopment() {
    const current = personalBest;
    const ultimateGoal = 100;
    const target = 95;

    const milestones = [
        { velocity: 90, statusId: "milestone90Status" },
        { velocity: 95, statusId: "milestone95Status" },
        { velocity: 100, statusId: "milestone100Status" }
    ];

    // FIND NEXT MILESTONE
    const nextMilestone = milestones.find(
        milestone => current < milestone.velocity
    );

    // UPDATE CURRENT VELOCITY
    const currentElement = document.getElementById("developmentCurrent");
    const nextElement = document.getElementById("developmentNext");
    const targetElement = document.getElementById("developmentTarget");
    const ultimateElement = document.getElementById("developmentUltimate");

    if (currentElement) {
        currentElement.textContent = current.toFixed(1) + " MPH";
    }

    if (nextElement) {
        nextElement.textContent = nextMilestone
            ? nextMilestone.velocity + " MPH"
            : "Completed!";
    }

    if (targetElement) {
        targetElement.textContent = target + " MPH";
    }

    if (ultimateElement) {
        ultimateElement.textContent = ultimateGoal + " MPH";
    }

    // UPDATE EACH MILESTONE STATUS
    milestones.forEach(milestone => {
        const statusElement = document.getElementById(milestone.statusId);

        if (!statusElement) return;

        if (current >= milestone.velocity) {
            statusElement.textContent = "✓ Completed!";
        } else if (
            nextMilestone &&
            milestone.velocity === nextMilestone.velocity
        ) {
            statusElement.textContent = "Next Step";
        } else {
            statusElement.textContent = "Upcoming";
        }
    });

    // UPDATE PROGRESS TOWARD 100 MPH
    const percentage = Math.min(
        Math.max((current / ultimateGoal) * 100, 0),
        100
    );

    const remaining = Math.max(ultimateGoal - current, 0);

    const progressBar = document.getElementById("developmentProgressBar");
    const percentageText = document.getElementById("developmentPercentage");
    const remainingText = document.getElementById("developmentRemaining");

    if (progressBar) {
        progressBar.style.width = percentage + "%";
    }

    if (percentageText) {
        percentageText.textContent = percentage.toFixed(1) + "% completed";
    }

    if (remainingText) {
        remainingText.textContent = remaining > 0
            ? remaining.toFixed(1) + " MPH remaining to reach 100 MPH."
            : "Congratulations! You reached 100 MPH!";
    }
}


// UPDATE GOAL PROGRESS
function updateGoalProgress() {
    const currentBest = personalBest;

    document.getElementById("currentVelocity").textContent =
        "Current Best: " + currentBest.toFixed(1) + " MPH";

    const progressBar = document.getElementById("goalProgressBar");
    const percentageText = document.getElementById("goalPercentage");

    if (velocityGoal <= 0) {
        document.getElementById("goalProgress").textContent =
            "Set your pitching goal!";

        if (progressBar) progressBar.style.width = "0%";
        if (percentageText) percentageText.textContent = "0% completed";

        updatePitchingDevelopment();
        return;
    }

    const percentage = Math.min(
        (currentBest / velocityGoal) * 100,
        100
    );

    const remaining = velocityGoal - currentBest;

    if (progressBar) {
        progressBar.style.width = percentage + "%";
    }

    if (percentageText) {
        percentageText.textContent = percentage.toFixed(1) + "% completed";
    }

    document.getElementById("goalProgress").textContent =
        remaining > 0
            ? remaining.toFixed(1) + " MPH remaining to reach your goal!"
            : "Congratulations! You reached your goal!";

    updatePitchingDevelopment();
}


// ========================================
// PITCHING MECHANICS
// ========================================


// LOAD MOST RECENT MECHANICS EVALUATION
async function loadMechanics() {
    if (!currentUser) return;

    const messageElement = document.getElementById("mechanicsMessage");
    const scoreElement = document.getElementById("mechanicsScore");

    const { data, error } = await supabase
        .from("mechanics_evaluations")
        .select("*")
        .eq("user_id", currentUser.id)
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle();

    if (error) {
        console.error("Error loading mechanics:", error.message);

        if (messageElement) {
            messageElement.textContent =
                "Could not load mechanics: " + error.message;
        }
        return;
    }

    if (!data) {
        if (messageElement) {
            messageElement.textContent =
                "No mechanics evaluations saved yet.";
        }
        return;
    }

    document.getElementById("armAction").value = data.arm_action;
    document.getElementById("strideLength").value = data.stride_length;
    document.getElementById("frontLeg").value = data.front_leg;
    document.getElementById("hipShoulder").value = data.hip_shoulder;
    document.getElementById("followThrough").value = data.follow_through;
    document.getElementById("mechanicsNotes").value = data.notes || "";

    const score = Math.round(Number(data.average_score) * 20);

    if (scoreElement) {
        scoreElement.textContent = score + " / 100";
    }

    if (messageElement) {
        messageElement.textContent =
            "Latest mechanics evaluation loaded successfully!";
    }
}


// CALCULATE AND SAVE MECHANICS EVALUATION
async function calculateMechanics() {
    if (!currentUser) {
        alert("Please log in first.");
        return;
    }

    const ratingIds = [
        "armAction",
        "strideLength",
        "frontLeg",
        "hipShoulder",
        "followThrough"
    ];

    const ratings = ratingIds.map(id => {
        const element = document.getElementById(id);
        return element ? Number(element.value) : 0;
    });

    const scoreElement = document.getElementById("mechanicsScore");
    const messageElement = document.getElementById("mechanicsMessage");

    if (!scoreElement || !messageElement) return;

    if (ratings.some(rating => rating < 1 || rating > 5)) {
        messageElement.textContent =
            "Please rate all five mechanics categories.";
        scoreElement.textContent = "Not evaluated yet";
        return;
    }

    const average =
        ratings.reduce((sum, rating) => sum + rating, 0) / ratings.length;

    const score = Math.round(average * 20);

    const notes = document.getElementById("mechanicsNotes").value.trim();

    scoreElement.textContent = score + " / 100";
    messageElement.textContent = "Saving evaluation...";

    const evaluation = {
        user_id: currentUser.id,
        arm_action: ratings[0],
        stride_length: ratings[1],
        front_leg: ratings[2],
        hip_shoulder: ratings[3],
        follow_through: ratings[4],
        average_score: Number(average.toFixed(2)),
        notes: notes
    };

    const { error } = await supabase
        .from("mechanics_evaluations")
        .insert(evaluation);

    if (error) {
        console.error("Error saving mechanics:", error.message);
        messageElement.textContent =
            "Error saving evaluation: " + error.message;
        return;
    }

    if (score >= 90) {
        messageElement.textContent =
            "Excellent mechanics rating! Evaluation saved successfully.";
    } else if (score >= 75) {
        messageElement.textContent =
            "Good mechanics. Keep improving! Evaluation saved successfully.";
    } else if (score >= 60) {
        messageElement.textContent =
            "Room for improvement. Evaluation saved successfully.";
    } else {
        messageElement.textContent =
            "Work on your mechanics with proper coaching. Evaluation saved successfully.";
    }
}


// UPDATE ALL STATISTICS
function updateStats() {
    showPersonalBest();
    calculateBestTraining();
    calculateAverageTrainingVelocity();
    calculateProgress();
    calculateTotalPitches();
    calculateWeeklyPitches();
    calculateWeeklyStats();
    updateGoalProgress();
    updatePitchingDevelopment();
}


// DISPLAY VELOCITY CHART
function displayChart() {
    const chartElement = document.getElementById("velocityChart");

    if (!chartElement || typeof Chart === "undefined") return;

    if (velocityChart) velocityChart.destroy();

    velocityChart = new Chart(chartElement, {
        type: "line",
        data: {
            labels: sessions.map(session => session.date),
            datasets: [{
                label: "Pitching Velocity (MPH)",
                data: sessions.map(session => session.velocity),
                borderColor: "#38bdf8",
                backgroundColor: "rgba(56, 189, 248, 0.15)",
                fill: true,
                tension: 0.3,
                pointRadius: 5,
                pointHoverRadius: 7
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    labels: { color: "#e2e8f0" }
                }
            },
            scales: {
                x: {
                    ticks: { color: "#94a3b8" },
                    grid: { color: "rgba(148, 163, 184, 0.1)" }
                },
                y: {
                    beginAtZero: false,
                    ticks: { color: "#94a3b8" },
                    grid: { color: "rgba(148, 163, 184, 0.1)" },
                    title: {
                        display: true,
                        text: "MPH",
                        color: "#94a3b8"
                    }
                }
            }
        }
    });
}


// MAKE FUNCTIONS AVAILABLE TO HTML
window.signUp = signUp;
window.signIn = signIn;
window.signOut = signOut;
window.calculateAverage = calculateAverage;
window.saveTraining = saveTraining;
window.editTraining = editTraining;
window.updateTraining = updateTraining;
window.cancelEdit = cancelEdit;
window.deleteTraining = deleteTraining;
window.saveGoal = saveGoal;
window.saveProfile = saveProfile;
window.calculateMechanics = calculateMechanics;


// CHECK EXISTING LOGIN
async function initializeApp() {
    const { data, error } = await supabase.auth.getSession();

    if (error) {
        console.error("Supabase error:", error.message);
        return;
    }

    if (data.session) {
        await loadUser(data.session.user);
    }

    console.log("Supabase client initialized successfully!");
}


// LISTEN FOR LOGIN CHANGES
supabase.auth.onAuthStateChange((event) => {
    if (event === "SIGNED_OUT") {
        currentUser = null;
        sessions = [];
        personalBest = 0;
        velocityGoal = 0;

        document.getElementById("playerSection").style.display = "none";
        document.getElementById("authSection").style.display = "block";

        updateStats();
        displayHistory();
        displayChart();
    }
});


// START APPLICATION
initializeApp();
