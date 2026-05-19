/*
 * PipelineSection — ClinicAI by Hatty
 * Visual 15-stage referral pipeline
 */

import { useEffect, useRef, useState } from "react";
import { ArrowRight } from "lucide-react";

const stages = [
  { num: 1, label: "New Referrals", color: "#00D4FF" },
  { num: 2, label: "Intake Complete", color: "#00CCEE" },
  { num: 3, label: "Insurance Review", color: "#00C4E0" },
  { num: 4, label: "Pending Records", color: "#00BCD0" },
  { num: 5, label: "Needs GAP", color: "#00B4C0" },
  { num: 6, label: "Ready to Schedule", color: "#00ACAA" },
  { num: 7, label: "Contact Attempted", color: "#00A490" },
  { num: 8, label: "Scheduled", color: "#009C80" },
  { num: 9, label: "Reminder Sent", color: "#00FF88" },
  { num: 10, label: "Appointment Completed", color: "#00EE80" },
  { num: 11, label: "Review Pending", color: "#00DD78" },
  { num: 12, label: "Orders Detected", color: "#00CC70" },
  { num: 13, label: "Case Management", color: "#00BB68" },
  { num: 14, label: "Follow-up Scheduled", color: "#00AA60" },
  { num: 15, label: "Closed", color: "#00FF88" },
];

