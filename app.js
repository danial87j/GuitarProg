// ==========================================
// 1. FIREBASE CONFIG (Connected to your database-9e2c1 project)
// ==========================================
const firebaseConfig = {
  apiKey: "AIzaSyB1a5OIMpbjTvRmXDuq3XotkPMNCxN4NsM",
  authDomain: "database-9e2c1.firebaseapp.com",
  projectId: "database-9e2c1",
  storageBucket: "database-9e2c1.firebasestorage.app",
  messagingSenderId: "459704328315",
  appId: "1:459704328315:web:6ad89038ab18df0b22c2de",
  measurementId: "G-5CM5GCFFR6"
};

let auth = null;
let db = null;
let currentUser = null;

if (window.firebase) {
  firebase.initializeApp(firebaseConfig);
  auth = firebase.auth();
  db = firebase.firestore();
}

// ==========================================
// 2. WEB AUDIO SYNTHESIZER
// ==========================================
const SoundFX = {
  ctx: null,
  init() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === "suspended") this.ctx.resume();
  },
  playTone(freq, startTime, duration, type = "triangle", gainVal = 0.14) {
    if (!state.soundEnabled) return;
    this.init();
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, startTime);

    gain.gain.setValueAtTime(0.001, startTime);
    gain.gain.exponentialRampToValueAtTime(gainVal, startTime + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(startTime);
    osc.stop(startTime + duration);
  },
  playLogSuccess() {
    if (!state.soundEnabled) return;
    this.init();
    const now = this.ctx.currentTime;
    [261.63, 329.63, 392.00, 493.88, 587.33].forEach((f, i) => {
      this.playTone(f, now + i * 0.06, 0.65, "triangle", 0.12);
    });
  },
  playPartCheck() {
    if (!state.soundEnabled) return;
    this.init();
    const now = this.ctx.currentTime;
    this.playTone(523.25, now, 0.25, "sine", 0.12);
    this.playTone(659.25, now + 0.07, 0.35, "sine", 0.12);
  },
  playAchievement() {
    if (!state.soundEnabled) return;
    this.init();
    const now = this.ctx.currentTime;
    [293.66, 369.99, 440.00, 554.37, 659.25, 739.99].forEach((f, i) => {
      this.playTone(f, now + i * 0.075, 1.15, "triangle", 0.15);
    });
  }
};

