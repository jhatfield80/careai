/*
 * WhatItReplacesSection — ClinicAI by Hatty
 * Shows the roles ClinicAI replaces with AI agents
 */

import { useEffect, useRef, useState } from "react";
import { Mail, Calendar, ClipboardList, GitBranch, Shield, BarChart2, Users } from "lucide-react";

const replacements = [
  {
    icon: Mail,
    role: "Intake Coordinators",
    description: "AI reads, parses, and routes incoming emails, faxes, and referrals automatically",
    color: "#00D4FF",
  },
  {
    icon: Calendar,
    role: "Scheduling Staff",
    description: "AI calls patients, confirms appointments, and drops voicemails without human involvement",
    color: "#00FF88",
  },
  {
    icon: ClipboardList,
    role: "Case Managers",
    description: "AI tracks all post-visit orders, labs, radiology, and follow-ups in a single dashboard",
    color: "#00D4FF",
  },
  {
    icon: GitBranch,
    role: "Referral Coordinators",
    description: "AI moves referrals through a 15-stage pipeline with zero manual data entry",
    color: "#00FF88",
  },
  {
    icon: Shield,
    role: "Insurance Verifiers",
    description: "Integrated with Availity for real-time payer connectivity and eligibility checks",
    color: "#00D4FF",
  },
  {
    icon: BarChart2,
    role: "Reporting Analysts",
    description: "Real-time dashboards auto-generate performance metrics, pipeline breakdowns, and agent summaries",
    color: "#00FF88",
  },
  {
    icon: Users,
    role: "Administrative Staff",
    description: "Expense tracking, project management, staff directory, and payroll visibility — all automated",
    color: "#00D4FF",
  },
];

function ReplaceCard({ item, index }: { item: typeof replacements[0]; index: number }) {
  const [visible, setVisible] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => { if (entry.isIntersecting) setVisible(true); },
      { threshold: 0.15 }
    );
    if (ref.current) observer.observe(ref.current);
    return () => observer.disconnect();
  }, []);

  const Icon = item.icon;

  return (
    <div
      ref={ref}
      style={{
        display: "flex",
        gap: "1rem",
        padding: "1.25rem",
        background: "rgba(15, 20, 32, 0.5)",
        border: "1px solid rgba(255, 255, 255, 0.05)",
        borderRadius: "8px",
        opacity: visible ? 1 : 0,
        transform: visible ? "translateX(0)" : "translateX(-20px)",
        transition: `opacity 0.5s cubic-bezier(0.23, 1, 0.32, 1) ${index * 60}ms, transform 0.5s cubic-bezier(0.23, 1, 0.32, 1) ${index * 60}ms`,
        cursor: "default",
      }}
      onMouseEnter={(e) => {
        (e.currentTarget as HTMLElement).style.borderColor = `${item.color}30`;
        (e.currentTarget as HTMLElement).style.background = `rgba(15, 20, 32, 0.8)`;
      }}
      onMouseLeave={(e) => {
        (e.currentTarget as HTMLElement).style.borderColor = "rgba(255, 255, 255, 0.05)";
        (e.currentTarget as HTMLElement).style.background = "rgba(15, 20, 32, 0.5)";
      }}
    >
      <div
        style={{
          width: "44px",
          height: "44px",
          borderRadius: "8px",
          background: `${item.color}12`,
          border: `1px solid ${item.color}25`,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          flexShrink: 0,
        }}
      >
        <Icon style={{ width: "20px", height: "20px", color: item.color }} />
      </div>
      <div>
        <div
          style={{
            fontFamily: "'Space Grotesk', sans-serif",
            fontWeight: 600,
            fontSize: "0.9375rem",
            color: "#E8EDF5",
            marginBottom: "0.25rem",
          }}
        >
          {item.role}
        </div>
        <div
          style={{
            fontFamily: "'DM Sans', sans-serif",
            fontSize: "0.85rem",
            color: "rgba(232, 237, 245, 0.5)",
            lineHeight: 1.55,
          }}
        >
          {item.description}
        </div>
      </div>
    </div>
  );
}

