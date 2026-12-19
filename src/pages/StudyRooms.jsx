import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Bot,
  Copy,
  Lock,
  MessageSquare,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Send,
  Shield,
  Users,
} from 'lucide-react';

const STORAGE_KEY = 'studysprint_study_rooms_v1';
const CHANNEL_NAME = 'studysprint_study_rooms_channel_v1';
const SPRINT_SECONDS = 25 * 60;
const BREAK_SECONDS = 5 * 60;

const QUICK_SIGNALS = [
  'Locked in',
  'Stuck on a concept',
  'Need a hint',
  'Final 5-min push',
];

const DEFAULT_ROOMS = [
  {
    id: 'room-maths',
    name: 'Maths Deep Sprint',
    subject: 'Mathematics',
    code: 'MTH25X',
    members: [
      { name: 'Aarav', subject: 'Calculus', shield: true },
      { name: 'Diya', subject: 'Algebra', shield: true },
    ],
    messages: [
      {
        id: 'm1',
        author: 'StudySprint Room Bot',
        role: 'bot',
        text: 'Welcome! Free-form chat stays muted during SPRINT and unlocks automatically during the 5-min BREAK. Tag @Coach anytime for a hint.',
        ts: Date.now() - 120000,
      },
    ],
  },
  {
    id: 'room-physics',
    name: 'Physics & JEE Prep',
    subject: 'Physics',
    code: 'PHY90K',
    members: [
      { name: 'Rohan', subject: 'Mechanics', shield: true },
      { name: 'Meera', subject: 'Optics', shield: false },
    ],
    messages: [
      {
        id: 'p1',
        author: 'StudySprint Room Bot',
        role: 'bot',
        text: 'Focus Shield recommended. Use 1-tap pings during sprint blocks.',
        ts: Date.now() - 90000,
      },
    ],
  },
  {
    id: 'room-coding',
    name: 'Coding & CS Squad',
    subject: 'Computer Science',
    code: 'COD42Z',
    members: [{ name: 'Kabir', subject: 'DSA', shield: true }],
    messages: [
      {
        id: 'c1',
        author: 'StudySprint Room Bot',
        role: 'bot',
        text: 'Zero memes, zero feeds. Ship your problem set during the sprint!',
        ts: Date.now() - 60000,
      },
    ],
  },
];

function generateCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let out = '';
  for (let i = 0; i < 6; i += 1) {
    out += chars[Math.floor(Math.random() * chars.length)];
  }
  return out;
}

function loadRooms() {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_ROOMS;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : DEFAULT_ROOMS;
  } catch {
    return DEFAULT_ROOMS;
  }
}