// ==========================================
// 3. I18N DICTIONARY (English Default + Persian)
// ==========================================
const i18n = {
  en: {
    authSub: "Sync your guitar progress across PC & Mobile",
    tabLogin: "Log In",
    tabSignup: "Create Account",
    labelEmail: "Email Address",
    labelPassword: "Password",
    btnLogin: "Log In & Sync",
    btnSignup: "Create Account",
    orText: "OR",
    btnOffline: "Continue Locally (Offline Mode)",
    achUnlockedBadge: "ACHIEVEMENT UNLOCKED",
    btnClaim: "Claim Reward",
    setupBadge: "PLAYER SETUP",
    setupTitle: "Configure Your Guitar Journey",
    setupDesc: "Set your skill level and weekly target so GuitarProg can calculate your daily pace.",
    labelName: "Your Name / Stage Name",
    labelLevel: "Current Skill Level",
    lvlBeginner: "Beginner",
    lvlBeginnerSub: "Open chords & rhythm",
    lvlIntermediate: "Intermediate",
    lvlIntermediateSub: "Barre, scales & riffs",
    lvlAdvanced: "Advanced",
    lvlAdvancedSub: "Theory, improv & solos",
    labelWeeklyGoal: "Weekly Practice Goal:",
    btnSaveSetup: "Save & Start",
    navDashboard: "Dashboard",
    navSongs: "Songs & Riffs",
    navAchievements: "Achievements",
    navProfile: "Profile",
    daysStreak: "Day Streak",
    weeklyTargetTitle: "Weekly Goal & Daily Pace",
    statPracticed: "Practiced This Week",
    statToday: "Today vs. Daily Avg",
    weeklyCompletion: "Weekly Completion",
    logPracticeTitle: "Log Practice Session",
    durationLabel: "Duration (Minutes)",
    focusLabel: "Focus Area",
    songSelectLabel: "Song (Optional)",
    notesLabel: "Session Notes",
    btnLogSession: "+ Log Session & Earn XP",
    recentSessions: "Recent Practice Logs",
    addSongTitle: "Add a Song or Riff to Master",
    btnAddSong: "+ Add Song",
    achievementsTitle: "Milestones & Trophies",
    achievementsSub: "24 unique milestones to unlock as you build consistency and master your instrument.",
    btnEditProfile: "Edit Goal",
    btnLogout: "Log Out",
    pTotalTime: "Total Practice",
    pThisWeek: "This Week",
    pSongsMastered: "Songs Mastered",
    pBadges: "Achievements",
    pLearnedTitle: "Songs Learned & In Progress",
    pRecentBadges: "Unlocked Trophies"
  },
  fa: {
    authSub: "همگام‌سازی پیشرفت گیتار بین کامپیوتر و موبایل",
    tabLogin: "ورود به حساب",
    tabSignup: "ساخت اکانت جدید",
    labelEmail: "ایمیل",
    labelPassword: "رمز عبور",
    btnLogin: "ورود و همگام‌سازی",
    btnSignup: "ساخت اکانت",
    orText: "یا",
    btnOffline: "ادامه بدون اکانت (حالت آفلاین)",
    achUnlockedBadge: "اچیومنت جدید باز شد!",
    btnClaim: "دریافت جایزه!",
    setupBadge: "تنظیمات نوازنده",
    setupTitle: "مسیر گیتار خودت را تنظیم کن",
    setupDesc: "سطح فعلی و هدف تمرین هفتگی را مشخص کن تا GuitarProg میانگین روزانه‌ات را حساب کند.",
    labelName: "نام یا لقب هنری",
    labelLevel: "سطح فعلی نوازندگی",
    lvlBeginner: "مبتدی",
    lvlBeginnerSub: "آکوردهای باز و ریتم",
    lvlIntermediate: "متوسط",
    lvlIntermediateSub: "باره، گام‌ها و ریف‌ها",
    lvlAdvanced: "پیشرفته",
    lvlAdvancedSub: "تئوری، بداهه و سولو",
    labelWeeklyGoal: "هدف تمرین هفتگی:",
    btnSaveSetup: "ذخیره و شروع",
    navDashboard: "داشبورد",
    navSongs: "آهنگ‌ها و ریف‌ها",
    navAchievements: "اچیومنت‌ها",
    navProfile: "پروفایل",
    daysStreak: "روز متوالی",
    weeklyTargetTitle: "هدف هفتگی و سرعت روزانه",
    statPracticed: "تمرین این هفته",
    statToday: "امروز نسبت به میانگین",
    weeklyCompletion: "درصد تکمیل هدف هفته",
    logPracticeTitle: "ثبت جلسه تمرین",
    durationLabel: "مدت زمان (دقیقه)",
    focusLabel: "تمرکز تمرین",
    songSelectLabel: "آهنگ مرتبط (اختیاری)",
    notesLabel: "یادداشت جلسه",
    btnLogSession: "+ ثبت تمرین و دریافت XP",
    recentSessions: "تمرین‌های اخیر",
    addSongTitle: "افزودن آهنگ یا ریف جدید",
    btnAddSong: "+ افزودن آهنگ",
    achievementsTitle: "دستاوردها و جام‌ها",
    achievementsSub: "۲۴ چالش و اچیومنت جذاب برای حرفه‌ای‌تر شدن در گیتار.",
    btnEditProfile: "ویرایش هدف",
    btnLogout: "خروج از حساب",
    pTotalTime: "مجموع تمرین کل",
    pThisWeek: "تمرین این هفته",
    pSongsMastered: "آهنگ‌های تکمیل‌شده",
    pBadges: "اچیومنت‌ها",
    pLearnedTitle: "آهنگ‌های یادگرفته‌شده و در حال تمرین",
    pRecentBadges: "نشان‌های کسب‌شده"
  }
};

// ==========================================
// 4. RANKS & 24 COOL ACHIEVEMENTS
// ==========================================
const RANKS = [
  "Bedroom Strummer",
  "Chord Explorer",
  "Rhythm Architect",
  "Riff Hunter",
  "Fretboard Nomad",
  "Stage Shredder",
  "Tone Alchemist",
  "Guitar Virtuoso"
];

