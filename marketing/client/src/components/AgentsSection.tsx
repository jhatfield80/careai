/*
 * AgentsSection — ClinicAI by Hatty
 * AI Agents control panel with toggle visualization
 */

import { useEffect, useRef, useState } from "react";
import { Mail, RefreshCw, Phone, Eye, Shield, CheckCircle } from "lucide-react";

const AGENTS_IMG = "https://d2xsxph8kpxj0f.cloudfront.net/310519663422040646/AAjnaEkxKHJJPCphBoEeUs/clinicai-ai-agents-EqEBeSg5uEhR5PHBR9KmfB.webp";

const agents = [
  {
    icon: Mail,
    name: "Intake Email Agent",
    desc: "Reads and processes incoming referral emails every 3 minutes",
    status: "active",
    metric: "Every 3 min",
    metricLabel: "Poll interval",
    color: "#00D4FF",
  },
  {
    icon: RefreshCw,
    name: "Monday.com Sync Agent",
    desc: "Syncs project boards every 5 minutes across 12 boards and 102+ items",
    status: "active",
    metric: "102+ items",
    metricLabel: "Across 12 boards",
    color: "#00FF88",
  },
  {
    icon: Phone,
    name: "Scheduling Agent",
    desc: "Makes outbound patient calls using AI voice synthesis (Twilio + ElevenLabs)",
    status: "active",
    metric: "AI Voice",
    metricLabel: "ElevenLabs + Twilio",
    color: "#00D4FF",
  },
];

const oversightFeatures = [
  { icon: Eye, label: "Open Escalations", desc: "Issues flagged for human decision" },
  { icon: CheckCircle, label: "Approval Queue", desc: "AI actions pending sign-off" },
  { icon: Shield, label: "Full Audit Trail", desc: "Every action timestamped & logged" },
];

