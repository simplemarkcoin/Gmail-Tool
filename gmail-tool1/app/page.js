"use client";
import { useSession, signIn, signOut } from "next-auth/react";
import { useState, useEffect, useRef, useCallback } from "react";

// ─── Theme ────────────────────────────────────────────────────────────────────
const THEMES = {
  light: {
    bg: "#f5f5f7",
    card: "#ffffff",
    sidebar: "#ffffff",
    text: "#1d1d1f",
    sub: "#6e6e73",
    border: "#e5e5ea",
    accent: "#007aff",
    accentText: "#ffffff",
    topbar: "#ffffff",
    hover: "#f2f2f7",
    selected: "#e8f0fe",
    selectedBorder: "#007aff",
    inputBg: "#f2f2f7",
    unread: "#007aff",
    shadow: "0 1px 3px rgba(0,0,0,0.08)",
    danger: "#ff3b30",
    success: "#34c759",
    warning: "#ff9500",
    skeleton: "#ebebeb",
    overlay: "rgba(0,0,0,0.45)",
    composeBar: "#f2f2f7",
    navActive: "#007aff",
    navInactive: "#8e8e93",
    bottomNav: "#ffffff",
    bottomNavBorder: "#e5e5ea",
  },
  dark: {
    bg: "#111111",
    card: "#1c1c1e",
    sidebar: "#161618",
    text: "#f5f5f7",
    sub: "#8e8e93",
    border: "#2c2c2e",
    accent: "#0a84ff",
    accentText: "#ffffff",
    topbar: "#1c1c1e",
    hover: "#2c2c2e",
    selected: "#1d3557",
    selectedBorder: "#0a84ff",
    inputBg: "#2c2c2e",
    unread: "#0a84ff",
    shadow: "0 1px 3px rgba(0,0,0,0.3)",
    danger: "#ff453a",
    success: "#30d158",
    warning: "#ff9f0a",
    skeleton: "#2c2c2e",
    overlay: "rgba(0,0,0,0.6)",
    composeBar: "#2c2c2e",
    navActive: "#0a84ff",
    navInactive: "#636366",
    bottomNav: "#1c1c1e",
    bottomNavBorder: "#2c2c2e",
  },
};

function useTheme() {
  const [mode, setMode] = useState("light");
  return {
    t: THEMES[mode],
    mode,
    toggle: () => setMode((m) => (m === "light" ? "dark" : "light")),
  };
}

// ─── Helpers ──────────────────────────────────────────────────────────────────
function Avatar({ name, email, size = 40 }) {
  const src = `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(name || email || "?")}`;
  const letter = (name || email || "?")[0].toUpperCase();
  const colors = ["#007aff","#34c759","#ff9500","#ff2d55","#af52de","#5ac8fa","#ff6b35","#30b0c7","#5856d6"];
  const color = colors[letter.charCodeAt(0) % colors.length];
  return (
    <div style={{
      width: size, height: size, borderRadius: "50%",
      background: color, color: "#fff",
      display: "flex", alignItems: "center", justifyContent: "center",
      fontWeight: 700, fontSize: size * 0.38, flexShrink: 0,
      userSelect: "none",
    }}>{letter}</div>
  );
}

function formatDate(dateStr) {
  const d = new Date(dateStr);
  if (isNaN(d)) return dateStr || "";
  const now = new Date();
  const diffMs = now - d;
  const diffDays = Math.floor(diffMs / 86400000);
  if (diffDays === 0) return d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  if (diffDays < 7) return d.toLocaleDateString([], { weekday: "short" });
  if (d.getFullYear() === now.getFullYear()) return d.toLocaleDateString([], { month: "short", day: "numeric" });
  return d.toLocaleDateString([], { month: "short", day: "numeric", year: "2-digit" });
}

function formatFullDate(dateStr) {
  const d = new Date(dateStr);
  if (isNaN(d)) return dateStr || "";
  return d.toLocaleDateString([], { weekday: "long", month: "long", day: "numeric", year: "numeric", hour: "2-digit", minute: "2-digit" });
}

function extractName(from = "") {
  const match = from.match(/^"?([^"<]+)"?\s*</);
  if (match) return match[1].trim();
  return from.replace(/<[^>]+>/, "").trim() || from;
}

function extractEmail(from = "") {
  const match = from.match(/<([^>]+)>/);
  return match ? match[1] : from;
}

const FOLDERS = [
  { id: "inbox", label: "Inbox", icon: "✉️", emoji: "📥" },
  { id: "starred", label: "Starred", icon: "⭐", emoji: "⭐" },
  { id: "sent", label: "Sent", icon: "📤", emoji: "📤" },
  { id: "trash", label: "Trash", icon: "🗑️", emoji: "🗑️" },
];

// ─── Toast ────────────────────────────────────────────────────────────────────
function Toast({ message, type, t }) {
  const colors = { success: t.success, error: t.danger, info: t.accent, warning: t.warning };
  return (
    <div className="toast" style={{
      background: colors[type] || t.accent,
      color: "#fff",
    }}>{message}</div>
  );
}