export function StudyRooms({ studentName = 'Student', subjects = [] }) {
  const [rooms, setRooms] = useState(loadRooms);
  const [activeRoomId, setActiveRoomId] = useState(() => loadRooms()[0]?.id || 'room-maths');
  const [phase, setPhase] = useState('SPRINT'); // 'SPRINT' | 'BREAK'
  const [running, setRunning] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(SPRINT_SECONDS);
  const [draft, setDraft] = useState('');
  const [newRoomName, setNewRoomName] = useState('');
  const [joinCode, setJoinCode] = useState('');
  const [statusNote, setStatusNote] = useState('');
  const [coachBusy, setCoachBusy] = useState(false);
  const [modelId, setModelId] = useState('auto');
  const channelRef = useRef(null);

  const activeRoom = useMemo(
    () => rooms.find((r) => r.id === activeRoomId) || rooms[0],
    [rooms, activeRoomId]
  );

  // Persist rooms to localStorage
  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(rooms));
    } catch {
      // ignore storage errors
    }
  }, [rooms]);

  // Multi-tab real-time sync via BroadcastChannel
  useEffect(() => {
    if (typeof window === 'undefined' || !('BroadcastChannel' in window)) return undefined;
    const ch = new window.BroadcastChannel(CHANNEL_NAME);
    channelRef.current = ch;
    ch.onmessage = (event) => {
      const msg = event.data;
      if (msg?.type === 'ROOMS_UPDATE' && Array.isArray(msg.rooms)) {
        setRooms(msg.rooms);
      } else if (msg?.type === 'PHASE_UPDATE') {
        setPhase(msg.phase);
        setSecondsLeft(msg.secondsLeft);
        setRunning(msg.running);
      }
    };
    return () => {
      ch.close();
      channelRef.current = null;
    };
  }, []);

  const broadcastRooms = (nextRooms) => {
    setRooms(nextRooms);
    channelRef.current?.postMessage({ type: 'ROOMS_UPDATE', rooms: nextRooms });
  };

  // Shared Pomodoro timer
  useEffect(() => {
    if (!running) return undefined;
    const id = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          const nextPhase = phase === 'SPRINT' ? 'BREAK' : 'SPRINT';
          const nextSecs = nextPhase === 'SPRINT' ? SPRINT_SECONDS : BREAK_SECONDS;
          setPhase(nextPhase);
          channelRef.current?.postMessage({
            type: 'PHASE_UPDATE',
            phase: nextPhase,
            secondsLeft: nextSecs,
            running: true,
          });
          setStatusNote(
            nextPhase === 'BREAK'
              ? 'Break unlocked! Group chat is now open for 5 minutes.'
              : 'Sprint started! Free-form chat is muted to protect focus.'
          );
          return nextSecs;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [running, phase]);

  const appendMessage = (roomId, message) => {
    const nextRooms = rooms.map((r) =>
      r.id === roomId ? { ...r, messages: [...r.messages.slice(-49), message] } : r
    );
    broadcastRooms(nextRooms);
  };

  const handleToggleTimer = () => {
    const next = !running;
    setRunning(next);
    channelRef.current?.postMessage({
      type: 'PHASE_UPDATE',
      phase,
      secondsLeft,
      running: next,
    });
  };

  const handleSwitchPhase = (nextPhase) => {
    const nextSecs = nextPhase === 'SPRINT' ? SPRINT_SECONDS : BREAK_SECONDS;
    setPhase(nextPhase);
    setSecondsLeft(nextSecs);
    setRunning(false);
    channelRef.current?.postMessage({
      type: 'PHASE_UPDATE',
      phase: nextPhase,
      secondsLeft: nextSecs,
      running: false,
    });
  };

  const handleSendSignal = (signalText) => {
    if (!activeRoom) return;
    appendMessage(activeRoom.id, {
      id: `sig_${Date.now()}`,
      author: studentName || 'Student',
      role: 'signal',
      text: signalText,
      ts: Date.now(),
    });
  };

  const handleSendMessage = async (e) => {
    e.preventDefault();
    const text = draft.trim();
    if (!text || !activeRoom) return;

    const isCoachCall = /^@coach\b/i.test(text);
    if (phase === 'SPRINT' && !isCoachCall) {
      setStatusNote('Chat is locked during SPRINT. Use 1-tap signals or tag @Coach for a quick hint.');
      return;
    }

    appendMessage(activeRoom.id, {
      id: `msg_${Date.now()}`,
      author: studentName || 'Student',
      role: 'user',
      text,
      ts: Date.now(),
    });
    setDraft('');

    if (isCoachCall) {
      setCoachBusy(true);
      const question = text.replace(/^@coach\b\s*/i, '').trim() || 'Give me one quick focus tip.';
      try {
        const res = await fetch('/api/ai-coach', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            botId: 'tutor',
            action: 'chat',
            modelId,
            profile: { studentName },
            metrics: { weakestSubject: activeRoom.subject },
            question,
          }),
        });
        const data = await res.json();
        const reply =
          data?.reply ||
          data?.error ||
          `Stay locked on ${activeRoom.subject} for this block—write down the one step you're stuck on and tackle it first.`;
        appendMessage(activeRoom.id, {
          id: `bot_${Date.now()}`,
          author: 'StudySprint @Coach',
          role: 'bot',
          text: reply,
          ts: Date.now(),
        });
      } catch {
        appendMessage(activeRoom.id, {
          id: `bot_${Date.now()}`,
          author: 'StudySprint @Coach',
          role: 'bot',
          text: 'Offline fallback: break the question into 1 definition + 1 worked example, then return to your sprint.',
          ts: Date.now(),
        });
      } finally {
        setCoachBusy(false);
      }
    }
  };

  const handleCreateRoom = (e) => {
    e.preventDefault();
    const name = newRoomName.trim();
    if (!name) return;
    const room = {
      id: `room_${Date.now()}`,
      name,
      subject: subjects[0] || 'General',
      code: generateCode(),
      members: [{ name: studentName || 'Student', subject: subjects[0] || 'General', shield: true }],
      messages: [
        {
          id: `init_${Date.now()}`,
          author: 'StudySprint Room Bot',
          role: 'bot',
          text: `Room created! Share code ${generateCode()} (shown above) with your squad.`,
          ts: Date.now(),
        },
      ],
    };
    room.messages[0].text = `Private room created! Share invite code ${room.code} with your squad.`;
    const nextRooms = [room, ...rooms];
    broadcastRooms(nextRooms);
    setActiveRoomId(room.id);
    setNewRoomName('');
    setStatusNote(`Created "${room.name}" — invite code: ${room.code}`);
  };

  const handleJoinByCode = (e) => {
    e.preventDefault();
    const clean = joinCode.trim().toUpperCase();
    if (!clean) return;
    const found = rooms.find((r) => r.code.toUpperCase() === clean);
    if (!found) {
      setStatusNote(`No local room found with code ${clean}. Cross-device sync comes in Phase 2 (Supabase Realtime).`);
      return;
    }
    setActiveRoomId(found.id);
    setJoinCode('');
    setStatusNote(`Joined "${found.name}".`);
  };

  const mins = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
  const secs = String(secondsLeft % 60).padStart(2, '0');
  const chatLocked = phase === 'SPRINT';

  return (
    <div className="stack" style={{ gap: 16 }}>
      <div className="card">
        <div className="card-header" style={{ marginBottom: 8 }}>
          <div>
            <h1 className="card-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <Users size={19} color="var(--accent)" />
              Study Rooms (Distraction-Free Squads)
            </h1>
            <p className="card-subtitle">
              Sprint-gated group chat: muted during deep work, open during 5-min breaks. Tag @Coach anytime.
            </p>
          </div>
          <span className="badge" style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
            <Shield size={13} color={chatLocked ? 'var(--accent)' : 'var(--green)'} />
            {chatLocked ? 'SPRINT · Chat Muted' : 'BREAK · Chat Open'}
          </span>
        </div>

        {statusNote && (
          <div
            style={{
              fontSize: 12.5,
              padding: '8px 12px',
              borderRadius: 8,
              background: 'var(--bg-subtle)',
              color: 'var(--text-secondary)',
              marginTop: 4,
            }}
          >
            {statusNote}
          </div>
        )}
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 16 }}>
        {/* Left: Room Selector & Create/Join */}
        <div className="card stack" style={{ gap: 12 }}>
          <h2 className="card-title">Rooms</h2>
          <div className="stack" style={{ gap: 8 }}>
            {rooms.map((room) => (
              <button
                key={room.id}
                type="button"
                className={`btn ${room.id === activeRoom?.id ? 'btn-primary' : 'btn-secondary'}`}
                style={{ justifyContent: 'space-between', width: '100%', textAlign: 'left' }}
                onClick={() => setActiveRoomId(room.id)}
              >
                <span>{room.name}</span>
                <span style={{ fontSize: 11, opacity: 0.85 }}>{room.code}</span>
              </button>
            ))}
          </div>

          <form onSubmit={handleCreateRoom} className="stack" style={{ gap: 8, marginTop: 8 }}>
            <label className="field-label" htmlFor="new-room-name">
              Create Private Squad
            </label>
            <div style={{ display: 'flex', gap: 6 }}>
              <input
                id="new-room-name"
                type="text"
                className="input"
                placeholder="e.g., Late Night Boards"
                value={newRoomName}
                onChange={(e) => setNewRoomName(e.target.value)}
              />
              <button type="submit" className="btn btn-primary" aria-label="Create room">
                <Plus size={15} />
              </button>
            </div>
          </form>

          <form onSubmit={handleJoinByCode} className="stack" style={{ gap: 8 }}>
            <label className="field-label" htmlFor="join-room-code">
              Join by Invite Code
            </label>
            <div style={{ display: 'flex', gap: 6 }}>
              <input
                id="join-room-code"
                type="text"
                className="input"
                placeholder="e.g., MTH25X"
                value={joinCode}
                onChange={(e) => setJoinCode(e.target.value)}
                maxLength={6}
              />
              <button type="submit" className="btn btn-secondary">
                Join
              </button>
            </div>
          </form>
        </div>

        {/* Right: Active Room Timer + Presence + Gated Chat */}
        {activeRoom && (
          <div className="card stack" style={{ gap: 14, gridColumn: 'span 2' }}>
            <div className="card-header" style={{ marginBottom: 0 }}>
              <div>
                <h2 className="card-title">{activeRoom.name}</h2>
                <p className="card-subtitle">
                  Subject: {activeRoom.subject} · Invite Code: <strong>{activeRoom.code}</strong>
                  <button
                    type="button"
                    className="icon-btn"
                    style={{ marginLeft: 6, verticalAlign: 'middle' }}
                    aria-label="Copy invite code"
                    onClick={() => {
                      navigator.clipboard?.writeText(activeRoom.code).catch(() => {});
                      setStatusNote(`Copied invite code ${activeRoom.code}`);
                    }}
                  >
                    <Copy size={13} />
                  </button>
                </p>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                <span style={{ fontSize: 22, fontWeight: 700, fontVariantNumeric: 'tabular-nums' }}>
                  {mins}:{secs}
                </span>
                <button type="button" className="btn btn-primary btn-sm" onClick={handleToggleTimer}>
                  {running ? <Pause size={14} /> : <Play size={14} />}
                  {running ? 'Pause' : 'Start'}
                </button>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => handleSwitchPhase(phase === 'SPRINT' ? 'BREAK' : 'SPRINT')}
                >
                  <RotateCcw size={14} />
                  {phase === 'SPRINT' ? 'Break' : 'Sprint'}
                </button>
              </div>
            </div>

            {/* Focus Presence Strip */}
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              {[
                { name: `${studentName || 'You'} (You)`, subject: activeRoom.subject, shield: true },
                ...activeRoom.members,
              ].map((m) => (
                <span
                  key={m.name}
                  className="badge"
                  style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}
                >
                  <Shield size={11} color={m.shield ? 'var(--green)' : 'var(--text-muted)'} />
                  {m.name} · {m.subject}
                </span>
              ))}
            </div>

            {/* Messages */}
            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                gap: 8,
                maxHeight: 280,
                overflowY: 'auto',
                padding: 12,
                borderRadius: 10,
                background: 'var(--bg-subtle)',
              }}
            >
              {activeRoom.messages.map((m) => (
                <div
                  key={m.id}
                  style={{
                    fontSize: 13,
                    padding: '8px 10px',
                    borderRadius: 8,
                    background:
                      m.role === 'bot'
                        ? 'rgba(79, 70, 229, 0.12)'
                        : m.role === 'signal'
                          ? 'rgba(16, 185, 129, 0.12)'
                          : 'var(--bg-surface)',
                    border: '1px solid var(--border)',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 2 }}>
                    {m.role === 'bot' && <Bot size={13} color="var(--accent)" />}
                    <strong style={{ fontSize: 12 }}>{m.author}</strong>
                    {m.role === 'signal' && (
                      <span className="badge" style={{ fontSize: 10 }}>
                        Ping
                      </span>
                    )}
                  </div>
                  <div style={{ color: 'var(--text-secondary)', lineHeight: 1.45 }}>{m.text}</div>
                </div>
              ))}
            </div>

            {/* 1-Tap Focus Signals */}
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
              {QUICK_SIGNALS.map((sig) => (
                <button
                  key={sig}
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => handleSendSignal(sig)}
                >
                  {sig}
                </button>
              ))}
            </div>

            {/* Gated Composer */}
            <form onSubmit={handleSendMessage} style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <select
                className="select"
                aria-label="AI Coach Model"
                value={modelId}
                onChange={(e) => setModelId(e.target.value)}
                style={{ width: 'auto', minWidth: 165 }}
              >
                <option value="auto">Fast (Gemini Flash)</option>
                <option value="arena-reasoning">Deep Reasoning (Arena)</option>
                <option value="arena-general">Pro Tutor (Arena)</option>
              </select>
              <input
                type="text"
                className="input"
                style={{ flex: 1, minWidth: 200 }}
                placeholder={
                  chatLocked
                    ? 'Chat muted during SPRINT — type @Coach <question> for a hint'
                    : 'Break chat open — message your squad or tag @Coach'
                }
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
              />
              <button
                type="submit"
                className="btn btn-primary"
                disabled={coachBusy}
                aria-label="Send message"
              >
                {chatLocked ? <Lock size={14} /> : <MessageSquare size={14} />}
                <Send size={14} />
              </button>
            </form>
          </div>
        )}
      </div>
    </div>
  );
}
