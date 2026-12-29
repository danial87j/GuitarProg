// ==========================================
// 1. FIREBASE CONFIG (Public client ID only; enforce security via Firestore Rules + API key restrictions)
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
  sun: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/></svg>`,
  moon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>`,
  soundOn: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14"/></svg>`,
  soundOff: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><line x1="23" y1="9" x2="17" y2="15"/><line x1="17" y1="9" x2="23" y2="15"/></svg>`,
  play: `<svg viewBox="0 0 24 24" fill="currentColor"><polygon points="6 4 20 12 6 20 6 4"/></svg>`,
  stop: `<svg viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="6" width="12" height="12" rx="1.5"/></svg>`,
  edit: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>`,
  trash: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6M14 11v6"/><path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/></svg>`
};

// ==========================================
// 2. SECURITY & SANITIZATION HELPERS
// ==========================================
const LIMITS = {
  maxNameLen: 40,
  maxSongTitleLen: 80,
  maxArtistLen: 80,
  maxPartLen: 40,
  maxPartsPerSong: 20,
  maxSongs: 300,
  maxSessions: 2000,
  maxNoteLen: 200,
  maxClaimedParts: 1000,
  maxSessionMins: 480,
  maxDailyMins: 720,
  minWeeklyGoalMins: 60,
  maxWeeklyGoalMins: 1200,
  maxXp: 1000000,
  maxAvatarChars: 80000,
  maxUploadBytes: 5 * 1024 * 1024,
  logCooldownMs: 3000
};

const ALLOWED_LEVELS = ["Beginner", "Intermediate", "Advanced"];
const ALLOWED_FOCUS = [
  "Song Practice",
  "Technique & Speed",
  "Chords & Rhythm",
  "Music Theory & Scales",
  "Improvisation"
];
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const AVATAR_DATA_RE = /^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/;

