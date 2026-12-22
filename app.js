// ==========================================
// 1. FIREBASE CONFIG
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
let communityUsers = [];

if (window.firebase) {
  firebase.initializeApp(firebaseConfig);
  auth = firebase.auth();
  db = firebase.firestore();
}

// Inline monochrome SVG icons for crisp vintage UI
const ICONS = {
  soundOn: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14"/></svg>`,
  soundOff: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><line x1="23" y1="9" x2="17" y2="15"/><line x1="17" y1="9" x2="23" y2="15"/></svg>`,
  play: `<svg viewBox="0 0 24 24" fill="currentColor"><polygon points="6 4 20 12 6 20 6 4"/></svg>`,
  stop: `<svg viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="6" width="12" height="12" rx="1.5"/></svg>`,
  edit: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>`,
  trash: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6M14 11v6"/><path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/></svg>`
};

function esc(str) {
  return String(str ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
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
// 3. I18N DICTIONARY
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
    playerProfileBadge: "PLAYER PROFILE",
    editSongBadge: "EDIT SONG",
    editSongTitle: "Update Song Details",
    songNameLabel: "Song Title",
    artistNameLabel: "Artist",
    partsLabel: "Sections (comma-separated)",
    btnCancel: "Cancel",
    btnSaveChanges: "Save Changes",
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
    navCommunity: "Leaderboard",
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
    quickSongTitleLabel: "New Song Title",
    quickSongArtistLabel: "Artist",
    notesLabel: "Session Notes",
    btnLogSession: "+ Log Session & Earn XP",
    recentSessions: "Recent Practice Logs",
    addSongTitle: "Add a Song or Riff to Master",
    btnAddSong: "+ Add Song",
    leaderboardTitle: "Guitarists Leaderboard",
    leaderboardSub: "Click any guitarist to inspect their profile, repertoire, and trophies.",
    btnRefresh: "↻ Refresh",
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
    playerProfileBadge: "پروفایل نوازنده",
    editSongBadge: "ویرایش آهنگ",
    editSongTitle: "ویرایش مشخصات آهنگ",
    songNameLabel: "نام آهنگ",
    artistNameLabel: "نام خواننده / بند",
    partsLabel: "بخش‌های آهنگ (با ویرگول جدا کنید)",
    btnCancel: "انصراف",
    btnSaveChanges: "ذخیره تغییرات",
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
    navSongs: "آهنگ‌ها",
    navCommunity: "لیدربورد",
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
    quickSongTitleLabel: "نام آهنگ جدید",
    quickSongArtistLabel: "خواننده / بند",
    notesLabel: "یادداشت جلسه",
    btnLogSession: "+ ثبت تمرین و دریافت XP",
    recentSessions: "تمرین‌های اخیر",
    addSongTitle: "افزودن آهنگ یا ریف جدید",
    btnAddSong: "+ افزودن آهنگ",
    leaderboardTitle: "جدول رده‌بندی نوازندگان",
    leaderboardSub: "روی نام هر نوازنده کلیک کنید تا پروفایل، آهنگ‌ها و جام‌های او را ببینید.",
    btnRefresh: "↻ بروزرسانی",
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
// 4. RANKS & 24 ACHIEVEMENTS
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
const STORAGE_KEY = "guitarprog_state_v4";

const defaultState = () => ({
  lang: "en",
  soundEnabled: true,
  configured: false,
  profile: {
    name: "Daniel",
    level: "Intermediate",
    weeklyGoalMins: 180,
    avatarData: ""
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
      const metrics = computeMetrics();
      const cloudPayload = {
        ...state,
        publicSummary: {
          uid: currentUser.uid,
          name: state.profile.name,
          level: state.profile.level,
          avatarData: state.profile.avatarData || "",
          xp: state.xp,
          streak: metrics.streak,
          totalMins: metrics.totalMins,
          weekMins: metrics.weekMins,
          masteredCount: state.songs.filter(s => s.parts.length > 0 && s.parts.every(p => p.done)).length,
          badgesCount: state.unlockedAchievements.length
        }
      };
      await db.collection("users").doc(currentUser.uid).set(cloudPayload);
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
      const data = doc.data();
      delete data.publicSummary;
      state = {
        ...defaultState(),
        ...data,
        profile: { ...defaultState().profile, ...(data.profile || {}) }
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } else {
      await saveState();
    }
  } catch (err) {
    console.error("Error loading cloud data:", err);
  }
}

// ==========================================
// 6. PROFILE PHOTO UPLOAD & COMPRESSION
// ==========================================
document.getElementById("avatar-upload").addEventListener("change", function (e) {
  const file = e.target.files[0];
  if (!file) return;

  const reader = new FileReader();
  reader.onload = function (event) {
    const img = new Image();
    img.onload = function () {
      const canvas = document.createElement("canvas");
      const size = 200;
      canvas.width = size;
      canvas.height = size;
      const ctx = canvas.getContext("2d");

      const minSide = Math.min(img.width, img.height);
      const sx = (img.width - minSide) / 2;
      const sy = (img.height - minSide) / 2;
      ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, size, size);

      state.profile.avatarData = canvas.toDataURL("image/jpeg", 0.8);
      saveState();
      renderAll();
      showToast("Profile photo updated!");
    };
    img.src = event.target.result;
  };
  reader.readAsDataURL(file);
});

// ==========================================
// 7. COMMUNITY LEADERBOARD & PUBLIC PROFILE
// ==========================================
async function fetchLeaderboard() {
  const listEl = document.getElementById("leaderboard-list");
  if (!db || !currentUser) {
    listEl.innerHTML = `<p class="muted-text">Log in with an account to view the online leaderboard and other guitarists' profiles.</p>`;
    return;
  }

  listEl.innerHTML = `<p class="muted-text">Loading guitarists...</p>`;
  try {
    const snapshot = await db.collection("users").get();
    communityUsers = [];
    snapshot.forEach(doc => {
      const data = doc.data();
      if (data && data.profile) {
        const totalMins = (data.sessions || []).reduce((acc, s) => acc + (s.mins || 0), 0);
        communityUsers.push({
          uid: doc.id,
          name: data.profile.name || "Guitarist",
          level: data.profile.level || "Intermediate",
          avatarData: data.profile.avatarData || "",
          xp: data.xp || 0,
          streak: data.publicSummary ? data.publicSummary.streak : 0,
          totalMins,
          songs: data.songs || [],
          unlockedAchievements: data.unlockedAchievements || []
        });
      }
    });

    communityUsers.sort((a, b) => b.xp - a.xp);
    renderLeaderboard();
  } catch (err) {
    console.error("Leaderboard error:", err);
    listEl.innerHTML = `<p class="error-text">Unable to load leaderboard. Check Firestore read rules.</p>`;
  }
}

function renderLeaderboard() {
  const listEl = document.getElementById("leaderboard-list");
  const query = document.getElementById("player-search").value.trim().toLowerCase();

  const filtered = communityUsers.filter(u => u.name.toLowerCase().includes(query));

  if (filtered.length === 0) {
    listEl.innerHTML = `<p class="muted-text">No guitarists found matching "${esc(query)}".</p>`;
    return;
  }

  listEl.innerHTML = filtered.map((u, idx) => {
    const rankNum = idx + 1;
    const rankClass = rankNum === 1 ? "top-1" : rankNum === 2 ? "top-2" : rankNum === 3 ? "top-3" : "";
    const lvl = Math.floor(u.xp / 300) + 1;
    const isMe = currentUser && u.uid === currentUser.uid;
    const avatarHtml = u.avatarData
      ? `<img src="${u.avatarData}" alt="${esc(u.name)}" />`
      : esc(u.name.charAt(0).toUpperCase());

    return `
      <div class="lb-row ${isMe ? "me" : ""}" data-tip="Click to inspect ${esc(u.name)}'s profile & trophies" onclick="openPublicProfile('${esc(u.uid)}')">
        <div class="lb-left">
          <span class="lb-rank ${rankClass}">${String(rankNum).padStart(2, "0")}</span>
          <div class="lb-avatar">${avatarHtml}</div>
          <div class="lb-info">
            <strong>${esc(u.name)} ${isMe ? '<span class="badge-tag sage">You</span>' : ""}</strong>
            <span>LVL ${lvl} · ${esc(u.level)} · ${(u.totalMins / 60).toFixed(1)} hrs</span>
          </div>
        </div>
        <div class="lb-right">
          <div>
            <span class="lb-xp">${u.xp} XP</span>
            <span class="lb-sub">${u.streak}d streak</span>
          </div>
        </div>
      </div>
    `;
  }).join("");
}

function openPublicProfile(uid) {
  const user = communityUsers.find(u => u.uid === uid);
  if (!user) return;

  const lvl = Math.floor(user.xp / 300) + 1;
  const rankTitle = RANKS[Math.min(lvl - 1, RANKS.length - 1)];
  const masteredCount = user.songs.filter(s => s.parts && s.parts.length > 0 && s.parts.every(p => p.done)).length;

  const avatarEl = document.getElementById("pub-avatar");
  avatarEl.innerHTML = user.avatarData
    ? `<img src="${user.avatarData}" alt="${esc(user.name)}" />`
    : esc(user.name.charAt(0).toUpperCase());

  document.getElementById("pub-name").textContent = user.name;
  document.getElementById("pub-level-badge").textContent = user.level;
  document.getElementById("pub-rank").textContent = `Level ${lvl} • ${rankTitle} (${user.xp} XP)`;
  document.getElementById("pub-total-hours").textContent = `${(user.totalMins / 60).toFixed(1)} hrs`;
  document.getElementById("pub-streak").textContent = `${user.streak} d`;
  document.getElementById("pub-songs-mastered").textContent = masteredCount;
  document.getElementById("pub-badges-earned").textContent = user.unlockedAchievements.length;

  document.getElementById("pub-songs-list").innerHTML = user.songs.map(s => {
    const done = s.parts && s.parts.every(p => p.done);
    return `<span class="p-song-pill ${done ? "done" : ""}">${done ? "✓" : "♪"} ${esc(s.title)} — ${esc(s.artist)}</span>`;
  }).join("") || `<span class="muted-text">No songs listed yet.</span>`;

  const unlockedBadges = ACHIEVEMENTS.filter(a => user.unlockedAchievements.includes(a.id));
  document.getElementById("pub-badges-list").innerHTML = unlockedBadges.map(b =>
    `<span class="p-trophy-pill" data-tip="${esc(b.desc)}"><span class="t-icon">${b.icon}</span> ${esc(b.title)}</span>`
  ).join("") || `<span class="muted-text">No trophies unlocked yet.</span>`;

  document.getElementById("public-profile-modal").classList.remove("hidden");
}

document.getElementById("close-public-profile").addEventListener("click", () => {
  document.getElementById("public-profile-modal").classList.add("hidden");
});

document.getElementById("player-search").addEventListener("input", renderLeaderboard);
document.getElementById("refresh-leaderboard").addEventListener("click", fetchLeaderboard);

// ==========================================
// 8. AUTHENTICATION HANDLERS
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
  const syncEl = document.getElementById("sync-indicator");
  syncEl.textContent = "● Local";
  syncEl.classList.remove("online");
  syncEl.setAttribute("data-tip", "Saved locally on this device");
  document.getElementById("auth-modal").classList.remove("hidden");
});

