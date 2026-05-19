/*
 * AnimatedDashboard — ClinicAI by Hatty
 * Animated replica of the ClinicAI dashboard screenshot.
 * Features:
 *  - Live clock ticking every second
 *  - Pipeline bars animate in on mount with staggered delays
 *  - Live metrics count up on mount
 *  - AI agents pulse their "Active" dot
 *  - Recent activity feed scrolls in new items every ~4s
 *  - Referral volume chart draws itself with a CSS animation
 *  - All colors match the dark teal/cyan brand
 */

import { useEffect, useRef, useState } from "react";

// ─── Data ────────────────────────────────────────────────────────────────────

const PIPELINE_STAGES = [
  { label: "Referral Received",    count: 1245, pct: 100, color: "#00D4FF" },
  { label: "Insurance Verification", count: 1156, pct: 93, color: "#00D4FF" },
  { label: "Patient Contacted",    count: 1034, pct: 83, color: "#00D4FF" },
  { label: "Eligibility Confirmed", count: 945,  pct: 76, color: "#00D4FF" },
  { label: "Clinical Review",      count: 834,  pct: 67, color: "#00D4FF" },
  { label: "Prior Authorization",  count: 719,  pct: 58, color: "#00D4FF" },
  { label: "Scheduling",           count: 625,  pct: 50, color: "#00D4FF" },
  { label: "Pre-Visit Planning",   count: 544,  pct: 44, color: "#00D4FF" },
  { label: "Patient Reminders",    count: 489,  pct: 39, color: "#00D4FF" },
  { label: "Patient Check-In",     count: 445,  pct: 36, color: "#00D4FF" },
  { label: "Appointment Completed",count: 389,  pct: 31, color: "#00D4FF" },
  { label: "Follow-Up Scheduled",  count: 312,  pct: 25, color: "#00D4FF" },
  { label: "Documentation",        count: 278,  pct: 22, color: "#00D4FF" },
  { label: "Billing Initiated",    count: 245,  pct: 20, color: "#00D4FF" },
  { label: "Closed / Complete",    count: 198,  pct: 16, color: "#00FF88" },
];

const AGENTS = [
  { name: "Referral Intake Agent",   role: "Intake & Validation",      processed: 1245 },
  { name: "Insurance Agent",         role: "Eligibility & Benefits",   processed: 1156 },
  { name: "Auth Assistant",          role: "Prior Authorization",       processed: 719  },
  { name: "Care Coordinator",        role: "Scheduling & Follow-up",   processed: 625  },
  { name: "Documentation Agent",     role: "Clinical Documentation",   processed: 389  },
];

const INITIAL_ACTIVITY = [
  { msg: "New referral received from Dr. Johnson",       time: "2:33 PM" },
  { msg: "Prior authorization approved for REF-2025-1047", time: "2:31 PM" },
  { msg: "Patient scheduled: May 22, 2025 at 10:00 AM", time: "2:28 PM" },
  { msg: "Insurance verification completed",             time: "2:25 PM" },
  { msg: "Documentation completed for REF-2025-1043",   time: "2:22 PM" },
];

const NEW_ACTIVITY_POOL = [
  "New referral received from Dr. Williams",
  "Eligibility confirmed for REF-2025-1052",
  "Voicemail dropped to patient #4821",
  "Prior auth submitted for REF-2025-1048",
  "Follow-up scheduled for May 23, 2025",
  "Insurance verified: Blue Cross PPO",
  "Patient check-in confirmed via SMS",
  "Billing initiated for REF-2025-1039",
];

// Chart SVG data points (normalized 0-100 for height)
const CHART_POINTS = [
  { x: 0,   y: 42 },
  { x: 14,  y: 55 },
  { x: 28,  y: 80 },
  { x: 42,  y: 88 },
  { x: 56,  y: 72 },
  { x: 70,  y: 65 },
  { x: 84,  y: 70 },
  { x: 100, y: 82 },
];

const CHART_LABELS = ["May 12","May 13","May 14","May 15","May 16","May 17","May 18"];

