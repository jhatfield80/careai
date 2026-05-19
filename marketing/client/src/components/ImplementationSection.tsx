/*
 * ImplementationSection — ClinicAI by Hatty
 * Onboarding path and technical specs
 * Responsive: specs table stacks on mobile, steps always readable
 */

import { useEffect, useRef, useState } from "react";
import { Plug, Bot, Eye, BarChart3, TrendingUp } from "lucide-react";

const steps = [
  {
    num: "01",
    icon: Plug,
    title: "Connect Your Integrations",
    desc: "Microsoft Graph, CareStitch, Monday.com, Availity, and more — all credentials encrypted and stored securely.",
    color: "#00D4FF",
  },
  {
    num: "02",
    icon: Bot,
    title: "Configure Your AI Agents",
    desc: "Set up Intake, Scheduling, and Sync agents with your organization's specific workflows and scripts.",
    color: "#00FF88",
  },
  {
    num: "03",
    icon: Eye,
    title: "Enable & Monitor",
    desc: "Enable agents one at a time and monitor every action via the Human Oversight module.",
    color: "#00D4FF",
  },
  {
    num: "04",
    icon: BarChart3,
    title: "Review ROI in Real Time",
    desc: "Watch savings, efficiency gains, and time reclaimed appear on the Enhanced Dashboard immediately.",
    color: "#00FF88",
  },
  {
    num: "05",
    icon: TrendingUp,
    title: "Scale Additional Agents",
    desc: "As confidence and results grow, expand AI coverage across more roles and locations.",
    color: "#00D4FF",
  },
];

const specs = [
  { label: "Platform", value: "ClinicAI by Hatty" },
  { label: "Deployment", value: "Cloud-hosted SaaS" },
  { label: "EHR Integrations", value: "CareStitch, Athenahealth, Epic FHIR, AdvancedMD" },
  { label: "Workflow Engine", value: "n8n" },
  { label: "AI Engine", value: "OpenAI (GPT-4 class, OCR, NLP)" },
  { label: "Voice AI", value: "ElevenLabs (natural voice synthesis)" },
  { label: "Telephony", value: "Twilio (SMS + voice calls)" },
  { label: "Faxing", value: "SRFax (HIPAA-compliant)" },
  { label: "Insurance Verification", value: "Availity" },
  { label: "UI", value: "Dark-mode, responsive, real-time web dashboard" },
  { label: "Security", value: "Encrypted credentials, role-based access, full audit logs" },
  { label: "Compliance", value: "HIPAA-aware design" },
];