if (auth) {
  auth.onAuthStateChanged(async user => {
    if (user) {
      currentUser = user;
      document.getElementById("auth-modal").classList.add("hidden");
      const syncEl = document.getElementById("sync-indicator");
      syncEl.textContent = "● Synced";
      syncEl.classList.add("online");
      syncEl.setAttribute("data-tip", `Synced with cloud (${user.email})`);
      document.getElementById("profile-account-email").textContent = user.email;
      await loadCloudState(user.uid);
      await saveState();
      if (!state.configured) openSetupModal();
      renderAll();
      fetchLeaderboard();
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
// 9. METRICS & ACHIEVEMENT CHECKER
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
// 10. UI RENDERING
// ==========================================
function renderAll() {
  applyLanguage();
  const metrics = computeMetrics();
  checkAchievements(metrics, !state.configured);

  document.getElementById("sound-toggle").innerHTML = state.soundEnabled ? ICONS.soundOn : ICONS.soundOff;
  const timerToggleEl = document.getElementById("timer-toggle");
  timerToggleEl.innerHTML = timerInterval ? ICONS.stop : ICONS.play;

  const level = Math.floor(state.xp / 300) + 1;
  const currentLvlXp = state.xp % 300;
  const xpRemaining = 300 - currentLvlXp;
  const rankTitle = RANKS[Math.min(level - 1, RANKS.length - 1)];

  document.getElementById("ui-level").textContent = level;
  document.getElementById("ui-rank-title").textContent = rankTitle;
  document.getElementById("ui-xp").textContent = currentLvlXp;
  document.getElementById("ui-next-xp").textContent = 300;
  document.getElementById("ui-xp-bar").style.width = `${(currentLvlXp / 300) * 100}%`;
  document.getElementById("ui-streak").textContent = metrics.streak;
  document.getElementById("header-level-tag").textContent = state.profile.level;

  // Dynamic hover tooltip info
  document.getElementById("xp-bar-tooltip-target").setAttribute(
    "data-tip",
    `Total: ${state.xp} XP · ${xpRemaining} XP until Level ${level + 1} (2 XP/min practiced)`
  );
  document.getElementById("level-tooltip-target").setAttribute(
    "data-tip",
    `Rank: ${rankTitle} · Level up every 300 XP`
  );
  document.getElementById("streak-tooltip-target").setAttribute(
    "data-tip",
    metrics.streak > 0
      ? `${metrics.streak} consecutive day(s) logged — practice daily to keep the chain`
      : "Log a session today to start a practice streak"
  );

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
  const goalLinePct = Math.min(100, Math.round((metrics.dailyAvg / maxRef) * 100));

  for (let i = 0; i < 7; i++) {
    const d = new Date(metrics.weekStart);
    d.setDate(d.getDate() + i);
    const key = d.toISOString().split("T")[0];
    const mins = metrics.dailyMap[key] || 0;
    const heightPct = Math.min(100, Math.round((mins / maxRef) * 100));
    const hitGoal = mins >= metrics.dailyAvg && mins > 0;
    const tipText = `${dayNames[i]} (${key}): ${mins} min / ${metrics.dailyAvg}m daily target`;

    chart.innerHTML += `
      <div class="day-col" data-tip="${esc(tipText)}">
        <span class="day-val">${mins > 0 ? mins + "m" : ""}</span>
        <div class="day-bar-bg">
          <span class="goal-tick" style="bottom: ${goalLinePct}%"></span>
          <div class="day-bar-fill ${hitGoal ? "hit-goal" : ""}" style="height: ${heightPct}%"></div>
        </div>
        <span class="day-name">${dayNames[i]}</span>
      </div>
    `;
  }
}

function renderSessions() {
  const list = document.getElementById("session-list");
  if (state.sessions.length === 0) {
    list.innerHTML = `<p class="muted-text">No sessions logged yet. Start playing and log your first session above.</p>`;
    return;
  }

  list.innerHTML = state.sessions
    .slice()
    .reverse()
    .slice(0, 8)
    .map(s => `
      <div class="session-item" data-tip="Earned +${s.mins * 2} XP for this session">
        <div class="session-meta">
          <strong>${esc(s.focus)}${s.songTitle ? ` · <span class="accent-text">${esc(s.songTitle)}</span>` : ""}</strong>
          <span>${esc(s.date)}${s.note ? ` — "${esc(s.note)}"` : ""}</span>
        </div>
        <div class="session-mins">+${s.mins} min</div>
      </div>
    `)
    .join("");
}

function renderSongs() {
  const grid = document.getElementById("songs-grid");
  const select = document.getElementById("practice-song-select");
  const prevVal = select.value;

  select.innerHTML =
    `<option value="">-- General Practice --</option>` +
    `<option value="__NEW_SONG__">+ Add New Song...</option>` +
    state.songs.map(s => `<option value="${esc(s.title)}">${esc(s.title)} (${esc(s.artist)})</option>`).join("");

  if (prevVal && [...select.options].some(o => o.value === prevVal)) {
    select.value = prevVal;
  }

  if (state.songs.length === 0) {
    grid.innerHTML = `<p class="muted-text">No songs added yet. Add a song above to track its sections.</p>`;
    return;
  }

  grid.innerHTML = state.songs.map((song, songIdx) => {
    const doneCount = song.parts.filter(p => p.done).length;
    const pct = Math.round((doneCount / song.parts.length) * 100);
    const isMastered = pct === 100;
    const catalogNo = String(songIdx + 1).padStart(2, "0");

    return `
      <div class="song-card ${isMastered ? "mastered" : ""}">
        <div class="card-header">
          <div>
            <span class="song-catalog-num">NO. ${catalogNo}</span>
            <h3>${esc(song.title)}</h3>
            <span class="muted-text">${esc(song.artist)}</span>
          </div>
          <div class="song-actions">
            <span class="badge-tag ${isMastered ? "sage" : "blue"} mono" data-tip="${doneCount} of ${song.parts.length} sections learned">${isMastered ? "MASTERED" : pct + "%"}</span>
            <button type="button" class="icon-action-btn" data-tip="Edit song details or sections" onclick="openEditSong(${song.id})" aria-label="Edit song">${ICONS.edit}</button>
            <button type="button" class="icon-action-btn delete tip-left" data-tip="Remove song from repertoire" onclick="deleteSong(${song.id})" aria-label="Delete song">${ICONS.trash}</button>
          </div>
        </div>
        <div class="progress-track">
          <div class="progress-fill ${isMastered ? "" : "blue"}" style="width: ${pct}%"></div>
        </div>
        <div class="parts-list">
          ${song.parts.map((part, idx) => `
            <button class="part-chip ${part.done ? "done" : ""}" data-tip="${part.done ? "Click to uncheck" : (part.xpClaimed ? "Mark as learned" : "Click to mark learned (+25 XP)")}" onclick="toggleSongPart(${song.id}, ${idx})">
              ${part.done ? "✓" : "○"} ${esc(part.name)}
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
      <div class="ach-card ${unlocked ? "unlocked" : ""}" data-tip="${unlocked ? "Unlocked (+100 XP claimed)" : "Locked — " + esc(ach.desc)}">
        <div class="ach-icon-wrap">
          <span class="ach-icon">${ach.icon}</span>
        </div>
        <h4>${esc(ach.title)}</h4>
        <p>${esc(ach.desc)}</p>
      </div>
    `;
  }).join("");

  document.getElementById("unlocked-count").textContent = `${unlockedCount} / ${ACHIEVEMENTS.length} Unlocked`;
}

function renderProfile(metrics, level, rankTitle) {
  document.getElementById("profile-name").textContent = state.profile.name;
  const avatarEl = document.getElementById("profile-avatar");
  if (state.profile.avatarData) {
    avatarEl.innerHTML = `<img src="${state.profile.avatarData}" alt="${esc(state.profile.name)}" />`;
  } else {
    avatarEl.textContent = state.profile.name.charAt(0).toUpperCase();
  }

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
    const doneParts = s.parts.filter(p => p.done).length;
    return `<span class="p-song-pill ${done ? "done" : ""}" data-tip="${esc(s.artist)} · ${doneParts}/${s.parts.length} parts">${done ? "✓" : "♪"} ${esc(s.title)}</span>`;
  }).join("") || `<span class="muted-text">No songs added yet.</span>`;

  document.getElementById("profile-badges-list").innerHTML = unlockedBadges.map(b =>
    `<span class="p-trophy-pill" data-tip="${esc(b.desc)}"><span class="t-icon">${b.icon}</span> ${esc(b.title)}</span>`
  ).join("") || `<span class="muted-text">Keep practicing to earn trophies!</span>`;
}

// ==========================================
// 11. SONG EDIT, DELETE & ANTI-EXPLOIT TOGGLE
// ==========================================
function openEditSong(songId) {
  const song = state.songs.find(s => s.id === songId);
  if (!song) return;

  document.getElementById("edit-song-id").value = song.id;
  document.getElementById("edit-song-title").value = song.title;
  document.getElementById("edit-song-artist").value = song.artist;
  document.getElementById("edit-song-parts").value = song.parts.map(p => p.name).join(", ");
  document.getElementById("edit-song-modal").classList.remove("hidden");
}

document.getElementById("cancel-edit-song").addEventListener("click", () => {
  document.getElementById("edit-song-modal").classList.add("hidden");
});

document.getElementById("edit-song-form").addEventListener("submit", e => {
  e.preventDefault();
  const songId = Number(document.getElementById("edit-song-id").value);
  const song = state.songs.find(s => s.id === songId);
  if (!song) return;

  const newTitle = document.getElementById("edit-song-title").value.trim();
  const newArtist = document.getElementById("edit-song-artist").value.trim();
  const newPartNames = document.getElementById("edit-song-parts").value
    .split(",")
    .map(p => p.trim())
    .filter(Boolean);

  if (!newTitle || newPartNames.length === 0) return;

  const updatedParts = newPartNames.map(name => {
    const existing = song.parts.find(p => p.name.toLowerCase() === name.toLowerCase());
    return existing ? { ...existing, name } : { name, done: false, xpClaimed: false };
  });

  song.title = newTitle;
  song.artist = newArtist;
  song.parts = updatedParts;

  document.getElementById("edit-song-modal").classList.add("hidden");
  saveState();
  renderAll();
  showToast("Song updated!");
});

function deleteSong(songId) {
  const song = state.songs.find(s => s.id === songId);
  if (!song) return;

  const msg = state.lang === "fa"
    ? `آهنگ «${song.title}» حذف شود؟`
    : `Delete "${song.title}" from your songs?`;

  if (confirm(msg)) {
    state.songs = state.songs.filter(s => s.id !== songId);
    saveState();
    renderAll();
    showToast(`Deleted "${song.title}"`);
  }
}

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

// ==========================================
// 12. GENERAL EVENTS, QUICK SONG & TIMERS
// ==========================================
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
  if (tabName === "community") fetchLeaderboard();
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
  const radioToSelect = document.querySelector(`input[name="skillLevel"][value="${state.profile.level}"]`);
  if (radioToSelect) radioToSelect.checked = true;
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

// Show/hide inline new song inputs when "+ Add New Song..." is picked
const songSelectEl = document.getElementById("practice-song-select");
const quickNewSongBox = document.getElementById("quick-new-song-box");
const quickTitleInput = document.getElementById("quick-song-title");
const quickArtistInput = document.getElementById("quick-song-artist");

songSelectEl.addEventListener("change", () => {
  if (songSelectEl.value === "__NEW_SONG__") {
    quickNewSongBox.classList.remove("hidden");
    quickTitleInput.required = true;
    quickTitleInput.focus();
  } else {
    quickNewSongBox.classList.add("hidden");
    quickTitleInput.required = false;
  }
});

document.getElementById("practice-form").addEventListener("submit", e => {
  e.preventDefault();
  const mins = parseInt(document.getElementById("practice-mins").value, 10);
  if (!mins || mins <= 0 || mins > 480) return;

  const focus = document.getElementById("practice-focus").value;
  let songTitle = songSelectEl.value;
  const note = document.getElementById("practice-note").value.trim();

  if (songTitle === "__NEW_SONG__") {
    const newTitle = quickTitleInput.value.trim();
    const newArtist = quickArtistInput.value.trim() || "Unknown Artist";
    if (!newTitle) return;

    const alreadyExists = state.songs.some(s => s.title.toLowerCase() === newTitle.toLowerCase());
    if (!alreadyExists) {
      state.songs.push({
        id: Date.now() + 1,
        title: newTitle,
        artist: newArtist,
        parts: [
          { name: "Intro", done: false, xpClaimed: false },
          { name: "Verse", done: false, xpClaimed: false },
          { name: "Chorus", done: false, xpClaimed: false },
          { name: "Solo", done: false, xpClaimed: false }
        ]
      });
    }
    songTitle = newTitle;
    quickTitleInput.value = "";
    quickArtistInput.value = "";
    quickTitleInput.required = false;
    quickNewSongBox.classList.add("hidden");
  }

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
  songSelectEl.value = "";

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
    this.innerHTML = ICONS.play;
    const mins = Math.max(1, Math.round(timerSeconds / 60));
    document.getElementById("practice-mins").value = mins;
    showToast(`Timer stopped: ${mins} min filled in.`);
    timerSeconds = 0;
    document.getElementById("live-timer").textContent = "00:00";
  } else {
    box.classList.add("running");
    this.innerHTML = ICONS.stop;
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