const ACHIEVEMENTS = [
  { id: "first_step", icon: "⚡", title: "Spark of Sound", desc: "Log your very first guitar practice session.", check: s => s.sessions.length >= 1 },
  { id: "pace_beater", icon: "📈", title: "Pace Beater", desc: "Beat your required daily average in a single day.", check: (s, m) => m.todayMins > m.dailyAvg && m.todayMins > 0 },
  { id: "double_pace", icon: "🚀", title: "Double Tempo", desc: "Log at least 2x your daily average target in one day.", check: (s, m) => m.todayMins >= m.dailyAvg * 2 && m.todayMins > 0 },
  { id: "triple_pace", icon: "☄️", title: "Hyperdrive", desc: "Log 3x your required daily average in a single day.", check: (s, m) => m.todayMins >= m.dailyAvg * 3 && m.todayMins > 0 },

  { id: "session_45", icon: "⏱️", title: "Locked In", desc: "Complete a focused 45-minute practice session.", check: s => s.sessions.some(x => x.mins >= 45) },
  { id: "hour_power", icon: "🔥", title: "The Golden Hour", desc: "Complete a single session of 60 minutes or more.", check: s => s.sessions.some(x => x.mins >= 60) },
  { id: "marathon_90", icon: "🦾", title: "Callus Builder", desc: "Push through a 90-minute marathon practice session.", check: s => s.sessions.some(x => x.mins >= 90) },
  { id: "marathon_120", icon: "🌋", title: "Two-Hour Titan", desc: "Complete a massive 120-minute session in one go.", check: s => s.sessions.some(x => x.mins >= 120) },

  { id: "streak_3", icon: "🕯️", title: "3-Day Spark", desc: "Practice 3 days in a row without breaking the chain.", check: (s, m) => m.streak >= 3 },
  { id: "streak_7", icon: "🗓️", title: "Full Week Warrior", desc: "Maintain a solid 7-day practice streak.", check: (s, m) => m.streak >= 7 },
  { id: "streak_14", icon: "🛡️", title: "Fortnight Discipline", desc: "Keep a 14-day practice streak alive.", check: (s, m) => m.streak >= 14 },
  { id: "streak_30", icon: "👑", title: "30-Day Unbreakable", desc: "Practice every single day for a full month.", check: (s, m) => m.streak >= 30 },

  { id: "weekly_100", icon: "🏆", title: "Target Crushed", desc: "Reach 100% of your weekly practice goal.", check: (s, m) => m.weekMins >= s.profile.weeklyGoalMins },
  { id: "weekly_150", icon: "🌟", title: "150% Overachiever", desc: "Exceed your weekly practice target by 50%.", check: (s, m) => m.weekMins >= s.profile.weeklyGoalMins * 1.5 },
  { id: "five_sessions_wk", icon: "🎯", title: "Five-Day Routine", desc: "Log at least 5 separate practice sessions.", check: s => s.sessions.length >= 5 },

  { id: "song_part", icon: "🧩", title: "First Piece", desc: "Learn and check off your first song section.", check: s => s.songs.some(song => song.parts.some(p => p.done)) },
  { id: "song_master_1", icon: "🎖️", title: "Stage Ready", desc: "Master 100% of a song's sections.", check: s => s.songs.filter(song => song.parts.length > 0 && song.parts.every(p => p.done)).length >= 1 },
  { id: "song_master_3", icon: "💿", title: "Acoustic EP", desc: "Master 3 complete songs in your repertoire.", check: s => s.songs.filter(song => song.parts.length > 0 && song.parts.every(p => p.done)).length >= 3 },
  { id: "song_master_5", icon: "📻", title: "Setlist Headliner", desc: "Master 5 complete songs from start to finish.", check: s => s.songs.filter(song => song.parts.length > 0 && song.parts.every(p => p.done)).length >= 5 },

  { id: "all_rounder", icon: "🧭", title: "Complete Musician", desc: "Practice at least 3 different focus areas.", check: s => new Set(s.sessions.map(x => x.focus)).size >= 3 },
  { id: "theory_nerd", icon: "📐", title: "Fretboard Scholar", desc: "Log 3 sessions focused on Scales & Theory.", check: s => s.sessions.filter(x => x.focus === "Music Theory & Scales").length >= 3 },
  { id: "night_owl", icon: "🦉", title: "Midnight Riff", desc: "Practice late at night between 10 PM and 4 AM.", check: s => s.sessions.some(x => x.hour >= 22 || x.hour < 4) },
  { id: "early_bird", icon: "🌅", title: "Morning Warmup", desc: "Log a morning practice session before 9 AM.", check: s => s.sessions.some(x => x.hour >= 5 && x.hour < 9) },

  { id: "ten_hours", icon: "💎", title: "10-Hour Club", desc: "Accumulate 600 total minutes of logged practice.", check: (s, m) => m.totalMins >= 600 }
];