// ─── Helpers ─────────────────────────────────────────────────────────────────

function formatTime(d: Date) {
  let h = d.getHours();
  const m = d.getMinutes().toString().padStart(2, "0");
  const s = d.getSeconds().toString().padStart(2, "0");
  const ampm = h >= 12 ? "PM" : "AM";
  h = h % 12 || 12;
  return `${h}:${m}:${s} ${ampm}`;
}

function useCountUp(target: number, duration = 1400, started: boolean) {
  const [val, setVal] = useState(0);
  const ran = useRef(false);
  useEffect(() => {
    if (!started || ran.current) return;
    ran.current = true;
    const steps = 50;
    let step = 0;
    const inc = target / steps;
    const id = setInterval(() => {
      step++;
      if (step >= steps) { setVal(target); clearInterval(id); }
      else setVal(Math.floor(inc * step));
    }, duration / steps);
    return () => clearInterval(id);
  }, [started, target, duration]);
  return val;
}

// ─── Sub-components ───────────────────────────────────────────────────────────

function LiveClock() {
  const [time, setTime] = useState(() => formatTime(new Date()));
  useEffect(() => {
    const id = setInterval(() => setTime(formatTime(new Date())), 1000);
    return () => clearInterval(id);
  }, []);
  return <span style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: "0.65rem", color: "rgba(232,237,245,0.5)" }}>{time} EST</span>;
}

function PipelineBar({ stage, index, started }: { stage: typeof PIPELINE_STAGES[0]; index: number; started: boolean }) {
  const [width, setWidth] = useState(0);
  useEffect(() => {
    if (!started) return;
    const t = setTimeout(() => setWidth(stage.pct), 80 + index * 55);
    return () => clearTimeout(t);
  }, [started, stage.pct, index]);

  return (
    <div style={{ display: "flex", alignItems: "center", gap: "0.375rem", marginBottom: "0.2rem" }}>
      <span style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: "0.5rem", color: "rgba(232,237,245,0.3)", width: "10px", textAlign: "right", flexShrink: 0 }}>
        {index + 1}
      </span>
      <span style={{ fontFamily: "'DM Sans', sans-serif", fontSize: "0.6rem", color: "rgba(232,237,245,0.6)", width: "90px", flexShrink: 0, overflow: "hidden", whiteSpace: "nowrap", textOverflow: "ellipsis" }}>
        {stage.label}
      </span>
      <div style={{ flex: 1, height: "5px", background: "rgba(255,255,255,0.06)", borderRadius: "3px", overflow: "hidden" }}>
        <div style={{
          height: "100%",
          width: `${width}%`,
          background: `linear-gradient(90deg, ${stage.color}CC, ${stage.color})`,
          borderRadius: "3px",
          transition: `width 0.8s cubic-bezier(0.23, 1, 0.32, 1)`,
          boxShadow: width > 0 ? `0 0 6px ${stage.color}60` : "none",
        }} />
      </div>
      <span style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: "0.55rem", color: "rgba(232,237,245,0.45)", width: "42px", textAlign: "right", flexShrink: 0 }}>
        {stage.count.toLocaleString()} ({stage.pct}%)
      </span>
    </div>
  );
}