export default function ImplementationSection() {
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
        {/* Implementation */}
        <div style={{ marginBottom: "5rem" }}>
          <div style={{ textAlign: "center", marginBottom: "3rem" }}>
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
                Implementation & Onboarding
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
              Live in{" "}
              <span
                style={{
                  background: "linear-gradient(135deg, #00D4FF, #00FF88)",
                  WebkitBackgroundClip: "text",
                  WebkitTextFillColor: "transparent",
                  backgroundClip: "text",
                }}
              >
                Days, Not Months
              </span>
            </h2>
            <p
              style={{
                fontFamily: "'DM Sans', sans-serif",
                fontSize: "clamp(0.9375rem, 2vw, 1.0625rem)",
                color: "rgba(232, 237, 245, 0.55)",
                maxWidth: "560px",
                margin: "0 auto",
                lineHeight: 1.65,
              }}
            >
              Most organizations are live with core AI agents running within days. A built-in Tutorial module walks your team through every configuration step.
            </p>
          </div>

          {/* Steps */}
          <div style={{ display: "flex", flexDirection: "column", gap: "0" }}>
            {steps.map((step, i) => {
              const Icon = step.icon;
              return (
                <div
                  key={step.num}
                  style={{
                    display: "flex",
                    gap: "1.25rem",
                    alignItems: "flex-start",
                    opacity: visible ? 1 : 0,
                    transform: visible ? "translateX(0)" : "translateX(-20px)",
                    transition: `opacity 0.5s cubic-bezier(0.23, 1, 0.32, 1) ${i * 100}ms, transform 0.5s cubic-bezier(0.23, 1, 0.32, 1) ${i * 100}ms`,
                    maxWidth: "720px",
                    margin: "0 auto",
                    width: "100%",
                  }}
                >
                  {/* Left: Icon + line */}
                  <div style={{ display: "flex", flexDirection: "column", alignItems: "center", flexShrink: 0 }}>
                    <div
                      style={{
                        width: "44px",
                        height: "44px",
                        borderRadius: "50%",
                        background: `${step.color}12`,
                        border: `1px solid ${step.color}30`,
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        flexShrink: 0,
                      }}
                    >
                      <Icon style={{ width: "18px", height: "18px", color: step.color }} />
                    </div>
                    {i < steps.length - 1 && (
                      <div
                        style={{
                          width: "1px",
                          height: "36px",
                          background: `linear-gradient(to bottom, ${step.color}30, transparent)`,
                          margin: "4px 0",
                        }}
                      />
                    )}
                  </div>

                  {/* Right: Content */}
                  <div style={{ paddingTop: "0.625rem", paddingBottom: i < steps.length - 1 ? "1.25rem" : "0", flex: 1, minWidth: 0 }}>
                    <div style={{ display: "flex", alignItems: "center", gap: "0.75rem", marginBottom: "0.25rem" }}>
                      <span style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: "0.65rem", color: `${step.color}60`, letterSpacing: "0.1em" }}>
                        STEP {step.num}
                      </span>
                    </div>
                    <div style={{ fontFamily: "'Space Grotesk', sans-serif", fontWeight: 600, fontSize: "1rem", color: "#E8EDF5", marginBottom: "0.375rem" }}>
                      {step.title}
                    </div>
                    <p style={{ fontFamily: "'DM Sans', sans-serif", fontSize: "0.875rem", color: "rgba(232, 237, 245, 0.5)", lineHeight: 1.6 }}>
                      {step.desc}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Technical specs */}
        <div
          style={{
            opacity: visible ? 1 : 0,
            transform: visible ? "translateY(0)" : "translateY(20px)",
            transition: "opacity 0.6s cubic-bezier(0.23, 1, 0.32, 1) 0.3s, transform 0.6s cubic-bezier(0.23, 1, 0.32, 1) 0.3s",
          }}
        >
          <div style={{ textAlign: "center", marginBottom: "2rem" }}>
            <div
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "0.5rem",
                background: "rgba(0, 255, 136, 0.08)",
                border: "1px solid rgba(0, 255, 136, 0.2)",
                borderRadius: "4px",
                padding: "0.25rem 0.75rem",
                marginBottom: "0.75rem",
              }}
            >
              <span style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: "0.7rem", color: "#00FF88", letterSpacing: "0.08em", textTransform: "uppercase" }}>
                Technical Specifications
              </span>
            </div>
          </div>

          <div
            style={{
              background: "rgba(15, 20, 32, 0.6)",
              border: "1px solid rgba(255, 255, 255, 0.06)",
              borderRadius: "10px",
              overflow: "hidden",
              maxWidth: "800px",
              margin: "0 auto",
            }}
          >
            {specs.map((spec, i) => (
              <div
                key={spec.label}
                className="spec-row"
                style={{
                  borderBottom: i < specs.length - 1 ? "1px solid rgba(255, 255, 255, 0.04)" : "none",
                  transition: "background 0.15s ease",
                }}
                onMouseEnter={(e) => { (e.currentTarget as HTMLElement).style.background = "rgba(0, 212, 255, 0.03)"; }}
                onMouseLeave={(e) => { (e.currentTarget as HTMLElement).style.background = "transparent"; }}
              >
                <div className="spec-label" style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: "0.75rem", color: "rgba(232, 237, 245, 0.35)", letterSpacing: "0.04em" }}>
                  {spec.label}
                </div>
                <div className="spec-value" style={{ fontFamily: "'DM Sans', sans-serif", fontSize: "0.875rem", color: "rgba(232, 237, 245, 0.75)" }}>
                  {spec.value}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <style>{`
        .spec-row {
          display: grid;
          grid-template-columns: 180px 1fr;
          padding: 0.875rem 1.5rem;
          gap: 1rem;
        }
        @media (max-width: 600px) {
          .spec-row {
            grid-template-columns: 1fr !important;
            padding: 0.875rem 1rem !important;
            gap: 0.25rem !important;
          }
          .spec-label {
            font-size: 0.65rem !important;
            color: rgba(232, 237, 245, 0.3) !important;
            text-transform: uppercase;
            letter-spacing: 0.06em;
          }
          .spec-value {
            font-size: 0.85rem !important;
          }
        }
      `}</style>
    </section>
  );
}