export default function PipelineSection() {
  const [visible, setVisible] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => { if (entry.isIntersecting) setVisible(true); },
      { threshold: 0.1 }
    );
    if (ref.current) observer.observe(ref.current);
    return () => observer.disconnect();
  }, []);

  return (
    <section style={{ padding: "6rem 0", background: "rgba(10, 14, 22, 0.8)" }}>
      <div style={{ width: "100%", height: "1px", background: "linear-gradient(90deg, transparent, rgba(0, 212, 255, 0.3), transparent)", marginBottom: "6rem" }} />

      <div className="container" ref={ref}>
        <div
          className="pipeline-grid"
        >
          {/* Left: Text */}
          <div
            style={{
              opacity: visible ? 1 : 0,
              transform: visible ? "translateX(0)" : "translateX(-24px)",
              transition: "opacity 0.6s cubic-bezier(0.23, 1, 0.32, 1), transform 0.6s cubic-bezier(0.23, 1, 0.32, 1)",
            }}
          >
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
              <span style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: "0.7rem", color: "#00FF88", letterSpacing: "0.08em", textTransform: "uppercase" }}>
                Referral Pipeline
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
              15-Stage Intelligent{" "}
              <span
                style={{
                  background: "linear-gradient(135deg, #00FF88, #00D4FF)",
                  WebkitBackgroundClip: "text",
                  WebkitTextFillColor: "transparent",
                  backgroundClip: "text",
                }}
              >
                Referral Tracking
              </span>
            </h2>
            <p
              style={{
                fontFamily: "'DM Sans', sans-serif",
                fontSize: "1rem",
                color: "rgba(232, 237, 245, 0.55)",
                lineHeight: 1.65,
                marginBottom: "1.5rem",
              }}
            >
              The pipeline module replaces your entire referral coordination team. Incoming referrals are automatically captured, categorized, and moved through a 15-stage workflow — all without human intervention.
            </p>

            <div
              style={{
                padding: "1.25rem",
                background: "rgba(0, 255, 136, 0.05)",
                border: "1px solid rgba(0, 255, 136, 0.12)",
                borderRadius: "6px",
                marginBottom: "1.5rem",
              }}
            >
              <div style={{ fontFamily: "'Space Grotesk', sans-serif", fontWeight: 600, fontSize: "0.9rem", color: "#00FF88", marginBottom: "0.25rem" }}>
                What this replaces
              </div>
              <div style={{ fontFamily: "'DM Sans', sans-serif", fontSize: "0.85rem", color: "rgba(232, 237, 245, 0.55)" }}>
                1–3 full-time referral coordinators per location
              </div>
            </div>

            <a
              href="#cta"
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "0.5rem",
                color: "#00D4FF",
                fontFamily: "'Space Grotesk', sans-serif",
                fontWeight: 600,
                fontSize: "0.9rem",
                textDecoration: "none",
                transition: "gap 0.2s ease",
              }}
              onMouseEnter={(e) => {
                (e.currentTarget as HTMLElement).style.gap = "0.75rem";
              }}
              onMouseLeave={(e) => {
                (e.currentTarget as HTMLElement).style.gap = "0.5rem";
              }}
            >
              See it in action <ArrowRight style={{ width: "16px", height: "16px" }} />
            </a>
          </div>

          {/* Right: Pipeline visual */}
          <div
            style={{
              opacity: visible ? 1 : 0,
              transform: visible ? "translateX(0)" : "translateX(24px)",
              transition: "opacity 0.6s cubic-bezier(0.23, 1, 0.32, 1) 0.15s, transform 0.6s cubic-bezier(0.23, 1, 0.32, 1) 0.15s",
            }}
          >
            <div
              style={{
                background: "rgba(15, 20, 32, 0.8)",
                border: "1px solid rgba(255, 255, 255, 0.06)",
                borderRadius: "12px",
                padding: "1.5rem",
                position: "relative",
                overflow: "hidden",
              }}
            >
              {/* Header */}
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "1.25rem" }}>
                <div style={{ fontFamily: "'Space Grotesk', sans-serif", fontWeight: 600, fontSize: "0.9rem", color: "#E8EDF5" }}>
                  Referral Pipeline
                </div>
                <div
                  style={{
                    fontFamily: "'JetBrains Mono', monospace",
                    fontSize: "0.65rem",
                    background: "rgba(0, 255, 136, 0.1)",
                    border: "1px solid rgba(0, 255, 136, 0.2)",
                    color: "#00FF88",
                    padding: "0.2rem 0.5rem",
                    borderRadius: "4px",
                    letterSpacing: "0.06em",
                  }}
                >
                  LIVE
                </div>
              </div>

              {/* Stages */}
              <div style={{ display: "flex", flexDirection: "column", gap: "0.5rem" }}>
                {stages.map((stage, i) => (
                  <div
                    key={stage.num}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: "0.75rem",
                      padding: "0.5rem 0.75rem",
                      background: "rgba(255, 255, 255, 0.02)",
                      borderRadius: "4px",
                      border: "1px solid rgba(255, 255, 255, 0.04)",
                      opacity: visible ? 1 : 0,
                      transform: visible ? "translateX(0)" : "translateX(16px)",
                      transition: `opacity 0.4s cubic-bezier(0.23, 1, 0.32, 1) ${0.2 + i * 0.04}s, transform 0.4s cubic-bezier(0.23, 1, 0.32, 1) ${0.2 + i * 0.04}s`,
                    }}
                  >
                    <div
                      style={{
                        width: "22px",
                        height: "22px",
                        borderRadius: "50%",
                        background: `${stage.color}15`,
                        border: `1px solid ${stage.color}40`,
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        flexShrink: 0,
                      }}
                    >
                      <span style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: "0.6rem", color: stage.color, fontWeight: 700 }}>
                        {stage.num}
                      </span>
                    </div>

                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontFamily: "'DM Sans', sans-serif", fontSize: "0.8rem", color: "rgba(232, 237, 245, 0.75)", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                        {stage.label}
                      </div>
                    </div>

                    {/* Progress bar */}
                    <div className="pipeline-progress-bar" style={{ width: "80px", height: "4px", background: "rgba(255,255,255,0.06)", borderRadius: "2px", flexShrink: 0 }}>
                      <div
                        style={{
                          height: "100%",
                          width: `${100 - (i * 6)}%`,
                          background: stage.color,
                          borderRadius: "2px",
                          opacity: 0.7,
                          transition: `width 0.8s cubic-bezier(0.23, 1, 0.32, 1) ${0.3 + i * 0.04}s`,
                        }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>

      <style>{`
        .pipeline-grid {
          display: grid;
          grid-template-columns: 1fr 1.4fr;
          gap: 4rem;
          align-items: center;
        }
        @media (max-width: 1023px) {
          .pipeline-grid {
            grid-template-columns: 1fr !important;
            gap: 2.5rem !important;
          }
        }
        @media (max-width: 480px) {
          .pipeline-progress-bar {
            display: none !important;
          }
        }
      `}</style>
    </section>
  );
}