function AgentRow({ agent, index, started }: { agent: typeof AGENTS[0]; index: number; started: boolean }) {
  const [pulse, setPulse] = useState(false);
  useEffect(() => {
    if (!started) return;
    const t = setTimeout(() => setPulse(true), 300 + index * 120);
    return () => clearTimeout(t);
  }, [started, index]);

  return (
    <div style={{
      display: "flex",
      alignItems: "center",
      justifyContent: "space-between",
      padding: "0.45rem 0",
      borderBottom: index < AGENTS.length - 1 ? "1px solid rgba(255,255,255,0.04)" : "none",
    }}>
      <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
        <div style={{
          width: "22px", height: "22px", borderRadius: "50%",
          background: "rgba(0,212,255,0.1)", border: "1px solid rgba(0,212,255,0.2)",
          display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0,
        }}>
          <span style={{ fontSize: "0.55rem", color: "#00D4FF" }}>AI</span>
        </div>
        <div>
          <div style={{ fontFamily: "'Space Grotesk', sans-serif", fontWeight: 600, fontSize: "0.6rem", color: "#E8EDF5" }}>{agent.name}</div>
          <div style={{ fontFamily: "'DM Sans', sans-serif", fontSize: "0.55rem", color: "rgba(232,237,245,0.4)" }}>{agent.role}</div>
        </div>
      </div>
      <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
        <div style={{ display: "flex", alignItems: "center", gap: "0.25rem" }}>
          <span style={{
            width: "5px", height: "5px", borderRadius: "50%",
            background: "#00FF88",
            display: "inline-block",
            boxShadow: pulse ? "0 0 6px #00FF88" : "none",
            transition: "box-shadow 0.5s ease",
            animation: pulse ? "agent-pulse 2s ease-in-out infinite" : "none",
          }} />
          <span style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: "0.55rem", color: "#00FF88" }}>Active</span>
        </div>
        <div style={{ textAlign: "right" }}>
          <div style={{ fontFamily: "'JetBrains Mono', monospace", fontWeight: 700, fontSize: "0.65rem", color: "#E8EDF5" }}>{agent.processed.toLocaleString()}</div>
          <div style={{ fontFamily: "'DM Sans', sans-serif", fontSize: "0.5rem", color: "rgba(232,237,245,0.35)" }}>Processed</div>
        </div>
      </div>
    </div>
  );
}

function ActivityFeed({ started }: { started: boolean }) {
  const [items, setItems] = useState(INITIAL_ACTIVITY);
  const poolIdx = useRef(0);

  useEffect(() => {
    if (!started) return;
    const id = setInterval(() => {
      const now = new Date();
      const h = now.getHours() % 12 || 12;
      const m = now.getMinutes().toString().padStart(2, "0");
      const ampm = now.getHours() >= 12 ? "PM" : "AM";
      const timeStr = `${h}:${m} ${ampm}`;
      const msg = NEW_ACTIVITY_POOL[poolIdx.current % NEW_ACTIVITY_POOL.length];
      poolIdx.current++;
      setItems(prev => [{ msg, time: timeStr }, ...prev.slice(0, 4)]);
    }, 4000);
    return () => clearInterval(id);
  }, [started]);

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "0" }}>
      {items.map((item, i) => (
        <div
          key={`${item.msg}-${i}`}
          style={{
            display: "flex",
            alignItems: "flex-start",
            gap: "0.375rem",
            padding: "0.35rem 0",
            borderBottom: i < items.length - 1 ? "1px solid rgba(255,255,255,0.03)" : "none",
            animation: i === 0 ? "slide-in-activity 0.4s cubic-bezier(0.23, 1, 0.32, 1)" : "none",
          }}
        >
          <span style={{ width: "5px", height: "5px", borderRadius: "50%", background: "#00FF88", flexShrink: 0, marginTop: "3px", boxShadow: "0 0 4px #00FF88" }} />
          <span style={{ fontFamily: "'DM Sans', sans-serif", fontSize: "0.6rem", color: "rgba(232,237,245,0.65)", flex: 1, lineHeight: 1.4 }}>{item.msg}</span>
          <span style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: "0.55rem", color: "rgba(232,237,245,0.3)", flexShrink: 0 }}>{item.time}</span>
        </div>
      ))}
    </div>
  );
}

