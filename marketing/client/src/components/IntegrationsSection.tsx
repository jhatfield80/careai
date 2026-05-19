/*
 * IntegrationsSection — ClinicAI by Hatty
 * Integration logos with scrolling ticker + responsive table
 * Responsive: table scrolls horizontally on mobile, ticker always full-width
 */

import { useEffect, useRef, useState } from "react";

const integrations = [
  { name: "CareStitch EHR", purpose: "Patient management, scheduling & care coordination", category: "Primary EHR" },
  { name: "Monday.com", purpose: "Project management & workflow boards", category: "Core" },
  { name: "Microsoft Graph", purpose: "Email & calendar (dedicated intake inbox)", category: "Core" },
  { name: "OpenAI", purpose: "AI document parsing, OCR extraction, NLP for chart review", category: "Core" },
  { name: "Athenahealth", purpose: "EHR and practice management platform", category: "Core" },
  { name: "Epic (FHIR)", purpose: "Epic EHR via FHIR API", category: "Core" },
  { name: "SRFax", purpose: "HIPAA-compliant outbound faxing of progress notes", category: "Core" },
  { name: "Availity", purpose: "Healthcare payer connectivity & insurance eligibility", category: "Core" },
  { name: "Twilio", purpose: "SMS & voice calls for patient scheduling and reminders", category: "Core" },
  { name: "ElevenLabs", purpose: "AI voice synthesis for scheduling calls", category: "Core" },
  { name: "Slybroadcast", purpose: "Voicemail drop service for appointment reminders", category: "Core" },
  { name: "AdvancedMD", purpose: "Legacy EHR support", category: "Core" },
];

const tickerItems = integrations.map(i => i.name);

