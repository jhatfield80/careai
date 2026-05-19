/*
 * SecuritySection — ClinicAI by Hatty
 * HIPAA compliance and security features
 * Responsive: stacked on tablet/mobile, badges wrap on small screens
 */

import { useEffect, useRef, useState } from "react";
import { Shield, Lock, UserCheck, ToggleRight, FileText, Users } from "lucide-react";

const SECURITY_IMG = "https://d2xsxph8kpxj0f.cloudfront.net/310519663422040646/AAjnaEkxKHJJPCphBoEeUs/clinicai-security-ZZ7gUa4jBSW93kzXJW3kGJ.webp";

const securityFeatures = [
  { icon: Shield, title: "HIPAA-Aware Architecture", desc: "Designed specifically for healthcare and regulated industries", color: "#00D4FF" },
  { icon: Lock, title: "Encrypted Credential Storage", desc: "All integration credentials stored and transmitted securely", color: "#00FF88" },
  { icon: UserCheck, title: "Human-In-The-Loop Controls", desc: "AI agents require human approval for sensitive clinical actions", color: "#00D4FF" },
  { icon: ToggleRight, title: "Granular Agent Control", desc: "Each agent can be paused independently at any time", color: "#00FF88" },
  { icon: FileText, title: "Full Audit Logs", desc: "Every AI action, every human approval, every system event — logged", color: "#00D4FF" },
  { icon: Users, title: "Role-Based Access", desc: "Users see only what their role permits — clinical, billing, executive", color: "#00FF88" },
];

export default function SecuritySection() {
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
    <section id="security" style={{ padding: "6rem 0", background: "#080C14" }} ref={ref}>
      <div style={{ width: "100%", height: "1px", background: "linear-gradient(90deg, transparent, rgba(0, 212, 255, 0.3), transparent)", marginBottom: "6rem" }} />

      <div className="container">
        <div className="security-grid">
          {/* Left: Image + badges */}
          <div
            style={{
              opacity: visible ? 1 : 0,
              transform: visible ? "translateX(0)" : "translateX(-24px)",
              transition: "opacity 0.6s cubic-bezier(0.23, 1, 0.32, 1), transform 0.6s cubic-bezier(0.23, 1, 0.32, 1)",
            }}
          >
            <div
              style={{
                borderRadius: "12px",
                overflow: "hidden",
                border: "1px solid rgba(0, 212, 255, 0.12)",
                boxShadow: "0 24px 80px rgba(0, 0, 0, 0.5), 0 0 60px rgba(0, 212, 255, 0.06)",
                marginBottom: "1.5rem",
              }}
            >
              <img src={SECURITY_IMG} alt="HIPAA Security" style={{ width: "100%", display: "block" }} />
            </div>

            {/* Compliance badges — wrap on small screens */}
            <div className="security-badges">
              {[
                { label: "HIPAA", sub: "Aware Design", color: "#00D4FF", bg: "rgba(0, 212, 255, 0.05)", border: "rgba(0, 212, 255, 0.15)" },
                { label: "AES-256", sub: "Encryption", color: "#00FF88", bg: "rgba(0, 255, 136, 0.05)", border: "rgba(0, 255, 136, 0.15)" },
                { label: "RBAC", sub: "Role-Based Access", color: "#00D4FF", bg: "rgba(0, 212, 255, 0.05)", border: "rgba(0, 212, 255, 0.15)" },
              ].map((badge) => (
                <div
                  key={badge.label}
                  style={{
                    flex: "1 1 80px",
                    padding: "1rem 0.75rem",
                    background: badge.bg,
                    border: `1px solid ${badge.border}`,
                    borderRadius: "8px",
                    textAlign: "center",
                  }}
                >
                  <div style={{ fontFamily: "'JetBrains Mono', monospace", fontWeight: 700, fontSize: "1.1rem", color: badge.color }}>
                    {badge.label}
                  </div>
                  <div style={{ fontFamily: "'DM Sans', sans-serif", fontSize: "0.7rem", color: "rgba(232, 237, 245, 0.4)", marginTop: "0.25rem" }}>
                    {badge.sub}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Right: Features */}
          <div
            style={{
              opacity: visible ? 1 : 0,
              transform: visible ? "translateX(0)" : "translateX(24px)",
              transition: "opacity 0.6s cubic-bezier(0.23, 1, 0.32, 1) 0.15s, transform 0.6s cubic-bezier(0.23, 1, 0.32, 1) 0.15s",
            }}
          >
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
                Security & Compliance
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
              Built for{" "}
              <span
                style={{
                  background: "linear-gradient(135deg, #00D4FF, #00FF88)",
                  WebkitBackgroundClip: "text",
                  WebkitTextFillColor: "transparent",
                  backgroundClip: "text",
                }}
              >
                Regulated Healthcare
              </span>{" "}
              Environments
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
              No black boxes. No hidden actions. Every AI decision is logged, reviewable, and — where needed — held for human approval before execution.
            </p>

            <div style={{ display: "flex", flexDirection: "column", gap: "0.875rem" }}>
              {securityFeatures.map((feature, i) => {
                const Icon = feature.icon;
                return (
                  <div
                    key={feature.title}
                    style={{
                      display: "flex",
                      gap: "1rem",
                      alignItems: "flex-start",
                      padding: "0.875rem 1rem",
                      background: "rgba(15, 20, 32, 0.5)",
                      border: "1px solid rgba(255, 255, 255, 0.05)",
                      borderRadius: "8px",
                      opacity: visible ? 1 : 0,
                      transform: visible ? "translateX(0)" : "translateX(16px)",
                      transition: `opacity 0.5s cubic-bezier(0.23, 1, 0.32, 1) ${0.2 + i * 0.06}s, transform 0.5s cubic-bezier(0.23, 1, 0.32, 1) ${0.2 + i * 0.06}s`,
                    }}
                  >
                    <div
                      style={{
                        width: "34px",
                        height: "34px",
                        borderRadius: "8px",
                        background: `${feature.color}10`,
                        border: `1px solid ${feature.color}20`,
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        flexShrink: 0,
                      }}
                    >
                      <Icon style={{ width: "15px", height: "15px", color: feature.color }} />
                    </div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontFamily: "'Space Grotesk', sans-serif", fontWeight: 600, fontSize: "0.875rem", color: "#E8EDF5", marginBottom: "0.2rem" }}>
                        {feature.title}
                      </div>
                      <div style={{ fontFamily: "'DM Sans', sans-serif", fontSize: "0.8rem", color: "rgba(232, 237, 245, 0.45)" }}>
                        {feature.desc}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      <style>{`
        .security-grid {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 4rem;
          align-items: center;
        }
        .security-badges {
          display: flex;
          gap: 0.75rem;
          flex-wrap: wrap;
        }
        @media (max-width: 1023px) {
          .security-grid {
            grid-template-columns: 1fr !important;
            gap: 2.5rem !important;
          }
        }
        @media (max-width: 400px) {
          .security-badges {
            flex-direction: column;
          }
        }
      `}</style>
    </section>
  );
}