function MiniChart({ started }: { started: boolean }) {
  const [drawn, setDrawn] = useState(false);
  useEffect(() => {
    if (!started) return;
    const t = setTimeout(() => setDrawn(true), 400);
    return () => clearTimeout(t);
  }, [started]);

  const W = 500, H = 80;
  const pts = CHART_POINTS.map(p => ({
    x: (p.x / 100) * W,
    y: H - (p.y / 100) * H * 0.85 - 4,
  }));

  const pathD = pts.map((p, i) => (i === 0 ? `M ${p.x} ${p.y}` : `L ${p.x} ${p.y}`)).join(" ");
  const areaD = `${pathD} L ${W} ${H} L 0 ${H} Z`;

  return (
    <div style={{ position: "relative", overflow: "hidden" }}>
      {/* Y-axis labels */}
      <div style={{ position: "absolute", left: 0, top: 0, bottom: 20, display: "flex", flexDirection: "column", justifyContent: "space-between" }}>
        {["1,500","1,250","1,000","750","500","250","0"].map(l => (
          <span key={l} style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: "0.45rem", color: "rgba(232,237,245,0.25)" }}>{l}</span>
        ))}
      </div>
      <div style={{ marginLeft: "22px" }}>
        <svg viewBox={`0 0 ${W} ${H + 20}`} style={{ width: "100%", height: "80px", overflow: "visible" }}>
          {/* Grid lines */}
          {[0,0.25,0.5,0.75,1].map(f => (
            <line key={f} x1={0} y1={H * f} x2={W} y2={H * f} stroke="rgba(255,255,255,0.04)" strokeWidth={0.5} />
          ))}
          {/* Area fill */}
          <defs>
            <linearGradient id="chartGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#00D4FF" stopOpacity="0.25" />
              <stop offset="100%" stopColor="#00D4FF" stopOpacity="0.01" />
            </linearGradient>
            <clipPath id="chartClip">
              <rect x={0} y={0} width={drawn ? W : 0} height={H + 20} style={{ transition: "width 1.8s cubic-bezier(0.23, 1, 0.32, 1)" }} />
            </clipPath>
          </defs>
          <path d={areaD} fill="url(#chartGrad)" clipPath="url(#chartClip)" />
          {/* Line */}
          <path d={pathD} fill="none" stroke="#00D4FF" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" clipPath="url(#chartClip)" />
          {/* Dots */}
          {pts.map((p, i) => (
            <circle key={i} cx={p.x} cy={p.y} r={2.5} fill="#00D4FF" stroke="#080C14" strokeWidth={1}
              style={{ opacity: drawn ? 1 : 0, transition: `opacity 0.3s ease ${0.3 + i * 0.15}s` }} />
          ))}
          {/* X labels */}
          {CHART_LABELS.map((l, i) => (
            <text key={l} x={(i / (CHART_LABELS.length - 1)) * W} y={H + 16}
              textAnchor="middle" fill="rgba(232,237,245,0.3)"
              style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: "7px" }}>
              {l}
            </text>
          ))}
        </svg>
      </div>
    </div>
  );
}

// ─── Main Component ───────────────────────────────────────────────────────────