function esc(str) {
  return String(str ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function sanitizeText(str, maxLen) {
  return String(str ?? "")
    .replace(/[\u0000-\u001F\u007F]/g, " ")
    .trim()
    .slice(0, maxLen);
}

function sanitizeAvatarUrl(url) {
  if (typeof url !== "string" || url.length === 0 || url.length > LIMITS.maxAvatarChars) {
    return "";
  }
  return AVATAR_DATA_RE.test(url) ? url : "";
}

function renderAvatarContent(name, avatarData) {
  const safeUrl = sanitizeAvatarUrl(avatarData);
  if (safeUrl) {
    return `<img src="${esc(safeUrl)}" alt="${esc(name)}" />`;
  }
  return esc((name || "G").charAt(0).toUpperCase());
}

function clampInt(val, min, max, fallback = min) {
  const num = Number(val);
  if (!Number.isFinite(num)) return fallback;
  return Math.max(min, Math.min(max, Math.floor(num)));
}

function partClaimKey(songTitle, partName) {
  return `${sanitizeText(songTitle, LIMITS.maxSongTitleLen).toLowerCase()}::${sanitizeText(partName, LIMITS.maxPartLen).toLowerCase()}`;
}

function detectImageMime(bytes) {
  if (bytes.length < 12) return null;
  // JPEG: FF D8 FF
  if (bytes[0] === 0xFF && bytes[1] === 0xD8 && bytes[2] === 0xFF) return "image/jpeg";
  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4E && bytes[3] === 0x47 &&
    bytes[4] === 0x0D && bytes[5] === 0x0A && bytes[6] === 0x1A && bytes[7] === 0x0A
  ) return "image/png";
  // WebP: RIFF....WEBP
  if (
    bytes[0] === 0x52 && bytes[1] === 0x49 && bytes[2] === 0x46 && bytes[3] === 0x46 &&
    bytes[8] === 0x57 && bytes[9] === 0x45 && bytes[10] === 0x42 && bytes[11] === 0x50
  ) return "image/webp";
  return null;
}

// ==========================================
// 3. THEME CONTROLLER (Auto-follows browser)
// ==========================================
const THEME_KEY = "guitarprog_theme";
const systemDarkQuery = window.matchMedia ? window.matchMedia("(prefers-color-scheme: dark)") : null;

function getActiveTheme() {
  return document.documentElement.getAttribute("data-theme") === "dark" ? "dark" : "light";
}

function applyTheme(theme) {
  document.documentElement.setAttribute("data-theme", theme);
  const btn = document.getElementById("theme-toggle");
  if (!btn) return;
  const isDark = theme === "dark";
  const hasOverride = !!localStorage.getItem(THEME_KEY);
  const suffix = hasOverride ? "" : " (following browser)";
  btn.innerHTML = isDark ? ICONS.sun : ICONS.moon;
  btn.setAttribute("data-tip", isDark ? `Switch to sage light theme${suffix}` : `Switch to dark pine theme${suffix}`);
  btn.setAttribute("aria-label", isDark ? "Switch to light theme" : "Switch to dark theme");
}

function initTheme() {
  const saved = localStorage.getItem(THEME_KEY);
  const initial = saved ? saved : (systemDarkQuery && systemDarkQuery.matches ? "dark" : "light");
  applyTheme(initial);

  if (systemDarkQuery) {
    const onSystemChange = e => {
      if (!localStorage.getItem(THEME_KEY)) {
        applyTheme(e.matches ? "dark" : "light");
      }
    };
    if (systemDarkQuery.addEventListener) {
      systemDarkQuery.addEventListener("change", onSystemChange);
    } else if (systemDarkQuery.addListener) {
      systemDarkQuery.addListener(onSystemChange);
    }
  }
}

document.getElementById("theme-toggle").addEventListener("click", () => {
  const next = getActiveTheme() === "dark" ? "light" : "dark";
  localStorage.setItem(THEME_KEY, next);
  applyTheme(next);
});

// ==========================================
// 4. WEB AUDIO SYNTHESIZER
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
// 5. RANKS & 24 ACHIEVEMENTS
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

const VALID_ACH_IDS = new Set(ACHIEVEMENTS.map(a => a.id));

// ==========================================
// 6. STATE, VALIDATION & CLOUD SYNC ENGINE
// ==========================================
const STORAGE_KEY = "guitarprog_state_v4";

const defaultState = () => ({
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
  claimedParts: [],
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

function sanitizeState(raw) {
  const base = defaultState();
  if (!raw || typeof raw !== "object") return base;

  const rawProfile = raw.profile && typeof raw.profile === "object" ? raw.profile : {};
  const cleanName = sanitizeText(rawProfile.name, LIMITS.maxNameLen) || "Guitarist";
  const cleanLevel = ALLOWED_LEVELS.includes(rawProfile.level) ? rawProfile.level : "Intermediate";
  const cleanGoal = clampInt(rawProfile.weeklyGoalMins, LIMITS.minWeeklyGoalMins, LIMITS.maxWeeklyGoalMins, 180);
  const cleanAvatar = sanitizeAvatarUrl(rawProfile.avatarData);

  const cleanAchievements = Array.isArray(raw.unlockedAchievements)
    ? [...new Set(raw.unlockedAchievements.filter(id => typeof id === "string" && VALID_ACH_IDS.has(id)))]
    : [];

  const cleanClaimed = Array.isArray(raw.claimedParts)
    ? [...new Set(raw.claimedParts.filter(k => typeof k === "string").map(k => k.slice(0, 130)))].slice(0, LIMITS.maxClaimedParts)
    : [];

  const cleanSessions = Array.isArray(raw.sessions)
    ? raw.sessions
        .filter(s => s && typeof s === "object")
        .map(s => {
          const mins = clampInt(s.mins, 0, LIMITS.maxSessionMins, 0);
          const date = typeof s.date === "string" && DATE_RE.test(s.date) ? s.date : "";
          if (mins < 1 || !date) return null;
          return {
            id: clampInt(s.id, 1, Number.MAX_SAFE_INTEGER, Date.now()),
            date,
            hour: clampInt(s.hour, 0, 23, 12),
            mins,
            focus: ALLOWED_FOCUS.includes(s.focus) ? s.focus : "Song Practice",
            songTitle: sanitizeText(s.songTitle, LIMITS.maxSongTitleLen),
            note: sanitizeText(s.note, LIMITS.maxNoteLen)
          };
        })
        .filter(Boolean)
        .slice(-LIMITS.maxSessions)
    : [];

  const cleanSongs = Array.isArray(raw.songs)
    ? raw.songs
        .filter(song => song && typeof song === "object")
        .map((song, idx) => {
          const title = sanitizeText(song.title, LIMITS.maxSongTitleLen);
          const artist = sanitizeText(song.artist, LIMITS.maxArtistLen) || "Unknown Artist";
          if (!title || !Array.isArray(song.parts)) return null;

          const seenParts = new Set();
          const parts = [];
          song.parts.forEach(p => {
            if (!p || typeof p !== "object") return;
            const name = sanitizeText(p.name, LIMITS.maxPartLen);
            const norm = name.toLowerCase();
            if (!name || seenParts.has(norm) || parts.length >= LIMITS.maxPartsPerSong) return;
            seenParts.add(norm);
            const key = partClaimKey(title, name);
            const alreadyClaimed = !!p.xpClaimed || cleanClaimed.includes(key);
            if (alreadyClaimed && !cleanClaimed.includes(key) && cleanClaimed.length < LIMITS.maxClaimedParts) {
              cleanClaimed.push(key);
            }
            parts.push({ name, done: !!p.done, xpClaimed: alreadyClaimed });
          });

          if (parts.length === 0) return null;
          return {
            id: clampInt(song.id, 1, Number.MAX_SAFE_INTEGER, idx + 1),
            title,
            artist,
            parts
          };
        })
        .filter(Boolean)
        .slice(0, LIMITS.maxSongs)
    : base.songs;

  return {
    soundEnabled: raw.soundEnabled !== false,
    configured: !!raw.configured,
    profile: {
      name: cleanName,
      level: cleanLevel,
      weeklyGoalMins: cleanGoal,
      avatarData: cleanAvatar
    },
    xp: clampInt(raw.xp, 0, LIMITS.maxXp, 0),
    unlockedAchievements: cleanAchievements,
    claimedParts: cleanClaimed,
    sessions: cleanSessions,
    songs: cleanSongs
  };
}

let state = sanitizeState(loadLocalState());
let popupQueue = [];
let isPopupOpen = false;
let timerInterval = null;
let timerSeconds = 0;
let lastLogAt = 0;
let isSaving = false;
let savePending = false;

function loadLocalState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

async function saveState() {
  state = sanitizeState(state);
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));

  if (!currentUser || !db) return;

  if (isSaving) {
    savePending = true;
    return;
  }

  isSaving = true;
  try {
    const metrics = computeMetrics();
    const serverTs = firebase.firestore.FieldValue.serverTimestamp();

    const privatePayload = {
      soundEnabled: state.soundEnabled,
      configured: state.configured,
      profile: {
        name: state.profile.name,
        level: state.profile.level,
        weeklyGoalMins: state.profile.weeklyGoalMins,
        avatarData: state.profile.avatarData
      },
      xp: state.xp,
      unlockedAchievements: state.unlockedAchievements,
      claimedParts: state.claimedParts,
      sessions: state.sessions,
      songs: state.songs,
      updatedAt: serverTs
    };

    // Only public non-sensitive summary goes to publicProfiles (no session notes or email)
    const publicPayload = {
      uid: currentUser.uid,
      name: state.profile.name,
      level: state.profile.level,
      avatarData: state.profile.avatarData,
      xp: state.xp,
      streak: clampInt(metrics.streak, 0, 3650, 0),
      totalMins: clampInt(metrics.totalMins, 0, 1000000, 0),
      weekMins: clampInt(metrics.weekMins, 0, 10080, 0),
      songs: state.songs.map(s => {
        const doneParts = s.parts.filter(p => p.done).length;
        return {
          title: s.title,
          artist: s.artist,
          done: s.parts.length > 0 && doneParts === s.parts.length,
          doneParts,
          totalParts: s.parts.length
        };
      }),
      unlockedAchievements: state.unlockedAchievements,
      updatedAt: serverTs
    };

    const batch = db.batch();
    batch.set(db.collection("users").doc(currentUser.uid), privatePayload);
    batch.set(db.collection("publicProfiles").doc(currentUser.uid), publicPayload);
    await batch.commit();
  } catch (err) {
    console.error("Cloud sync failed:", err);
    showToast("Cloud sync blocked or offline — saved locally.");
  } finally {
    isSaving = false;
    if (savePending) {
      savePending = false;
      saveState();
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
      delete data.updatedAt;
      state = sanitizeState(data);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    }
  } catch (err) {
    console.error("Error loading cloud data:", err);
  }
}

// ==========================================
// 7. SAFE PROFILE PHOTO UPLOAD (Magic Bytes + Canvas Re-encode)
// ==========================================
document.getElementById("avatar-upload").addEventListener("change", function (e) {
  const input = e.target;
  const file = input.files && input.files[0];
  if (!file) return;

  if (file.size <= 0 || file.size > LIMITS.maxUploadBytes) {
    showToast("Photo must be smaller than 5 MB.");
    input.value = "";
    return;
  }

  const headerReader = new FileReader();
  headerReader.onerror = () => {
    showToast("Could not read that file.");
    input.value = "";
  };
  headerReader.onload = function (headerEvent) {
    const bytes = new Uint8Array(headerEvent.target.result);
    const detectedMime = detectImageMime(bytes);
    if (!detectedMime) {
      showToast("Only valid JPEG, PNG, or WebP photos are allowed.");
      input.value = "";
      return;
    }

    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onerror = function () {
      URL.revokeObjectURL(objectUrl);
      showToast("Corrupted or invalid image file.");
      input.value = "";
    };
    img.onload = function () {
      try {
        const canvas = document.createElement("canvas");
        const size = 200;
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext("2d");

        const minSide = Math.min(img.width, img.height);
        const sx = (img.width - minSide) / 2;
        const sy = (img.height - minSide) / 2;
        ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, size, size);

        const dataUrl = canvas.toDataURL("image/jpeg", 0.72);
        const safeUrl = sanitizeAvatarUrl(dataUrl);
        if (!safeUrl) {
          showToast("Image could not be processed safely.");
          return;
        }

        state.profile.avatarData = safeUrl;
        saveState();
        renderAll();
        showToast("Profile photo updated!");
      } finally {
        URL.revokeObjectURL(objectUrl);
        input.value = "";
      }
    };
    img.src = objectUrl;
  };
  headerReader.readAsArrayBuffer(file.slice(0, 12));
});