// ==========================================
// 5. STATE & CLOUD SYNC ENGINE
// ==========================================
const STORAGE_KEY = "guitarprog_state_v3";

const defaultState = () => ({
  lang: "en",
  soundEnabled: true,
  configured: false,
  profile: {
    name: "Daniel",
    level: "Intermediate",
    weeklyGoalMins: 180
  },
  xp: 0,
  unlockedAchievements: [],
  sessions: [],
  songs: [
    {
      id: 1,
      title: "Black Star",
      artist: "Radiohead",
      parts: [
        { name: "Intro Riff", done: false, xpClaimed: false },
        { name: "Verse Chords", done: false, xpClaimed: false },
        { name: "Chorus", done: false, xpClaimed: false },
        { name: "Bridge", done: false, xpClaimed: false }
      ]
    }
  ]
});

let state = loadLocalState() || defaultState();
let popupQueue = [];
let isPopupOpen = false;

function loadLocalState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

async function saveState() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  if (currentUser && db) {
    try {
      await db.collection("users").doc(currentUser.uid).set(state);
    } catch (err) {
      console.error("Cloud sync failed:", err);
    }
  }
}

async function loadCloudState(uid) {
  if (!db) return;
  try {
    const doc = await db.collection("users").doc(uid).get();
    if (doc.exists) {
      state = { ...defaultState(), ...doc.data() };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } else {
      await saveState();
    }
  } catch (err) {
    console.error("Error loading cloud data:", err);
  }
}

// ==========================================
// 6. AUTHENTICATION HANDLERS
// ==========================================
let authMode = "login";

document.querySelectorAll(".auth-tab").forEach(tab => {
  tab.addEventListener("click", () => {
    document.querySelectorAll(".auth-tab").forEach(t => t.classList.remove("active"));
    tab.classList.add("active");
    authMode = tab.dataset.authMode;
    const btn = document.getElementById("auth-submit-btn");
    btn.textContent = authMode === "login" ? i18n[state.lang].btnLogin : i18n[state.lang].btnSignup;
    document.getElementById("auth-error").classList.add("hidden");
  });
});

document.getElementById("auth-form").addEventListener("submit", async e => {
  e.preventDefault();
  const errEl = document.getElementById("auth-error");
  errEl.classList.add("hidden");

  if (!auth) {
    errEl.textContent = "Firebase SDK failed to load. Check internet connection or use Offline Mode.";
    errEl.classList.remove("hidden");
    return;
  }

  const email = document.getElementById("auth-email").value.trim();
  const password = document.getElementById("auth-password").value;

  try {
    if (authMode === "signup") {
      await auth.createUserWithEmailAndPassword(email, password);
    } else {
      await auth.signInWithEmailAndPassword(email, password);
    }
  } catch (err) {
    errEl.textContent = err.message;
    errEl.classList.remove("hidden");
  }
});

document.getElementById("offline-mode-btn").addEventListener("click", () => {
  localStorage.setItem("guitarprog_offline_chosen", "true");
  document.getElementById("auth-modal").classList.add("hidden");
  if (!state.configured) openSetupModal();
  renderAll();
});

document.getElementById("logout-btn").addEventListener("click", async () => {
  if (currentUser && auth) {
    await auth.signOut();
  }
  localStorage.removeItem("guitarprog_offline_chosen");
  currentUser = null;
  document.getElementById("sync-indicator").textContent = "● Local";
  document.getElementById("sync-indicator").classList.remove("online");
  document.getElementById("auth-modal").classList.remove("hidden");
});