export default function WhatItReplacesSection() {
  return (
    <section style={{ padding: "6rem 0", background: "rgba(10, 14, 22, 0.8)" }}>
      <div className="container">
        <div className="replace-grid">
          {/* Left: Header */}
          <div className="replace-sticky" style={{ position: "sticky", top: "6rem" }}>
            <div
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "0.5rem",
                background: "rgba(0, 255, 136, 0.08)",
                border: "1px solid rgba(0, 255, 136, 0.2)",
                borderRadius: "4px",
                padding: "0.25rem 0.75rem",
                marginBottom: "1rem",
              }}
            >
              <span
                style={{
                  fontFamily: "'JetBrains Mono', monospace",
                  fontSize: "0.7rem",
                  color: "#00FF88",
                  letterSpacing: "0.08em",
                  textTransform: "uppercase",
                }}
              >
                What ClinicAI Replaces
              </span>
            </div>
            <h2
              style={{
                fontFamily: "'Space Grotesk', sans-serif",
                fontWeight: 700,
                fontSize: "clamp(1.875rem, 3.5vw, 2.5rem)",
                color: "#E8EDF5",
                letterSpacing: "-0.02em",
                lineHeight: 1.15,
                marginBottom: "1.25rem",
              }}
            >
              Designed to{" "}
              <span
                style={{
                  background: "linear-gradient(135deg, #00FF88, #00D4FF)",
                  WebkitBackgroundClip: "text",
                  WebkitTextFillColor: "transparent",
                  backgroundClip: "text",
                }}
              >
                Replace or Dramatically Reduce
              </span>{" "}
              Headcount
            </h2>
            <p
              style={{
                fontFamily: "'DM Sans', sans-serif",
                fontSize: "1rem",
                color: "rgba(232, 237, 245, 0.55)",
                lineHeight: 1.65,
                marginBottom: "2rem",
              }}
            >
              ClinicAI by Hatty is purpose-built to automate the most labor-intensive roles in healthcare operations — permanently, reliably, and at a fraction of the cost.
            </p>

            {/* Stats */}
            <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
              <div
                style={{
                  padding: "1rem",
                  background: "rgba(0, 212, 255, 0.05)",
                  border: "1px solid rgba(0, 212, 255, 0.12)",
                  borderRadius: "6px",
                }}
              >
                <div
                  style={{
                    fontFamily: "'JetBrains Mono', monospace",
                    fontWeight: 700,
                    fontSize: "1.75rem",
                    color: "#00D4FF",
                  }}
                >
                  1–3
                </div>
                <div style={{ fontFamily: "'DM Sans', sans-serif", fontSize: "0.8rem", color: "rgba(232, 237, 245, 0.5)" }}>
                  FTE roles replaced per location
                </div>
              </div>
              <div
                style={{
                  padding: "1rem",
                  background: "rgba(0, 255, 136, 0.05)",
                  border: "1px solid rgba(0, 255, 136, 0.12)",
                  borderRadius: "6px",
                }}
              >
                <div
                  style={{
                    fontFamily: "'JetBrains Mono', monospace",
                    fontWeight: 700,
                    fontSize: "1.75rem",
                    color: "#00FF88",
                  }}
                >
                  24/7
                </div>
                <div style={{ fontFamily: "'DM Sans', sans-serif", fontSize: "0.8rem", color: "rgba(232, 237, 245, 0.5)" }}>
                  Always-on AI agents
                </div>
              </div>
            </div>
          </div>

          {/* Right: Cards */}
          <div style={{ display: "flex", flexDirection: "column", gap: "0.75rem" }}>
            {replacements.map((item, i) => (
              <ReplaceCard key={item.role} item={item} index={i} />
            ))}
          </div>
        </div>
      </div>

      <style>{`
        .replace-grid {
          display: grid;
          grid-template-columns: 1fr 1.6fr;
          gap: 4rem;
          align-items: start;
        }
        @media (max-width: 1023px) {
          .replace-grid {
            grid-template-columns: 1fr !important;
            gap: 2.5rem !important;
          }
          .replace-sticky {
            position: static !important;
          }
        }
      `}</style>
    </section>
  );
}