export default function AnimatedDashboard() {
  const [started, setStarted] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => { if (entry.isIntersecting) setStarted(true); },
      { threshold: 0.15 }
    );
    if (ref.current) observer.observe(ref.current);
    return () => observer.disconnect();
  }, []);

  const savings = useCountUp(42695, 1600, started);
  const efficiency = useCountUp(89, 1400, started);
  const timeSaved = useCountUp(127, 1200, started);

  return (
    <div
      ref={ref}
      style={{
        background: "rgba(8, 12, 20, 0.97)",
        border: "1px solid rgba(0, 212, 255, 0.15)",
        borderRadius: "10px",
        overflow: "hidden",
        boxShadow: "0 24px 80px rgba(0, 0, 0, 0.7), 0 0 60px rgba(0, 212, 255, 0.08)",
        fontFamily: "'DM Sans', sans-serif",
        position: "relative",
      }}
    >
      {/* Top accent bar */}
      <div style={{ position: "absolute", top: 0, left: 0, right: 0, height: "2px", background: "linear-gradient(90deg, #00D4FF, #00FF88, #00D4FF)" }} />

      {/* ── Header ── */}
      <div style={{
        display: "flex", alignItems: "center", justifyContent: "space-between",
        padding: "0.6rem 0.875rem",
        borderBottom: "1px solid rgba(255,255,255,0.06)",
        background: "rgba(12,16,26,0.8)",
      }}>
        <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
          <div style={{ width: "18px", height: "18px", borderRadius: "4px", background: "linear-gradient(135deg, #00D4FF, #00FF88)", display: "flex", alignItems: "center", justifyContent: "center" }}>
            <span style={{ fontSize: "0.5rem", color: "#080C14", fontWeight: 700 }}>R</span>
          </div>
          <span style={{ fontFamily: "'Space Grotesk', sans-serif", fontWeight: 700, fontSize: "0.75rem", color: "#E8EDF5" }}>Referral AI</span>
          <span style={{ fontSize: "0.55rem", color: "rgba(232,237,245,0.3)" }}>≡</span>
        </div>
        <div>
          <span style={{ fontFamily: "'Space Grotesk', sans-serif", fontWeight: 600, fontSize: "0.7rem", color: "#E8EDF5" }}>Welcome back, Dr. Mitchell</span>
          <div style={{ fontFamily: "'DM Sans', sans-serif", fontSize: "0.55rem", color: "rgba(232,237,245,0.4)" }}>Here's what's happening with your referral pipeline today.</div>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
          <span style={{ width: "5px", height: "5px", borderRadius: "50%", background: "#00FF88", display: "inline-block", boxShadow: "0 0 6px #00FF88", animation: "agent-pulse 2s ease-in-out infinite" }} />
          <span style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: "0.6rem", color: "#00FF88" }}>Live</span>
          <LiveClock />
        </div>
      </div>

      {/* ── Body: two-column layout ── */}
      <div style={{ display: "grid", gridTemplateColumns: "160px 1fr", height: "420px" }}>

        {/* ── Sidebar ── */}
        <div style={{ borderRight: "1px solid rgba(255,255,255,0.05)", padding: "0.75rem 0", display: "flex", flexDirection: "column" }}>
          {[
            { icon: "⊞", label: "Overview", active: true },
            { icon: "⑂", label: "Referral Pipeline" },
            { icon: "⚙", label: "AI Agents" },
            { icon: "↗", label: "Analytics" },
            { icon: "☰", label: "Reports" },
            { icon: "⊕", label: "Integrations" },
            { icon: "🔔", label: "Alerts" },
            { icon: "⚙", label: "Settings" },
          ].map(item => (
            <div key={item.label} style={{
              display: "flex", alignItems: "center", gap: "0.5rem",
              padding: "0.4rem 0.75rem",
              background: item.active ? "rgba(0,212,255,0.08)" : "transparent",
              borderLeft: item.active ? "2px solid #00D4FF" : "2px solid transparent",
              cursor: "default",
            }}>
              <span style={{ fontSize: "0.6rem", color: item.active ? "#00D4FF" : "rgba(232,237,245,0.35)" }}>{item.icon}</span>
              <span style={{ fontFamily: "'DM Sans', sans-serif", fontSize: "0.65rem", color: item.active ? "#E8EDF5" : "rgba(232,237,245,0.45)", fontWeight: item.active ? 600 : 400 }}>{item.label}</span>
            </div>
          ))}

          {/* Spacer */}
          <div style={{ flex: 1 }} />

          {/* User info */}
          <div style={{ padding: "0.5rem 0.75rem", borderTop: "1px solid rgba(255,255,255,0.05)" }}>
            <div style={{ display: "flex", alignItems: "center", gap: "0.375rem", marginBottom: "0.25rem" }}>
              <div style={{ width: "20px", height: "20px", borderRadius: "50%", background: "linear-gradient(135deg, #00D4FF, #00FF88)", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                <span style={{ fontSize: "0.5rem", fontWeight: 700, color: "#080C14" }}>NH</span>
              </div>
              <div>
                <div style={{ fontFamily: "'Space Grotesk', sans-serif", fontWeight: 600, fontSize: "0.6rem", color: "#E8EDF5" }}>Northside Health</div>
                <div style={{ fontFamily: "'DM Sans', sans-serif", fontSize: "0.5rem", color: "rgba(232,237,245,0.35)" }}>Enterprise Plan</div>
              </div>
            </div>
            <div style={{ fontFamily: "'DM Sans', sans-serif", fontSize: "0.55rem", color: "rgba(232,237,245,0.5)" }}>Dr. Sarah Mitchell</div>
            <div style={{ fontFamily: "'DM Sans', sans-serif", fontSize: "0.5rem", color: "rgba(232,237,245,0.3)" }}>sarah.mitchell@northside.health</div>
          </div>

          <div style={{ padding: "0.375rem 0.75rem" }}>
            <div style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: "0.5rem", color: "rgba(232,237,245,0.3)", marginBottom: "0.2rem" }}>System Status</div>
            <div style={{ display: "flex", alignItems: "center", gap: "0.25rem" }}>
              <span style={{ width: "4px", height: "4px", borderRadius: "50%", background: "#00FF88", display: "inline-block", animation: "agent-pulse 2s ease-in-out infinite" }} />
              <span style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: "0.5rem", color: "#00FF88" }}>All systems operational</span>
            </div>
          </div>
        </div>

        {/* ── Main content ── */}
        <div style={{ overflow: "hidden", display: "grid", gridTemplateColumns: "1fr 1fr", gridTemplateRows: "1fr 1fr" }}>

          {/* ── Pipeline Panel ── */}
          <div style={{ padding: "0.75rem", borderRight: "1px solid rgba(255,255,255,0.05)", borderBottom: "1px solid rgba(255,255,255,0.05)", overflow: "hidden" }}>
            <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", marginBottom: "0.5rem" }}>
              <span style={{ fontFamily: "'Space Grotesk', sans-serif", fontWeight: 700, fontSize: "0.7rem", color: "#E8EDF5" }}>Referral Pipeline</span>
              <span style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: "0.5rem", padding: "0.1rem 0.35rem", background: "rgba(0,212,255,0.1)", border: "1px solid rgba(0,212,255,0.2)", borderRadius: "3px", color: "#00D4FF" }}>15 Stages</span>
            </div>
            <div>
              {PIPELINE_STAGES.map((stage, i) => (
                <PipelineBar key={stage.label} stage={stage} index={i} started={started} />
              ))}
            </div>
            <div style={{ marginTop: "0.4rem", fontFamily: "'JetBrains Mono', monospace", fontSize: "0.55rem", color: "#00D4FF" }}>
              Conversion Rate: 15.9%
            </div>
          </div>

          {/* ── Live Metrics + AI Agents ── */}
          <div style={{ padding: "0.75rem", borderBottom: "1px solid rgba(255,255,255,0.05)", overflow: "hidden" }}>
            {/* Live Metrics */}
            <div style={{ display: "flex", alignItems: "center", gap: "0.375rem", marginBottom: "0.5rem" }}>
              <span style={{ width: "5px", height: "5px", borderRadius: "50%", background: "#00FF88", animation: "agent-pulse 2s ease-in-out infinite", display: "inline-block" }} />
              <span style={{ fontFamily: "'Space Grotesk', sans-serif", fontWeight: 700, fontSize: "0.7rem", color: "#E8EDF5" }}>Live Metrics</span>
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: "0.5rem", marginBottom: "0.75rem" }}>
              <div>
                <div style={{ fontFamily: "'JetBrains Mono', monospace", fontWeight: 700, fontSize: "1rem", color: "#00D4FF", lineHeight: 1 }}>
                  ${savings.toLocaleString()}
                </div>
                <div style={{ fontFamily: "'DM Sans', sans-serif", fontSize: "0.55rem", color: "rgba(232,237,245,0.5)" }}>Total Savings</div>
                <div style={{ fontFamily: "'DM Sans', sans-serif", fontSize: "0.5rem", color: "rgba(232,237,245,0.3)" }}>This Week</div>
                <div style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: "0.5rem", color: "#00FF88", marginTop: "0.15rem" }}>↑ 24% vs last week</div>
              </div>
              <div>
                <div style={{ fontFamily: "'JetBrains Mono', monospace", fontWeight: 700, fontSize: "1rem", color: "#00D4FF", lineHeight: 1 }}>
                  {efficiency}%
                </div>
                <div style={{ fontFamily: "'DM Sans', sans-serif", fontSize: "0.55rem", color: "rgba(232,237,245,0.5)" }}>Efficiency</div>
                <div style={{ fontFamily: "'DM Sans', sans-serif", fontSize: "0.5rem", color: "rgba(232,237,245,0.3)" }}>This Week</div>
                <div style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: "0.5rem", color: "#00FF88", marginTop: "0.15rem" }}>↑ 11% vs last week</div>
              </div>
              <div>
                <div style={{ fontFamily: "'JetBrains Mono', monospace", fontWeight: 700, fontSize: "1rem", color: "#00D4FF", lineHeight: 1 }}>
                  {timeSaved} <span style={{ fontSize: "0.6rem" }}>hrs</span>
                </div>
                <div style={{ fontFamily: "'DM Sans', sans-serif", fontSize: "0.55rem", color: "rgba(232,237,245,0.5)" }}>Time Saved</div>
                <div style={{ fontFamily: "'DM Sans', sans-serif", fontSize: "0.5rem", color: "rgba(232,237,245,0.3)" }}>This Week</div>
                <div style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: "0.5rem", color: "#00FF88", marginTop: "0.15rem" }}>↑ 37% vs last week</div>
              </div>
            </div>

            {/* AI Agents */}
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "0.35rem" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "0.375rem" }}>
                <span style={{ fontSize: "0.6rem" }}>⚙</span>
                <span style={{ fontFamily: "'Space Grotesk', sans-serif", fontWeight: 700, fontSize: "0.65rem", color: "#E8EDF5" }}>AI Agents</span>
              </div>
              <span style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: "0.5rem", color: "#00D4FF" }}>View All Agents →</span>
            </div>
            <div>
              {AGENTS.map((agent, i) => (
                <AgentRow key={agent.name} agent={agent} index={i} started={started} />
              ))}
            </div>
          </div>

          {/* ── Chart Panel ── */}
          <div style={{ padding: "0.75rem", borderRight: "1px solid rgba(255,255,255,0.05)", overflow: "hidden" }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "0.5rem" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "0.375rem" }}>
                <span style={{ fontSize: "0.6rem", color: "#00D4FF" }}>↗</span>
                <span style={{ fontFamily: "'Space Grotesk', sans-serif", fontWeight: 700, fontSize: "0.65rem", color: "#E8EDF5" }}>Referral Volume Over Time</span>
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: "0.375rem" }}>
                <span style={{ width: "4px", height: "4px", borderRadius: "50%", background: "#00FF88", display: "inline-block", animation: "agent-pulse 2s ease-in-out infinite" }} />
                <span style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: "0.5rem", color: "#00FF88" }}>Real-time</span>
                <span style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: "0.5rem", padding: "0.1rem 0.3rem", background: "rgba(255,255,255,0.05)", border: "1px solid rgba(255,255,255,0.08)", borderRadius: "3px", color: "rgba(232,237,245,0.5)" }}>7 Days ▾</span>
              </div>
            </div>
            <MiniChart started={started} />
          </div>

          {/* ── Recent Activity ── */}
          <div style={{ padding: "0.75rem", overflow: "hidden" }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "0.5rem" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "0.375rem" }}>
                <span style={{ fontSize: "0.6rem", color: "#00FF88" }}>⚡</span>
                <span style={{ fontFamily: "'Space Grotesk', sans-serif", fontWeight: 700, fontSize: "0.65rem", color: "#E8EDF5" }}>Recent Activity</span>
              </div>
              <span style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: "0.5rem", color: "#00D4FF" }}>View All →</span>
            </div>
            <ActivityFeed started={started} />
          </div>

        </div>
      </div>

      <style>{`
        @keyframes agent-pulse {
          0%, 100% { opacity: 1; box-shadow: 0 0 4px currentColor; }
          50% { opacity: 0.5; box-shadow: 0 0 10px currentColor; }
        }
        @keyframes slide-in-activity {
          from { opacity: 0; transform: translateY(-8px); }
          to   { opacity: 1; transform: translateY(0); }
        }
      `}</style>
    </div>
  );
}