if (auth) {
  auth.onAuthStateChanged(async user => {
    if (user) {
      currentUser = user;
      document.getElementById("auth-modal").classList.add("hidden");
      document.getElementById("sync-indicator").textContent = "● Synced";
      document.getElementById("sync-indicator").classList.add("online");
      document.getElementById("profile-account-email").textContent = user.email;
      await loadCloudState(user.uid);
      if (!state.configured) openSetupModal();
      renderAll();
    } else if (localStorage.getItem("guitarprog_offline_chosen") === "true") {
      document.getElementById("auth-modal").classList.add("hidden");
      if (!state.configured) openSetupModal();
      renderAll();
    }
  });
} else if (localStorage.getItem("guitarprog_offline_chosen") === "true") {
  document.getElementById("auth-modal").classList.add("hidden");
  if (!state.configured) openSetupModal();
}

// ==========================================
// 7. METRICS & ACHIEVEMENT CHECKER
// ==========================================
function getTodayStr() {
  return new Date().toISOString().split("T")[0];
}

function getStartOfWeek(dateObj) {
  const d = new Date(dateObj);
  const day = d.getDay();
  const diff = d.getDate() - day + (day === 0 ? -6 : 1);
  d.setDate(diff);
  d.setHours(0, 0, 0, 0);
  return d;
}

function computeMetrics() {
  const todayStr = getTodayStr();
  const weekStart = getStartOfWeek(new Date());

  let totalMins = 0;
  let weekMins = 0;
  let todayMins = 0;
  const dailyMap = {};

  state.sessions.forEach(sess => {
    totalMins += sess.mins;
    dailyMap[sess.date] = (dailyMap[sess.date] || 0) + sess.mins;
    if (sess.date === todayStr) todayMins += sess.mins;
    if (new Date(sess.date) >= weekStart) weekMins += sess.mins;
  });

  const dailyAvg = Math.round(state.profile.weeklyGoalMins / 7);
  const weekPct = Math.min(100, Math.round((weekMins / state.profile.weeklyGoalMins) * 100));

  let streak = 0;
  let checkDate = new Date();
  if (!dailyMap[getTodayStr()]) {
    checkDate.setDate(checkDate.getDate() - 1);
  }
  while (true) {
    const key = checkDate.toISOString().split("T")[0];
    if (dailyMap[key] && dailyMap[key] > 0) {
      streak++;
      checkDate.setDate(checkDate.getDate() - 1);
    } else {
      break;
    }
  }

  return { totalMins, weekMins, todayMins, dailyAvg, weekPct, streak, dailyMap, weekStart };
}

function checkAchievements(metrics, silent = false) {
  let newlyUnlocked = [];

  ACHIEVEMENTS.forEach(ach => {
    if (ach.check(state, metrics) && !state.unlockedAchievements.includes(ach.id)) {
      state.unlockedAchievements.push(ach.id);
      state.xp += 100;
      newlyUnlocked.push(ach);
    }
  });

  if (newlyUnlocked.length > 0) {
    saveState();
    if (!silent) {
      newlyUnlocked.forEach(ach => popupQueue.push(ach));
      processPopupQueue();
    }
  }
}

function processPopupQueue() {
  if (isPopupOpen || popupQueue.length === 0) return;
  isPopupOpen = true;
  const ach = popupQueue.shift();

  document.getElementById("ach-pop-icon").textContent = ach.icon;
  document.getElementById("ach-pop-title").textContent = ach.title;
  document.getElementById("ach-pop-desc").textContent = ach.desc;
  document.getElementById("ach-popup").classList.remove("hidden");
  SoundFX.playAchievement();
}

document.getElementById("ach-pop-close").addEventListener("click", () => {
  document.getElementById("ach-popup").classList.add("hidden");
  isPopupOpen = false;
  renderAll();
  setTimeout(processPopupQueue, 250);
});