// ==========================================
// 8. COMMUNITY LEADERBOARD & PUBLIC PROFILE
// ==========================================
async function fetchLeaderboard() {
  const listEl = document.getElementById("leaderboard-list");
  if (!db || !currentUser) {
    listEl.innerHTML = `<p class="muted-text">Log in with an account to view the online leaderboard and other guitarists' profiles.</p>`;
    return;
  }

  listEl.innerHTML = `<p class="muted-text">Loading guitarists...</p>`;
  try {
    const snapshot = await db
      .collection("publicProfiles")
      .orderBy("xp", "desc")
      .limit(100)
      .get();

    communityUsers = [];
    snapshot.forEach(doc => {
      const data = doc.data();
      if (!data || typeof data !== "object") return;
      communityUsers.push({
        uid: sanitizeText(doc.id, 128),
        name: sanitizeText(data.name, LIMITS.maxNameLen) || "Guitarist",
        level: ALLOWED_LEVELS.includes(data.level) ? data.level : "Intermediate",
        avatarData: sanitizeAvatarUrl(data.avatarData),
        xp: clampInt(data.xp, 0, LIMITS.maxXp, 0),
        streak: clampInt(data.streak, 0, 3650, 0),
        totalMins: clampInt(data.totalMins, 0, 1000000, 0),
        songs: Array.isArray(data.songs)
          ? data.songs.slice(0, LIMITS.maxSongs).map(s => ({
              title: sanitizeText(s && s.title, LIMITS.maxSongTitleLen),
              artist: sanitizeText(s && s.artist, LIMITS.maxArtistLen),
              done: !!(s && s.done)
            })).filter(s => s.title)
          : [],
        unlockedAchievements: Array.isArray(data.unlockedAchievements)
          ? data.unlockedAchievements.filter(id => typeof id === "string" && VALID_ACH_IDS.has(id))
          : []
      });
    });

    renderLeaderboard();
  } catch (err) {
    console.error("Leaderboard error:", err);
    listEl.innerHTML = `<p class="error-text">Unable to load leaderboard. Make sure Firestore rules are published.</p>`;
  }
}

