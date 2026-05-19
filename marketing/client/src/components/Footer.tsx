/*
 * Footer — ClinicAI by Hatty
 * Dark footer with links and branding
 */

import { Activity } from "lucide-react";

export default function Footer() {
  return (
    <footer
      style={{
        background: "rgba(6, 9, 16, 0.95)",
        borderTop: "1px solid rgba(255, 255, 255, 0.05)",
        padding: "3rem 0 2rem",
      }}
    >
      <div className="container">
        <div className="footer-grid">
          {/* Brand */}
          <div>
            <div style={{ display: "flex", alignItems: "center", gap: "0.625rem", marginBottom: "1rem" }}>
              <div
                style={{
                  width: "32px",
                  height: "32px",
                  borderRadius: "6px",
                  background: "linear-gradient(135deg, #00D4FF, #00FF88)",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <Activity style={{ width: "16px", height: "16px", color: "#080C14" }} />
              </div>
              <span
                style={{
                  fontFamily: "'Space Grotesk', sans-serif",
                  fontWeight: 700,
                  fontSize: "1rem",
                  color: "#E8EDF5",
                }}
              >
                ClinicAI{" "}
                <span style={{ fontWeight: 400, color: "#00D4FF", fontSize: "0.875rem" }}>by Hatty</span>
              </span>
            </div>
            <p
              style={{
                fontFamily: "'DM Sans', sans-serif",
                fontSize: "0.875rem",
                color: "rgba(232, 237, 245, 0.4)",
                lineHeight: 1.65,
                maxWidth: "280px",
              }}
            >
              Enterprise AI Automation Platform for Healthcare Operations. Built to automate the work. Designed to give you control.
            </p>
            <div style={{ marginTop: "1rem" }}>
              <a
                href="https://cliniqai.hattysites.com"
                target="_blank"
                rel="noopener noreferrer"
                style={{
                  fontFamily: "'JetBrains Mono', monospace",
                  fontSize: "0.7rem",
                  color: "#00D4FF",
                  textDecoration: "none",
                  letterSpacing: "0.04em",
                }}
              >
                cliniqai.hattysites.com
              </a>
            </div>
          </div>

          {/* Platform */}
          <div>
            <div style={{ fontFamily: "'Space Grotesk', sans-serif", fontWeight: 600, fontSize: "0.8rem", color: "rgba(232, 237, 245, 0.5)", letterSpacing: "0.06em", textTransform: "uppercase", marginBottom: "1rem" }}>
              Platform
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: "0.625rem" }}>
              {["Dashboard", "Referral Pipeline", "AI Agents", "Integrations", "Reporting"].map((item) => (
                <a
                  key={item}
                  href="#modules"
                  style={{
                    fontFamily: "'DM Sans', sans-serif",
                    fontSize: "0.875rem",
                    color: "rgba(232, 237, 245, 0.45)",
                    textDecoration: "none",
                    transition: "color 0.2s ease",
                  }}
                  onMouseEnter={(e) => { (e.target as HTMLElement).style.color = "#E8EDF5"; }}
                  onMouseLeave={(e) => { (e.target as HTMLElement).style.color = "rgba(232, 237, 245, 0.45)"; }}
                >
                  {item}
                </a>
              ))}
            </div>
          </div>

          {/* Use Cases */}
          <div>
            <div style={{ fontFamily: "'Space Grotesk', sans-serif", fontWeight: 600, fontSize: "0.8rem", color: "rgba(232, 237, 245, 0.5)", letterSpacing: "0.06em", textTransform: "uppercase", marginBottom: "1rem" }}>
              Use Cases
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: "0.625rem" }}>
              {["Home Health Agencies", "Medical Practices", "Specialty Care", "Health Systems", "Staffing Orgs"].map((item) => (
                <a
                  key={item}
                  href="#who"
                  style={{
                    fontFamily: "'DM Sans', sans-serif",
                    fontSize: "0.875rem",
                    color: "rgba(232, 237, 245, 0.45)",
                    textDecoration: "none",
                    transition: "color 0.2s ease",
                  }}
                  onMouseEnter={(e) => { (e.target as HTMLElement).style.color = "#E8EDF5"; }}
                  onMouseLeave={(e) => { (e.target as HTMLElement).style.color = "rgba(232, 237, 245, 0.45)"; }}
                >
                  {item}
                </a>
              ))}
            </div>
          </div>

          {/* Company */}
          <div>
            <div style={{ fontFamily: "'Space Grotesk', sans-serif", fontWeight: 600, fontSize: "0.8rem", color: "rgba(232, 237, 245, 0.5)", letterSpacing: "0.06em", textTransform: "uppercase", marginBottom: "1rem" }}>
              Company
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: "0.625rem" }}>
              {[
                { label: "View Platform", href: "https://cliniqai.hattysites.com" },
                { label: "Request Demo", href: "#cta" },
                { label: "Contact Sales", href: "#cta" },
                { label: "Security", href: "#security" },
              ].map((item) => (
                <a
                  key={item.label}
                  href={item.href}
                  target={item.href.startsWith("http") ? "_blank" : undefined}
                  rel={item.href.startsWith("http") ? "noopener noreferrer" : undefined}
                  style={{
                    fontFamily: "'DM Sans', sans-serif",
                    fontSize: "0.875rem",
                    color: "rgba(232, 237, 245, 0.45)",
                    textDecoration: "none",
                    transition: "color 0.2s ease",
                  }}
                  onMouseEnter={(e) => { (e.target as HTMLElement).style.color = "#E8EDF5"; }}
                  onMouseLeave={(e) => { (e.target as HTMLElement).style.color = "rgba(232, 237, 245, 0.45)"; }}
                >
                  {item.label}
                </a>
              ))}
            </div>
          </div>
        </div>

        {/* Bottom bar */}
        <div
          style={{
            borderTop: "1px solid rgba(255, 255, 255, 0.05)",
            paddingTop: "1.5rem",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            gap: "1rem",
          }}
        >
          <div style={{ fontFamily: "'DM Sans', sans-serif", fontSize: "0.8rem", color: "rgba(232, 237, 245, 0.3)" }}>
            © 2025 ClinicAI by Hatty. All rights reserved.
          </div>
          <div style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: "0.7rem", color: "rgba(232, 237, 245, 0.2)", letterSpacing: "0.04em" }}>
            Built to automate the work. Designed to give you control.
          </div>
        </div>
      </div>

      <style>{`
        .footer-grid {
          display: grid;
          grid-template-columns: 2fr 1fr 1fr 1fr;
          gap: 3rem;
          margin-bottom: 3rem;
        }
        @media (max-width: 1023px) {
          .footer-grid {
            grid-template-columns: 1fr 1fr !important;
            gap: 2rem !important;
          }
        }
        @media (max-width: 480px) {
          .footer-grid {
            grid-template-columns: 1fr !important;
            gap: 1.5rem !important;
          }
        }
      `}</style>
    </footer>
  );
}