// ==========================================
// 8. UI RENDERING
// ==========================================
function renderAll() {
  applyLanguage();
  const metrics = computeMetrics();
  checkAchievements(metrics, !state.configured);

  document.getElementById("sound-toggle").textContent = state.soundEnabled ? "🔊" : "🔇";

  const level = Math.floor(state.xp / 300) + 1;
  const currentLvlXp = state.xp % 300;
  const rankTitle = RANKS[Math.min(level - 1, RANKS.length - 1)];

  document.getElementById("ui-level").textContent = level;
  document.getElementById("ui-rank-title").textContent = rankTitle;
  document.getElementById("ui-xp").textContent = currentLvlXp;
  document.getElementById("ui-next-xp").textContent = 300;
  document.getElementById("ui-xp-bar").style.width = `${(currentLvlXp / 300) * 100}%`;
  document.getElementById("ui-streak").textContent = metrics.streak;
  document.getElementById("header-level-tag").textContent = state.profile.level;

  document.getElementById("weekly-percent-badge").textContent = `${metrics.weekPct}%`;
  document.getElementById("stat-week-mins").textContent = `${metrics.weekMins} min`;
  document.getElementById("stat-week-goal").textContent = `of ${state.profile.weeklyGoalMins} min goal`;
  document.getElementById("stat-today-mins").textContent = `${metrics.todayMins} min`;
  document.getElementById("weekly-fraction").textContent = `${metrics.weekMins} / ${state.profile.weeklyGoalMins} mins`;
  document.getElementById("weekly-progress-bar").style.width = `${metrics.weekPct}%`;

  const paceSub = document.getElementById("stat-pace-diff");
  if (metrics.todayMins > metrics.dailyAvg) {
    const pctOver = Math.round(((metrics.todayMins - metrics.dailyAvg) / metrics.dailyAvg) * 100);
    paceSub.textContent = `+${pctOver}% above daily avg (${metrics.dailyAvg}m)`;
    paceSub.className = "stat-sub positive";
  } else {
    paceSub.textContent = `Daily avg target: ${metrics.dailyAvg} min/day`;
    paceSub.className = "stat-sub";
  }

  renderWeekChart(metrics);
  renderSessions();
  renderSongs();
  renderAchievements();
  renderProfile(metrics, level, rankTitle);
}

function renderWeekChart(metrics) {
  const chart = document.getElementById("week-chart");
  chart.innerHTML = "";
  const dayNames = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
  const maxRef = Math.max(metrics.dailyAvg * 1.5, 45);

  for (let i = 0; i < 7; i++) {
    const d = new Date(metrics.weekStart);
    d.setDate(d.getDate() + i);
    const key = d.toISOString().split("T")[0];
    const mins = metrics.dailyMap[key] || 0;
    const heightPct = Math.min(100, Math.round((mins / maxRef) * 100));

    chart.innerHTML += `
      <div class="day-col" title="${key}: ${mins} mins">
        <span class="day-name">${mins > 0 ? mins + 'm' : ''}</span>
        <div class="day-bar-bg">
          <div class="day-bar-fill" style="height: ${heightPct}%"></div>
        </div>
        <span class="day-name">${dayNames[i]}</span>
      </div>
    `;
  }
}

function renderSessions() {
  const list = document.getElementById("session-list");
  if (state.sessions.length === 0) {
    list.innerHTML = `<p class="muted-text">No sessions logged yet. Start playing and log your first session above!</p>`;
    return;
  }

  list.innerHTML = state.sessions
    .slice()
    .reverse()
    .slice(0, 8)
    .map(s => `
      <div class="session-item">
        <div class="session-meta">
          <strong>${s.focus} ${s.songTitle ? `• <span class="accent-text">${s.songTitle}</span>` : ""}</strong>
          <span>${s.date} ${s.note ? `— "${s.note}"` : ""}</span>
        </div>
        <div class="session-mins">+${s.mins} min</div>
      </div>
    `)
    .join("");
}

function renderSongs() {
  const grid = document.getElementById("songs-grid");
  const select = document.getElementById("practice-song-select");

  select.innerHTML = `<option value="">-- General Practice --</option>` +
    state.songs.map(s => `<option value="${s.title}">${s.title} (${s.artist})</option>`).join("");

  grid.innerHTML = state.songs.map(song => {
    const doneCount = song.parts.filter(p => p.done).length;
    const pct = Math.round((doneCount / song.parts.length) * 100);
    const isMastered = pct === 100;

    return `
      <div class="song-card ${isMastered ? "mastered" : ""}">
        <div class="card-header">
          <div>
            <h3>${song.title}</h3>
            <span class="muted-text">${song.artist}</span>
          </div>
          <span class="pill-mustard">${isMastered ? "★ Mastered" : pct + "%"}</span>
        </div>
        <div class="progress-track">
          <div class="progress-fill" style="width: ${pct}%"></div>
        </div>
        <div class="parts-list">
          ${song.parts.map((part, idx) => `
            <button class="part-chip ${part.done ? "done" : ""}" onclick="toggleSongPart(${song.id}, ${idx})">
              ${part.done ? "✓" : "○"} ${part.name}
            </button>
          `).join("")}
        </div>
      </div>
    `;
  }).join("");
}