// ─── Skeleton loader ──────────────────────────────────────────────────────────
function SkeletonRow({ t }) {
  return (
    <div style={{ display: "flex", gap: 12, padding: "14px 16px", borderBottom: `1px solid ${t.border}` }}>
      <div className="skeleton" style={{ width: 40, height: 40, borderRadius: "50%", background: t.skeleton, flexShrink: 0 }} />
      <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: 8, justifyContent: "center" }}>
        <div className="skeleton" style={{ height: 13, width: "50%", background: t.skeleton, borderRadius: 4 }} />
        <div className="skeleton" style={{ height: 12, width: "75%", background: t.skeleton, borderRadius: 4 }} />
        <div className="skeleton" style={{ height: 11, width: "90%", background: t.skeleton, borderRadius: 4 }} />
      </div>
    </div>
  );
}

// ─── Sign-in screen ───────────────────────────────────────────────────────────
function SignInScreen({ t }) {
  const [loading, setLoading] = useState(false);

  async function handleSignIn() {
    setLoading(true);
    await signIn("google", { callbackUrl: "/" });
  }

  return (
    <div style={{
      minHeight: "100dvh",
      background: "linear-gradient(135deg, #667eea 0%, #764ba2 100%)",
      display: "flex", flexDirection: "column",
      alignItems: "center", justifyContent: "center",
      padding: 24, fontFamily: "-apple-system, BlinkMacSystemFont, system-ui",
    }}>
      {/* Card */}
      <div className="slide-up" style={{
        background: "rgba(255,255,255,0.95)",
        backdropFilter: "blur(20px)",
        borderRadius: 24, padding: "40px 36px",
        maxWidth: 400, width: "100%",
        boxShadow: "0 24px 80px rgba(0,0,0,0.2)",
        textAlign: "center",
      }}>
        {/* Icon */}
        <div style={{
          width: 72, height: 72, borderRadius: 20,
          background: "linear-gradient(135deg, #667eea, #764ba2)",
          display: "flex", alignItems: "center", justifyContent: "center",
          margin: "0 auto 24px", fontSize: 32,
          boxShadow: "0 8px 24px rgba(102,126,234,0.4)",
        }}>✉️</div>

        <h1 style={{ fontSize: 26, fontWeight: 700, color: "#1d1d1f", marginBottom: 10, letterSpacing: -0.5 }}>
          Gmail Tool
        </h1>
        <p style={{ fontSize: 15, color: "#6e6e73", lineHeight: 1.5, marginBottom: 32 }}>
          Connect your Gmail account to read, search, and send emails — all in one place.
        </p>

        {/* Features */}
        <div style={{ display: "flex", flexDirection: "column", gap: 12, marginBottom: 32 }}>
          {[
            { icon: "📬", text: "Read and manage your inbox" },
            { icon: "🔍", text: "Search all your emails instantly" },
            { icon: "✍️", text: "Compose and reply to messages" },
          ].map(({ icon, text }) => (
            <div key={text} style={{
              display: "flex", alignItems: "center", gap: 12,
              background: "#f5f5f7", borderRadius: 12, padding: "10px 14px",
              textAlign: "left",
            }}>
              <span style={{ fontSize: 20 }}>{icon}</span>
              <span style={{ fontSize: 14, color: "#3a3a3c" }}>{text}</span>
            </div>
          ))}
        </div>

        <button
          onClick={handleSignIn}
          disabled={loading}
          style={{
            width: "100%", padding: "14px 24px",
            background: loading ? "#999" : "#4285f4",
            color: "#fff", border: "none", borderRadius: 14,
            fontSize: 16, fontWeight: 600, cursor: loading ? "not-allowed" : "pointer",
            display: "flex", alignItems: "center", justifyContent: "center", gap: 10,
            transition: "transform 0.1s, background 0.2s",
          }}
          onMouseDown={e => { if (!loading) e.currentTarget.style.transform = "scale(0.98)"; }}
          onMouseUp={e => { e.currentTarget.style.transform = "scale(1)"; }}
        >
          {loading ? (
            <><span className="spinner" />  Connecting...</>
          ) : (
            <>
              <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
                <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#fff"/>
                <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#fff"/>
                <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#fff"/>
                <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#fff"/>
              </svg>
              Continue with Google
            </>
          )}
        </button>

        <p style={{ marginTop: 16, fontSize: 12, color: "#8e8e93", lineHeight: 1.5 }}>
          Your data stays secure. We only access your Gmail with your permission.
        </p>
      </div>
    </div>
  );
}

