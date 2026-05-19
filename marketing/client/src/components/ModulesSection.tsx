/*
 * ModulesSection — ClinicAI by Hatty
 * All 19 platform modules in a grid layout
 */

import { useEffect, useRef, useState } from "react";
import {
  LayoutDashboard, GitBranch, Inbox, ClipboardList, Users,
  Activity, DollarSign, FolderKanban, UserCheck, Calendar,
  BookUser, Bot, Eye, BarChart3, Workflow, Plug, Mic,
  FileText, Settings, ChevronRight
} from "lucide-react";

const modules = [
  {
    num: "01",
    icon: LayoutDashboard,
    title: "Enhanced Dashboard",
    subtitle: "Real-Time Command Center",
    desc: "Every KPI your healthcare organization depends on — live agent status, pipeline health, and financial performance on a single screen.",
    color: "#00D4FF",
  },
  {
    num: "02",
    icon: GitBranch,
    title: "Referral Pipeline",
    subtitle: "15-Stage Intelligent Tracking",
    desc: "Replaces your entire referral coordination team. Incoming referrals automatically captured, categorized, and moved through 15 stages.",
    color: "#00FF88",
  },
  {
    num: "03",
    icon: Inbox,
    title: "Intake Queue",
    subtitle: "AI Email Processing Agent",
    desc: "AI agent monitors a dedicated inbox 24/7. Reads emails, extracts patient data, routes records — polling every 3 minutes.",
    color: "#00D4FF",
  },
  {
    num: "04",
    icon: ClipboardList,
    title: "Case Management",
    subtitle: "Post-Visit Order Tracking",
    desc: "Tracks every follow-up task: lab orders, radiology referrals, specialist referrals, and follow-up appointments — automatically.",
    color: "#00FF88",
  },
  {
    num: "05",
    icon: Users,
    title: "Patient Management",
    subtitle: "Centralized Client Database",
    desc: "HIPAA-aware records module. Single source of truth for every patient — integrated with scheduling, pipeline, and clinical modules.",
    color: "#00D4FF",
  },
  {
    num: "06",
    icon: Activity,
    title: "Wound Tracking",
    subtitle: "Clinical Outcome Monitoring",
    desc: "Dedicated wound care module monitoring healing progress across your entire patient population — replacing paper-based documentation.",
    color: "#00FF88",
  },
  {
    num: "07",
    icon: DollarSign,
    title: "Expenses & Budget",
    subtitle: "Real-Time Financial Visibility",
    desc: "Real-time visibility into every dollar your healthcare operation spends — without a dedicated finance team.",
    color: "#00D4FF",
  },
  {
    num: "08",
    icon: FolderKanban,
    title: "Projects",
    subtitle: "Portfolio & Task Management",
    desc: "Manage internal initiatives and operational improvement projects without a dedicated project manager.",
    color: "#00FF88",
  },
  {
    num: "09",
    icon: UserCheck,
    title: "Workforce Management",
    subtitle: "Human + AI Workforce Visibility",
    desc: "Real-time visibility into your entire workforce — both human and AI — from a single dashboard.",
    color: "#00D4FF",
  },
  {
    num: "10",
    icon: Calendar,
    title: "Scheduling Dashboard",
    subtitle: "AI-Powered Appointment Management",
    desc: "AI agent makes outbound calls to schedule appointments in a natural human voice — via ElevenLabs + Twilio — no human involvement.",
    color: "#00FF88",
  },
  {
    num: "11",
    icon: BookUser,
    title: "Staff Directory",
    subtitle: "Team & Payroll Visibility",
    desc: "Manage your human team alongside AI agents. Track the transition from human headcount to AI coverage and monitor payroll reduction.",
    color: "#00D4FF",
  },
  {
    num: "12",
    icon: Bot,
    title: "AI Agents",
    subtitle: "Digital Workforce Control Panel",
    desc: "Deploy, monitor, and control every AI agent. Toggle agents ON/OFF individually. Full action logging to the Oversight module.",
    color: "#00FF88",
  },
  {
    num: "13",
    icon: Eye,
    title: "Human Oversight",
    subtitle: "AI Accountability Layer",
    desc: "Every AI action logged, reviewable, and held for human approval where needed. Built for HIPAA-sensitive environments.",
    color: "#00D4FF",
  },
  {
    num: "14",
    icon: BarChart3,
    title: "Reporting & Analytics",
    subtitle: "Operational Intelligence",
    desc: "Auto-generated performance intelligence across every function — no analyst required. Real-time metrics, pipeline breakdowns, agent summaries.",
    color: "#00FF88",
  },
  {
    num: "15",
    icon: Workflow,
    title: "Workflows",
    subtitle: "Automation Engine (n8n)",
    desc: "Connects directly to n8n. Build custom automation logic, connect to any EHR or payer portal, create multi-step conditional chains.",
    color: "#00D4FF",
  },
  {
    num: "16",
    icon: Plug,
    title: "Integrations",
    subtitle: "Healthcare-Grade Connectivity",
    desc: "Connects to CareStitch, Epic FHIR, Athenahealth, Monday.com, OpenAI, Availity, Twilio, ElevenLabs, SRFax, and more.",
    color: "#00FF88",
  },
  {
    num: "17",
    icon: Mic,
    title: "Voice Settings",
    subtitle: "AI Call Scripting Engine",
    desc: "Configure exact scripts your AI voice agent uses for every outbound call type — scheduling, reminders, voicemail drops.",
    color: "#00D4FF",
  },
  {
    num: "18",
    icon: FileText,
    title: "Logs",
    subtitle: "Full System Audit Trail",
    desc: "Every action, event, and error logged and timestamped. Complete audit trail for HIPAA compliance and operational review.",
    color: "#00FF88",
  },
  {
    num: "19",
    icon: Settings,
    title: "Users & Settings",
    subtitle: "Role-Based Access Control",
    desc: "Manage who has access to what — critical for healthcare organizations where clinical, billing, and executive teams need different permissions.",
    color: "#00D4FF",
  },
];