function renderLeaderboard() {
  const listEl = document.getElementById("leaderboard-list");
  const query = sanitizeText(document.getElementById("player-search").value, 40).toLowerCase();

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

    return `
      <div class="lb-row ${isMe ? "me" : ""}" data-uid="${esc(u.uid)}" data-tip="Click to inspect ${esc(u.name)}'s profile & trophies">
        <div class="lb-left">
          <span class="lb-rank ${rankClass}">${String(rankNum).padStart(2, "0")}</span>
          <div class="lb-avatar">${renderAvatarContent(u.name, u.avatarData)}</div>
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

document.getElementById("leaderboard-list").addEventListener("click", e => {
  const row = e.target.closest(".lb-row[data-uid]");
  if (row) openPublicProfile(row.dataset.uid);
});

function openPublicProfile(uid) {
  const user = communityUsers.find(u => u.uid === uid);
  if (!user) return;

  const lvl = Math.floor(user.xp / 300) + 1;
  const rankTitle = RANKS[Math.min(lvl - 1, RANKS.length - 1)];
  const masteredCount = user.songs.filter(s => s.done).length;

  document.getElementById("pub-avatar").innerHTML = renderAvatarContent(user.name, user.avatarData);
  document.getElementById("pub-name").textContent = user.name;
  document.getElementById("pub-level-badge").textContent = user.level;
  document.getElementById("pub-rank").textContent = `Level ${lvl} • ${rankTitle} (${user.xp} XP)`;
  document.getElementById("pub-total-hours").textContent = `${(user.totalMins / 60).toFixed(1)} hrs`;
  document.getElementById("pub-streak").textContent = `${user.streak} d`;
  document.getElementById("pub-songs-mastered").textContent = masteredCount;
  document.getElementById("pub-badges-earned").textContent = user.unlockedAchievements.length;

  document.getElementById("pub-songs-list").innerHTML = user.songs.map(s =>
    `<span class="p-song-pill ${s.done ? "done" : ""}">${s.done ? "✓" : "♪"} ${esc(s.title)} — ${esc(s.artist)}</span>`
  ).join("") || `<span class="muted-text">No songs listed yet.</span>`;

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
// 9. AUTHENTICATION HANDLERS (Safe Errors + Cooldown)
// ==========================================
let authMode = "login";
let failedAuthAttempts = 0;
let authLockedUntil = 0;

const authPasswordInput = document.getElementById("auth-password");
const authSubmitBtn = document.getElementById("auth-submit-btn");

function getSafeAuthError(err, mode) {
  const code = err && err.code ? err.code : "";
  if (code === "auth/too-many-requests") {
    return "Too many attempts. Please wait a few minutes and try again.";
  }
  if (code === "auth/weak-password") {
    return "Password must be at least 8 characters.";
  }
  if (code === "auth/invalid-email") {
    return "Please enter a valid email address.";
  }
  if (code === "auth/network-request-failed") {
    return "Network error. Check your internet connection.";
  }
  if (mode === "signup") {
    return "Unable to create account with these details. Try logging in instead.";
  }
  return "Invalid email or password.";
}

document.querySelectorAll(".auth-tab").forEach(tab => {
  tab.addEventListener("click", () => {
    document.querySelectorAll(".auth-tab").forEach(t => t.classList.remove("active"));
    tab.classList.add("active");
    authMode = tab.dataset.authMode === "signup" ? "signup" : "login";
    authPasswordInput.minLength = authMode === "signup" ? 8 : 6;
    authPasswordInput.placeholder = authMode === "signup" ? "Min. 8 characters" : "Enter your password";
    authPasswordInput.autocomplete = authMode === "signup" ? "new-password" : "current-password";
    authSubmitBtn.textContent = authMode === "login" ? "Log In & Sync" : "Create Account";
    document.getElementById("auth-error").classList.add("hidden");
  });
});

document.getElementById("auth-form").addEventListener("submit", async e => {
  e.preventDefault();
  const errEl = document.getElementById("auth-error");
  errEl.classList.add("hidden");

  if (Date.now() < authLockedUntil) {
    const secs = Math.ceil((authLockedUntil - Date.now()) / 1000);
    errEl.textContent = `Too many failed attempts. Please wait ${secs}s.`;
    errEl.classList.remove("hidden");
    return;
  }

  if (!auth) {
    errEl.textContent = "Firebase SDK failed to load. Check internet connection or use Offline Mode.";
    errEl.classList.remove("hidden");
    return;
  }

  const email = document.getElementById("auth-email").value.trim().slice(0, 120);
  const password = authPasswordInput.value;

  if (authMode === "signup" && password.length < 8) {
    errEl.textContent = "Password must be at least 8 characters.";
    errEl.classList.remove("hidden");
    return;
  }

  authSubmitBtn.disabled = true;
  try {
    if (authMode === "signup") {
      await auth.createUserWithEmailAndPassword(email, password);
    } else {
      await auth.signInWithEmailAndPassword(email, password);
    }
    failedAuthAttempts = 0;
    authPasswordInput.value = "";
  } catch (err) {
    failedAuthAttempts++;
    if (failedAuthAttempts >= 5) {
      authLockedUntil = Date.now() + 15000;
      failedAuthAttempts = 0;
    }
    errEl.textContent = getSafeAuthError(err, authMode);
    errEl.classList.remove("hidden");
  } finally {
    authSubmitBtn.disabled = false;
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
  communityUsers = [];
  const syncEl = document.getElementById("sync-indicator");
  syncEl.textContent = "● Local";
  syncEl.classList.remove("online");
  syncEl.setAttribute("data-tip", "Saved locally on this device");
  document.getElementById("profile-account-email").textContent = "Local Session";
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
      document.getElementById("profile-account-email").textContent = user.email || "Synced Account";
      await loadCloudState(user.uid);
      checkAchievements(computeMetrics(), true);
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
// 10. METRICS & ACHIEVEMENT CHECKER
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
      state.xp = Math.min(LIMITS.maxXp, state.xp + 100);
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
// 11. UI RENDERING (No inline onclick handlers)
// ==========================================
function renderAll() {
  const metrics = computeMetrics();
  checkAchievements(metrics, !state.configured);

  document.getElementById("sound-toggle").innerHTML = state.soundEnabled ? ICONS.soundOn : ICONS.soundOff;
  document.getElementById("timer-toggle").innerHTML = timerInterval ? ICONS.stop : ICONS.play;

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
    const pct = song.parts.length > 0 ? Math.round((doneCount / song.parts.length) * 100) : 0;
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
            <button type="button" class="icon-action-btn" data-action="edit-song" data-song-id="${esc(String(song.id))}" data-tip="Edit song details or sections" aria-label="Edit song">${ICONS.edit}</button>
            <button type="button" class="icon-action-btn delete tip-left" data-action="delete-song" data-song-id="${esc(String(song.id))}" data-tip="Remove song from repertoire" aria-label="Delete song">${ICONS.trash}</button>
          </div>
        </div>
        <div class="progress-track">
          <div class="progress-fill ${isMastered ? "" : "blue"}" style="width: ${pct}%"></div>
        </div>
        <div class="parts-list">
          ${song.parts.map((part, idx) => `
            <button type="button" class="part-chip ${part.done ? "done" : ""}" data-action="toggle-part" data-song-id="${esc(String(song.id))}" data-part-idx="${idx}" data-tip="${part.done ? "Click to uncheck" : (part.xpClaimed ? "Mark as learned" : "Click to mark learned (+25 XP)")}">
              ${part.done ? "✓" : "○"} ${esc(part.name)}
            </button>
          `).join("")}
        </div>
      </div>
    `;
  }).join("");
}