export default function IntegrationsSection() {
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
    <section id="integrations" style={{ padding: "6rem 0", background: "rgba(10, 14, 22, 0.8)" }} ref={ref}>
      <div style={{ width: "100%", height: "1px", background: "linear-gradient(90deg, transparent, rgba(0, 255, 136, 0.3), transparent)", marginBottom: "6rem" }} />

      <div className="container">
        {/* Header */}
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
              Integrations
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
            Healthcare-Grade{" "}
            <span
              style={{
                background: "linear-gradient(135deg, #00D4FF, #00FF88)",
                WebkitBackgroundClip: "text",
                WebkitTextFillColor: "transparent",
                backgroundClip: "text",
              }}
            >
              Connectivity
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
            ClinicAI connects to the platforms your healthcare organization already uses. All credentials are encrypted and stored securely in compliance with industry standards.
          </p>
        </div>

        {/* Ticker */}
        <div
          style={{
            overflow: "hidden",
            marginBottom: "3rem",
            maskImage: "linear-gradient(90deg, transparent, black 10%, black 90%, transparent)",
            WebkitMaskImage: "linear-gradient(90deg, transparent, black 10%, black 90%, transparent)",
          }}
        >
          <div
            style={{
              display: "flex",
              gap: "1.5rem",
              width: "max-content",
              animation: "ticker-scroll 25s linear infinite",
            }}
          >
            {[...tickerItems, ...tickerItems].map((name, i) => (
              <div
                key={i}
                style={{
                  background: "rgba(15, 20, 32, 0.8)",
                  border: "1px solid rgba(255, 255, 255, 0.07)",
                  borderRadius: "6px",
                  padding: "0.625rem 1.25rem",
                  whiteSpace: "nowrap",
                  fontFamily: "'Space Grotesk', sans-serif",
                  fontWeight: 600,
                  fontSize: "0.875rem",
                  color: "rgba(232, 237, 245, 0.7)",
                  flexShrink: 0,
                }}
              >
                {name}
              </div>
            ))}
          </div>
        </div>

        {/* Integration table — horizontally scrollable on mobile */}
        <div
          style={{
            opacity: visible ? 1 : 0,
            transform: visible ? "translateY(0)" : "translateY(20px)",
            transition: "opacity 0.6s cubic-bezier(0.23, 1, 0.32, 1), transform 0.6s cubic-bezier(0.23, 1, 0.32, 1)",
          }}
        >
          {/* Desktop table */}
          <div className="integrations-table-desktop" style={{ overflowX: "auto" }}>
            <div
              style={{
                background: "rgba(15, 20, 32, 0.6)",
                border: "1px solid rgba(255, 255, 255, 0.06)",
                borderRadius: "10px",
                overflow: "hidden",
                minWidth: "600px",
              }}
            >
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "1fr 2fr 120px",
                  padding: "0.75rem 1.5rem",
                  background: "rgba(0, 212, 255, 0.04)",
                  borderBottom: "1px solid rgba(255, 255, 255, 0.06)",
                }}
              >
                <div style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: "0.7rem", color: "rgba(232, 237, 245, 0.35)", letterSpacing: "0.08em", textTransform: "uppercase" }}>Integration</div>
                <div style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: "0.7rem", color: "rgba(232, 237, 245, 0.35)", letterSpacing: "0.08em", textTransform: "uppercase" }}>Purpose</div>
                <div style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: "0.7rem", color: "rgba(232, 237, 245, 0.35)", letterSpacing: "0.08em", textTransform: "uppercase" }}>Category</div>
              </div>
              {integrations.map((integration, i) => (
                <div
                  key={integration.name}
                  style={{
                    display: "grid",
                    gridTemplateColumns: "1fr 2fr 120px",
                    padding: "0.875rem 1.5rem",
                    borderBottom: i < integrations.length - 1 ? "1px solid rgba(255, 255, 255, 0.04)" : "none",
                    transition: "background 0.15s ease",
                    cursor: "default",
                  }}
                  onMouseEnter={(e) => { (e.currentTarget as HTMLElement).style.background = "rgba(0, 212, 255, 0.03)"; }}
                  onMouseLeave={(e) => { (e.currentTarget as HTMLElement).style.background = "transparent"; }}
                >
                  <div style={{ fontFamily: "'Space Grotesk', sans-serif", fontWeight: 600, fontSize: "0.875rem", color: "#E8EDF5" }}>{integration.name}</div>
                  <div style={{ fontFamily: "'DM Sans', sans-serif", fontSize: "0.85rem", color: "rgba(232, 237, 245, 0.5)", paddingRight: "1rem" }}>{integration.purpose}</div>
                  <div>
                    <span style={{
                      fontFamily: "'JetBrains Mono', monospace",
                      fontSize: "0.65rem",
                      padding: "0.2rem 0.5rem",
                      borderRadius: "4px",
                      background: integration.category === "Primary EHR" ? "rgba(0, 255, 136, 0.1)" : "rgba(0, 212, 255, 0.08)",
                      border: `1px solid ${integration.category === "Primary EHR" ? "rgba(0, 255, 136, 0.25)" : "rgba(0, 212, 255, 0.2)"}`,
                      color: integration.category === "Primary EHR" ? "#00FF88" : "#00D4FF",
                      letterSpacing: "0.04em",
                    }}>
                      {integration.category}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Mobile cards */}
          <div className="integrations-cards-mobile">
            <div style={{ display: "flex", flexDirection: "column", gap: "0.75rem" }}>
              {integrations.map((integration) => (
                <div
                  key={integration.name}
                  style={{
                    background: "rgba(15, 20, 32, 0.6)",
                    border: "1px solid rgba(255, 255, 255, 0.06)",
                    borderRadius: "8px",
                    padding: "1rem",
                  }}
                >
                  <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "0.375rem" }}>
                    <div style={{ fontFamily: "'Space Grotesk', sans-serif", fontWeight: 600, fontSize: "0.875rem", color: "#E8EDF5" }}>
                      {integration.name}
                    </div>
                    <span style={{
                      fontFamily: "'JetBrains Mono', monospace",
                      fontSize: "0.6rem",
                      padding: "0.15rem 0.4rem",
                      borderRadius: "4px",
                      background: integration.category === "Primary EHR" ? "rgba(0, 255, 136, 0.1)" : "rgba(0, 212, 255, 0.08)",
                      border: `1px solid ${integration.category === "Primary EHR" ? "rgba(0, 255, 136, 0.25)" : "rgba(0, 212, 255, 0.2)"}`,
                      color: integration.category === "Primary EHR" ? "#00FF88" : "#00D4FF",
                      flexShrink: 0,
                      marginLeft: "0.5rem",
                    }}>
                      {integration.category}
                    </span>
                  </div>
                  <div style={{ fontFamily: "'DM Sans', sans-serif", fontSize: "0.8rem", color: "rgba(232, 237, 245, 0.5)", lineHeight: 1.5 }}>
                    {integration.purpose}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      <style>{`
        .integrations-cards-mobile { display: none; }
        @media (max-width: 767px) {
          .integrations-table-desktop { display: none; }
          .integrations-cards-mobile { display: block; }
        }
        @media (min-width: 768px) and (max-width: 1023px) {
          .integrations-table-desktop {
            overflow-x: auto;
          }
        }
      `}</style>
    </section>
  );
}
