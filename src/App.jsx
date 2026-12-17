import React, { useState, useEffect, useRef, useMemo } from 'react';
import {
  Trophy,
  Play,
  Pause,
  RotateCcw,
  Plus,
  Minus,
  Settings,
  Clock,
  Users,
  Calendar,
  Trash2,
  Upload,
  X,
  ChevronRight,
  ChevronLeft,
  Volume2,
  VolumeX,
  Maximize2,
  Minimize2,
  Award,
  Activity,
  Shield,
  CheckCircle2,
  AlertTriangle,
  Download,
  FileUp,
  Flag,
  Sparkles,
  RefreshCw,
  UserPlus,
  Edit3,
  Check,
  Crown,
} from 'lucide-react';

// ============================================================================
// CONSTANTS & MATCH FORMAT PRESETS
// ============================================================================

const STORAGE_KEY = 'jd_score_board_v1';
const TEAMS_STORAGE_KEY = 'jd_score_board_teams_v1';

const MATCH_FORMATS = {
  '5v5': {
    id: '5v5',
    label: '5 vs 5',
    subtitle: 'Futsal / Indoor',
    playersOnPitch: 5,
    maxSubs: 7,
    totalDuration: 40,
    halves: 2,
    halfTimeDuration: 5,
    accent: 'from-emerald-500 to-teal-600',
    badgeClass: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
    description: 'Fast-paced futsal format with 20-minute halves and rolling subs.',
  },
  '6v6': {
    id: '6v6',
    label: '6 vs 6',
    subtitle: 'Small-Sided Turf',
    playersOnPitch: 6,
    maxSubs: 6,
    totalDuration: 50,
    halves: 2,
    halfTimeDuration: 5,
    accent: 'from-cyan-500 to-blue-600',
    badgeClass: 'bg-cyan-500/15 text-cyan-300 border-cyan-500/30',
    description: 'Balanced cage or turf league format with 25-minute halves.',
  },
  '7v7': {
    id: '7v7',
    label: '7 vs 7',
    subtitle: 'Sevens League',
    playersOnPitch: 7,
    maxSubs: 7,
    totalDuration: 60,
    halves: 2,
    halfTimeDuration: 10,
    accent: 'from-violet-500 to-indigo-600',
    badgeClass: 'bg-violet-500/15 text-violet-300 border-violet-500/30',
    description: 'Popular 7-a-side format with wider pitch play and 30-minute halves.',
  },
  '11v11': {
    id: '11v11',
    label: '11 vs 11',
    subtitle: 'Full Pitch Regulation',
    playersOnPitch: 11,
    maxSubs: 9,
    totalDuration: 90,
    halves: 2,
    halfTimeDuration: 15,
    accent: 'from-amber-500 to-orange-600',
    badgeClass: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
    description: 'Official full-field football rules with 45-minute halves.',
  },
};

const TEAM_COLORS = [
  { name: 'Emerald', hex: '#10b981' },
  { name: 'Sky', hex: '#0ea5e9' },
  { name: 'Crimson', hex: '#ef4444' },
  { name: 'Amber', hex: '#f59e0b' },
  { name: 'Violet', hex: '#8b5cf6' },
  { name: 'Rose', hex: '#f43f5e' },
  { name: 'Slate', hex: '#94a3b8' },
  { name: 'White', hex: '#f8fafc' },
];

const GOAL_TYPES = ['Open Play', 'Penalty', 'Free Kick', 'Header', 'Own Goal'];

const DEFAULT_SETTINGS = {
  defaultFormat: '5v5',
  soundEnabled: true,
  autoPauseAtHalfEnd: false,
};

// ============================================================================
// SAFE STORAGE & AUDIO HELPERS
// ============================================================================

const safeStorage = {
  load() {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return null;
      return JSON.parse(raw);
    } catch {
      return null;
    }
  },
  save(data) {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
      return true;
    } catch {
      return false;
    }
  },
};

const safeTeamsStorage = {
  load() {
    try {
      const raw = window.localStorage.getItem(TEAMS_STORAGE_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  },
  save(teams) {
    try {
      window.localStorage.setItem(TEAMS_STORAGE_KEY, JSON.stringify(teams));
      return true;
    } catch {
      return false;
    }
  },
};

function formatPlayerLabel(player) {
  if (!player) return '';
  const num = player.number !== '' && player.number !== undefined && player.number !== null ? `#${player.number} ` : '';
  const cap = player.isCaptain ? ' (C)' : '';
  return `${num}${player.name}${cap}`;
}

function playSound(type, enabled) {
  if (!enabled) return;
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;

    if (type === 'goal') {
      const freqs = [523.25, 659.25, 783.99];
      freqs.forEach((f, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(f, now + idx * 0.08);
        gain.gain.setValueAtTime(0.14, now + idx * 0.08);
        gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.08 + 0.35);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + idx * 0.08);
        osc.stop(now + idx * 0.08 + 0.36);
      });
    } else if (type === 'whistle') {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(2600, now);
      osc.frequency.linearRampToValueAtTime(2850, now + 0.12);
      osc.frequency.linearRampToValueAtTime(2550, now + 0.38);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.12, now + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.45);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.46);
    }
  } catch {
    // Ignore audio context errors on restricted browsers
  }
}