function renderAchievements() {
  const grid = document.getElementById("achievements-grid");
  const unlockedCount = state.unlockedAchievements.length;

  grid.innerHTML = ACHIEVEMENTS.map(ach => {
    const unlocked = state.unlockedAchievements.includes(ach.id);
    return `
      <div class="ach-card ${unlocked ? "unlocked" : ""}">
        <span class="ach-icon">${ach.icon}</span>
        <h4>${ach.title}</h4>
        <p>${ach.desc}</p>
      </div>
    `;
  }).join("");

  document.getElementById("unlocked-count").textContent = `${unlockedCount} / ${ACHIEVEMENTS.length} Unlocked`;
}

function renderProfile(metrics, level, rankTitle) {
  document.getElementById("profile-name").textContent = state.profile.name;
  document.getElementById("profile-avatar").textContent = state.profile.name.charAt(0).toUpperCase();
  document.getElementById("profile-level-badge").textContent = state.profile.level;
  document.getElementById("profile-rank").textContent = `Level ${level} • ${rankTitle}`;

  document.getElementById("p-total-hours").textContent = `${(metrics.totalMins / 60).toFixed(1)} hrs`;
  document.getElementById("p-week-hours").textContent = `${metrics.weekMins} min`;

  const masteredSongs = state.songs.filter(s => s.parts.every(p => p.done));
  document.getElementById("p-songs-mastered").textContent = masteredSongs.length;

  const unlockedBadges = ACHIEVEMENTS.filter(a => state.unlockedAchievements.includes(a.id));
  document.getElementById("p-badges-earned").textContent = unlockedBadges.length;

  document.getElementById("profile-songs-list").innerHTML = state.songs.map(s => {
    const done = s.parts.every(p => p.done);
    return `<span class="p-song-pill ${done ? "done" : ""}">${done ? "✓" : "♪"} ${s.title}</span>`;
  }).join("") || `<span class="muted-text">No songs added yet.</span>`;

  document.getElementById("profile-badges-list").innerHTML = unlockedBadges.map(b =>
    `<span title="${b.title}: ${b.desc}">${b.icon}</span>`
  ).join("") || `<span class="muted-text">Keep practicing to earn badges!</span>`;
}

// ==========================================
// 9. ANTI-EXPLOIT SONG PART TOGGLE & EVENTS
// ==========================================
function toggleSongPart(songId, partIdx) {
  const song = state.songs.find(s => s.id === songId);
  if (!song) return;
  const part = song.parts[partIdx];

  part.done = !part.done;

  if (part.done) {
    SoundFX.playPartCheck();
    if (!part.xpClaimed) {
      part.xpClaimed = true;
      state.xp += 25;
      showToast("+25 XP! Song section learned!");
    } else {
      showToast(`"${part.name}" marked as learned.`);
    }
  }

  saveState();
  renderAll();
}

function showToast(msg) {
  const t = document.getElementById("toast");
  t.textContent = msg;
  t.classList.remove("hidden");
  setTimeout(() => t.classList.add("hidden"), 3000);
}

function applyLanguage() {
  const lang = state.lang;
  document.documentElement.lang = lang;
  document.documentElement.dir = lang === "fa" ? "rtl" : "ltr";

  document.querySelectorAll("[data-i18n]").forEach(el => {
    const key = el.getAttribute("data-i18n");
    if (i18n[lang][key]) el.textContent = i18n[lang][key];
  });
}

function switchTab(tabName) {
  document.querySelectorAll(".nav-btn, .mob-nav-btn").forEach(b => {
    b.classList.toggle("active", b.dataset.tab === tabName);
  });
  document.querySelectorAll(".tab-panel").forEach(p => {
    p.classList.toggle("active", p.id === `tab-${tabName}`);
  });
}

document.querySelectorAll(".nav-btn, .mob-nav-btn").forEach(btn => {
  btn.addEventListener("click", () => switchTab(btn.dataset.tab));
});

document.getElementById("sound-toggle").addEventListener("click", () => {
  state.soundEnabled = !state.soundEnabled;
  if (state.soundEnabled) SoundFX.playPartCheck();
  saveState();
  renderAll();
});

document.getElementById("lang-toggle").addEventListener("click", () => {
  state.lang = state.lang === "en" ? "fa" : "en";
  saveState();
  renderAll();
});