document.getElementById("songs-grid").addEventListener("click", e => {
  const editBtn = e.target.closest("[data-action='edit-song']");
  if (editBtn) {
    openEditSong(Number(editBtn.dataset.songId));
    return;
  }
  const delBtn = e.target.closest("[data-action='delete-song']");
  if (delBtn) {
    deleteSong(Number(delBtn.dataset.songId));
    return;
  }
  const partBtn = e.target.closest("[data-action='toggle-part']");
  if (partBtn) {
    toggleSongPart(Number(partBtn.dataset.songId), Number(partBtn.dataset.partIdx));
  }
});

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
  document.getElementById("profile-avatar").innerHTML = renderAvatarContent(state.profile.name, state.profile.avatarData);

  document.getElementById("profile-level-badge").textContent = state.profile.level;
  document.getElementById("profile-rank").textContent = `Level ${level} • ${rankTitle}`;

  document.getElementById("p-total-hours").textContent = `${(metrics.totalMins / 60).toFixed(1)} hrs`;
  document.getElementById("p-week-hours").textContent = `${metrics.weekMins} min`;

  const masteredSongs = state.songs.filter(s => s.parts.length > 0 && s.parts.every(p => p.done));
  document.getElementById("p-songs-mastered").textContent = masteredSongs.length;

  const unlockedBadges = ACHIEVEMENTS.filter(a => state.unlockedAchievements.includes(a.id));
  document.getElementById("p-badges-earned").textContent = unlockedBadges.length;

  document.getElementById("profile-songs-list").innerHTML = state.songs.map(s => {
    const done = s.parts.length > 0 && s.parts.every(p => p.done);
    const doneParts = s.parts.filter(p => p.done).length;
    return `<span class="p-song-pill ${done ? "done" : ""}" data-tip="${esc(s.artist)} · ${doneParts}/${s.parts.length} parts">${done ? "✓" : "♪"} ${esc(s.title)}</span>`;
  }).join("") || `<span class="muted-text">No songs added yet.</span>`;

  document.getElementById("profile-badges-list").innerHTML = unlockedBadges.map(b =>
    `<span class="p-trophy-pill" data-tip="${esc(b.desc)}"><span class="t-icon">${b.icon}</span> ${esc(b.title)}</span>`
  ).join("") || `<span class="muted-text">Keep practicing to earn trophies!</span>`;
}