function formatClock(totalSeconds) {
  const safe = Math.max(0, Math.floor(totalSeconds || 0));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

function getTodayISO() {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function getTeamInitials(name) {
  const clean = (name || '').trim();
  if (!clean) return 'TM';
  const parts = clean.split(/\s+/).filter(Boolean);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[1][0]).toUpperCase();
}

function getHalfLabel(match) {
  if (match.status === 'fulltime') return 'FULL TIME';
  if (match.status === 'halftime') return 'HALF TIME';
  if (match.status === 'prematch') return 'PRE-MATCH';
  if (match.halves === 2) {
    return match.currentHalf === 1 ? '1ST HALF' : '2ND HALF';
  }
  if (match.halves === 1) return 'REGULATION';
  return `HALF ${match.currentHalf} OF ${match.halves}`;
}

function createSampleMatches() {
  const today = getTodayISO();
  return [
    {
      id: `match_demo_1_${Date.now()}`,
      teamA: { name: 'Legacy FC', color: '#10b981', logo: '' },
      teamB: { name: 'Metro Futsal', color: '#0ea5e9', logo: '' },
      format: '5v5',
      playersOnPitch: 5,
      maxSubs: 7,
      totalDuration: 40,
      halves: 2,
      halfTimeDuration: 5,
      tournament: 'City Futsal Cup',
      date: today,
      scoreA: 4,
      scoreB: 3,
      currentHalf: 2,
      elapsedSeconds: 2400,
      halfTimeRemaining: 0,
      status: 'fulltime',
      events: [
        { id: 'e1', type: 'goal', team: 'A', minute: 6, half: 1, scorer: 'Arjun', detail: 'Open Play' },
        { id: 'e2', type: 'goal', team: 'B', minute: 12, half: 1, scorer: 'Karthik', detail: 'Free Kick' },
        { id: 'e3', type: 'goal', team: 'A', minute: 18, half: 1, scorer: 'Vikram', detail: 'Open Play' },
        { id: 'e4', type: 'goal', team: 'B', minute: 24, half: 2, scorer: 'Rohan', detail: 'Penalty' },
        { id: 'e5', type: 'goal', team: 'A', minute: 31, half: 2, scorer: 'Arjun', detail: 'Open Play' },
        { id: 'e6', type: 'goal', team: 'B', minute: 35, half: 2, scorer: 'Karthik', detail: 'Open Play' },
        { id: 'e7', type: 'goal', team: 'A', minute: 39, half: 2, scorer: 'Dev', detail: 'Open Play' },
      ],
      createdAt: Date.now() - 86400000,
      updatedAt: Date.now() - 82000000,
    },
    {
      id: `match_demo_2_${Date.now() + 1}`,
      teamA: { name: 'Southern United', color: '#f59e0b', logo: '' },
      teamB: { name: 'Apex Rovers', color: '#ef4444', logo: '' },
      format: '7v7',
      playersOnPitch: 7,
      maxSubs: 7,
      totalDuration: 60,
      halves: 2,
      halfTimeDuration: 10,
      tournament: 'Weekend 7s League',
      date: today,
      scoreA: 2,
      scoreB: 2,
      currentHalf: 2,
      elapsedSeconds: 3600,
      halfTimeRemaining: 0,
      status: 'fulltime',
      events: [
        { id: 'e8', type: 'goal', team: 'A', minute: 14, half: 1, scorer: 'Surya', detail: 'Header' },
        { id: 'e9', type: 'goal', team: 'B', minute: 27, half: 1, scorer: 'Nikhil', detail: 'Open Play' },
        { id: 'e10', type: 'card', team: 'B', minute: 38, half: 2, scorer: 'Pranav', detail: 'Yellow Card' },
        { id: 'e11', type: 'goal', team: 'A', minute: 44, half: 2, scorer: 'Surya', detail: 'Penalty' },
        { id: 'e12', type: 'goal', team: 'B', minute: 57, half: 2, scorer: 'Aman', detail: 'Free Kick' },
      ],
      createdAt: Date.now() - 172800000,
      updatedAt: Date.now() - 168000000,
    },
  ];
}

// ============================================================================
// REUSABLE UI COMPONENTS
// ============================================================================

function BrandLogo({ compact = false }) {
  return (
    <div className="flex items-center gap-3 select-none">
      <div className="relative flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-400 via-emerald-500 to-teal-700 shadow-lg shadow-emerald-500/20 ring-1 ring-white/20">
        <svg viewBox="0 0 32 32" className="h-6 w-6 text-slate-950" fill="none">
          <rect x="3" y="5" width="26" height="22" rx="4" stroke="currentColor" strokeWidth="2.4" />
          <line x1="16" y1="5" x2="16" y2="27" stroke="currentColor" strokeWidth="2" />
          <circle cx="16" cy="16" r="4" stroke="currentColor" strokeWidth="2" />
          <circle cx="16" cy="16" r="1.4" fill="currentColor" />
        </svg>
      </div>
      {!compact && (
        <div>
          <div className="flex items-center gap-1.5">
            <span className="text-base sm:text-lg font-extrabold tracking-tight text-white">
              JD <span className="text-emerald-400">SCORE BOARD</span>
            </span>
          </div>
          <p className="text-[11px] font-medium uppercase tracking-widest text-slate-400">
            Football &amp; Futsal Live Engine
          </p>
        </div>
      )}
    </div>
  );
}

function TeamCrest({ team, size = 'md' }) {
  const sizes = {
    sm: 'h-9 w-9 text-xs rounded-lg',
    md: 'h-12 w-12 text-sm rounded-xl',
    lg: 'h-16 w-16 sm:h-20 sm:w-20 text-lg sm:text-xl rounded-2xl',
    xl: 'h-20 w-20 sm:h-24 sm:w-24 text-xl sm:text-2xl rounded-2xl',
  };

  if (team?.logo) {
    return (
      <div
        className={`${sizes[size]} shrink-0 overflow-hidden bg-slate-900 ring-2 ring-white/15 flex items-center justify-center`}
        style={{ borderColor: team.color || '#10b981' }}
      >
        <img
          src={team.logo}
          alt={`${team.name} logo`}
          className="h-full w-full object-cover"
        />
      </div>
    );
  }

  return (
    <div
      className={`${sizes[size]} shrink-0 flex items-center justify-center font-black tracking-wider text-slate-950 shadow-inner ring-2 ring-white/15`}
      style={{ backgroundColor: team?.color || '#10b981' }}
    >
      {getTeamInitials(team?.name)}
    </div>
  );
}

function StatusBadge({ status }) {
  const config = {
    live: {
      label: 'LIVE',
      className: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40',
      dot: true,
    },
    paused: {
      label: 'PAUSED',
      className: 'bg-amber-500/20 text-amber-300 border-amber-500/40',
      dot: false,
    },
    halftime: {
      label: 'HALF TIME',
      className: 'bg-sky-500/20 text-sky-300 border-sky-500/40',
      dot: false,
    },
    fulltime: {
      label: 'FULL TIME',
      className: 'bg-slate-700/60 text-slate-200 border-slate-600',
      dot: false,
    },
    prematch: {
      label: 'READY',
      className: 'bg-violet-500/20 text-violet-300 border-violet-500/40',
      dot: false,
    },
  };
  const cfg = config[status] || config.prematch;

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-bold tracking-wider uppercase ${cfg.className}`}
    >
      {cfg.dot && (
        <span className="relative flex h-2 w-2">
          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
          <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-400" />
        </span>
      )}
      {cfg.label}
    </span>
  );
}

function ConfirmModal({ open, title, message, confirmLabel = 'Confirm', danger = false, onConfirm, onCancel }) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-sm">
      <div className="w-full max-w-md rounded-2xl border border-slate-800 bg-slate-900 p-6 shadow-2xl">
        <div className="flex items-start gap-3">
          <div
            className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
              danger ? 'bg-rose-500/15 text-rose-400' : 'bg-emerald-500/15 text-emerald-400'
            }`}
          >
            <AlertTriangle className="h-5 w-5" />
          </div>
          <div className="flex-1">
            <h3 className="text-base font-bold text-white">{title}</h3>
            <p className="mt-1 text-sm text-slate-400">{message}</p>
          </div>
        </div>
        <div className="mt-6 flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={onCancel}
            className="rounded-xl border border-slate-700 bg-slate-800 px-4 py-2 text-sm font-semibold text-slate-200 transition hover:bg-slate-700"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className={`rounded-xl px-4 py-2 text-sm font-semibold text-white transition ${
              danger
                ? 'bg-rose-600 hover:bg-rose-500'
                : 'bg-emerald-600 hover:bg-emerald-500'
            }`}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// MAIN APPLICATION
// ============================================================================

export default function App() {
  const [matches, setMatches] = useState([]);
  const [teams, setTeams] = useState([]);
  const [settings, setSettings] = useState(DEFAULT_SETTINGS);
  const [hydrated, setHydrated] = useState(false);

  const [activeView, setActiveView] = useState('dashboard'); // dashboard | teams | setup | live | summary | settings
  const [selectedTeamId, setSelectedTeamId] = useState(null);
  const [newTeamForm, setNewTeamForm] = useState({ name: '', color: '#10b981', logo: '' });
  const [editingTeamMeta, setEditingTeamMeta] = useState(null); // { id, name, color, logo }
  const [newPlayerForm, setNewPlayerForm] = useState({ name: '', number: '', isCaptain: false });
  const [editingPlayer, setEditingPlayer] = useState(null); // { id, name, number }
  const [quickAddPlayer, setQuickAddPlayer] = useState({
    A: { open: false, name: '', number: '' },
    B: { open: false, name: '', number: '' },
  });
  const [activeMatchId, setActiveMatchId] = useState(null);
  const [broadcastMode, setBroadcastMode] = useState(false);
  const [historyFilter, setHistoryFilter] = useState('all'); // all | live | fulltime
  const [toast, setToast] = useState(null);
  const [confirmState, setConfirmState] = useState({ open: false });

  // Setup Form State
  const [setupForm, setSetupForm] = useState(() => {
    const preset = MATCH_FORMATS['5v5'];
    return {
      format: '5v5',
      teamAId: '',
      teamBId: '',
      teamAName: '',
      teamBName: '',
      teamAColor: '#10b981',
      teamBColor: '#0ea5e9',
      teamALogo: '',
      teamBLogo: '',
      teamAStarters: [],
      teamASubs: [],
      teamBStarters: [],
      teamBSubs: [],
      totalDuration: preset.totalDuration,
      halves: preset.halves,
      halfTimeDuration: preset.halfTimeDuration,
      tournament: '',
      date: getTodayISO(),
    };
  });

  // Goal Scorer Quick Drawer inside Live Scoreboard
  const [goalDraft, setGoalDraft] = useState(null); // { team: 'A' | 'B', scorer: '', detail: 'Open Play' }
  const [cardDraft, setCardDraft] = useState(null); // { team: 'A' | 'B', scorer: '', detail: 'Yellow Card' }

  const toastTimerRef = useRef(null);

  const showToast = (message, tone = 'success') => {
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    setToast({ message, tone });
    toastTimerRef.current = setTimeout(() => setToast(null), 2800);
  };

  // Load persisted data on mount
  useEffect(() => {
    const saved = safeStorage.load();
    if (saved) {
      if (Array.isArray(saved.matches)) setMatches(saved.matches);
      if (saved.settings) {
        const merged = { ...DEFAULT_SETTINGS, ...saved.settings };
        setSettings(merged);
        const preset = MATCH_FORMATS[merged.defaultFormat] || MATCH_FORMATS['5v5'];
        setSetupForm((prev) => ({
          ...prev,
          format: preset.id,
          totalDuration: preset.totalDuration,
          halves: preset.halves,
          halfTimeDuration: preset.halfTimeDuration,
        }));
      }
    }
    const savedTeams = safeTeamsStorage.load();
    if (savedTeams.length > 0) {
      setTeams(savedTeams);
      setSelectedTeamId(savedTeams[0].id);
    }
    setHydrated(true);
  }, []);

  // Save to localStorage whenever matches or settings change
  useEffect(() => {
    if (!hydrated) return;
    safeStorage.save({ matches, settings });
  }, [matches, settings, hydrated]);

  // Save teams independently to localStorage so match history is never affected
  useEffect(() => {
    if (!hydrated) return;
    safeTeamsStorage.save(teams);
  }, [teams, hydrated]);

  const activeMatch = useMemo(
    () => matches.find((m) => m.id === activeMatchId) || null,
    [matches, activeMatchId]
  );

  // Live Match Timer & Half-Time Countdown
  useEffect(() => {
    if (!activeMatch) return;
    if (activeMatch.status !== 'live' && activeMatch.status !== 'halftime') return;

    const interval = setInterval(() => {
      setMatches((prev) =>
        prev.map((m) => {
          if (m.id !== activeMatch.id) return m;

          if (m.status === 'live') {
            const nextElapsed = m.elapsedSeconds + 1;
            const halfDurationSec = Math.max(60, Math.round((m.totalDuration * 60) / Math.max(1, m.halves)));
            const targetEndOfHalf = halfDurationSec * m.currentHalf;

            if (settings.autoPauseAtHalfEnd && nextElapsed === targetEndOfHalf) {
              playSound('whistle', settings.soundEnabled);
              return {
                ...m,
                elapsedSeconds: nextElapsed,
                status: 'paused',
                updatedAt: Date.now(),
              };
            }

            return {
              ...m,
              elapsedSeconds: nextElapsed,
              updatedAt: Date.now(),
            };
          }

          if (m.status === 'halftime') {
            if (m.halfTimeRemaining <= 1) {
              playSound('whistle', settings.soundEnabled);
              return {
                ...m,
                halfTimeRemaining: 0,
                updatedAt: Date.now(),
              };
            }
            return {
              ...m,
              halfTimeRemaining: m.halfTimeRemaining - 1,
              updatedAt: Date.now(),
            };
          }

          return m;
        })
      );
    }, 1000);

    return () => clearInterval(interval);
  }, [activeMatch?.id, activeMatch?.status, settings.autoPauseAtHalfEnd, settings.soundEnabled]);

  // Dashboard Statistics
  const stats = useMemo(() => {
    const totalMatches = matches.length;
    const totalGoals = matches.reduce((sum, m) => sum + (m.scoreA || 0) + (m.scoreB || 0), 0);
    const liveMatches = matches.filter((m) => m.status === 'live' || m.status === 'paused' || m.status === 'halftime');
    const avgGoals = totalMatches > 0 ? (totalGoals / totalMatches).toFixed(1) : '0.0';

    const formatCounts = {};
    matches.forEach((m) => {
      formatCounts[m.format] = (formatCounts[m.format] || 0) + 1;
    });
    let topFormat = '—';
    let topCount = 0;
    Object.entries(formatCounts).forEach(([fmt, count]) => {
      if (count > topCount) {
        topCount = count;
        topFormat = MATCH_FORMATS[fmt]?.label || fmt;
      }
    });

    return {
      totalMatches,
      totalGoals,
      liveCount: liveMatches.length,
      latestLiveMatch: liveMatches[0] || null,
      avgGoals,
      topFormat,
    };
  }, [matches]);

  // Filtered recent matches
  const filteredMatches = useMemo(() => {
    const sorted = [...matches].sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
    if (historyFilter === 'live') {
      return sorted.filter((m) => m.status !== 'fulltime');
    }
    if (historyFilter === 'fulltime') {
      return sorted.filter((m) => m.status === 'fulltime');
    }
    return sorted;
  }, [matches, historyFilter]);

  // ============================================================================
  // HANDLERS: SETUP & MATCH CREATION
  // ============================================================================

  const getAutoLineupForTeam = (teamObj, playersOnPitch) => {
    if (!teamObj || !Array.isArray(teamObj.players)) return { starters: [], subs: [] };
    const ids = teamObj.players.map((p) => p.id);
    return {
      starters: ids.slice(0, playersOnPitch),
      subs: ids.slice(playersOnPitch),
    };
  };

  const openSetupWithFormat = (formatId, prefillTeams = null) => {
    const preset = MATCH_FORMATS[formatId] || MATCH_FORMATS[settings.defaultFormat] || MATCH_FORMATS['5v5'];
    const matchedTeamA = prefillTeams?.teamA?.name
      ? teams.find((t) => t.name.toLowerCase() === prefillTeams.teamA.name.toLowerCase())
      : null;
    const matchedTeamB = prefillTeams?.teamB?.name
      ? teams.find((t) => t.name.toLowerCase() === prefillTeams.teamB.name.toLowerCase())
      : null;
    const lineupA = getAutoLineupForTeam(matchedTeamA, preset.playersOnPitch);
    const lineupB = getAutoLineupForTeam(matchedTeamB, preset.playersOnPitch);

    setSetupForm({
      format: preset.id,
      teamAId: matchedTeamA?.id || '',
      teamBId: matchedTeamB?.id || '',
      teamAName: prefillTeams?.teamA?.name || '',
      teamBName: prefillTeams?.teamB?.name || '',
      teamAColor: prefillTeams?.teamA?.color || '#10b981',
      teamBColor: prefillTeams?.teamB?.color || '#0ea5e9',
      teamALogo: prefillTeams?.teamA?.logo || '',
      teamBLogo: prefillTeams?.teamB?.logo || '',
      teamAStarters: lineupA.starters,
      teamASubs: lineupA.subs,
      teamBStarters: lineupB.starters,
      teamBSubs: lineupB.subs,
      totalDuration: preset.totalDuration,
      halves: preset.halves,
      halfTimeDuration: preset.halfTimeDuration,
      tournament: prefillTeams?.tournament || '',
      date: getTodayISO(),
    });
    setQuickAddPlayer({
      A: { open: false, name: '', number: '' },
      B: { open: false, name: '', number: '' },
    });
    setActiveView('setup');
  };

  const handleSelectFormatInSetup = (formatId) => {
    const preset = MATCH_FORMATS[formatId];
    if (!preset) return;
    setSetupForm((prev) => {
      const limit = preset.playersOnPitch;
      const trimLineup = (starters, subs) => {
        if (starters.length <= limit) return { starters, subs };
        const kept = starters.slice(0, limit);
        const overflow = starters.slice(limit);
        return { starters: kept, subs: [...overflow, ...subs.filter((id) => !overflow.includes(id))] };
      };
      const nextA = trimLineup(prev.teamAStarters, prev.teamASubs);
      const nextB = trimLineup(prev.teamBStarters, prev.teamBSubs);
      return {
        ...prev,
        format: preset.id,
        totalDuration: preset.totalDuration,
        halves: preset.halves,
        halfTimeDuration: preset.halfTimeDuration,
        teamAStarters: nextA.starters,
        teamASubs: nextA.subs,
        teamBStarters: nextB.starters,
        teamBSubs: nextB.subs,
      };
    });
  };

  const handleSelectSavedTeamInSetup = (side, teamId) => {
    const prefix = side === 'A' ? 'teamA' : 'teamB';
    if (!teamId) {
      setSetupForm((prev) => ({
        ...prev,
        [`${prefix}Id`]: '',
        [`${prefix}Starters`]: [],
        [`${prefix}Subs`]: [],
      }));
      return;
    }
    const found = teams.find((t) => t.id === teamId);
    if (!found) return;
    const limit = (MATCH_FORMATS[setupForm.format] || MATCH_FORMATS['5v5']).playersOnPitch;
    const lineup = getAutoLineupForTeam(found, limit);
    setSetupForm((prev) => ({
      ...prev,
      [`${prefix}Id`]: found.id,
      [`${prefix}Name`]: found.name,
      [`${prefix}Color`]: found.color || prev[`${prefix}Color`],
      [`${prefix}Logo`]: found.logo || '',
      [`${prefix}Starters`]: lineup.starters,
      [`${prefix}Subs`]: lineup.subs,
    }));
  };

  const handleSetPlayerRoleInSetup = (side, playerId, role) => {
    const prefix = side === 'A' ? 'teamA' : 'teamB';
    const limit = (MATCH_FORMATS[setupForm.format] || MATCH_FORMATS['5v5']).playersOnPitch;

    setSetupForm((prev) => {
      const currentStarters = prev[`${prefix}Starters`] || [];
      const currentSubs = prev[`${prefix}Subs`] || [];

      if (role === 'starter') {
        if (currentStarters.includes(playerId)) return prev;
        if (currentStarters.length >= limit) {
          showToast(`${MATCH_FORMATS[prev.format].label} allows ${limit} starters. Assign extra players as Subs.`, 'error');
          return prev;
        }
        return {
          ...prev,
          [`${prefix}Starters`]: [...currentStarters, playerId],
          [`${prefix}Subs`]: currentSubs.filter((id) => id !== playerId),
        };
      }

      if (role === 'sub') {
        if (currentSubs.includes(playerId)) return prev;
        return {
          ...prev,
          [`${prefix}Starters`]: currentStarters.filter((id) => id !== playerId),
          [`${prefix}Subs`]: [...currentSubs, playerId],
        };
      }

      return {
        ...prev,
        [`${prefix}Starters`]: currentStarters.filter((id) => id !== playerId),
        [`${prefix}Subs`]: currentSubs.filter((id) => id !== playerId),
      };
    });
  };

  // ============================================================================
  // HANDLERS: TEAM & SQUAD MANAGEMENT
  // ============================================================================

  const handleCreateTeam = (e) => {
    e.preventDefault();
    const cleanName = newTeamForm.name.trim();
    if (!cleanName) {
      showToast('Enter a team name first.', 'error');
      return;
    }
    const exists = teams.some((t) => t.name.trim().toLowerCase() === cleanName.toLowerCase());
    if (exists) {
      showToast(`Team "${cleanName}" already exists.`, 'error');
      return;
    }
    const created = {
      id: `team_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      name: cleanName,
      color: newTeamForm.color || '#10b981',
      logo: newTeamForm.logo || '',
      players: [],
      createdAt: Date.now(),
    };
    setTeams((prev) => [created, ...prev]);
    setSelectedTeamId(created.id);
    setNewTeamForm({ name: '', color: '#10b981', logo: '' });
    showToast(`Team "${cleanName}" saved.`);
  };

  const handleSaveTeamMeta = (e) => {
    e.preventDefault();
    if (!editingTeamMeta) return;
    const cleanName = editingTeamMeta.name.trim();
    if (!cleanName) {
      showToast('Team name cannot be empty.', 'error');
      return;
    }
    const duplicate = teams.some(
      (t) => t.id !== editingTeamMeta.id && t.name.trim().toLowerCase() === cleanName.toLowerCase()
    );
    if (duplicate) {
      showToast(`Another team is already named "${cleanName}".`, 'error');
      return;
    }
    setTeams((prev) =>
      prev.map((t) =>
        t.id === editingTeamMeta.id
          ? { ...t, name: cleanName, color: editingTeamMeta.color, logo: editingTeamMeta.logo }
          : t
      )
    );
    setEditingTeamMeta(null);
    showToast('Team details updated.');
  };

  const requestDeleteTeam = (teamId) => {
    const target = teams.find((t) => t.id === teamId);
    if (!target) return;
    setConfirmState({
      open: true,
      title: 'Delete Saved Team?',
      message: `Delete "${target.name}" and its ${target.players.length} saved players? Past match history will NOT be erased.`,
      confirmLabel: 'Delete Team',
      danger: true,
      onConfirm: () => {
        setTeams((prev) => {
          const next = prev.filter((t) => t.id !== teamId);
          if (selectedTeamId === teamId) {
            setSelectedTeamId(next[0]?.id || null);
          }
          return next;
        });
        setConfirmState({ open: false });
        showToast(`Deleted "${target.name}".`);
      },
    });
  };

  const addPlayerToSavedTeam = (teamId, rawName, rawNumber, makeCaptain = false) => {
    const cleanName = (rawName || '').trim();
    const cleanNum = String(rawNumber ?? '').trim();
    if (!cleanName) {
      showToast('Enter a player name.', 'error');
      return null;
    }
    const targetTeam = teams.find((t) => t.id === teamId);
    if (!targetTeam) return null;

    const dupName = targetTeam.players.some((p) => p.name.trim().toLowerCase() === cleanName.toLowerCase());
    if (dupName) {
      showToast(`${cleanName} is already in ${targetTeam.name}'s squad.`, 'error');
      return null;
    }
    if (cleanNum !== '') {
      const dupNum = targetTeam.players.some((p) => String(p.number).trim() === cleanNum);
      if (dupNum) {
        showToast(`Jersey #${cleanNum} is already assigned in ${targetTeam.name}.`, 'error');
        return null;
      }
    }

    const newPlayer = {
      id: `plr_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      name: cleanName,
      number: cleanNum,
      isCaptain: Boolean(makeCaptain),
    };

    setTeams((prev) =>
      prev.map((t) => {
        if (t.id !== teamId) return t;
        const basePlayers = makeCaptain
          ? t.players.map((p) => ({ ...p, isCaptain: false }))
          : t.players;
        return { ...t, players: [...basePlayers, newPlayer] };
      })
    );
    return newPlayer;
  };

  const handleAddPlayerInSquadView = (e) => {
    e.preventDefault();
    if (!selectedTeamId) return;
    const added = addPlayerToSavedTeam(
      selectedTeamId,
      newPlayerForm.name,
      newPlayerForm.number,
      newPlayerForm.isCaptain
    );
    if (added) {
      setNewPlayerForm({ name: '', number: '', isCaptain: false });
      showToast(`Added ${formatPlayerLabel(added)}.`);
    }
  };

  const handleSaveEditedPlayer = (teamId) => {
    if (!editingPlayer) return;
    const cleanName = editingPlayer.name.trim();
    const cleanNum = String(editingPlayer.number ?? '').trim();
    if (!cleanName) {
      showToast('Player name cannot be empty.', 'error');
      return;
    }
    const targetTeam = teams.find((t) => t.id === teamId);
    if (!targetTeam) return;

    const dupName = targetTeam.players.some(
      (p) => p.id !== editingPlayer.id && p.name.trim().toLowerCase() === cleanName.toLowerCase()
    );
    if (dupName) {
      showToast(`${cleanName} already exists in this squad.`, 'error');
      return;
    }
    if (cleanNum !== '') {
      const dupNum = targetTeam.players.some(
        (p) => p.id !== editingPlayer.id && String(p.number).trim() === cleanNum
      );
      if (dupNum) {
        showToast(`Jersey #${cleanNum} is already used in this squad.`, 'error');
        return;
      }
    }

    setTeams((prev) =>
      prev.map((t) =>
        t.id === teamId
          ? {
              ...t,
              players: t.players.map((p) =>
                p.id === editingPlayer.id ? { ...p, name: cleanName, number: cleanNum } : p
              ),
            }
          : t
      )
    );
    setEditingPlayer(null);
    showToast('Player updated.');
  };

  const handleDeletePlayerFromTeam = (teamId, playerId) => {
    setTeams((prev) =>
      prev.map((t) =>
        t.id === teamId ? { ...t, players: t.players.filter((p) => p.id !== playerId) } : t
      )
    );
    showToast('Player removed from squad.');
  };

  const handleToggleCaptain = (teamId, playerId) => {
    setTeams((prev) =>
      prev.map((t) => {
        if (t.id !== teamId) return t;
        const target = t.players.find((p) => p.id === playerId);
        const nextVal = !target?.isCaptain;
        return {
          ...t,
          players: t.players.map((p) => ({
            ...p,
            isCaptain: p.id === playerId ? nextVal : false,
          })),
        };
      })
    );
  };

  const handleQuickAddPlayerInSetup = (side) => {
    const draft = quickAddPlayer[side];
    const cleanName = (draft.name || '').trim();
    const cleanNum = String(draft.number ?? '').trim();
    if (!cleanName) {
      showToast('Enter a player name.', 'error');
      return;
    }

    const prefix = side === 'A' ? 'teamA' : 'teamB';
    const limit = (MATCH_FORMATS[setupForm.format] || MATCH_FORMATS['5v5']).playersOnPitch;
    let targetTeamId = setupForm[`${prefix}Id`];

    // If user typed a custom team name without selecting a saved team, save the team automatically
    if (!targetTeamId) {
      const typedTeamName = (setupForm[`${prefix}Name`] || '').trim() || (side === 'A' ? 'Home FC' : 'Away United');
      const existingByName = teams.find((t) => t.name.trim().toLowerCase() === typedTeamName.toLowerCase());
      if (existingByName) {
        targetTeamId = existingByName.id;
      } else {
        const newPlayer = {
          id: `plr_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          name: cleanName,
          number: cleanNum,
          isCaptain: false,
        };
        const newTeam = {
          id: `team_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          name: typedTeamName,
          color: setupForm[`${prefix}Color`],
          logo: setupForm[`${prefix}Logo`],
          players: [newPlayer],
          createdAt: Date.now(),
        };
        setTeams((prev) => [newTeam, ...prev]);
        setSelectedTeamId((curr) => curr || newTeam.id);
        setSetupForm((prev) => ({
          ...prev,
          [`${prefix}Id`]: newTeam.id,
          [`${prefix}Name`]: newTeam.name,
          [`${prefix}Starters`]: [newPlayer.id],
          [`${prefix}Subs`]: [],
        }));
        setQuickAddPlayer((prev) => ({ ...prev, [side]: { open: false, name: '', number: '' } }));
        showToast(`Saved "${newTeam.name}" and added ${formatPlayerLabel(newPlayer)}.`);
        return;
      }
    }

    const added = addPlayerToSavedTeam(targetTeamId, cleanName, cleanNum, false);
    if (!added) return;

    setSetupForm((prev) => {
      const curStarters = prev[`${prefix}Starters`] || [];
      const curSubs = prev[`${prefix}Subs`] || [];
      const addAsStarter = curStarters.length < limit;
      return {
        ...prev,
        [`${prefix}Id`]: targetTeamId,
        [`${prefix}Starters`]: addAsStarter ? [...curStarters, added.id] : curStarters,
        [`${prefix}Subs`]: addAsStarter ? curSubs : [...curSubs, added.id],
      };
    });
    setQuickAddPlayer((prev) => ({ ...prev, [side]: { open: false, name: '', number: '' } }));
    showToast(`Added ${formatPlayerLabel(added)} to squad & match.`);
  };

  const handleTeamMetaLogoUpload = (isNew, file) => {
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      showToast('Please select a valid image file.', 'error');
      return;
    }
    if (file.size > 1.5 * 1024 * 1024) {
      showToast('Logo image must be under 1.5 MB.', 'error');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const url = String(reader.result || '');
      if (isNew) {
        setNewTeamForm((prev) => ({ ...prev, logo: url }));
      } else {
        setEditingTeamMeta((prev) => (prev ? { ...prev, logo: url } : prev));
      }
    };
    reader.readAsDataURL(file);
  };

  const handleLogoUpload = (teamKey, file) => {
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      showToast('Please select a valid image file (PNG, JPG, SVG, WebP).', 'error');
      return;
    }
    if (file.size > 1.5 * 1024 * 1024) {
      showToast('Logo image must be under 1.5 MB for browser storage.', 'error');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      setSetupForm((prev) => ({
        ...prev,
        [teamKey === 'A' ? 'teamALogo' : 'teamBLogo']: String(reader.result || ''),
      }));
    };
    reader.readAsDataURL(file);
  };

  const handleStartMatch = (e) => {
    e.preventDefault();
    const teamAName = setupForm.teamAName.trim() || 'Home FC';
    const teamBName = setupForm.teamBName.trim() || 'Away United';
    const preset = MATCH_FORMATS[setupForm.format] || MATCH_FORMATS['5v5'];
    const totalDuration = Math.max(2, Math.min(240, Number(setupForm.totalDuration) || preset.totalDuration));
    const halves = Math.max(1, Math.min(4, Number(setupForm.halves) || preset.halves));
    const halfTimeDuration = Math.max(1, Math.min(60, Number(setupForm.halfTimeDuration) || preset.halfTimeDuration));

    const resolveSquadPlayers = (teamId, idList) => {
      const teamObj = teams.find((t) => t.id === teamId);
      if (!teamObj || !Array.isArray(idList)) return [];
      return idList
        .map((pid) => teamObj.players.find((p) => p.id === pid))
        .filter(Boolean)
        .map((p) => ({ id: p.id, name: p.name, number: p.number, isCaptain: Boolean(p.isCaptain) }));
    };

    const newMatch = {
      id: `match_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      teamA: {
        id: setupForm.teamAId || '',
        name: teamAName,
        color: setupForm.teamAColor,
        logo: setupForm.teamALogo,
        starters: resolveSquadPlayers(setupForm.teamAId, setupForm.teamAStarters),
        subs: resolveSquadPlayers(setupForm.teamAId, setupForm.teamASubs),
      },
      teamB: {
        id: setupForm.teamBId || '',
        name: teamBName,
        color: setupForm.teamBColor,
        logo: setupForm.teamBLogo,
        starters: resolveSquadPlayers(setupForm.teamBId, setupForm.teamBStarters),
        subs: resolveSquadPlayers(setupForm.teamBId, setupForm.teamBSubs),
      },
      format: preset.id,
      playersOnPitch: preset.playersOnPitch,
      maxSubs: preset.maxSubs,
      totalDuration,
      halves,
      halfTimeDuration,
      tournament: setupForm.tournament.trim(),
      date: setupForm.date || getTodayISO(),
      scoreA: 0,
      scoreB: 0,
      currentHalf: 1,
      elapsedSeconds: 0,
      halfTimeRemaining: halfTimeDuration * 60,
      status: 'prematch',
      events: [],
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };

    setMatches((prev) => [newMatch, ...prev]);
    setActiveMatchId(newMatch.id);
    setBroadcastMode(false);
    setGoalDraft(null);
    setCardDraft(null);
    setActiveView('live');
    showToast(`Match created: ${teamAName} vs ${teamBName}`);
  };

  // ============================================================================
  // HANDLERS: LIVE SCOREBOARD ACTIONS
  // ============================================================================

  const updateActiveMatch = (updater) => {
    if (!activeMatchId) return;
    setMatches((prev) =>
      prev.map((m) => (m.id === activeMatchId ? { ...updater(m), updatedAt: Date.now() } : m))
    );
  };

  const handleToggleTimer = () => {
    if (!activeMatch) return;
    if (activeMatch.status === 'fulltime') return;

    if (activeMatch.status === 'live') {
      updateActiveMatch((m) => ({ ...m, status: 'paused' }));
    } else if (activeMatch.status === 'halftime') {
      // Starting next half directly
      const nextHalf = Math.min(activeMatch.halves, activeMatch.currentHalf + 1);
      const halfDurationSec = Math.round((activeMatch.totalDuration * 60) / Math.max(1, activeMatch.halves));
      playSound('whistle', settings.soundEnabled);
      updateActiveMatch((m) => ({
        ...m,
        currentHalf: nextHalf,
        elapsedSeconds: Math.max(m.elapsedSeconds, halfDurationSec * (nextHalf - 1)),
        status: 'live',
      }));
    } else {
      playSound('whistle', settings.soundEnabled);
      updateActiveMatch((m) => ({ ...m, status: 'live' }));
    }
  };

  const handleAdjustClock = (deltaSeconds) => {
    if (!activeMatch || activeMatch.status === 'fulltime') return;
    updateActiveMatch((m) => ({
      ...m,
      elapsedSeconds: Math.max(0, m.elapsedSeconds + deltaSeconds),
    }));
  };

  const handleResetCurrentHalf = () => {
    if (!activeMatch) return;
    const halfDurationSec = Math.round((activeMatch.totalDuration * 60) / Math.max(1, activeMatch.halves));
    const halfStart = halfDurationSec * (activeMatch.currentHalf - 1);
    updateActiveMatch((m) => ({
      ...m,
      elapsedSeconds: halfStart,
      status: 'paused',
    }));
    showToast('Current half clock reset.');
  };

  const handleTriggerHalfTime = () => {
    if (!activeMatch) return;
    if (activeMatch.currentHalf >= activeMatch.halves) {
      handleFinishMatch();
      return;
    }
    playSound('whistle', settings.soundEnabled);
    updateActiveMatch((m) => ({
      ...m,
      status: 'halftime',
      halfTimeRemaining: m.halfTimeDuration * 60,
    }));
    showToast('Half-time break started.');
  };

  const handleStartNextHalf = () => {
    if (!activeMatch) return;
    const nextHalf = Math.min(activeMatch.halves, activeMatch.currentHalf + 1);
    const halfDurationSec = Math.round((activeMatch.totalDuration * 60) / Math.max(1, activeMatch.halves));
    playSound('whistle', settings.soundEnabled);
    updateActiveMatch((m) => ({
      ...m,
      currentHalf: nextHalf,
      elapsedSeconds: halfDurationSec * (nextHalf - 1),
      status: 'live',
    }));
    showToast(`Half ${nextHalf} underway!`);
  };

  const handleFinishMatch = () => {
    if (!activeMatch) return;
    playSound('whistle', settings.soundEnabled);
    updateActiveMatch((m) => ({
      ...m,
      status: 'fulltime',
    }));
    showToast('Full time! Match saved to history.');
  };

  const handleReopenMatch = () => {
    if (!activeMatch) return;
    updateActiveMatch((m) => ({
      ...m,
      status: 'paused',
    }));
    showToast('Match reopened in paused state.');
  };

  const handleQuickGoal = (team, scorer = '', detail = 'Open Play') => {
    if (!activeMatch) return;
    const minute = Math.max(1, Math.ceil(activeMatch.elapsedSeconds / 60));
    const event = {
      id: `evt_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      type: 'goal',
      team,
      minute,
      half: activeMatch.currentHalf,
      scorer: scorer.trim() || (team === 'A' ? activeMatch.teamA.name : activeMatch.teamB.name),
      detail,
    };

    playSound('goal', settings.soundEnabled);
    updateActiveMatch((m) => ({
      ...m,
      scoreA: team === 'A' ? m.scoreA + 1 : m.scoreA,
      scoreB: team === 'B' ? m.scoreB + 1 : m.scoreB,
      events: [event, ...m.events],
    }));
    setGoalDraft(null);
  };

  const handleUndoLastGoal = (team) => {
    if (!activeMatch) return;
    const currentScore = team === 'A' ? activeMatch.scoreA : activeMatch.scoreB;
    if (currentScore <= 0) return;

    updateActiveMatch((m) => {
      const idx = m.events.findIndex((e) => e.type === 'goal' && e.team === team);
      const nextEvents = idx >= 0 ? m.events.filter((_, i) => i !== idx) : m.events;
      return {
        ...m,
        scoreA: team === 'A' ? Math.max(0, m.scoreA - 1) : m.scoreA,
        scoreB: team === 'B' ? Math.max(0, m.scoreB - 1) : m.scoreB,
        events: nextEvents,
      };
    });
  };

  const handleAddCard = (team, scorer, detail) => {
    if (!activeMatch) return;
    const minute = Math.max(1, Math.ceil(activeMatch.elapsedSeconds / 60));
    const event = {
      id: `evt_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      type: 'card',
      team,
      minute,
      half: activeMatch.currentHalf,
      scorer: scorer.trim() || 'Player',
      detail,
    };
    updateActiveMatch((m) => ({
      ...m,
      events: [event, ...m.events],
    }));
    setCardDraft(null);
    showToast(`${detail} logged (${minute}')`);
  };

  const handleDeleteEvent = (eventId) => {
    if (!activeMatch) return;
    const target = activeMatch.events.find((e) => e.id === eventId);
    if (!target) return;

    updateActiveMatch((m) => ({
      ...m,
      scoreA: target.type === 'goal' && target.team === 'A' ? Math.max(0, m.scoreA - 1) : m.scoreA,
      scoreB: target.type === 'goal' && target.team === 'B' ? Math.max(0, m.scoreB - 1) : m.scoreB,
      events: m.events.filter((e) => e.id !== eventId),
    }));
  };

  // ============================================================================
  // HANDLERS: MATCH MANAGEMENT & SETTINGS
  // ============================================================================

  const requestDeleteMatch = (matchId) => {
    const target = matches.find((m) => m.id === matchId);
    if (!target) return;
    setConfirmState({
      open: true,
      title: 'Delete Match Record?',
      message: `Remove "${target.teamA.name} vs ${target.teamB.name}" from saved history? This cannot be undone.`,
      confirmLabel: 'Delete Match',
      danger: true,
      onConfirm: () => {
        setMatches((prev) => prev.filter((m) => m.id !== matchId));
        if (activeMatchId === matchId) {
          setActiveMatchId(null);
          setActiveView('dashboard');
        }
        setConfirmState({ open: false });
        showToast('Match deleted.');
      },
    });
  };

  const handleLoadSamples = () => {
    const samples = createSampleMatches();
    setMatches((prev) => [...samples, ...prev]);
    showToast('Loaded 2 sample matches into history.');
  };

  const handleExportJSON = () => {
    try {
      const blob = new Blob([JSON.stringify({ matches, teams, settings }, null, 2)], {
        type: 'application/json',
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `jd-score-board-backup-${getTodayISO()}.json`;
      a.click();
      URL.revokeObjectURL(url);
      showToast('Backup exported as JSON.');
    } catch {
      showToast('Unable to export backup.', 'error');
    }
  };

  const handleImportJSON = (file) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result || '{}'));
        if (!Array.isArray(parsed.matches)) {
          showToast('Invalid backup file format.', 'error');
          return;
        }
        setMatches(parsed.matches);
        if (Array.isArray(parsed.teams)) {
          setTeams(parsed.teams);
          setSelectedTeamId(parsed.teams[0]?.id || null);
        }
        if (parsed.settings) {
          setSettings({ ...DEFAULT_SETTINGS, ...parsed.settings });
        }
        showToast(`Imported ${parsed.matches.length} matches${Array.isArray(parsed.teams) ? ` & ${parsed.teams.length} teams` : ''}.`);
      } catch {
        showToast('Could not parse JSON file.', 'error');
      }
    };
    reader.readAsText(file);
  };

  const requestClearAll = () => {
    setConfirmState({
      open: true,
      title: 'Clear All Saved Matches?',
      message: 'This will permanently delete all match history and reset statistics stored in this browser.',
      confirmLabel: 'Clear All Data',
      danger: true,
      onConfirm: () => {
        setMatches([]);
        setActiveMatchId(null);
        setActiveView('dashboard');
        setConfirmState({ open: false });
        showToast('All saved matches cleared.');
      },
    });
  };

  // ============================================================================
  // RENDER HELPERS
  // ============================================================================

  const navItems = [
    { id: 'dashboard', label: 'Dashboard', icon: Activity },
    { id: 'teams', label: 'Teams', icon: Users },
    { id: 'setup', label: 'New Match', icon: Plus },
    ...(activeMatch
      ? [{ id: 'live', label: activeMatch.status === 'fulltime' ? 'Last Match' : 'Live Board', icon: Trophy }]
      : []),
    { id: 'settings', label: 'Settings', icon: Settings },
  ];

  const selectedTeam = useMemo(
    () => teams.find((t) => t.id === selectedTeamId) || null,
    [teams, selectedTeamId]
  );

  // Calculate stoppage time for live match
  const liveClockMeta = useMemo(() => {
    if (!activeMatch) return { halfDurationSec: 1200, stoppageSec: 0, progressPct: 0 };
    const halfDurationSec = Math.max(60, Math.round((activeMatch.totalDuration * 60) / Math.max(1, activeMatch.halves)));
    const halfEndTarget = halfDurationSec * activeMatch.currentHalf;
    const halfStartTarget = halfDurationSec * (activeMatch.currentHalf - 1);
    const stoppageSec = activeMatch.elapsedSeconds > halfEndTarget ? activeMatch.elapsedSeconds - halfEndTarget : 0;
    const inHalfElapsed = Math.max(0, activeMatch.elapsedSeconds - halfStartTarget);
    const progressPct = Math.min(100, Math.round((inHalfElapsed / halfDurationSec) * 100));
    return { halfDurationSec, stoppageSec, progressPct };
  }, [activeMatch]);

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 font-sans antialiased selection:bg-emerald-500/30 selection:text-emerald-200">
      {/* Subtle Ambient Pitch Glow */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute -top-40 left-1/2 h-96 w-[44rem] -translate-x-1/2 rounded-full bg-emerald-500/10 blur-3xl" />
      </div>

      {/* Top Navigation Bar */}
      {!broadcastMode && (
        <header className="sticky top-0 z-30 border-b border-slate-800/80 bg-slate-950/85 backdrop-blur-md">
          <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
            <button
              type="button"
              onClick={() => setActiveView('dashboard')}
              className="text-left focus:outline-none"
            >
              <BrandLogo />
            </button>

            <nav className="flex items-center gap-1 sm:gap-2">
              {navItems.map((item) => {
                const Icon = item.icon;
                const isActive = activeView === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      if (item.id === 'setup') {
                        openSetupWithFormat(settings.defaultFormat);
                      } else {
                        setActiveView(item.id);
                      }
                    }}
                    className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs sm:text-sm font-semibold transition ${
                      isActive
                        ? 'bg-emerald-500 text-slate-950 shadow-md shadow-emerald-500/20'
                        : 'text-slate-300 hover:bg-slate-800/80 hover:text-white'
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                    <span className="hidden sm:inline">{item.label}</span>
                  </button>
                );
              })}
            </nav>
          </div>
        </header>
      )}

      {/* Toast Notification */}
      {toast && (
        <div className="fixed bottom-5 right-5 z-50 flex items-center gap-2.5 rounded-xl border border-slate-700/80 bg-slate-900/95 px-4 py-3 text-sm font-medium text-white shadow-2xl backdrop-blur">
          {toast.tone === 'error' ? (
            <AlertTriangle className="h-4 w-4 text-rose-400" />
          ) : (
            <CheckCircle2 className="h-4 w-4 text-emerald-400" />
          )}
          <span>{toast.message}</span>
        </div>
      )}

      {/* Main Content Container */}
      <main className={`relative z-10 mx-auto ${broadcastMode ? 'max-w-6xl px-4 py-6' : 'max-w-6xl px-4 py-6 sm:px-6 sm:py-8'}`}>
        {/* ================================================================ */}
        {/* VIEW 1: HOME DASHBOARD                                           */}
        {/* ================================================================ */}
        {activeView === 'dashboard' && (
          <div className="space-y-8">
            {/* Hero Banner */}
            <section className="relative overflow-hidden rounded-3xl border border-slate-800 bg-gradient-to-br from-slate-900 via-slate-900 to-emerald-950/40 p-6 sm:p-8 shadow-2xl">
              <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
                <div className="max-w-xl space-y-3">
                  <div className="inline-flex items-center gap-2 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-xs font-bold uppercase tracking-wider text-emerald-300">
                    <Shield className="h-3.5 w-3.5" />
                    Pro Football &amp; Futsal Control Center
                  </div>
                  <h1 className="text-2xl sm:text-4xl font-black tracking-tight text-white">
                    Broadcast-Grade Match Scoring, <span className="text-emerald-400">Ready on Any Pitch.</span>
                  </h1>
                  <p className="text-sm sm:text-base text-slate-400">
                    Configure 5v5, 6v6, 7v7, or 11v11 fixtures in seconds. Track live clocks, half-time intervals, goals, scorers, and cards with automatic browser persistence.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={() => openSetupWithFormat(settings.defaultFormat)}
                    className="inline-flex items-center gap-2 rounded-2xl bg-emerald-500 px-6 py-3.5 text-sm sm:text-base font-extrabold text-slate-950 shadow-lg shadow-emerald-500/25 transition hover:bg-emerald-400 active:scale-[0.98]"
                  >
                    <Plus className="h-5 w-5" />
                    New Match
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveView('settings')}
                    className="inline-flex items-center gap-2 rounded-2xl border border-slate-700 bg-slate-800/70 px-5 py-3.5 text-sm font-semibold text-slate-200 transition hover:bg-slate-800"
                  >
                    <Settings className="h-4 w-4" />
                    Settings
                  </button>
                </div>
              </div>

              {/* Active / Live Match Resume Strip */}
              {stats.latestLiveMatch && (
                <div className="mt-6 flex flex-col gap-3 rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-4 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex items-center gap-3">
                    <StatusBadge status={stats.latestLiveMatch.status} />
                    <div className="text-sm font-bold text-white">
                      {stats.latestLiveMatch.teamA.name}{' '}
                      <span className="mx-1 text-emerald-400 tabular-nums">
                        {stats.latestLiveMatch.scoreA} - {stats.latestLiveMatch.scoreB}
                      </span>{' '}
                      {stats.latestLiveMatch.teamB.name}
                    </div>
                    <span className="hidden sm:inline text-xs font-semibold text-slate-400 tabular-nums">
                      • {formatClock(stats.latestLiveMatch.elapsedSeconds)} ({getHalfLabel(stats.latestLiveMatch)})
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setActiveMatchId(stats.latestLiveMatch.id);
                      setActiveView('live');
                    }}
                    className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-emerald-500 px-4 py-2 text-xs font-bold text-slate-950 transition hover:bg-emerald-400"
                  >
                    Resume Scoreboard
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </div>
              )}
            </section>

            {/* Match Statistics KPI Row */}
            <section>
              <div className="mb-3 flex items-center justify-between">
                <h2 className="text-sm font-bold uppercase tracking-wider text-slate-400">
                  Match Statistics
                </h2>
              </div>
              <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
                <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-4 sm:p-5">
                  <div className="flex items-center justify-between text-slate-400">
                    <span className="text-xs font-semibold uppercase tracking-wider">Total Matches</span>
                    <Trophy className="h-4 w-4 text-emerald-400" />
                  </div>
                  <p className="mt-2 text-2xl sm:text-3xl font-black text-white tabular-nums">
                    {stats.totalMatches}
                  </p>
                  <p className="mt-1 text-xs text-slate-500">Saved locally</p>
                </div>

                <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-4 sm:p-5">
                  <div className="flex items-center justify-between text-slate-400">
                    <span className="text-xs font-semibold uppercase tracking-wider">Goals Scored</span>
                    <Award className="h-4 w-4 text-cyan-400" />
                  </div>
                  <p className="mt-2 text-2xl sm:text-3xl font-black text-white tabular-nums">
                    {stats.totalGoals}
                  </p>
                  <p className="mt-1 text-xs text-slate-500">Avg {stats.avgGoals} per match</p>
                </div>

                <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-4 sm:p-5">
                  <div className="flex items-center justify-between text-slate-400">
                    <span className="text-xs font-semibold uppercase tracking-wider">Active Matches</span>
                    <Clock className="h-4 w-4 text-amber-400" />
                  </div>
                  <p className="mt-2 text-2xl sm:text-3xl font-black text-white tabular-nums">
                    {stats.liveCount}
                  </p>
                  <p className="mt-1 text-xs text-slate-500">Live or paused</p>
                </div>

                <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-4 sm:p-5">
                  <div className="flex items-center justify-between text-slate-400">
                    <span className="text-xs font-semibold uppercase tracking-wider">Top Format</span>
                    <Users className="h-4 w-4 text-violet-400" />
                  </div>
                  <p className="mt-2 text-2xl sm:text-3xl font-black text-white">
                    {stats.topFormat}
                  </p>
                  <p className="mt-1 text-xs text-slate-500">Most played</p>
                </div>
              </div>
            </section>

            {/* Available Match Formats */}
            <section>
              <div className="mb-3 flex items-center justify-between">
                <h2 className="text-sm font-bold uppercase tracking-wider text-slate-400">
                  Available Match Formats
                </h2>
                <span className="text-xs text-slate-500">Click any format to start setup</span>
              </div>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {Object.values(MATCH_FORMATS).map((fmt) => (
                  <button
                    key={fmt.id}
                    type="button"
                    onClick={() => openSetupWithFormat(fmt.id)}
                    className="group relative flex flex-col justify-between rounded-2xl border border-slate-800 bg-slate-900/80 p-5 text-left transition hover:-translate-y-0.5 hover:border-emerald-500/50 hover:bg-slate-900"
                  >
                    <div>
                      <div className="flex items-center justify-between">
                        <span className={`rounded-lg border px-2.5 py-1 text-xs font-extrabold ${fmt.badgeClass}`}>
                          {fmt.label}
                        </span>
                        <ChevronRight className="h-4 w-4 text-slate-600 transition group-hover:translate-x-0.5 group-hover:text-emerald-400" />
                      </div>
                      <h3 className="mt-3 text-base font-bold text-white">{fmt.subtitle}</h3>
                      <p className="mt-1 text-xs leading-relaxed text-slate-400">{fmt.description}</p>
                    </div>
                    <div className="mt-4 grid grid-cols-2 gap-2 border-t border-slate-800/80 pt-3 text-[11px] font-semibold text-slate-300">
                      <div className="flex items-center gap-1.5">
                        <Users className="h-3.5 w-3.5 text-slate-500" />
                        {fmt.playersOnPitch} + {fmt.maxSubs} subs
                      </div>
                      <div className="flex items-center gap-1.5">
                        <Clock className="h-3.5 w-3.5 text-slate-500" />
                        {fmt.totalDuration}m ({fmt.halves}×{fmt.totalDuration / fmt.halves}m)
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            </section>

            {/* Recent Matches */}
            <section>
              <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
                <h2 className="text-sm font-bold uppercase tracking-wider text-slate-400">
                  Recent Matches
                </h2>
                <div className="flex items-center gap-2">
                  {['all', 'live', 'fulltime'].map((f) => (
                    <button
                      key={f}
                      type="button"
                      onClick={() => setHistoryFilter(f)}
                      className={`rounded-lg px-3 py-1 text-xs font-semibold capitalize transition ${
                        historyFilter === f
                          ? 'bg-slate-800 text-white ring-1 ring-slate-700'
                          : 'text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      {f === 'fulltime' ? 'Completed' : f === 'live' ? 'In Progress' : 'All'}
                    </button>
                  ))}
                </div>
              </div>

              {filteredMatches.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-slate-800 bg-slate-900/40 p-8 text-center">
                  <Trophy className="mx-auto h-10 w-10 text-slate-600" />
                  <h3 className="mt-3 text-base font-bold text-white">No matches recorded yet</h3>
                  <p className="mt-1 text-sm text-slate-400">
                    Start a new match from any format above, or load sample fixtures to preview match history and statistics.
                  </p>
                  <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
                    <button
                      type="button"
                      onClick={() => openSetupWithFormat(settings.defaultFormat)}
                      className="inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-4 py-2 text-sm font-bold text-slate-950 transition hover:bg-emerald-400"
                    >
                      <Plus className="h-4 w-4" />
                      Start New Match
                    </button>
                    <button
                      type="button"
                      onClick={handleLoadSamples}
                      className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-800 px-4 py-2 text-sm font-semibold text-slate-200 transition hover:bg-slate-700"
                    >
                      <Sparkles className="h-4 w-4 text-amber-400" />
                      Load Sample Matches
                    </button>
                  </div>
                </div>
              ) : (
                <div className="space-y-3">
                  {filteredMatches.map((m) => {
                    const fmt = MATCH_FORMATS[m.format] || MATCH_FORMATS['5v5'];
                    const isCompleted = m.status === 'fulltime';
                    return (
                      <div
                        key={m.id}
                        className="flex flex-col gap-4 rounded-2xl border border-slate-800 bg-slate-900/80 p-4 transition hover:border-slate-700 sm:flex-row sm:items-center sm:justify-between"
                      >
                        <div className="flex flex-col gap-2">
                          <div className="flex flex-wrap items-center gap-2">
                            <StatusBadge status={m.status} />
                            <span className={`rounded-md border px-2 py-0.5 text-[11px] font-bold ${fmt.badgeClass}`}>
                              {fmt.label}
                            </span>
                            {m.tournament && (
                              <span className="text-xs font-medium text-slate-400">
                                {m.tournament}
                              </span>
                            )}
                            <span className="text-xs text-slate-500">• {m.date}</span>
                          </div>

                          <div className="flex items-center gap-3 pt-1">
                            <div className="flex items-center gap-2">
                              <TeamCrest team={m.teamA} size="sm" />
                              <span className="text-sm sm:text-base font-bold text-white">
                                {m.teamA.name}
                              </span>
                            </div>
                            <div className="rounded-lg bg-slate-950 px-3 py-1 text-base sm:text-lg font-black text-emerald-400 tabular-nums ring-1 ring-slate-800">
                              {m.scoreA} - {m.scoreB}
                            </div>
                            <div className="flex items-center gap-2">
                              <span className="text-sm sm:text-base font-bold text-white">
                                {m.teamB.name}
                              </span>
                              <TeamCrest team={m.teamB} size="sm" />
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-2 self-end sm:self-center">
                          <button
                            type="button"
                            onClick={() => {
                              setActiveMatchId(m.id);
                              setActiveView(isCompleted ? 'summary' : 'live');
                            }}
                            className={`rounded-xl px-3.5 py-2 text-xs font-bold transition ${
                              isCompleted
                                ? 'border border-slate-700 bg-slate-800 text-slate-200 hover:bg-slate-700'
                                : 'bg-emerald-500 text-slate-950 hover:bg-emerald-400'
                            }`}
                          >
                            {isCompleted ? 'View Report' : 'Open Live'}
                          </button>
                          <button
                            type="button"
                            onClick={() => requestDeleteMatch(m.id)}
                            aria-label="Delete match"
                            className="rounded-xl border border-slate-800 bg-slate-900 p-2 text-slate-400 transition hover:border-rose-500/40 hover:bg-rose-500/10 hover:text-rose-400"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          </div>
        )}

        {/* ================================================================ */}
        {/* VIEW 1B: TEAM & SQUAD MANAGEMENT                                 */}
        {/* ================================================================ */}
        {activeView === 'teams' && (
          <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <button
                  type="button"
                  onClick={() => setActiveView('dashboard')}
                  className="mb-1 inline-flex items-center gap-1 text-xs font-semibold text-slate-400 hover:text-white"
                >
                  <ChevronLeft className="h-3.5 w-3.5" />
                  Back to Dashboard
                </button>
                <h1 className="text-2xl font-black text-white">Teams &amp; Squads</h1>
                <p className="text-xs sm:text-sm text-slate-400">
                  Save teams, jersey numbers, and captains once — reuse them in every future match.
                </p>
              </div>
              <button
                type="button"
                onClick={() => openSetupWithFormat(settings.defaultFormat)}
                className="inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-4 py-2.5 text-xs sm:text-sm font-extrabold text-slate-950 shadow-lg shadow-emerald-500/20 transition hover:bg-emerald-400"
              >
                <Plus className="h-4 w-4" />
                New Match
              </button>
            </div>

            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
              {/* Left Column: Create Team + Saved Teams List */}
              <div className="lg:col-span-5 space-y-5">
                <form
                  onSubmit={handleCreateTeam}
                  className="rounded-2xl border border-slate-800 bg-slate-900/80 p-5 space-y-4"
                >
                  <h2 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                    Create New Team
                  </h2>
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-slate-300">
                      Team Name
                    </label>
                    <input
                      type="text"
                      value={newTeamForm.name}
                      onChange={(e) => setNewTeamForm((prev) => ({ ...prev, name: e.target.value }))}
                      placeholder="e.g. JD FC"
                      className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-base sm:text-sm font-semibold text-white placeholder-slate-500 focus:border-emerald-500 focus:outline-none"
                    />
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex flex-wrap gap-1.5">
                      {TEAM_COLORS.map((c) => (
                        <button
                          key={c.hex}
                          type="button"
                          onClick={() => setNewTeamForm((prev) => ({ ...prev, color: c.hex }))}
                          title={c.name}
                          className={`h-6 w-6 rounded-full border-2 transition ${
                            newTeamForm.color === c.hex
                              ? 'scale-110 border-white ring-2 ring-emerald-400/50'
                              : 'border-slate-900 opacity-75 hover:opacity-100'
                          }`}
                          style={{ backgroundColor: c.hex }}
                        />
                      ))}
                    </div>

                    <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs font-semibold text-slate-200 hover:bg-slate-700">
                      <Upload className="h-3.5 w-3.5" />
                      {newTeamForm.logo ? 'Logo Set' : 'Logo'}
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) => handleTeamMetaLogoUpload(true, e.target.files?.[0])}
                      />
                    </label>
                  </div>

                  <button
                    type="submit"
                    className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-500 px-4 py-2.5 text-sm font-extrabold text-slate-950 transition hover:bg-emerald-400"
                  >
                    <Plus className="h-4 w-4" />
                    Save Team
                  </button>
                </form>

                {/* Saved Teams List */}
                <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-5 space-y-3">
                  <div className="flex items-center justify-between">
                    <h2 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                      Saved Teams ({teams.length})
                    </h2>
                  </div>

                  {teams.length === 0 ? (
                    <p className="py-6 text-center text-sm text-slate-500">
                      No saved teams yet. Create your first team above to build a reusable squad.
                    </p>
                  ) : (
                    <div className="space-y-2">
                      {teams.map((t) => {
                        const isSelected = selectedTeamId === t.id;
                        const captain = t.players.find((p) => p.isCaptain);
                        return (
                          <div
                            key={t.id}
                            className={`flex items-center justify-between gap-2 rounded-xl border p-3 transition cursor-pointer ${
                              isSelected
                                ? 'border-emerald-500/60 bg-emerald-500/10'
                                : 'border-slate-800 bg-slate-950/60 hover:border-slate-700'
                            }`}
                            onClick={() => {
                              setSelectedTeamId(t.id);
                              setEditingPlayer(null);
                              setEditingTeamMeta(null);
                            }}
                          >
                            <div className="flex items-center gap-3 min-w-0">
                              <TeamCrest team={t} size="sm" />
                              <div className="min-w-0">
                                <p className="truncate text-sm font-bold text-white">{t.name}</p>
                                <p className="truncate text-[11px] text-slate-400">
                                  {t.players.length} {t.players.length === 1 ? 'player' : 'players'}
                                  {captain ? ` • C: ${captain.name}` : ''}
                                </p>
                              </div>
                            </div>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                requestDeleteTeam(t.id);
                              }}
                              aria-label="Delete team"
                              className="rounded-lg p-1.5 text-slate-500 transition hover:bg-rose-500/10 hover:text-rose-400"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>

              {/* Right Column: Selected Team Squad Editor */}
              <div className="lg:col-span-7">
                {!selectedTeam ? (
                  <div className="flex h-full min-h-[20rem] flex-col items-center justify-center rounded-2xl border border-dashed border-slate-800 bg-slate-900/40 p-8 text-center">
                    <Users className="h-10 w-10 text-slate-600" />
                    <h3 className="mt-3 text-base font-bold text-white">Select or Create a Team</h3>
                    <p className="mt-1 max-w-sm text-sm text-slate-400">
                      Choose a saved team on the left to manage its squad, jersey numbers, and team captain.
                    </p>
                  </div>
                ) : (
                  <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-5 space-y-5">
                    {/* Team Header / Edit Meta */}
                    {editingTeamMeta && editingTeamMeta.id === selectedTeam.id ? (
                      <form onSubmit={handleSaveTeamMeta} className="space-y-3 rounded-xl border border-slate-700 bg-slate-950 p-4">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-bold uppercase tracking-wider text-emerald-400">
                            Edit Team Details
                          </span>
                          <button
                            type="button"
                            onClick={() => setEditingTeamMeta(null)}
                            className="text-slate-400 hover:text-white"
                          >
                            <X className="h-4 w-4" />
                          </button>
                        </div>
                        <input
                          type="text"
                          value={editingTeamMeta.name}
                          onChange={(e) => setEditingTeamMeta((prev) => ({ ...prev, name: e.target.value }))}
                          className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-base sm:text-sm font-semibold text-white focus:border-emerald-500 focus:outline-none"
                        />
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex flex-wrap gap-1.5">
                            {TEAM_COLORS.map((c) => (
                              <button
                                key={c.hex}
                                type="button"
                                onClick={() => setEditingTeamMeta((prev) => ({ ...prev, color: c.hex }))}
                                className={`h-6 w-6 rounded-full border-2 ${
                                  editingTeamMeta.color === c.hex ? 'border-white scale-110' : 'border-slate-900 opacity-75'
                                }`}
                                style={{ backgroundColor: c.hex }}
                              />
                            ))}
                          </div>
                          <div className="flex items-center gap-2">
                            <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800 px-2.5 py-1.5 text-xs font-semibold text-slate-200">
                              <Upload className="h-3.5 w-3.5" />
                              Logo
                              <input
                                type="file"
                                accept="image/*"
                                className="hidden"
                                onChange={(e) => handleTeamMetaLogoUpload(false, e.target.files?.[0])}
                              />
                            </label>
                            <button
                              type="submit"
                              className="rounded-lg bg-emerald-500 px-3.5 py-1.5 text-xs font-extrabold text-slate-950 hover:bg-emerald-400"
                            >
                              Save
                            </button>
                          </div>
                        </div>
                      </form>
                    ) : (
                      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-4">
                        <div className="flex items-center gap-3">
                          <TeamCrest team={selectedTeam} size="md" />
                          <div>
                            <h2 className="text-lg font-black text-white">{selectedTeam.name}</h2>
                            <p className="text-xs text-slate-400">
                              {selectedTeam.players.length} saved players • Auto-saved to browser
                            </p>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            setEditingTeamMeta({
                              id: selectedTeam.id,
                              name: selectedTeam.name,
                              color: selectedTeam.color,
                              logo: selectedTeam.logo,
                            })
                          }
                          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs font-semibold text-slate-200 hover:bg-slate-700"
                        >
                          <Edit3 className="h-3.5 w-3.5" />
                          Edit Team
                        </button>
                      </div>
                    )}

                    {/* Add Player Form */}
                    <form onSubmit={handleAddPlayerInSquadView} className="rounded-xl border border-slate-800 bg-slate-950/70 p-4 space-y-3">
                      <span className="block text-xs font-bold uppercase tracking-wider text-slate-400">
                        Add Player to {selectedTeam.name}
                      </span>
                      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-12">
                        <input
                          type="text"
                          value={newPlayerForm.name}
                          onChange={(e) => setNewPlayerForm((prev) => ({ ...prev, name: e.target.value }))}
                          placeholder="Player name (e.g. Arun)"
                          className="sm:col-span-6 rounded-xl border border-slate-700 bg-slate-900 px-3 py-2.5 text-base sm:text-sm text-white placeholder-slate-500 focus:border-emerald-500 focus:outline-none"
                        />
                        <input
                          type="text"
                          inputMode="numeric"
                          value={newPlayerForm.number}
                          onChange={(e) => setNewPlayerForm((prev) => ({ ...prev, number: e.target.value.replace(/[^0-9]/g, '').slice(0, 3) }))}
                          placeholder="Jersey #"
                          className="sm:col-span-3 rounded-xl border border-slate-700 bg-slate-900 px-3 py-2.5 text-base sm:text-sm font-bold text-white placeholder-slate-500 tabular-nums focus:border-emerald-500 focus:outline-none"
                        />
                        <button
                          type="submit"
                          className="sm:col-span-3 inline-flex items-center justify-center gap-1.5 rounded-xl bg-emerald-500 px-3 py-2.5 text-xs font-extrabold text-slate-950 hover:bg-emerald-400"
                        >
                          <UserPlus className="h-4 w-4" />
                          Add
                        </button>
                      </div>
                      <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-semibold text-slate-300">
                        <input
                          type="checkbox"
                          checked={newPlayerForm.isCaptain}
                          onChange={(e) => setNewPlayerForm((prev) => ({ ...prev, isCaptain: e.target.checked }))}
                          className="h-4 w-4 rounded border-slate-700 bg-slate-900 text-emerald-500 focus:ring-emerald-500"
                        />
                        Set as Team Captain
                      </label>
                    </form>

                    {/* Squad Roster List */}
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                          Squad Roster ({selectedTeam.players.length})
                        </h3>
                        <span className="text-[11px] text-slate-500">Tap crown icon to set Captain</span>
                      </div>

                      {selectedTeam.players.length === 0 ? (
                        <p className="py-6 text-center text-sm text-slate-500">
                          No players in this squad yet. Add players above — they will appear automatically in Match Setup.
                        </p>
                      ) : (
                        <div className="space-y-2 max-h-96 overflow-y-auto pr-1">
                          {selectedTeam.players.map((p) => {
                            const isEditing = editingPlayer && editingPlayer.id === p.id;
                            return (
                              <div
                                key={p.id}
                                className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-800 bg-slate-950/60 px-3.5 py-2.5"
                              >
                                {isEditing ? (
                                  <div className="flex flex-1 flex-wrap items-center gap-2">
                                    <input
                                      type="text"
                                      inputMode="numeric"
                                      value={editingPlayer.number}
                                      onChange={(e) =>
                                        setEditingPlayer((prev) => ({
                                          ...prev,
                                          number: e.target.value.replace(/[^0-9]/g, '').slice(0, 3),
                                        }))
                                      }
                                      placeholder="#"
                                      className="w-16 rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-base sm:text-xs font-bold text-white tabular-nums focus:border-emerald-500 focus:outline-none"
                                    />
                                    <input
                                      type="text"
                                      value={editingPlayer.name}
                                      onChange={(e) =>
                                        setEditingPlayer((prev) => ({ ...prev, name: e.target.value }))
                                      }
                                      className="flex-1 min-w-[8rem] rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-base sm:text-xs font-semibold text-white focus:border-emerald-500 focus:outline-none"
                                    />
                                    <button
                                      type="button"
                                      onClick={() => handleSaveEditedPlayer(selectedTeam.id)}
                                      className="rounded-lg bg-emerald-500 p-1.5 text-slate-950 hover:bg-emerald-400"
                                      aria-label="Save player"
                                    >
                                      <Check className="h-4 w-4" />
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => setEditingPlayer(null)}
                                      className="rounded-lg bg-slate-800 p-1.5 text-slate-300 hover:bg-slate-700"
                                      aria-label="Cancel edit"
                                    >
                                      <X className="h-4 w-4" />
                                    </button>
                                  </div>
                                ) : (
                                  <>
                                    <div className="flex items-center gap-3 min-w-0">
                                      <span className="flex h-8 w-9 shrink-0 items-center justify-center rounded-lg bg-slate-800 text-xs font-black text-emerald-400 tabular-nums">
                                        {p.number ? `#${p.number}` : '—'}
                                      </span>
                                      <div className="flex items-center gap-2 min-w-0">
                                        <span className="truncate text-sm font-bold text-white">{p.name}</span>
                                        {p.isCaptain && (
                                          <span className="rounded-md border border-amber-500/40 bg-amber-500/15 px-1.5 py-0.5 text-[10px] font-extrabold text-amber-300">
                                            CAPTAIN
                                          </span>
                                        )}
                                      </div>
                                    </div>

                                    <div className="flex items-center gap-1">
                                      <button
                                        type="button"
                                        onClick={() => handleToggleCaptain(selectedTeam.id, p.id)}
                                        title={p.isCaptain ? 'Remove captain' : 'Set as captain'}
                                        className={`rounded-lg p-1.5 transition ${
                                          p.isCaptain
                                            ? 'bg-amber-500/20 text-amber-300'
                                            : 'text-slate-500 hover:bg-slate-800 hover:text-amber-300'
                                        }`}
                                      >
                                        <Crown className="h-4 w-4" />
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() =>
                                          setEditingPlayer({ id: p.id, name: p.name, number: p.number || '' })
                                        }
                                        title="Edit player"
                                        className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-800 hover:text-white"
                                      >
                                        <Edit3 className="h-4 w-4" />
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => handleDeletePlayerFromTeam(selectedTeam.id, p.id)}
                                        title="Delete player"
                                        className="rounded-lg p-1.5 text-slate-500 transition hover:bg-rose-500/10 hover:text-rose-400"
                                      >
                                        <Trash2 className="h-4 w-4" />
                                      </button>
                                    </div>
                                  </>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* ================================================================ */}
        {/* VIEW 2: MATCH SETUP                                              */}
        {/* ================================================================ */}
        {activeView === 'setup' && (
          <form onSubmit={handleStartMatch} className="mx-auto max-w-4xl space-y-6">
            <div className="flex items-center justify-between">
              <div>
                <button
                  type="button"
                  onClick={() => setActiveView('dashboard')}
                  className="mb-1 inline-flex items-center gap-1 text-xs font-semibold text-slate-400 hover:text-white"
                >
                  <ChevronLeft className="h-3.5 w-3.5" />
                  Back to Dashboard
                </button>
                <h1 className="text-2xl font-black text-white">Match Setup</h1>
              </div>
              <div className="hidden sm:flex items-center gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3 py-1.5 text-xs font-bold text-emerald-300">
                <Users className="h-4 w-4" />
                {MATCH_FORMATS[setupForm.format].playersOnPitch} on pitch • {MATCH_FORMATS[setupForm.format].maxSubs} subs max
              </div>
            </div>

            {/* Step 1: Format Selector */}
            <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-5">
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-400">
                1. Select Match Format
              </label>
              <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
                {Object.values(MATCH_FORMATS).map((fmt) => {
                  const selected = setupForm.format === fmt.id;
                  return (
                    <button
                      key={fmt.id}
                      type="button"
                      onClick={() => handleSelectFormatInSetup(fmt.id)}
                      className={`rounded-xl border p-3.5 text-left transition ${
                        selected
                          ? 'border-emerald-500 bg-emerald-500/15 ring-1 ring-emerald-500/40'
                          : 'border-slate-800 bg-slate-950/60 hover:border-slate-700'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-base font-black text-white">{fmt.label}</span>
                        {selected && <CheckCircle2 className="h-4 w-4 text-emerald-400" />}
                      </div>
                      <p className="mt-0.5 text-[11px] font-medium text-slate-400">{fmt.subtitle}</p>
                      <p className="mt-2 text-[11px] text-slate-500">
                        {fmt.totalDuration}m • {fmt.playersOnPitch}p + {fmt.maxSubs}s
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Step 2 & 3: Select Teams & Squads */}
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {[
                {
                  key: 'A',
                  label: '2. Team A (Home)',
                  idField: 'teamAId',
                  nameField: 'teamAName',
                  colorField: 'teamAColor',
                  logoField: 'teamALogo',
                  startersField: 'teamAStarters',
                  subsField: 'teamASubs',
                  placeholder: 'e.g. JD FC',
                },
                {
                  key: 'B',
                  label: '3. Team B (Away)',
                  idField: 'teamBId',
                  nameField: 'teamBName',
                  colorField: 'teamBColor',
                  logoField: 'teamBLogo',
                  startersField: 'teamBStarters',
                  subsField: 'teamBSubs',
                  placeholder: 'e.g. Metro Futsal',
                },
              ].map((t) => {
                const selectedSavedTeam = teams.find((tm) => tm.id === setupForm[t.idField]) || null;
                const starterLimit = (MATCH_FORMATS[setupForm.format] || MATCH_FORMATS['5v5']).playersOnPitch;
                const startersList = setupForm[t.startersField] || [];
                const subsList = setupForm[t.subsField] || [];
                const quickDraft = quickAddPlayer[t.key];

                return (
                  <div key={t.key} className="rounded-2xl border border-slate-800 bg-slate-900/80 p-5 space-y-4">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
                        {t.label}
                      </span>
                      <TeamCrest
                        team={{
                          name: setupForm[t.nameField] || t.label,
                          color: setupForm[t.colorField],
                          logo: setupForm[t.logoField],
                        }}
                        size="sm"
                      />
                    </div>

                    {/* Saved Team Selector */}
                    <div>
                      <div className="mb-1.5 flex items-center justify-between">
                        <label className="text-xs font-semibold text-emerald-300">
                          Select Saved Team
                        </label>
                        <button
                          type="button"
                          onClick={() => setActiveView('teams')}
                          className="text-[11px] font-semibold text-slate-400 hover:text-emerald-400"
                        >
                          Manage Squads
                        </button>
                      </div>
                      <select
                        value={setupForm[t.idField]}
                        onChange={(e) => handleSelectSavedTeamInSetup(t.key, e.target.value)}
                        className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-base sm:text-sm font-semibold text-white focus:border-emerald-500 focus:outline-none"
                      >
                        <option value="">-- Custom / New Team --</option>
                        {teams.map((tm) => (
                          <option key={tm.id} value={tm.id}>
                            {tm.name} ({tm.players.length} players)
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="mb-1.5 block text-xs font-semibold text-slate-300">
                        Team Name
                      </label>
                      <input
                        type="text"
                        value={setupForm[t.nameField]}
                        onChange={(e) => setSetupForm((prev) => ({ ...prev, [t.nameField]: e.target.value }))}
                        placeholder={t.placeholder}
                        className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-base sm:text-sm font-semibold text-white placeholder-slate-500 focus:border-emerald-500 focus:outline-none"
                      />
                    </div>

                    <div>
                      <label className="mb-1.5 block text-xs font-semibold text-slate-300">
                        Kit Accent Color
                      </label>
                      <div className="flex flex-wrap gap-2">
                        {TEAM_COLORS.map((c) => (
                          <button
                            key={c.hex}
                            type="button"
                            onClick={() => setSetupForm((prev) => ({ ...prev, [t.colorField]: c.hex }))}
                            title={c.name}
                            className={`h-7 w-7 rounded-full border-2 transition ${
                              setupForm[t.colorField] === c.hex
                                ? 'scale-110 border-white ring-2 ring-emerald-400/50'
                                : 'border-slate-900 opacity-75 hover:opacity-100'
                            }`}
                            style={{ backgroundColor: c.hex }}
                          />
                        ))}
                      </div>
                    </div>

                    <div>
                      <label className="mb-1.5 block text-xs font-semibold text-slate-300">
                        Team Logo (Optional)
                      </label>
                      <div className="flex items-center gap-2">
                        <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-slate-700 bg-slate-800/80 px-3.5 py-2 text-xs font-semibold text-slate-200 transition hover:bg-slate-800">
                          <Upload className="h-3.5 w-3.5" />
                          {setupForm[t.logoField] ? 'Change Logo' : 'Upload Logo'}
                          <input
                            type="file"
                            accept="image/*"
                            className="hidden"
                            onChange={(e) => handleLogoUpload(t.key, e.target.files?.[0])}
                          />
                        </label>
                        {setupForm[t.logoField] && (
                          <button
                            type="button"
                            onClick={() => setSetupForm((prev) => ({ ...prev, [t.logoField]: '' }))}
                            className="inline-flex items-center gap-1 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs font-semibold text-rose-300 hover:bg-rose-500/20"
                          >
                            <X className="h-3.5 w-3.5" />
                            Remove
                          </button>
                        )}
                      </div>
                    </div>

                    {/* Squad Lineup Picker */}
                    <div className="border-t border-slate-800 pt-4 space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <span className="text-xs font-bold uppercase tracking-wider text-slate-300">
                            Match Squad
                          </span>
                          <p className="text-[11px] text-slate-400 tabular-nums">
                            Starters: <span className="font-bold text-emerald-400">{startersList.length}/{starterLimit}</span> • Subs: <span className="font-bold text-sky-400">{subsList.length}</span>
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            setQuickAddPlayer((prev) => ({
                              ...prev,
                              [t.key]: { ...prev[t.key], open: !prev[t.key].open },
                            }))
                          }
                          className="inline-flex items-center gap-1 rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-2.5 py-1.5 text-[11px] font-bold text-emerald-300 hover:bg-emerald-500/20"
                        >
                          <UserPlus className="h-3.5 w-3.5" />
                          Add New Player
                        </button>
                      </div>

                      {/* Inline Add New Player Mini Form */}
                      {quickDraft.open && (
                        <div className="rounded-xl border border-emerald-500/30 bg-slate-950 p-3 space-y-2">
                          <div className="flex gap-2">
                            <input
                              type="text"
                              value={quickDraft.name}
                              onChange={(e) =>
                                setQuickAddPlayer((prev) => ({
                                  ...prev,
                                  [t.key]: { ...prev[t.key], name: e.target.value },
                                }))
                              }
                              placeholder="Player name"
                              className="flex-1 min-w-0 rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-base sm:text-xs text-white placeholder-slate-500 focus:border-emerald-500 focus:outline-none"
                            />
                            <input
                              type="text"
                              inputMode="numeric"
                              value={quickDraft.number}
                              onChange={(e) =>
                                setQuickAddPlayer((prev) => ({
                                  ...prev,
                                  [t.key]: {
                                    ...prev[t.key],
                                    number: e.target.value.replace(/[^0-9]/g, '').slice(0, 3),
                                  },
                                }))
                              }
                              placeholder="#"
                              className="w-16 rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-base sm:text-xs font-bold text-white placeholder-slate-500 tabular-nums focus:border-emerald-500 focus:outline-none"
                            />
                          </div>
                          <div className="flex items-center justify-end gap-2">
                            <button
                              type="button"
                              onClick={() =>
                                setQuickAddPlayer((prev) => ({
                                  ...prev,
                                  [t.key]: { open: false, name: '', number: '' },
                                }))
                              }
                              className="rounded-lg px-2.5 py-1 text-[11px] font-semibold text-slate-400 hover:text-white"
                            >
                              Cancel
                            </button>
                            <button
                              type="button"
                              onClick={() => handleQuickAddPlayerInSetup(t.key)}
                              className="rounded-lg bg-emerald-500 px-3 py-1 text-[11px] font-extrabold text-slate-950 hover:bg-emerald-400"
                            >
                              Save &amp; Add
                            </button>
                          </div>
                        </div>
                      )}

                      {/* Saved Squad Player Rows */}
                      {!selectedSavedTeam || selectedSavedTeam.players.length === 0 ? (
                        <p className="rounded-xl border border-dashed border-slate-800 bg-slate-950/40 px-3 py-3 text-center text-xs text-slate-500">
                          {selectedSavedTeam
                            ? 'No players in this team yet. Click "Add New Player" above.'
                            : 'Select a saved team above or click "Add New Player" to build a reusable squad.'}
                        </p>
                      ) : (
                        <div className="space-y-1.5 max-h-56 overflow-y-auto pr-1">
                          {selectedSavedTeam.players.map((p) => {
                            const isStarter = startersList.includes(p.id);
                            const isSub = subsList.includes(p.id);
                            return (
                              <div
                                key={p.id}
                                className="flex items-center justify-between gap-2 rounded-xl border border-slate-800/80 bg-slate-950/70 px-3 py-2"
                              >
                                <div className="flex items-center gap-2 min-w-0">
                                  <span className="text-xs font-black text-emerald-400 tabular-nums">
                                    {p.number ? `#${p.number}` : '•'}
                                  </span>
                                  <span className="truncate text-xs font-bold text-white">{p.name}</span>
                                  {p.isCaptain && (
                                    <span className="rounded bg-amber-500/20 px-1 py-0.5 text-[9px] font-extrabold text-amber-300">
                                      C
                                    </span>
                                  )}
                                </div>
                                <div className="flex items-center gap-1 shrink-0">
                                  <button
                                    type="button"
                                    onClick={() =>
                                      handleSetPlayerRoleInSetup(t.key, p.id, isStarter ? 'out' : 'starter')
                                    }
                                    className={`rounded-lg px-2 py-1 text-[10px] font-extrabold transition ${
                                      isStarter
                                        ? 'bg-emerald-500 text-slate-950'
                                        : 'bg-slate-800 text-slate-400 hover:text-white'
                                    }`}
                                  >
                                    Start
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      handleSetPlayerRoleInSetup(t.key, p.id, isSub ? 'out' : 'sub')
                                    }
                                    className={`rounded-lg px-2 py-1 text-[10px] font-extrabold transition ${
                                      isSub
                                        ? 'bg-sky-500 text-slate-950'
                                        : 'bg-slate-800 text-slate-400 hover:text-white'
                                    }`}
                                  >
                                    Sub
                                  </button>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Step 3: Timing & Match Details */}
            <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-5 space-y-4">
              <span className="block text-xs font-bold uppercase tracking-wider text-slate-400">
                4. Match Timing &amp; Details
              </span>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-slate-300">
                    Total Duration (Minutes)
                  </label>
                  <input
                    type="number"
                    min="2"
                    max="240"
                    value={setupForm.totalDuration}
                    onChange={(e) => setSetupForm((prev) => ({ ...prev, totalDuration: e.target.value }))}
                    className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm font-bold text-white tabular-nums focus:border-emerald-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-slate-300">
                    Number of Halves
                  </label>
                  <select
                    value={setupForm.halves}
                    onChange={(e) => setSetupForm((prev) => ({ ...prev, halves: Number(e.target.value) }))}
                    className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm font-bold text-white focus:border-emerald-500 focus:outline-none"
                  >
                    <option value={1}>1 Half (Straight)</option>
                    <option value={2}>2 Halves (Standard)</option>
                    <option value={3}>3 Periods</option>
                    <option value={4}>4 Quarters</option>
                  </select>
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-slate-300">
                    Half-Time Duration (Min)
                  </label>
                  <input
                    type="number"
                    min="1"
                    max="60"
                    value={setupForm.halfTimeDuration}
                    onChange={(e) => setSetupForm((prev) => ({ ...prev, halfTimeDuration: e.target.value }))}
                    className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm font-bold text-white tabular-nums focus:border-emerald-500 focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-slate-300">
                    Tournament / Competition (Optional)
                  </label>
                  <input
                    type="text"
                    value={setupForm.tournament}
                    onChange={(e) => setSetupForm((prev) => ({ ...prev, tournament: e.target.value }))}
                    placeholder="e.g. Weekend Futsal Cup"
                    className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:border-emerald-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-slate-300">
                    Match Date
                  </label>
                  <input
                    type="date"
                    value={setupForm.date}
                    onChange={(e) => setSetupForm((prev) => ({ ...prev, date: e.target.value }))}
                    className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm font-semibold text-white focus:border-emerald-500 focus:outline-none"
                  />
                </div>
              </div>
            </div>

            {/* Footer Action */}
            <div className="flex flex-col gap-3 rounded-2xl border border-slate-800 bg-slate-900/90 p-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="text-xs text-slate-400">
                <span className="font-bold text-white">
                  {MATCH_FORMATS[setupForm.format].label}
                </span>{' '}
                • {setupForm.halves} × {Math.round((Number(setupForm.totalDuration) || 40) / Math.max(1, Number(setupForm.halves) || 2))} min halves • {setupForm.halfTimeDuration} min break
              </div>
              <button
                type="submit"
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-500 px-6 py-3 text-sm font-extrabold text-slate-950 shadow-lg shadow-emerald-500/25 transition hover:bg-emerald-400"
              >
                <Play className="h-4 w-4 fill-current" />
                Start Match
              </button>
            </div>
          </form>
        )}

        {/* ================================================================ */}
        {/* VIEW 3: LIVE SCOREBOARD                                          */}
        {/* ================================================================ */}
        {activeView === 'live' && activeMatch && (
          <div className="space-y-6">
            {/* Top Toolbar */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                {!broadcastMode && (
                  <button
                    type="button"
                    onClick={() => setActiveView('dashboard')}
                    className="inline-flex items-center gap-1 rounded-xl border border-slate-800 bg-slate-900 px-3 py-1.5 text-xs font-semibold text-slate-300 hover:bg-slate-800"
                  >
                    <ChevronLeft className="h-3.5 w-3.5" />
                    Dashboard
                  </button>
                )}
                <span className={`rounded-lg border px-2.5 py-1 text-xs font-bold ${(MATCH_FORMATS[activeMatch.format] || MATCH_FORMATS['5v5']).badgeClass}`}>
                  {(MATCH_FORMATS[activeMatch.format] || MATCH_FORMATS['5v5']).label}
                </span>
                {activeMatch.tournament && (
                  <span className="rounded-lg border border-slate-800 bg-slate-900 px-2.5 py-1 text-xs font-semibold text-slate-300">
                    {activeMatch.tournament}
                  </span>
                )}
                <span className="hidden sm:inline-flex items-center gap-1 text-xs text-slate-500">
                  <Calendar className="h-3.5 w-3.5" />
                  {activeMatch.date}
                </span>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setSettings((s) => ({ ...s, soundEnabled: !s.soundEnabled }))}
                  title={settings.soundEnabled ? 'Mute sounds' : 'Enable sounds'}
                  className="rounded-xl border border-slate-800 bg-slate-900 p-2 text-slate-300 transition hover:bg-slate-800"
                >
                  {settings.soundEnabled ? <Volume2 className="h-4 w-4 text-emerald-400" /> : <VolumeX className="h-4 w-4 text-slate-500" />}
                </button>
                <button
                  type="button"
                  onClick={() => setBroadcastMode((b) => !b)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-800 bg-slate-900 px-3 py-2 text-xs font-semibold text-slate-200 transition hover:bg-slate-800"
                >
                  {broadcastMode ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
                  {broadcastMode ? 'Exit Stadium View' : 'Stadium View'}
                </button>
              </div>
            </div>

            {/* MAIN BROADCAST SCOREBOARD CARD */}
            <section className="relative overflow-hidden rounded-3xl border border-slate-800 bg-gradient-to-b from-slate-900 via-slate-900 to-slate-950 p-5 sm:p-8 shadow-2xl">
              {/* Top Team Color Accent Bars */}
              <div className="absolute inset-x-0 top-0 flex h-1.5">
                <div className="w-1/2" style={{ backgroundColor: activeMatch.teamA.color }} />
                <div className="w-1/2" style={{ backgroundColor: activeMatch.teamB.color }} />
              </div>

              {/* Status & Half Indicator */}
              <div className="flex flex-col items-center justify-center gap-2 text-center">
                <div className="flex items-center gap-2.5">
                  <StatusBadge status={activeMatch.status} />
                  <span className="rounded-full border border-slate-700 bg-slate-800/80 px-3 py-0.5 text-[11px] font-extrabold tracking-widest text-slate-200 uppercase">
                    {getHalfLabel(activeMatch)}
                  </span>
                </div>

                {/* Match Clock */}
                <div className="mt-2 flex items-baseline gap-2">
                  <span className="text-4xl sm:text-6xl font-black tracking-tight text-white tabular-nums">
                    {activeMatch.status === 'halftime'
                      ? formatClock(activeMatch.halfTimeRemaining)
                      : formatClock(activeMatch.elapsedSeconds)}
                  </span>
                  {activeMatch.status !== 'halftime' && liveClockMeta.stoppageSec > 0 && (
                    <span className="rounded-lg bg-rose-500/20 px-2 py-0.5 text-sm sm:text-base font-extrabold text-rose-400 tabular-nums">
                      +{formatClock(liveClockMeta.stoppageSec)}
                    </span>
                  )}
                </div>

                {activeMatch.status === 'halftime' ? (
                  <p className="text-xs font-semibold uppercase tracking-wider text-sky-400">
                    Half-Time Break Countdown
                  </p>
                ) : (
                  <div className="mt-1 h-1.5 w-48 sm:w-64 overflow-hidden rounded-full bg-slate-800">
                    <div
                      className="h-full rounded-full bg-emerald-500 transition-all duration-500"
                      style={{ width: `${liveClockMeta.progressPct}%` }}
                    />
                  </div>
                )}
              </div>

              {/* TEAMS & LARGE SCORE DISPLAY */}
              <div className="mt-8 grid grid-cols-3 items-center gap-2 sm:gap-6">
                {/* Team A */}
                <div className="flex flex-col items-center text-center">
                  <TeamCrest team={activeMatch.teamA} size={broadcastMode ? 'xl' : 'lg'} />
                  <h2 className="mt-3 text-base sm:text-2xl font-black tracking-tight text-white line-clamp-2">
                    {activeMatch.teamA.name}
                  </h2>
                  <span className="mt-1 text-[11px] font-bold uppercase tracking-widest text-slate-500">
                    Home
                  </span>
                </div>

                {/* Center Scoreboard Numbers */}
                <div className="flex items-center justify-center gap-2 sm:gap-5">
                  <div className="flex min-w-[3.5rem] sm:min-w-[6rem] items-center justify-center rounded-2xl border border-slate-800 bg-slate-950/90 px-3 py-3 sm:px-5 sm:py-5 shadow-inner">
                    <span className="text-5xl sm:text-7xl lg:text-8xl font-black text-white tabular-nums leading-none">
                      {activeMatch.scoreA}
                    </span>
                  </div>
                  <span className="text-2xl sm:text-4xl font-black text-slate-600">:</span>
                  <div className="flex min-w-[3.5rem] sm:min-w-[6rem] items-center justify-center rounded-2xl border border-slate-800 bg-slate-950/90 px-3 py-3 sm:px-5 sm:py-5 shadow-inner">
                    <span className="text-5xl sm:text-7xl lg:text-8xl font-black text-white tabular-nums leading-none">
                      {activeMatch.scoreB}
                    </span>
                  </div>
                </div>

                {/* Team B */}
                <div className="flex flex-col items-center text-center">
                  <TeamCrest team={activeMatch.teamB} size={broadcastMode ? 'xl' : 'lg'} />
                  <h2 className="mt-3 text-base sm:text-2xl font-black tracking-tight text-white line-clamp-2">
                    {activeMatch.teamB.name}
                  </h2>
                  <span className="mt-1 text-[11px] font-bold uppercase tracking-widest text-slate-500">
                    Away
                  </span>
                </div>
              </div>

              {/* MATCH CLOCK CONTROLS */}
              <div className="mt-8 flex flex-wrap items-center justify-center gap-2.5 border-t border-slate-800/80 pt-6">
                {activeMatch.status === 'fulltime' ? (
                  <>
                    <button
                      type="button"
                      onClick={handleReopenMatch}
                      className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-800 px-4 py-2.5 text-sm font-bold text-slate-200 transition hover:bg-slate-700"
                    >
                      <RefreshCw className="h-4 w-4" />
                      Reopen Match
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveView('summary')}
                      className="inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-5 py-2.5 text-sm font-extrabold text-slate-950 transition hover:bg-emerald-400"
                    >
                      View Full Report
                      <ChevronRight className="h-4 w-4" />
                    </button>
                  </>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={handleToggleTimer}
                      className={`inline-flex items-center gap-2 rounded-xl px-6 py-2.5 text-sm font-extrabold transition shadow-lg ${
                        activeMatch.status === 'live'
                          ? 'bg-amber-500 text-slate-950 shadow-amber-500/20 hover:bg-amber-400'
                          : 'bg-emerald-500 text-slate-950 shadow-emerald-500/25 hover:bg-emerald-400'
                      }`}
                    >
                      {activeMatch.status === 'live' ? (
                        <>
                          <Pause className="h-4 w-4 fill-current" />
                          Pause Clock
                        </>
                      ) : activeMatch.status === 'halftime' ? (
                        <>
                          <Play className="h-4 w-4 fill-current" />
                          Start Half {Math.min(activeMatch.halves, activeMatch.currentHalf + 1)}
                        </>
                      ) : (
                        <>
                          <Play className="h-4 w-4 fill-current" />
                          {activeMatch.elapsedSeconds === 0 ? 'Kick Off' : 'Resume'}
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => handleAdjustClock(-60)}
                      className="rounded-xl border border-slate-700 bg-slate-800/80 px-3 py-2.5 text-xs font-bold text-slate-200 hover:bg-slate-700"
                    >
                      -1m
                    </button>
                    <button
                      type="button"
                      onClick={() => handleAdjustClock(60)}
                      className="rounded-xl border border-slate-700 bg-slate-800/80 px-3 py-2.5 text-xs font-bold text-slate-200 hover:bg-slate-700"
                    >
                      +1m
                    </button>
                    <button
                      type="button"
                      onClick={handleResetCurrentHalf}
                      title="Reset current half timer"
                      className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-800/80 px-3 py-2.5 text-xs font-bold text-slate-200 hover:bg-slate-700"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      Reset Half
                    </button>

                    {activeMatch.status === 'halftime' ? (
                      <button
                        type="button"
                        onClick={handleStartNextHalf}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-sky-500/40 bg-sky-500/15 px-3.5 py-2.5 text-xs font-bold text-sky-300 hover:bg-sky-500/25"
                      >
                        Next Half
                        <ChevronRight className="h-3.5 w-3.5" />
                      </button>
                    ) : activeMatch.currentHalf < activeMatch.halves ? (
                      <button
                        type="button"
                        onClick={handleTriggerHalfTime}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-sky-500/40 bg-sky-500/15 px-3.5 py-2.5 text-xs font-bold text-sky-300 hover:bg-sky-500/25"
                      >
                        Half Time
                      </button>
                    ) : null}

                    <button
                      type="button"
                      onClick={handleFinishMatch}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-rose-500/40 bg-rose-500/15 px-3.5 py-2.5 text-xs font-bold text-rose-300 hover:bg-rose-500/25"
                    >
                      <Flag className="h-3.5 w-3.5" />
                      End Match
                    </button>
                  </>
                )}
              </div>
            </section>

            {/* GOAL & EVENT CONTROLS (Hidden in Broadcast Mode for clean display) */}
            {!broadcastMode && activeMatch.status !== 'fulltime' && (
              <section className="grid grid-cols-1 gap-4 md:grid-cols-2">
                {[
                  { key: 'A', team: activeMatch.teamA, score: activeMatch.scoreA },
                  { key: 'B', team: activeMatch.teamB, score: activeMatch.scoreB },
                ].map(({ key, team, score }) => (
                  <div
                    key={key}
                    className="rounded-2xl border border-slate-800 bg-slate-900/80 p-5 space-y-4"
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2.5">
                        <span
                          className="h-3 w-3 rounded-full"
                          style={{ backgroundColor: team.color }}
                        />
                        <h3 className="text-sm font-bold text-white">{team.name} Controls</h3>
                      </div>
                      <span className="text-xs font-bold text-slate-400 tabular-nums">
                        Goals: {score}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleQuickGoal(key)}
                        className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl bg-emerald-500 px-4 py-3 text-sm font-extrabold text-slate-950 shadow-md shadow-emerald-500/20 transition hover:bg-emerald-400 active:scale-[0.98]"
                      >
                        <Plus className="h-4 w-4" />
                        Quick Goal
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setCardDraft(null);
                          setGoalDraft({ team: key, scorer: '', detail: 'Open Play' });
                        }}
                        className="rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-3.5 py-3 text-xs font-bold text-emerald-300 transition hover:bg-emerald-500/20"
                      >
                        + Scorer
                      </button>
                      <button
                        type="button"
                        onClick={() => handleUndoLastGoal(key)}
                        disabled={score <= 0}
                        title="Undo last goal"
                        className="rounded-xl border border-slate-700 bg-slate-800 px-3 py-3 text-slate-300 transition hover:bg-slate-700 disabled:opacity-40"
                      >
                        <Minus className="h-4 w-4" />
                      </button>
                    </div>

                    {/* Cards Row */}
                    <div className="flex items-center gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => {
                          setGoalDraft(null);
                          setCardDraft({ team: key, scorer: '', detail: 'Yellow Card' });
                        }}
                        className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs font-bold text-amber-300 transition hover:bg-amber-500/20"
                      >
                        <span className="h-3 w-2 rounded-[2px] bg-amber-400" />
                        Yellow Card
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setGoalDraft(null);
                          setCardDraft({ team: key, scorer: '', detail: 'Red Card' });
                        }}
                        className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs font-bold text-rose-300 transition hover:bg-rose-500/20"
                      >
                        <span className="h-3 w-2 rounded-[2px] bg-rose-500" />
                        Red Card
                      </button>
                    </div>

                    {/* Inline Goal Scorer Entry */}
                    {goalDraft && goalDraft.team === key && (
                      <div className="rounded-xl border border-emerald-500/30 bg-slate-950 p-3.5 space-y-3">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-bold text-emerald-300">Log Goal Details</span>
                          <button
                            type="button"
                            onClick={() => setGoalDraft(null)}
                            className="text-slate-400 hover:text-white"
                          >
                            <X className="h-4 w-4" />
                          </button>
                        </div>
                        {[...(team.starters || []), ...(team.subs || [])].length > 0 && (
                          <div className="flex flex-wrap gap-1.5">
                            {[...(team.starters || []), ...(team.subs || [])].map((pl) => {
                              const label = formatPlayerLabel(pl);
                              const activeChip = goalDraft.scorer === label;
                              return (
                                <button
                                  key={pl.id}
                                  type="button"
                                  onClick={() => setGoalDraft((prev) => ({ ...prev, scorer: label }))}
                                  className={`rounded-lg px-2 py-1 text-[11px] font-bold transition ${
                                    activeChip
                                      ? 'bg-emerald-500 text-slate-950'
                                      : 'border border-slate-700 bg-slate-900 text-slate-200 hover:border-emerald-500/50'
                                  }`}
                                >
                                  {label}
                                </button>
                              );
                            })}
                          </div>
                        )}
                        <input
                          type="text"
                          value={goalDraft.scorer}
                          onChange={(e) => setGoalDraft((prev) => ({ ...prev, scorer: e.target.value }))}
                          placeholder="Scorer name (e.g. #10 Arun)"
                          className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-base sm:text-xs text-white placeholder-slate-500 focus:border-emerald-500 focus:outline-none"
                        />
                        <div className="flex flex-wrap gap-1.5">
                          {GOAL_TYPES.map((gt) => (
                            <button
                              key={gt}
                              type="button"
                              onClick={() => setGoalDraft((prev) => ({ ...prev, detail: gt }))}
                              className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold transition ${
                                goalDraft.detail === gt
                                  ? 'bg-emerald-500 text-slate-950'
                                  : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                              }`}
                            >
                              {gt}
                            </button>
                          ))}
                        </div>
                        <button
                          type="button"
                          onClick={() => handleQuickGoal(key, goalDraft.scorer, goalDraft.detail)}
                          className="w-full rounded-lg bg-emerald-500 py-2 text-xs font-extrabold text-slate-950 hover:bg-emerald-400"
                        >
                          Confirm Goal ({Math.max(1, Math.ceil(activeMatch.elapsedSeconds / 60))}&apos;)
                        </button>
                      </div>
                    )}

                    {/* Inline Card Entry */}
                    {cardDraft && cardDraft.team === key && (
                      <div className="rounded-xl border border-amber-500/30 bg-slate-950 p-3.5 space-y-3">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-bold text-amber-300">Log {cardDraft.detail}</span>
                          <button
                            type="button"
                            onClick={() => setCardDraft(null)}
                            className="text-slate-400 hover:text-white"
                          >
                            <X className="h-4 w-4" />
                          </button>
                        </div>
                        {[...(team.starters || []), ...(team.subs || [])].length > 0 && (
                          <div className="flex flex-wrap gap-1.5">
                            {[...(team.starters || []), ...(team.subs || [])].map((pl) => {
                              const label = formatPlayerLabel(pl);
                              const activeChip = cardDraft.scorer === label;
                              return (
                                <button
                                  key={pl.id}
                                  type="button"
                                  onClick={() => setCardDraft((prev) => ({ ...prev, scorer: label }))}
                                  className={`rounded-lg px-2 py-1 text-[11px] font-bold transition ${
                                    activeChip
                                      ? 'bg-amber-500 text-slate-950'
                                      : 'border border-slate-700 bg-slate-900 text-slate-200 hover:border-amber-500/50'
                                  }`}
                                >
                                  {label}
                                </button>
                              );
                            })}
                          </div>
                        )}
                        <input
                          type="text"
                          value={cardDraft.scorer}
                          onChange={(e) => setCardDraft((prev) => ({ ...prev, scorer: e.target.value }))}
                          placeholder="Player name or jersey #"
                          className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-base sm:text-xs text-white placeholder-slate-500 focus:border-amber-500 focus:outline-none"
                        />
                        <button
                          type="button"
                          onClick={() => handleAddCard(key, cardDraft.scorer, cardDraft.detail)}
                          className="w-full rounded-lg bg-amber-500 py-2 text-xs font-extrabold text-slate-950 hover:bg-amber-400"
                        >
                          Log {cardDraft.detail}
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </section>
            )}

            {/* MATCH TIMELINE & FORMAT SPECS */}
            {!broadcastMode && (
              <section className="grid grid-cols-1 gap-4 lg:grid-cols-3">
                {/* Timeline */}
                <div className="lg:col-span-2 rounded-2xl border border-slate-800 bg-slate-900/80 p-5">
                  <div className="mb-4 flex items-center justify-between">
                    <h3 className="text-sm font-bold uppercase tracking-wider text-slate-400">
                      Live Goal &amp; Event Timeline
                    </h3>
                    <span className="text-xs text-slate-500">{activeMatch.events.length} events</span>
                  </div>

                  {activeMatch.events.length === 0 ? (
                    <p className="py-6 text-center text-sm text-slate-500">
                      No goals or cards logged yet. Use the scoring controls above to record match events.
                    </p>
                  ) : (
                    <div className="space-y-2.5 max-h-80 overflow-y-auto pr-1">
                      {activeMatch.events.map((ev) => {
                        const teamObj = ev.team === 'A' ? activeMatch.teamA : activeMatch.teamB;
                        return (
                          <div
                            key={ev.id}
                            className="flex items-center justify-between gap-3 rounded-xl border border-slate-800/80 bg-slate-950/70 px-3.5 py-2.5"
                          >
                            <div className="flex items-center gap-3">
                              <span className="min-w-[2.5rem] rounded-lg bg-slate-800 px-2 py-1 text-center text-xs font-black text-emerald-400 tabular-nums">
                                {ev.minute}&apos;
                              </span>
                              <div>
                                <div className="flex items-center gap-2">
                                  {ev.type === 'goal' ? (
                                    <span className="text-xs font-extrabold uppercase text-emerald-400">GOAL</span>
                                  ) : (
                                    <span
                                      className={`inline-block h-3 w-2 rounded-[2px] ${
                                        ev.detail === 'Red Card' ? 'bg-rose-500' : 'bg-amber-400'
                                      }`}
                                    />
                                  )}
                                  <span className="text-sm font-bold text-white">{ev.scorer}</span>
                                  <span className="text-xs text-slate-400">({teamObj.name})</span>
                                </div>
                                <p className="text-[11px] text-slate-500">
                                  {ev.detail} • Half {ev.half}
                                </p>
                              </div>
                            </div>
                            <button
                              type="button"
                              onClick={() => handleDeleteEvent(ev.id)}
                              aria-label="Remove event"
                              className="rounded-lg p-1.5 text-slate-500 transition hover:bg-rose-500/10 hover:text-rose-400"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* Match Configuration Summary */}
                <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-5 space-y-4">
                  <h3 className="text-sm font-bold uppercase tracking-wider text-slate-400">
                    Match Rules &amp; Limits
                  </h3>
                  <dl className="space-y-3 text-sm">
                    <div className="flex items-center justify-between border-b border-slate-800/70 pb-2">
                      <dt className="text-slate-400">Format</dt>
                      <dd className="font-bold text-white">
                        {(MATCH_FORMATS[activeMatch.format] || MATCH_FORMATS['5v5']).label}
                      </dd>
                    </div>
                    <div className="flex items-center justify-between border-b border-slate-800/70 pb-2">
                      <dt className="text-slate-400">Players on Pitch</dt>
                      <dd className="font-bold text-white">{activeMatch.playersOnPitch} per side</dd>
                    </div>
                    <div className="flex items-center justify-between border-b border-slate-800/70 pb-2">
                      <dt className="text-slate-400">Max Substitutes</dt>
                      <dd className="font-bold text-white">{activeMatch.maxSubs} per side</dd>
                    </div>
                    <div className="flex items-center justify-between border-b border-slate-800/70 pb-2">
                      <dt className="text-slate-400">Total Duration</dt>
                      <dd className="font-bold text-white tabular-nums">{activeMatch.totalDuration} min</dd>
                    </div>
                    <div className="flex items-center justify-between border-b border-slate-800/70 pb-2">
                      <dt className="text-slate-400">Halves</dt>
                      <dd className="font-bold text-white tabular-nums">
                        {activeMatch.halves} × {Math.round(activeMatch.totalDuration / Math.max(1, activeMatch.halves))}m
                      </dd>
                    </div>
                    <div className="flex items-center justify-between">
                      <dt className="text-slate-400">Half-Time Break</dt>
                      <dd className="font-bold text-white tabular-nums">{activeMatch.halfTimeDuration} min</dd>
                    </div>
                  </dl>
                </div>
              </section>
            )}
          </div>
        )}

        {/* ================================================================ */}
        {/* VIEW 4: COMPLETED MATCH SUMMARY                                  */}
        {/* ================================================================ */}
        {activeView === 'summary' && activeMatch && (
          <div className="mx-auto max-w-4xl space-y-6">
            <div className="flex items-center justify-between">
              <button
                type="button"
                onClick={() => setActiveView('dashboard')}
                className="inline-flex items-center gap-1 text-xs font-semibold text-slate-400 hover:text-white"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
                Back to Dashboard
              </button>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    openSetupWithFormat(activeMatch.format, {
                      teamA: activeMatch.teamA,
                      teamB: activeMatch.teamB,
                      tournament: activeMatch.tournament,
                    })
                  }
                  className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500 px-4 py-2 text-xs font-extrabold text-slate-950 hover:bg-emerald-400"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  Rematch
                </button>
                <button
                  type="button"
                  onClick={() => requestDeleteMatch(activeMatch.id)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-2 text-xs font-bold text-rose-300 hover:bg-rose-500/20"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Delete
                </button>
              </div>
            </div>

            <div className="rounded-3xl border border-slate-800 bg-slate-900/90 p-6 sm:p-8 text-center">
              <div className="flex items-center justify-center gap-2">
                <StatusBadge status={activeMatch.status} />
                <span className="text-xs font-semibold text-slate-400">
                  {(MATCH_FORMATS[activeMatch.format] || MATCH_FORMATS['5v5']).label} • {activeMatch.date}
                </span>
              </div>
              {activeMatch.tournament && (
                <p className="mt-2 text-sm font-bold text-emerald-400">{activeMatch.tournament}</p>
              )}

              <div className="mt-6 grid grid-cols-3 items-center gap-4">
                <div className="flex flex-col items-center">
                  <TeamCrest team={activeMatch.teamA} size="lg" />
                  <h2 className="mt-3 text-lg sm:text-xl font-black text-white">{activeMatch.teamA.name}</h2>
                </div>
                <div className="text-4xl sm:text-6xl font-black text-white tabular-nums">
                  {activeMatch.scoreA} <span className="text-slate-600">-</span> {activeMatch.scoreB}
                </div>
                <div className="flex flex-col items-center">
                  <TeamCrest team={activeMatch.teamB} size="lg" />
                  <h2 className="mt-3 text-lg sm:text-xl font-black text-white">{activeMatch.teamB.name}</h2>
                </div>
              </div>
            </div>

            <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-5">
              <h3 className="mb-4 text-sm font-bold uppercase tracking-wider text-slate-400">
                Match Timeline ({activeMatch.events.length})
              </h3>
              {activeMatch.events.length === 0 ? (
                <p className="py-4 text-center text-sm text-slate-500">No events recorded during this match.</p>
              ) : (
                <div className="space-y-2">
                  {[...activeMatch.events].reverse().map((ev) => {
                    const teamObj = ev.team === 'A' ? activeMatch.teamA : activeMatch.teamB;
                    return (
                      <div
                        key={ev.id}
                        className="flex items-center justify-between rounded-xl border border-slate-800 bg-slate-950/60 px-4 py-2.5 text-sm"
                      >
                        <div className="flex items-center gap-3">
                          <span className="font-black text-emerald-400 tabular-nums">{ev.minute}&apos;</span>
                          <span className="font-bold text-white">{ev.scorer}</span>
                          <span className="text-xs text-slate-400">({teamObj.name})</span>
                        </div>
                        <span className="text-xs font-semibold text-slate-400">{ev.detail}</span>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}

        {/* ================================================================ */}
        {/* VIEW 5: SETTINGS                                                 */}
        {/* ================================================================ */}
        {activeView === 'settings' && (
          <div className="mx-auto max-w-3xl space-y-6">
            <div>
              <button
                type="button"
                onClick={() => setActiveView('dashboard')}
                className="mb-1 inline-flex items-center gap-1 text-xs font-semibold text-slate-400 hover:text-white"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
                Back to Dashboard
              </button>
              <h1 className="text-2xl font-black text-white">Application Settings</h1>
            </div>

            {/* Preferences */}
            <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-5 space-y-5">
              <h2 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                Match Preferences
              </h2>

              <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="text-sm font-bold text-white">Default Match Format</p>
                  <p className="text-xs text-slate-400">Pre-selected format when creating a new match.</p>
                </div>
                <select
                  value={settings.defaultFormat}
                  onChange={(e) => setSettings((s) => ({ ...s, defaultFormat: e.target.value }))}
                  className="rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2 text-sm font-bold text-white focus:border-emerald-500 focus:outline-none"
                >
                  {Object.values(MATCH_FORMATS).map((fmt) => (
                    <option key={fmt.id} value={fmt.id}>
                      {fmt.label} — {fmt.subtitle}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex items-center justify-between border-t border-slate-800 pt-4">
                <div>
                  <p className="text-sm font-bold text-white">Whistle &amp; Goal Audio Alerts</p>
                  <p className="text-xs text-slate-400">Play synthesized whistle and goal chimes during live matches.</p>
                </div>
                <button
                  type="button"
                  onClick={() => setSettings((s) => ({ ...s, soundEnabled: !s.soundEnabled }))}
                  className={`relative h-7 w-12 rounded-full transition ${
                    settings.soundEnabled ? 'bg-emerald-500' : 'bg-slate-700'
                  }`}
                >
                  <span
                    className={`absolute top-1 left-1 h-5 w-5 rounded-full bg-white transition-transform ${
                      settings.soundEnabled ? 'translate-x-5' : 'translate-x-0'
                    }`}
                  />
                </button>
              </div>

              <div className="flex items-center justify-between border-t border-slate-800 pt-4">
                <div>
                  <p className="text-sm font-bold text-white">Auto-Pause at End of Half</p>
                  <p className="text-xs text-slate-400">
                    Pause clock automatically when regulation half time is reached (off = count stoppage time).
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setSettings((s) => ({ ...s, autoPauseAtHalfEnd: !s.autoPauseAtHalfEnd }))}
                  className={`relative h-7 w-12 rounded-full transition ${
                    settings.autoPauseAtHalfEnd ? 'bg-emerald-500' : 'bg-slate-700'
                  }`}
                >
                  <span
                    className={`absolute top-1 left-1 h-5 w-5 rounded-full bg-white transition-transform ${
                      settings.autoPauseAtHalfEnd ? 'translate-x-5' : 'translate-x-0'
                    }`}
                  />
                </button>
              </div>
            </div>

            {/* Data Management */}
            <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-5 space-y-4">
              <h2 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                LocalStorage Data &amp; Backups
              </h2>
              <p className="text-xs text-slate-400">
                All matches and settings are stored locally in your browser with zero backend or paid services required.
              </p>
              <div className="flex flex-wrap gap-3 pt-1">
                <button
                  type="button"
                  onClick={handleExportJSON}
                  className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-800 px-4 py-2.5 text-xs font-bold text-slate-200 hover:bg-slate-700"
                >
                  <Download className="h-4 w-4 text-emerald-400" />
                  Export JSON Backup
                </button>
                <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-slate-700 bg-slate-800 px-4 py-2.5 text-xs font-bold text-slate-200 hover:bg-slate-700">
                  <FileUp className="h-4 w-4 text-sky-400" />
                  Import JSON Backup
                  <input
                    type="file"
                    accept="application/json"
                    className="hidden"
                    onChange={(e) => handleImportJSON(e.target.files?.[0])}
                  />
                </label>
                <button
                  type="button"
                  onClick={handleLoadSamples}
                  className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-800 px-4 py-2.5 text-xs font-bold text-slate-200 hover:bg-slate-700"
                >
                  <Sparkles className="h-4 w-4 text-amber-400" />
                  Load Sample Matches
                </button>
                <button
                  type="button"
                  onClick={requestClearAll}
                  className="inline-flex items-center gap-2 rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-2.5 text-xs font-bold text-rose-300 hover:bg-rose-500/20"
                >
                  <Trash2 className="h-4 w-4" />
                  Clear All Data
                </button>
              </div>
            </div>
          </div>
        )}
      </main>

      {/* Global In-Page Confirmation Modal */}
      <ConfirmModal
        open={confirmState.open}
        title={confirmState.title}
        message={confirmState.message}
        confirmLabel={confirmState.confirmLabel}
        danger={confirmState.danger}
        onConfirm={confirmState.onConfirm}
        onCancel={() => setConfirmState({ open: false })}
      />
    </div>
  );
}