export default function AgentsSection() {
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
    <section style={{ padding: "6rem 0", background: "#080C14" }} ref={ref}>
      <div style={{ width: "100%", height: "1px", background: "linear-gradient(90deg, transparent, rgba(0, 212, 255, 0.3), transparent)", marginBottom: "6rem" }} />

      <div className="container">
        {/* Header */}
        <div style={{ textAlign: "center", marginBottom: "3.5rem" }}>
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
              AI Agents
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
            Your{" "}
            <span
              style={{
                background: "linear-gradient(135deg, #00FF88, #00D4FF)",
                WebkitBackgroundClip: "text",
                WebkitTextFillColor: "transparent",
                backgroundClip: "text",
              }}
            >
              Digital Workforce
            </span>{" "}
            Control Panel
          </h2>
          <p
            style={{
              fontFamily: "'DM Sans', sans-serif",
              fontSize: "1.0625rem",
              color: "rgba(232, 237, 245, 0.55)",
              maxWidth: "560px",
              margin: "0 auto",
              lineHeight: 1.65,
            }}
          >
            Deploy, monitor, and control every AI agent in your organization. Safety-first design — agents paused by default, enabled one at a time.
          </p>
        </div>

        <div className="agents-grid">
          {/* Left: Agent cards */}
          <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
            {agents.map((agent, i) => {
              const Icon = agent.icon;
              return (
                <div
                  key={agent.name}
                  style={{
                    background: "rgba(15, 20, 32, 0.7)",
                    border: "1px solid rgba(255, 255, 255, 0.06)",
                    borderRadius: "10px",
                    padding: "1.5rem",
                    display: "flex",
                    gap: "1.25rem",
                    alignItems: "flex-start",
                    opacity: visible ? 1 : 0,
                    transform: visible ? "translateY(0)" : "translateY(20px)",
                    transition: `opacity 0.5s cubic-bezier(0.23, 1, 0.32, 1) ${i * 100}ms, transform 0.5s cubic-bezier(0.23, 1, 0.32, 1) ${i * 100}ms`,
                  }}
                >
                  {/* Icon */}
                  <div
                    style={{
                      width: "48px",
                      height: "48px",
                      borderRadius: "10px",
                      background: `${agent.color}12`,
                      border: `1px solid ${agent.color}25`,
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      flexShrink: 0,
                    }}
                  >
                    <Icon style={{ width: "22px", height: "22px", color: agent.color }} />
                  </div>

                  {/* Content */}
                  <div style={{ flex: 1 }}>
                    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "0.375rem" }}>
                      <div style={{ fontFamily: "'Space Grotesk', sans-serif", fontWeight: 600, fontSize: "0.9375rem", color: "#E8EDF5" }}>
                        {agent.name}
                      </div>
                      {/* Toggle */}
                      <div
                        style={{
                          display: "flex",
                          alignItems: "center",
                          gap: "0.5rem",
                        }}
                      >
                        <span style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: "0.65rem", color: "#00FF88", letterSpacing: "0.06em" }}>
                          ACTIVE
                        </span>
                        <div
                          style={{
                            width: "36px",
                            height: "20px",
                            borderRadius: "10px",
                            background: "rgba(0, 255, 136, 0.2)",
                            border: "1px solid rgba(0, 255, 136, 0.4)",
                            position: "relative",
                            cursor: "pointer",
                          }}
                        >
                          <div
                            style={{
                              position: "absolute",
                              right: "3px",
                              top: "3px",
                              width: "12px",
                              height: "12px",
                              borderRadius: "50%",
                              background: "#00FF88",
                              boxShadow: "0 0 6px rgba(0, 255, 136, 0.6)",
                            }}
                          />
                        </div>
                      </div>
                    </div>
                    <div style={{ fontFamily: "'DM Sans', sans-serif", fontSize: "0.85rem", color: "rgba(232, 237, 245, 0.5)", lineHeight: 1.55, marginBottom: "0.75rem" }}>
                      {agent.desc}
                    </div>
                    <div style={{ display: "flex", gap: "1rem" }}>
                      <div>
                        <div style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: "0.8rem", color: agent.color, fontWeight: 700 }}>
                          {agent.metric}
                        </div>
                        <div style={{ fontFamily: "'DM Sans', sans-serif", fontSize: "0.7rem", color: "rgba(232, 237, 245, 0.35)" }}>
                          {agent.metricLabel}
                        </div>
                      </div>
                      <div style={{ display: "flex", alignItems: "center", gap: "0.35rem" }}>
                        <span
                          style={{
                            width: "6px",
                            height: "6px",
                            borderRadius: "50%",
                            background: "#00FF88",
                            display: "inline-block",
                            animation: "pulse-dot 2s ease-in-out infinite",
                          }}
                        />
                        <span style={{ fontFamily: "'DM Sans', sans-serif", fontSize: "0.75rem", color: "rgba(232, 237, 245, 0.4)" }}>
                          Running
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Right: Image + Oversight features */}
          <div
            style={{
              opacity: visible ? 1 : 0,
              transform: visible ? "translateX(0)" : "translateX(24px)",
              transition: "opacity 0.6s cubic-bezier(0.23, 1, 0.32, 1) 0.2s, transform 0.6s cubic-bezier(0.23, 1, 0.32, 1) 0.2s",
            }}
          >
            {/* Image */}
            <div
              style={{
                borderRadius: "10px",
                overflow: "hidden",
                border: "1px solid rgba(0, 212, 255, 0.1)",
                marginBottom: "1.5rem",
                boxShadow: "0 16px 60px rgba(0, 0, 0, 0.5)",
              }}
            >
              <img src={AGENTS_IMG} alt="AI Agents Network" style={{ width: "100%", display: "block" }} />
            </div>

            {/* Oversight features */}
            <div
              style={{
                background: "rgba(15, 20, 32, 0.7)",
                border: "1px solid rgba(255, 255, 255, 0.06)",
                borderRadius: "10px",
                padding: "1.25rem",
              }}
            >
              <div style={{ fontFamily: "'Space Grotesk', sans-serif", fontWeight: 600, fontSize: "0.875rem", color: "#E8EDF5", marginBottom: "1rem" }}>
                Human Oversight Controls
              </div>
              <div style={{ display: "flex", flexDirection: "column", gap: "0.75rem" }}>
                {oversightFeatures.map((f) => {
                  const Icon = f.icon;
                  return (
                    <div key={f.label} style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
                      <div
                        style={{
                          width: "32px",
                          height: "32px",
                          borderRadius: "6px",
                          background: "rgba(0, 212, 255, 0.08)",
                          border: "1px solid rgba(0, 212, 255, 0.15)",
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          flexShrink: 0,
                        }}
                      >
                        <Icon style={{ width: "14px", height: "14px", color: "#00D4FF" }} />
                      </div>
                      <div>
                        <div style={{ fontFamily: "'Space Grotesk', sans-serif", fontWeight: 600, fontSize: "0.8rem", color: "#E8EDF5" }}>
                          {f.label}
                        </div>
                        <div style={{ fontFamily: "'DM Sans', sans-serif", fontSize: "0.75rem", color: "rgba(232, 237, 245, 0.4)" }}>
                          {f.desc}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </div>

      <style>{`
        .agents-grid {
          display: grid;
          grid-template-columns: 1.2fr 1fr;
          gap: 3rem;
          align-items: start;
        }
        @media (max-width: 1023px) {
          .agents-grid {
            grid-template-columns: 1fr !important;
            gap: 2rem !important;
          }
        }
      `}</style>
    </section>
  );
}