function ModuleCard({ mod, index }: { mod: typeof modules[0]; index: number }) {
  const [visible, setVisible] = useState(false);
  const [hovered, setHovered] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const Icon = mod.icon;

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => { if (entry.isIntersecting) setVisible(true); },
      { threshold: 0.1 }
    );
    if (ref.current) observer.observe(ref.current);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      ref={ref}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      style={{
        background: "rgba(15, 20, 32, 0.6)",
        border: `1px solid ${hovered ? `${mod.color}20` : "rgba(255, 255, 255, 0.05)"}`,
        borderRadius: "8px",
        padding: "1.5rem",
        position: "relative",
        overflow: "hidden",
        opacity: visible ? 1 : 0,
        transform: visible ? "translateY(0)" : "translateY(20px)",
        transition: `opacity 0.5s cubic-bezier(0.23, 1, 0.32, 1) ${(index % 4) * 60}ms, transform 0.5s cubic-bezier(0.23, 1, 0.32, 1) ${(index % 4) * 60}ms, border-color 0.2s ease, box-shadow 0.2s ease`,
        boxShadow: hovered ? `0 12px 40px rgba(0,0,0,0.4), 0 0 20px ${mod.color}08` : "none",
        cursor: "default",
      }}
    >
      {/* Top accent */}
      <div
        style={{
          position: "absolute",
          top: 0,
          left: 0,
          right: 0,
          height: "2px",
          background: `linear-gradient(90deg, transparent, ${mod.color}, transparent)`,
          opacity: hovered ? 1 : 0,
          transition: "opacity 0.2s ease",
        }}
      />

      {/* Module number */}
      <div
        style={{
          fontFamily: "'JetBrains Mono', monospace",
          fontSize: "0.65rem",
          color: `${mod.color}60`,
          letterSpacing: "0.1em",
          marginBottom: "0.75rem",
        }}
      >
        MODULE {mod.num}
      </div>

      {/* Icon */}
      <div
        style={{
          width: "40px",
          height: "40px",
          borderRadius: "8px",
          background: `${mod.color}12`,
          border: `1px solid ${mod.color}25`,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          marginBottom: "1rem",
          transition: "background 0.2s ease",
        }}
      >
        <Icon style={{ width: "18px", height: "18px", color: mod.color }} />
      </div>

      <div
        style={{
          fontFamily: "'Space Grotesk', sans-serif",
          fontWeight: 700,
          fontSize: "1rem",
          color: "#E8EDF5",
          marginBottom: "0.2rem",
        }}
      >
        {mod.title}
      </div>
      <div
        style={{
          fontFamily: "'JetBrains Mono', monospace",
          fontSize: "0.7rem",
          color: mod.color,
          letterSpacing: "0.04em",
          marginBottom: "0.75rem",
        }}
      >
        {mod.subtitle}
      </div>
      <p
        style={{
          fontFamily: "'DM Sans', sans-serif",
          fontSize: "0.85rem",
          color: "rgba(232, 237, 245, 0.5)",
          lineHeight: 1.6,
        }}
      >
        {mod.desc}
      </p>
    </div>
  );
}

export default function ModulesSection() {
  return (
    <section id="modules" style={{ padding: "6rem 0", background: "#080C14" }}>
      <div style={{ width: "100%", height: "1px", background: "linear-gradient(90deg, transparent, rgba(0, 255, 136, 0.3), transparent)", marginBottom: "6rem" }} />

      <div className="container">
        {/* Header */}
        <div style={{ textAlign: "center", marginBottom: "3.5rem" }}>
          <div
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: "0.5rem",
              background: "rgba(0, 212, 255, 0.08)",
              border: "1px solid rgba(0, 212, 255, 0.2)",
              borderRadius: "4px",
              padding: "0.25rem 0.75rem",
              marginBottom: "1rem",
            }}
          >
            <span style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: "0.7rem", color: "#00D4FF", letterSpacing: "0.08em", textTransform: "uppercase" }}>
              Core Platform Modules
            </span>
          </div>
          <h2
            style={{
              fontFamily: "'Space Grotesk', sans-serif",
              fontWeight: 700,
              fontSize: "clamp(2rem, 4vw, 2.75rem)",
              color: "#E8EDF5",
              letterSpacing: "-0.02em",
              marginBottom: "1rem",
            }}
          >
            19 Modules. One Platform.{" "}
            <span
              style={{
                background: "linear-gradient(135deg, #00D4FF, #00FF88)",
                WebkitBackgroundClip: "text",
                WebkitTextFillColor: "transparent",
                backgroundClip: "text",
              }}
            >
              Zero Manual Work.
            </span>
          </h2>
          <p
            style={{
              fontFamily: "'DM Sans', sans-serif",
              fontSize: "1.0625rem",
              color: "rgba(232, 237, 245, 0.55)",
              maxWidth: "600px",
              margin: "0 auto",
              lineHeight: 1.65,
            }}
          >
            Every module is purpose-built to replace a specific operational role in your healthcare organization — controlled, auditable, and live in days.
          </p>
        </div>

        {/* Modules grid */}
        <div className="modules-grid">
          {modules.map((mod, i) => (
            <ModuleCard key={mod.num} mod={mod} index={i} />
          ))}
        </div>
      </div>

      <style>{`
        .modules-grid {
          display: grid;
          grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
          gap: 1rem;
        }
        @media (max-width: 480px) {
          .modules-grid {
            grid-template-columns: 1fr !important;
          }
        }
      `}</style>
    </section>
  );
}