// ─── Compose Modal ────────────────────────────────────────────────────────────
function ComposeModal({ t, mode, onClose, replyTo, userEmail, onToast }) {
  const [to, setTo] = useState(replyTo ? extractEmail(replyTo.from) : "");
  const [subject, setSubject] = useState(replyTo ? `Re: ${replyTo.subject || ""}` : "");
  const [body, setBody] = useState(
    replyTo
      ? `\n\n--- Original Message ---\nFrom: ${replyTo.from}\n\n${replyTo.snippet || ""}`
      : ""
  );
  const [sending, setSending] = useState(false);

  async function handleSend() {
    if (!to.trim()) { onToast("Please enter a recipient email address.", "error"); return; }
    if (!subject.trim()) { onToast("Please enter a subject.", "error"); return; }
    setSending(true);
    try {
      const res = await fetch("/api/gmail/send", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ to, subject, body, replyToId: replyTo?.id }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Send failed");
      onToast("Email sent successfully! ✓", "success");
      onClose();
    } catch (err) {
      onToast(err.message, "error");
    } finally {
      setSending(false);
    }
  }

  const inputStyle = {
    background: t.inputBg, border: `1px solid ${t.border}`,
    borderRadius: 10, padding: "10px 14px",
    fontSize: 15, color: t.text, outline: "none",
    width: "100%", fontFamily: "inherit",
    transition: "border-color 0.2s",
  };

  return (
    <div className="compose-overlay" onClick={e => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="compose-modal" style={{ background: t.card, boxShadow: "0 24px 80px rgba(0,0,0,0.3)" }}>
        {/* Header */}
        <div style={{
          padding: "16px 20px", borderBottom: `1px solid ${t.border}`,
          display: "flex", alignItems: "center", justifyContent: "space-between",
          background: t.topbar,
        }}>
          <h2 style={{ fontSize: 17, fontWeight: 600, color: t.text }}>
            {replyTo ? "Reply" : "New Message"}
          </h2>
          <button onClick={onClose} style={{
            background: t.inputBg, border: "none", borderRadius: 20,
            width: 32, height: 32, cursor: "pointer", color: t.sub,
            fontSize: 16, display: "flex", alignItems: "center", justifyContent: "center",
          }}>✕</button>
        </div>

        {/* Fields */}
        <div style={{ padding: "16px 20px", display: "flex", flexDirection: "column", gap: 12 }}>
          <div>
            <label style={{ fontSize: 12, fontWeight: 600, color: t.sub, marginBottom: 4, display: "block", textTransform: "uppercase", letterSpacing: 0.5 }}>To</label>
            <input
              value={to}
              onChange={e => setTo(e.target.value)}
              placeholder="recipient@example.com"
              style={inputStyle}
              onFocus={e => e.target.style.borderColor = t.accent}
              onBlur={e => e.target.style.borderColor = t.border}
            />
          </div>
          <div>
            <label style={{ fontSize: 12, fontWeight: 600, color: t.sub, marginBottom: 4, display: "block", textTransform: "uppercase", letterSpacing: 0.5 }}>Subject</label>
            <input
              value={subject}
              onChange={e => setSubject(e.target.value)}
              placeholder="What's this about?"
              style={inputStyle}
              onFocus={e => e.target.style.borderColor = t.accent}
              onBlur={e => e.target.style.borderColor = t.border}
            />
          </div>
          <div>
            <label style={{ fontSize: 12, fontWeight: 600, color: t.sub, marginBottom: 4, display: "block", textTransform: "uppercase", letterSpacing: 0.5 }}>Message</label>
            <textarea
              value={body}
              onChange={e => setBody(e.target.value)}
              placeholder="Write your message here..."
              rows={8}
              style={{ ...inputStyle, resize: "vertical", lineHeight: 1.6 }}
              onFocus={e => e.target.style.borderColor = t.accent}
              onBlur={e => e.target.style.borderColor = t.border}
            />
          </div>
        </div>

        {/* Actions */}
        <div style={{
          padding: "12px 20px 20px", display: "flex",
          justifyContent: "flex-end", gap: 10, background: t.card,
        }}>
          <button onClick={onClose} style={{
            padding: "10px 20px", background: t.inputBg,
            border: "none", borderRadius: 10, cursor: "pointer",
            color: t.text, fontSize: 15, fontWeight: 500,
          }}>Cancel</button>
          <button
            onClick={handleSend}
            disabled={sending}
            style={{
              padding: "10px 24px", background: sending ? t.sub : t.accent,
              border: "none", borderRadius: 10, cursor: sending ? "not-allowed" : "pointer",
              color: "#fff", fontSize: 15, fontWeight: 600,
              display: "flex", alignItems: "center", gap: 8,
              transition: "background 0.2s",
            }}
          >
            {sending ? <><span className="spinner" /> Sending…</> : "Send ↑"}
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── Main App ─────────────────────────────────────────────────────────────────
export default function Home() {
  const { data: session, status } = useSession();
  const { t, mode, toggle } = useTheme();

  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [selected, setSelected] = useState(null);
  const [detail, setDetail] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [nextPageToken, setNextPageToken] = useState(null);
  const [loadingMore, setLoadingMore] = useState(false);
  const [search, setSearch] = useState("");
  const [searching, setSearching] = useState(false);
  const [searchResults, setSearchResults] = useState(null);
  const [activeFolder, setActiveFolder] = useState("inbox");
  const [showCompose, setShowCompose] = useState(false);
  const [composeReplyTo, setComposeReplyTo] = useState(null);
  const [toast, setToast] = useState(null);
  const [showDetail, setShowDetail] = useState(false);
  const [isDesktop, setIsDesktop] = useState(true);

  const searchTimer = useRef(null);
  const detailRef = useRef(null);
  const iframeRef = useRef(null);

  useEffect(() => {
    const check = () => setIsDesktop(window.innerWidth >= 768);
    check();
    window.addEventListener("resize", check);
    return () => window.removeEventListener("resize", check);
  }, []);

  useEffect(() => {
    if (session) loadMessages();
  }, [session, activeFolder]);

  // Auto-dismiss toast
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3500);
      return () => clearTimeout(t);
    }
  }, [toast]);

  function showToast(message, type = "info") {
    setToast({ message, type });
  }

  async function loadMessages(pageToken = null) {
    if (pageToken) {
      setLoadingMore(true);
    } else {
      setLoading(true);
      setError(null);
      setMessages([]);
      setSelected(null);
      setDetail(null);
      setShowDetail(false);
    }
    try {
      const url = `/api/gmail/messages?label=${activeFolder}${pageToken ? `&pageToken=${pageToken}` : ""}`;
      const res = await fetch(url);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to load messages");
      setMessages((prev) => (pageToken ? [...prev, ...(data.messages || [])] : data.messages || []));
      setNextPageToken(data.nextPageToken || null);
    } catch (err) {
      setError(err.message);
    } finally {
      pageToken ? setLoadingMore(false) : setLoading(false);
    }
  }

  async function openEmail(msg) {
    setSelected(msg);
    setShowDetail(true);
    setDetailLoading(true);
    setDetail(null);
    try {
      const res = await fetch(`/api/gmail/messages?id=${msg.id}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to load email");
      setDetail(data);
      // Mark as read in local state
      setMessages((prev) => prev.map((m) => m.id === msg.id ? { ...m, unread: false } : m));
      if (searchResults) {
        setSearchResults((prev) => prev?.map((m) => m.id === msg.id ? { ...m, unread: false } : m));
      }
    } catch (err) {
      showToast("Couldn't load this email. Please try again.", "error");
    } finally {
      setDetailLoading(false);
    }
  }

  // Live search with debounce
  useEffect(() => {
    if (!session) return;
    clearTimeout(searchTimer.current);
    if (!search.trim()) {
      setSearchResults(null);
      return;
    }
    setSearching(true);
    searchTimer.current = setTimeout(async () => {
      try {
        const res = await fetch(`/api/gmail/search?q=${encodeURIComponent(search)}`);
        const data = await res.json();
        if (res.ok) setSearchResults(data.messages || []);
      } catch {
        // Silently fail search
      } finally {
        setSearching(false);
      }
    }, 500);
    return () => clearTimeout(searchTimer.current);
  }, [search, session]);

  const displayMessages = searchResults ?? messages;
  const unreadCount = messages.filter((m) => m.unread).length;

  // ── Loading Screen
  if (status === "loading") {
    return (
      <div style={{
        height: "100dvh", display: "flex", alignItems: "center",
        justifyContent: "center", background: t.bg, flexDirection: "column", gap: 16,
      }}>
        <div style={{ fontSize: 40 }}>✉️</div>
        <div className="spinner spinner-blue" />
        <div style={{ fontSize: 14, color: t.sub }}>Loading your inbox…</div>
      </div>
    );
  }

  // ── Sign-in Screen
  if (!session) return <SignInScreen t={t} />;

  // ── Sidebar (desktop only)
  const Sidebar = () => (
    <div style={{
      width: 240, background: t.sidebar, borderRight: `1px solid ${t.border}`,
      display: "flex", flexDirection: "column", flexShrink: 0,
      height: "100%",
    }}>
      {/* Logo */}
      <div style={{ padding: "20px 16px 12px", display: "flex", alignItems: "center", gap: 10 }}>
        <div style={{
          width: 36, height: 36, borderRadius: 10,
          background: "linear-gradient(135deg, #667eea, #764ba2)",
          display: "flex", alignItems: "center", justifyContent: "center",
          fontSize: 18, flexShrink: 0,
        }}>✉️</div>
        <span style={{ fontSize: 17, fontWeight: 700, color: t.text, letterSpacing: -0.3 }}>Gmail Tool</span>
      </div>

      {/* Compose button */}
      <div style={{ padding: "8px 12px 16px" }}>
        <button
          onClick={() => { setComposeReplyTo(null); setShowCompose(true); }}
          style={{
            width: "100%", padding: "11px 16px",
            background: t.accent, color: "#fff",
            border: "none", borderRadius: 12, cursor: "pointer",
            fontSize: 15, fontWeight: 600,
            display: "flex", alignItems: "center", justifyContent: "center", gap: 8,
            boxShadow: `0 4px 16px ${t.accent}40`,
            transition: "opacity 0.2s",
          }}
          onMouseEnter={e => e.currentTarget.style.opacity = "0.9"}
          onMouseLeave={e => e.currentTarget.style.opacity = "1"}
        >
          ✍️ Compose
        </button>
      </div>

      {/* Navigation */}
      <nav style={{ padding: "0 8px", flex: 1, overflowY: "auto" }}>
        {FOLDERS.map((folder) => {
          const active = activeFolder === folder.id;
          return (
            <button
              key={folder.id}
              onClick={() => { setActiveFolder(folder.id); setSearch(""); setSearchResults(null); }}
              style={{
                width: "100%", padding: "10px 12px",
                display: "flex", alignItems: "center", gap: 10,
                background: active ? t.selected : "transparent",
                border: "none", borderRadius: 10, cursor: "pointer",
                color: active ? t.accent : t.text,
                fontWeight: active ? 600 : 400, fontSize: 14,
                marginBottom: 2, textAlign: "left",
                transition: "background 0.15s",
              }}
              onMouseEnter={e => { if (!active) e.currentTarget.style.background = t.hover; }}
              onMouseLeave={e => { if (!active) e.currentTarget.style.background = "transparent"; }}
            >
              <span style={{ fontSize: 18, width: 24, textAlign: "center" }}>{folder.icon}</span>
              <span style={{ flex: 1 }}>{folder.label}</span>
              {folder.id === "inbox" && unreadCount > 0 && (
                <span style={{
                  background: t.accent, color: "#fff",
                  borderRadius: 20, fontSize: 11, fontWeight: 700,
                  padding: "2px 8px", minWidth: 22, textAlign: "center",
                }}>{unreadCount}</span>
              )}
            </button>
          );
        })}
      </nav>

      {/* User profile */}
      <div style={{
        padding: "12px 16px", borderTop: `1px solid ${t.border}`,
        display: "flex", flexDirection: "column", gap: 10,
      }}>
        {/* Theme toggle */}
        <button onClick={toggle} style={{
          background: t.inputBg, border: "none", borderRadius: 10,
          padding: "8px 12px", cursor: "pointer", color: t.text,
          fontSize: 13, display: "flex", alignItems: "center", gap: 8,
          width: "100%", fontWeight: 500,
        }}>
          <span>{mode === "light" ? "🌙" : "☀️"}</span>
          <span>{mode === "light" ? "Dark Mode" : "Light Mode"}</span>
        </button>

        {/* User info */}
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          {session.user?.image ? (
            <img
              src={session.user.image}
              alt="profile"
              style={{ width: 34, height: 34, borderRadius: "50%", flexShrink: 0 }}
            />
          ) : (
            <Avatar name={session.user?.name || session.user?.email} size={34} />
          )}
          <div style={{ flex: 1, overflow: "hidden" }}>
            <div style={{ fontSize: 13, fontWeight: 600, color: t.text, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
              {session.user?.name || "User"}
            </div>
            <div style={{ fontSize: 11, color: t.sub, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
              {session.user?.email}
            </div>
          </div>
          <button
            onClick={() => signOut({ callbackUrl: "/" })}
            title="Sign out"
            style={{
              background: "none", border: `1px solid ${t.border}`,
              borderRadius: 8, padding: "5px 8px", cursor: "pointer",
              color: t.sub, fontSize: 12, flexShrink: 0,
            }}
          >Sign out</button>
        </div>
      </div>
    </div>
  );

  // ── Email List
  const EmailList = ({ visible }) => (
    <div style={{
      display: visible ? "flex" : "none",
      flexDirection: "column",
      flex: isDesktop ? "0 0 360px" : 1,
      borderRight: isDesktop ? `1px solid ${t.border}` : "none",
      background: t.bg, overflow: "hidden", height: "100%",
    }}>
      {/* Header */}
      <div style={{
        padding: "14px 16px", background: t.topbar,
        borderBottom: `1px solid ${t.border}`, flexShrink: 0,
      }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 12 }}>
          <div style={{ flex: 1 }}>
            <h1 style={{ fontSize: 20, fontWeight: 700, color: t.text, letterSpacing: -0.3 }}>
              {searchResults ? `Search: "${search}"` : FOLDERS.find(f => f.id === activeFolder)?.label || "Inbox"}
            </h1>
            {!searchResults && (
              <div style={{ fontSize: 12, color: t.sub, marginTop: 2 }}>
                {loading ? "Loading…" : `${messages.length} messages${unreadCount > 0 ? `, ${unreadCount} unread` : ""}`}
              </div>
            )}
            {searchResults && (
              <div style={{ fontSize: 12, color: t.sub, marginTop: 2 }}>
                {searching ? "Searching…" : `${searchResults.length} result${searchResults.length !== 1 ? "s" : ""}`}
              </div>
            )}
          </div>
          <button onClick={toggle} style={{
            background: t.inputBg, border: "none", borderRadius: 10,
            padding: "7px 10px", cursor: "pointer", color: t.text, fontSize: 16,
          }} title={mode === "light" ? "Dark mode" : "Light mode"}>
            {mode === "light" ? "🌙" : "☀️"}
          </button>
          <button
            onClick={() => loadMessages()}
            style={{
              background: t.inputBg, border: "none", borderRadius: 10,
              padding: "7px 10px", cursor: "pointer", color: t.text, fontSize: 16,
            }}
            title="Refresh"
          >🔄</button>
        </div>

        {/* Search input */}
        <div style={{ position: "relative" }}>
          <span style={{
            position: "absolute", left: 12, top: "50%", transform: "translateY(-50%)",
            fontSize: 15, color: t.sub, pointerEvents: "none",
          }}>🔍</span>
          <input
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Search your emails…"
            style={{
              background: t.inputBg, border: `1px solid transparent`,
              borderRadius: 12, padding: "10px 36px 10px 36px",
              width: "100%", fontSize: 14, color: t.text, outline: "none",
              transition: "border-color 0.2s",
            }}
            onFocus={e => e.target.style.borderColor = t.accent}
            onBlur={e => e.target.style.borderColor = "transparent"}
          />
          {search && (
            <button
              onClick={() => { setSearch(""); setSearchResults(null); }}
              style={{
                position: "absolute", right: 10, top: "50%", transform: "translateY(-50%)",
                background: t.sub, border: "none", borderRadius: "50%",
                width: 18, height: 18, cursor: "pointer", color: "#fff",
                fontSize: 10, display: "flex", alignItems: "center", justifyContent: "center",
              }}
            >✕</button>
          )}
        </div>
      </div>

      {/* List */}
      <div style={{ flex: 1, overflowY: "auto" }}>
        {loading || searching ? (
          Array.from({ length: 8 }).map((_, i) => <SkeletonRow key={i} t={t} />)
        ) : error ? (
          <div style={{ padding: 32, textAlign: "center" }}>
            <div style={{ fontSize: 40, marginBottom: 12 }}>⚠️</div>
            <div style={{ fontSize: 15, fontWeight: 600, color: t.text, marginBottom: 8 }}>Couldn't load emails</div>
            <div style={{ fontSize: 13, color: t.sub, marginBottom: 20, lineHeight: 1.5 }}>{error}</div>
            <button onClick={() => loadMessages()} style={{
              background: t.accent, color: "#fff", border: "none",
              borderRadius: 10, padding: "10px 20px", cursor: "pointer",
              fontSize: 14, fontWeight: 600,
            }}>Try Again</button>
          </div>
        ) : displayMessages.length === 0 ? (
          <div style={{ padding: 48, textAlign: "center" }}>
            <div style={{ fontSize: 48, marginBottom: 12 }}>
              {search ? "🔍" : FOLDERS.find(f => f.id === activeFolder)?.emoji || "📭"}
            </div>
            <div style={{ fontSize: 16, fontWeight: 600, color: t.text, marginBottom: 8 }}>
              {search ? "No results found" : `${FOLDERS.find(f => f.id === activeFolder)?.label || "Folder"} is empty`}
            </div>
            <div style={{ fontSize: 13, color: t.sub }}>
              {search ? `No emails matching "${search}"` : "Nothing to show here"}
            </div>
          </div>
        ) : (
          <>
            {displayMessages.map((msg) => {
              const name = extractName(msg.from);
              const isSelected = selected?.id === msg.id;
              return (
                <div
                  key={msg.id}
                  className="email-row"
                  onClick={() => openEmail(msg)}
                  style={{
                    display: "flex", gap: 12, padding: "12px 16px",
                    borderBottom: `1px solid ${t.border}`,
                    background: isSelected ? t.selected : t.card,
                    cursor: "pointer",
                    borderLeft: `3px solid ${msg.unread ? t.accent : "transparent"}`,
                    transition: "background 0.1s",
                  }}
                  onMouseEnter={e => { if (!isSelected) e.currentTarget.style.background = t.hover; }}
                  onMouseLeave={e => { if (!isSelected) e.currentTarget.style.background = t.card; }}
                >
                  <Avatar name={name} size={40} />
                  <div style={{ flex: 1, overflow: "hidden", minWidth: 0 }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 3 }}>
                      <span style={{
                        fontSize: 14, fontWeight: msg.unread ? 700 : 500,
                        color: t.text, overflow: "hidden", textOverflow: "ellipsis",
                        whiteSpace: "nowrap", maxWidth: "calc(100% - 60px)",
                      }}>{name || "(unknown)"}</span>
                      <span style={{ fontSize: 11, color: t.sub, flexShrink: 0, marginLeft: 8 }}>
                        {formatDate(msg.date)}
                      </span>
                    </div>
                    <div style={{
                      fontSize: 13, fontWeight: msg.unread ? 600 : 400,
                      color: msg.unread ? t.text : t.sub,
                      overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap",
                      marginBottom: 3,
                    }}>{msg.subject || "(no subject)"}</div>
                    <div style={{
                      fontSize: 12, color: t.sub,
                      overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap",
                    }}>{msg.snippet}</div>
                  </div>
                  {msg.unread && (
                    <div style={{
                      width: 9, height: 9, borderRadius: "50%",
                      background: t.accent, flexShrink: 0, alignSelf: "center",
                    }} />
                  )}
                </div>
              );
            })}
            {nextPageToken && !searchResults && (
              <div style={{ padding: 20, textAlign: "center" }}>
                <button
                  onClick={() => loadMessages(nextPageToken)}
                  style={{
                    background: t.inputBg, border: `1px solid ${t.border}`,
                    borderRadius: 12, padding: "10px 28px",
                    cursor: "pointer", color: t.accent, fontSize: 14, fontWeight: 600,
                  }}
                >
                  {loadingMore ? <><span className="spinner spinner-blue" /> Loading…</> : "Load more emails"}
                </button>
              </div>
            )}
          </>
        )}
      </div>

      {/* Compose FAB (mobile only) */}
      {!isDesktop && (
        <button
          onClick={() => { setComposeReplyTo(null); setShowCompose(true); }}
          style={{
            position: "fixed", bottom: 72, right: 16, zIndex: 50,
            width: 56, height: 56, borderRadius: 28,
            background: t.accent, color: "#fff", border: "none",
            cursor: "pointer", fontSize: 22,
            boxShadow: `0 4px 20px ${t.accent}60`,
            display: "flex", alignItems: "center", justifyContent: "center",
          }}
        >✍️</button>
      )}
    </div>
  );

  // ── Email Detail Panel
  const DetailPanel = ({ visible }) => (
    <div style={{
      display: visible ? "flex" : "none",
      flex: 1, flexDirection: "column",
      background: t.bg, overflow: "hidden", height: "100%",
    }}>
      {!selected ? (
        <div style={{
          flex: 1, display: "flex", alignItems: "center",
          justifyContent: "center", flexDirection: "column", gap: 12,
        }}>
          <div style={{ fontSize: 64 }}>✉️</div>
          <div style={{ fontSize: 17, fontWeight: 600, color: t.text }}>Select an email</div>
          <div style={{ fontSize: 14, color: t.sub }}>Choose a message from the list to read it here</div>
          <button
            onClick={() => { setComposeReplyTo(null); setShowCompose(true); }}
            style={{
              marginTop: 12, padding: "11px 24px",
              background: t.accent, color: "#fff",
              border: "none", borderRadius: 12, cursor: "pointer",
              fontSize: 15, fontWeight: 600,
            }}
          >✍️ Compose New Email</button>
        </div>
      ) : (
        <>
          {/* Detail header */}
          <div style={{
            padding: "12px 20px", background: t.topbar,
            borderBottom: `1px solid ${t.border}`, flexShrink: 0,
            display: "flex", alignItems: "center", gap: 12,
          }}>
            {!isDesktop && (
              <button
                onClick={() => { setShowDetail(false); setSelected(null); }}
                style={{
                  background: "none", border: "none", color: t.accent,
                  fontSize: 15, cursor: "pointer", fontWeight: 600,
                  padding: "4px 0", display: "flex", alignItems: "center", gap: 4,
                }}
              >← Back</button>
            )}
            {detail && (
              <button
                onClick={() => {
                  setComposeReplyTo({
                    id: detail.id,
                    from: detail.from,
                    subject: detail.subject,
                    snippet: detail.snippet,
                  });
                  setShowCompose(true);
                }}
                style={{
                  marginLeft: "auto",
                  background: t.inputBg, border: `1px solid ${t.border}`,
                  borderRadius: 10, padding: "7px 14px",
                  cursor: "pointer", color: t.text, fontSize: 13, fontWeight: 500,
                  display: "flex", alignItems: "center", gap: 6,
                }}
              >↩ Reply</button>
            )}
          </div>

          {/* Detail body */}
          <div ref={detailRef} style={{ flex: 1, overflowY: "auto", padding: isDesktop ? "24px 32px" : "16px" }}>
            {detailLoading ? (
              <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
                <div className="skeleton" style={{ height: 32, width: "60%", background: t.skeleton, borderRadius: 8 }} />
                <div style={{ display: "flex", gap: 12, alignItems: "center" }}>
                  <div className="skeleton" style={{ width: 48, height: 48, borderRadius: "50%", background: t.skeleton, flexShrink: 0 }} />
                  <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: 8 }}>
                    <div className="skeleton" style={{ height: 14, width: "40%", background: t.skeleton, borderRadius: 4 }} />
                    <div className="skeleton" style={{ height: 12, width: "60%", background: t.skeleton, borderRadius: 4 }} />
                  </div>
                </div>
                <div className="skeleton" style={{ height: 200, background: t.skeleton, borderRadius: 12 }} />
              </div>
            ) : detail ? (
              <div className="fade-in">
                {/* Subject */}
                <h1 style={{
                  fontSize: isDesktop ? 22 : 18,
                  fontWeight: 700, color: t.text,
                  marginBottom: 20, lineHeight: 1.3, letterSpacing: -0.3,
                }}>{detail.subject || "(no subject)"}</h1>

                {/* Sender card */}
                <div style={{
                  display: "flex", gap: 12, alignItems: "flex-start",
                  background: t.card, borderRadius: 14, padding: "14px 16px",
                  marginBottom: 20, border: `1px solid ${t.border}`,
                  boxShadow: t.shadow,
                }}>
                  <Avatar name={extractName(detail.from)} size={46} />
                  <div style={{ flex: 1, overflow: "hidden" }}>
                    <div style={{ fontWeight: 700, fontSize: 15, color: t.text, marginBottom: 3 }}>
                      {extractName(detail.from)}
                    </div>
                    <div style={{ fontSize: 12, color: t.sub, marginBottom: 3, overflow: "hidden", textOverflow: "ellipsis" }}>
                      <span style={{ fontWeight: 500 }}>From:</span> {detail.from}
                    </div>
                    {detail.to && (
                      <div style={{ fontSize: 12, color: t.sub, marginBottom: 3 }}>
                        <span style={{ fontWeight: 500 }}>To:</span> {detail.to}
                      </div>
                    )}
                    <div style={{ fontSize: 12, color: t.sub, marginTop: 4 }}>
                      📅 {formatFullDate(detail.date)}
                    </div>
                  </div>
                </div>

                {/* Body */}
                <div style={{
                  background: t.card, borderRadius: 14,
                  border: `1px solid ${t.border}`, overflow: "hidden",
                  boxShadow: t.shadow,
                }}>
                  {detail.isHtml ? (
                    <iframe
                      ref={iframeRef}
                      srcDoc={`<!DOCTYPE html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><style>
                        * { box-sizing: border-box; }
                        body {
                          font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
                          font-size: 15px; line-height: 1.65;
                          color: ${mode === "dark" ? "#f0f0f0" : "#1a1a1a"};
                          background: ${t.card};
                          padding: 24px; margin: 0;
                          word-break: break-word; overflow-wrap: break-word;
                        }
                        img { max-width: 100%; height: auto; border-radius: 8px; display: block; }
                        a { color: ${t.accent}; word-break: break-all; }
                        pre, code { white-space: pre-wrap; background: ${t.inputBg}; padding: 12px; border-radius: 8px; font-size: 13px; overflow-x: auto; }
                        table { max-width: 100%; border-collapse: collapse; }
                        td, th { padding: 8px; border: 1px solid ${t.border}; }
                        blockquote { margin: 12px 0; padding: 8px 16px; border-left: 3px solid ${t.border}; color: ${t.sub}; }
                        h1, h2, h3 { color: ${t.text}; }
                        p { margin-bottom: 12px; }
                      </style></head><body>${detail.body}</body></html>`}
                      style={{ width: "100%", border: "none", minHeight: 200, display: "block" }}
                      onLoad={(e) => {
                        try {
                          const h = e.target.contentDocument?.body?.scrollHeight;
                          if (h) e.target.style.height = Math.min(h + 48, 2400) + "px";
                        } catch {}
                      }}
                      sandbox="allow-same-origin allow-popups"
                      title="Email content"
                    />
                  ) : (
                    <pre style={{
                      padding: 24, margin: 0, whiteSpace: "pre-wrap",
                      fontSize: 14, lineHeight: 1.7, color: t.text,
                      fontFamily: "-apple-system, system-ui", wordBreak: "break-word",
                    }}>{detail.body}</pre>
                  )}
                </div>

                {/* Reply button at bottom */}
                <div style={{ marginTop: 20, display: "flex", gap: 10 }}>
                  <button
                    onClick={() => {
                      setComposeReplyTo({
                        id: detail.id,
                        from: detail.from,
                        subject: detail.subject,
                        snippet: detail.snippet,
                      });
                      setShowCompose(true);
                    }}
                    style={{
                      padding: "11px 24px", background: t.card,
                      border: `1px solid ${t.border}`, borderRadius: 12,
                      cursor: "pointer", color: t.text, fontSize: 14, fontWeight: 500,
                      display: "flex", alignItems: "center", gap: 8,
                    }}
                  >↩ Reply</button>
                  <button
                    onClick={() => {
                      setComposeReplyTo(null);
                      setShowCompose(true);
                    }}
                    style={{
                      padding: "11px 24px", background: t.inputBg,
                      border: "none", borderRadius: 12,
                      cursor: "pointer", color: t.sub, fontSize: 14,
                    }}
                  >↪ Forward</button>
                </div>
              </div>
            ) : null}
          </div>
        </>
      )}
    </div>
  );

  // ── Bottom Nav (mobile only)
  const BottomNav = () => (
    <div style={{
      position: "fixed", bottom: 0, left: 0, right: 0,
      background: t.bottomNav, borderTop: `1px solid ${t.bottomNavBorder}`,
      display: "flex", zIndex: 50,
      paddingBottom: "env(safe-area-inset-bottom, 0px)",
    }}>
      {FOLDERS.map(folder => {
        const active = activeFolder === folder.id && !showDetail;
        return (
          <button
            key={folder.id}
            onClick={() => {
              setActiveFolder(folder.id);
              setShowDetail(false);
              setSelected(null);
              setSearch("");
              setSearchResults(null);
            }}
            style={{
              flex: 1, padding: "10px 4px 8px",
              background: "none", border: "none", cursor: "pointer",
              display: "flex", flexDirection: "column", alignItems: "center", gap: 3,
              color: active ? t.navActive : t.navInactive,
            }}
          >
            <div style={{ position: "relative" }}>
              <span style={{ fontSize: 22 }}>{folder.icon}</span>
              {folder.id === "inbox" && unreadCount > 0 && (
                <span style={{
                  position: "absolute", top: -4, right: -8,
                  background: t.danger, color: "#fff",
                  borderRadius: 10, fontSize: 9, fontWeight: 700,
                  padding: "1px 5px", minWidth: 16, textAlign: "center",
                }}>{unreadCount > 99 ? "99+" : unreadCount}</span>
              )}
            </div>
            <span style={{ fontSize: 10, fontWeight: active ? 600 : 400 }}>{folder.label}</span>
          </button>
        );
      })}
    </div>
  );

  // ── Main layout
  return (
    <div style={{
      height: "100dvh", display: "flex", flexDirection: "column",
      background: t.bg, color: t.text,
      fontFamily: "-apple-system, BlinkMacSystemFont, system-ui",
      overflow: "hidden",
    }}>
      <div style={{
        flex: 1, display: "flex", overflow: "hidden",
        paddingBottom: isDesktop ? 0 : 56,
      }}>
        {/* Sidebar — desktop only */}
        {isDesktop && <Sidebar />}

        {/* Email list */}
        <EmailList visible={isDesktop || !showDetail} />

        {/* Detail panel */}
        <DetailPanel visible={isDesktop || showDetail} />
      </div>

      {/* Bottom nav — mobile only */}
      {!isDesktop && <BottomNav />}

      {/* Compose modal */}
      {showCompose && (
        <ComposeModal
          t={t}
          mode={mode}
          replyTo={composeReplyTo}
          userEmail={session.user?.email}
          onClose={() => { setShowCompose(false); setComposeReplyTo(null); }}
          onToast={showToast}
        />
      )}

      {/* Toast notification */}
      {toast && <Toast message={toast.message} type={toast.type} t={t} />}
    </div>
  );
}