const setupModal = document.getElementById("setup-modal");
const weeklySlider = document.getElementById("weekly-hours");

weeklySlider.addEventListener("input", () => {
  const hrs = parseFloat(weeklySlider.value);
  const mins = Math.round(hrs * 60);
  const avg = Math.round(mins / 7);
  document.getElementById("goal-display").textContent = `${hrs.toFixed(1)} hrs (${mins} mins)`;
  document.getElementById("daily-avg-preview").textContent = `Daily Avg: ~${avg} min/day`;
});

function openSetupModal() {
  document.getElementById("player-name").value = state.profile.name;
  weeklySlider.value = (state.profile.weeklyGoalMins / 60).toFixed(1);
  weeklySlider.dispatchEvent(new Event("input"));
  setupModal.classList.remove("hidden");
}

document.getElementById("open-settings").addEventListener("click", openSetupModal);
document.getElementById("edit-profile-btn").addEventListener("click", openSetupModal);

document.getElementById("setup-form").addEventListener("submit", e => {
  e.preventDefault();
  state.profile.name = document.getElementById("player-name").value.trim() || "Daniel";
  state.profile.level = document.querySelector('input[name="skillLevel"]:checked').value;
  state.profile.weeklyGoalMins = Math.round(parseFloat(weeklySlider.value) * 60);
  state.configured = true;
  setupModal.classList.add("hidden");
  saveState();
  renderAll();
  showToast("Goal & Profile saved!");
});

document.querySelectorAll(".chip-btn").forEach(btn => {
  btn.addEventListener("click", () => {
    document.getElementById("practice-mins").value = btn.dataset.mins;
  });
});

document.getElementById("practice-form").addEventListener("submit", e => {
  e.preventDefault();
  const mins = parseInt(document.getElementById("practice-mins").value, 10);
  if (!mins || mins <= 0 || mins > 480) return;

  const focus = document.getElementById("practice-focus").value;
  const songTitle = document.getElementById("practice-song-select").value;
  const note = document.getElementById("practice-note").value.trim();

  state.sessions.push({
    id: Date.now(),
    date: getTodayStr(),
    hour: new Date().getHours(),
    mins,
    focus,
    songTitle,
    note
  });

  const earnedXp = mins * 2;
  state.xp += earnedXp;

  document.getElementById("practice-mins").value = "";
  document.getElementById("practice-note").value = "";

  SoundFX.playLogSuccess();
  saveState();
  renderAll();
  showToast(`+${earnedXp} XP earned for ${mins} mins!`);
});

document.getElementById("song-form").addEventListener("submit", e => {
  e.preventDefault();
  const title = document.getElementById("song-title").value.trim();
  const artist = document.getElementById("song-artist").value.trim();
  const partsRaw = document.getElementById("song-parts").value.split(",");
  const parts = partsRaw
    .map(p => ({ name: p.trim(), done: false, xpClaimed: false }))
    .filter(p => p.name);

  if (!title || parts.length === 0) return;

  state.songs.push({ id: Date.now(), title, artist, parts });

  document.getElementById("song-title").value = "";
  document.getElementById("song-artist").value = "";

  SoundFX.playPartCheck();
  saveState();
  renderAll();
  showToast(`Added "${title}" to your songs!`);
});

let timerInterval = null;
let timerSeconds = 0;

document.getElementById("timer-toggle").addEventListener("click", function () {
  const box = document.getElementById("timer-box");
  if (timerInterval) {
    clearInterval(timerInterval);
    timerInterval = null;
    box.classList.remove("running");
    this.textContent = "▶";
    const mins = Math.max(1, Math.round(timerSeconds / 60));
    document.getElementById("practice-mins").value = mins;
    showToast(`Timer stopped: ${mins} min filled in.`);
    timerSeconds = 0;
    document.getElementById("live-timer").textContent = "00:00";
  } else {
    box.classList.add("running");
    this.textContent = "⏹";
    timerInterval = setInterval(() => {
      timerSeconds++;
      const m = String(Math.floor(timerSeconds / 60)).padStart(2, "0");
      const s = String(timerSeconds % 60).padStart(2, "0");
      document.getElementById("live-timer").textContent = `${m}:${s}`;
    }, 1000);
  }
});

// Initial render
renderAll();