// ==========================================
// 12. SONG EDIT, DELETE & ANTI-REPLAY TOGGLE
// ==========================================
function parseUniqueParts(rawStr, maxParts = LIMITS.maxPartsPerSong) {
  const seen = new Set();
  const list = [];
  String(rawStr ?? "").split(",").forEach(item => {
    const name = sanitizeText(item, LIMITS.maxPartLen);
    const key = name.toLowerCase();
    if (!name || seen.has(key) || list.length >= maxParts) return;
    seen.add(key);
    list.push(name);
  });
  return list;
}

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

  const newTitle = sanitizeText(document.getElementById("edit-song-title").value, LIMITS.maxSongTitleLen);
  const newArtist = sanitizeText(document.getElementById("edit-song-artist").value, LIMITS.maxArtistLen) || "Unknown Artist";
  const newPartNames = parseUniqueParts(document.getElementById("edit-song-parts").value);

  if (!newTitle || newPartNames.length === 0) {
    showToast("Song title and at least one section are required.");
    return;
  }

  const updatedParts = newPartNames.map(name => {
    const existing = song.parts.find(p => p.name.toLowerCase() === name.toLowerCase());
    const key = partClaimKey(newTitle, name);
    if (existing) {
      return {
        name,
        done: existing.done,
        xpClaimed: existing.xpClaimed || state.claimedParts.includes(key)
      };
    }
    return {
      name,
      done: false,
      xpClaimed: state.claimedParts.includes(key)
    };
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

  if (confirm(`Delete "${song.title}" from your songs?`)) {
    state.songs = state.songs.filter(s => s.id !== songId);
    saveState();
    renderAll();
    showToast(`Deleted "${song.title}"`);
  }
}

function toggleSongPart(songId, partIdx) {
  const song = state.songs.find(s => s.id === songId);
  if (!song || !Number.isInteger(partIdx) || partIdx < 0 || partIdx >= song.parts.length) return;
  const part = song.parts[partIdx];

  part.done = !part.done;

  if (part.done) {
    SoundFX.playPartCheck();
    const key = partClaimKey(song.title, part.name);
    const alreadyClaimed = part.xpClaimed || state.claimedParts.includes(key);

    if (!alreadyClaimed) {
      part.xpClaimed = true;
      if (state.claimedParts.length < LIMITS.maxClaimedParts) {
        state.claimedParts.push(key);
      }
      state.xp = Math.min(LIMITS.maxXp, state.xp + 25);
      showToast("+25 XP! Song section learned!");
    } else {
      part.xpClaimed = true;
      showToast(`"${part.name}" marked as learned.`);
    }
  }

  saveState();
  renderAll();
}

// ==========================================
// 13. GENERAL EVENTS, QUICK SONG & TIMERS
// ==========================================
let toastTimer = null;
function showToast(msg) {
  const t = document.getElementById("toast");
  t.textContent = msg;
  t.classList.remove("hidden");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.add("hidden"), 3000);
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

const setupModal = document.getElementById("setup-modal");
const weeklySlider = document.getElementById("weekly-hours");

weeklySlider.addEventListener("input", () => {
  const hrs = Math.max(1, Math.min(20, parseFloat(weeklySlider.value) || 3));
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
  const cleanName = sanitizeText(document.getElementById("player-name").value, LIMITS.maxNameLen);
  if (!cleanName) {
    showToast("Please enter a valid name.");
    return;
  }
  const checkedRadio = document.querySelector('input[name="skillLevel"]:checked');
  const levelVal = checkedRadio && ALLOWED_LEVELS.includes(checkedRadio.value) ? checkedRadio.value : "Intermediate";
  const goalMins = clampInt(Math.round(parseFloat(weeklySlider.value) * 60), LIMITS.minWeeklyGoalMins, LIMITS.maxWeeklyGoalMins, 180);

  state.profile.name = cleanName;
  state.profile.level = levelVal;
  state.profile.weeklyGoalMins = goalMins;
  state.configured = true;
  setupModal.classList.add("hidden");
  saveState();
  renderAll();
  showToast("Goal & Profile saved!");
});

document.querySelectorAll(".chip-btn").forEach(btn => {
  btn.addEventListener("click", () => {
    const val = clampInt(btn.dataset.mins, 1, LIMITS.maxSessionMins, 15);
    document.getElementById("practice-mins").value = val;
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

  if (Date.now() - lastLogAt < LIMITS.logCooldownMs) {
    showToast("Please wait a moment before logging again.");
    return;
  }

  const rawMins = document.getElementById("practice-mins").value.trim();
  if (!/^\d+$/.test(rawMins)) {
    showToast("Enter a whole number of minutes (1–480).");
    return;
  }

  const mins = parseInt(rawMins, 10);
  if (!Number.isInteger(mins) || mins < 1 || mins > LIMITS.maxSessionMins) {
    showToast(`Minutes must be between 1 and ${LIMITS.maxSessionMins}.`);
    return;
  }

  const metrics = computeMetrics();
  if (metrics.todayMins + mins > LIMITS.maxDailyMins) {
    showToast(`Daily cap reached (${LIMITS.maxDailyMins} min/day max).`);
    return;
  }

  const focusRaw = document.getElementById("practice-focus").value;
  const focus = ALLOWED_FOCUS.includes(focusRaw) ? focusRaw : "Song Practice";
  let songTitle = songSelectEl.value;
  const note = sanitizeText(document.getElementById("practice-note").value, LIMITS.maxNoteLen);

  if (songTitle === "__NEW_SONG__") {
    const newTitle = sanitizeText(quickTitleInput.value, LIMITS.maxSongTitleLen);
    const newArtist = sanitizeText(quickArtistInput.value, LIMITS.maxArtistLen) || "Unknown Artist";
    if (!newTitle) {
      showToast("Enter a song title.");
      return;
    }

    const alreadyExists = state.songs.some(s => s.title.toLowerCase() === newTitle.toLowerCase());
    if (!alreadyExists) {
      if (state.songs.length >= LIMITS.maxSongs) {
        showToast("Song repertoire limit reached.");
        return;
      }
      state.songs.push({
        id: Date.now() + 1,
        title: newTitle,
        artist: newArtist,
        parts: ["Intro", "Verse", "Chorus", "Solo"].map(name => ({
          name,
          done: false,
          xpClaimed: state.claimedParts.includes(partClaimKey(newTitle, name))
        }))
      });
    }
    songTitle = newTitle;
    quickTitleInput.value = "";
    quickArtistInput.value = "";
    quickTitleInput.required = false;
    quickNewSongBox.classList.add("hidden");
  } else if (songTitle && !state.songs.some(s => s.title === songTitle)) {
    songTitle = "";
  }

  lastLogAt = Date.now();
  state.sessions.push({
    id: Date.now(),
    date: getTodayStr(),
    hour: new Date().getHours(),
    mins,
    focus,
    songTitle,
    note
  });

  if (state.sessions.length > LIMITS.maxSessions) {
    state.sessions = state.sessions.slice(-LIMITS.maxSessions);
  }

  const earnedXp = mins * 2;
  state.xp = Math.min(LIMITS.maxXp, state.xp + earnedXp);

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
  if (state.songs.length >= LIMITS.maxSongs) {
    showToast("Song repertoire limit reached.");
    return;
  }

  const title = sanitizeText(document.getElementById("song-title").value, LIMITS.maxSongTitleLen);
  const artist = sanitizeText(document.getElementById("song-artist").value, LIMITS.maxArtistLen) || "Unknown Artist";
  const partNames = parseUniqueParts(document.getElementById("song-parts").value);

  if (!title || partNames.length === 0) {
    showToast("Enter a title and at least one section.");
    return;
  }

  const parts = partNames.map(name => ({
    name,
    done: false,
    xpClaimed: state.claimedParts.includes(partClaimKey(title, name))
  }));

  state.songs.push({ id: Date.now(), title, artist, parts });

  document.getElementById("song-title").value = "";
  document.getElementById("song-artist").value = "";

  SoundFX.playPartCheck();
  saveState();
  renderAll();
  showToast(`Added "${title}" to your songs!`);
});

document.getElementById("timer-toggle").addEventListener("click", function () {
  const box = document.getElementById("timer-box");
  if (timerInterval) {
    clearInterval(timerInterval);
    timerInterval = null;
    box.classList.remove("running");
    this.innerHTML = ICONS.play;
    const mins = clampInt(Math.round(timerSeconds / 60), 1, LIMITS.maxSessionMins, 1);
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

// Initial setup
initTheme();
renderAll();