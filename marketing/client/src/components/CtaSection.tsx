/*
 * CtaSection — ClinicAI by Hatty
 * Final call-to-action with demo request form
 */

import { useEffect, useRef, useState } from "react";
import { ArrowRight, Mail, Phone } from "lucide-react";

export default function CtaSection() {
  const [visible, setVisible] = useState(false);
  const [formData, setFormData] = useState({ name: "", org: "", email: "", phone: "" });
  const [submitted, setSubmitted] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => { if (entry.isIntersecting) setVisible(true); },
      { threshold: 0.1 }
    );
    if (ref.current) observer.observe(ref.current);
    return () => observer.disconnect();
  }, []);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitted(true);
  };

  return (
    <section id="cta" style={{ padding: "6rem 0", background: "rgba(10, 14, 22, 0.9)" }} ref={ref}>
      <div style={{ width: "100%", height: "1px", background: "linear-gradient(90deg, transparent, rgba(0, 212, 255, 0.3), transparent)", marginBottom: "6rem" }} />

      <div className="container">
        <div className="cta-grid">
          {/* Left: Copy */}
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
                background: "rgba(0, 212, 255, 0.08)",
                border: "1px solid rgba(0, 212, 255, 0.2)",
                borderRadius: "4px",
                padding: "0.25rem 0.75rem",
                marginBottom: "1.25rem",
              }}
            >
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
              <span style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: "0.7rem", color: "#00D4FF", letterSpacing: "0.08em", textTransform: "uppercase" }}>
                Ready to See It Live?
              </span>
            </div>

            <h2
              style={{
                fontFamily: "'Space Grotesk', sans-serif",
                fontWeight: 700,
                fontSize: "clamp(2rem, 4vw, 3rem)",
                color: "#E8EDF5",
                letterSpacing: "-0.02em",
                lineHeight: 1.1,
                marginBottom: "1.25rem",
              }}
            >
              The Platform Is{" "}
              <span
                style={{
                  background: "linear-gradient(135deg, #00D4FF, #00FF88)",
                  WebkitBackgroundClip: "text",
                  WebkitTextFillColor: "transparent",
                  backgroundClip: "text",
                }}
              >
                Ready.
              </span>
            </h2>

            <p
              style={{
                fontFamily: "'DM Sans', sans-serif",
                fontSize: "1.0625rem",
                color: "rgba(232, 237, 245, 0.6)",
                lineHeight: 1.65,
                marginBottom: "2rem",
              }}
            >
              Schedule a demo or reach out to discuss licensing and reseller pricing. Most organizations are live with core AI agents running within days.
            </p>

            {/* Key stats */}
            <div
              style={{
                padding: "1.5rem",
                background: "rgba(0, 212, 255, 0.04)",
                border: "1px solid rgba(0, 212, 255, 0.1)",
                borderRadius: "8px",
                marginBottom: "2rem",
              }}
            >
              <div style={{ fontFamily: "'Space Grotesk', sans-serif", fontWeight: 600, fontSize: "1rem", color: "#E8EDF5", marginBottom: "0.75rem" }}>
                The Bottom Line
              </div>
              <div style={{ display: "flex", flexDirection: "column", gap: "0.5rem" }}>
                {[
                  { label: "Monthly Savings", value: "$42,695", color: "#00D4FF" },
                  { label: "Hours Reclaimed / Week", value: "127+", color: "#00FF88" },
                  { label: "Efficiency Gain", value: "89%", color: "#00D4FF" },
                ].map((stat) => (
                  <div key={stat.label} style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                    <span style={{ fontFamily: "'DM Sans', sans-serif", fontSize: "0.875rem", color: "rgba(232, 237, 245, 0.5)" }}>
                      {stat.label}
                    </span>
                    <span style={{ fontFamily: "'JetBrains Mono', monospace", fontWeight: 700, fontSize: "1rem", color: stat.color }}>
                      {stat.value}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Contact options */}
            <div style={{ display: "flex", flexDirection: "column", gap: "0.75rem" }}>
              <a
                href="https://cliniqai.hattysites.com"
                target="_blank"
                rel="noopener noreferrer"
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
                onMouseEnter={(e) => { (e.currentTarget as HTMLElement).style.gap = "0.75rem"; }}
                onMouseLeave={(e) => { (e.currentTarget as HTMLElement).style.gap = "0.5rem"; }}
              >
                <ArrowRight style={{ width: "16px", height: "16px" }} />
                View Live Platform at cliniqai.hattysites.com
              </a>
            </div>
          </div>

          {/* Right: Form */}
          <div
            style={{
              opacity: visible ? 1 : 0,
              transform: visible ? "translateX(0)" : "translateX(24px)",
              transition: "opacity 0.6s cubic-bezier(0.23, 1, 0.32, 1) 0.15s, transform 0.6s cubic-bezier(0.23, 1, 0.32, 1) 0.15s",
            }}
          >
            <div
              className="cta-form-card"
              style={{
                background: "rgba(15, 20, 32, 0.8)",
                border: "1px solid rgba(0, 212, 255, 0.12)",
                borderRadius: "12px",
                padding: "2rem",
                boxShadow: "0 24px 60px rgba(0, 0, 0, 0.4)",
              }}
            >
              {!submitted ? (
                <>
                  <div style={{ fontFamily: "'Space Grotesk', sans-serif", fontWeight: 700, fontSize: "1.25rem", color: "#E8EDF5", marginBottom: "0.5rem" }}>
                    Request a Demo
                  </div>
                  <div style={{ fontFamily: "'DM Sans', sans-serif", fontSize: "0.875rem", color: "rgba(232, 237, 245, 0.45)", marginBottom: "1.5rem" }}>
                    We'll reach out within 1 business day to schedule your personalized walkthrough.
                  </div>

                  <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
                    {[
                      { id: "name", label: "Full Name", placeholder: "Dr. Sarah Mitchell", type: "text" },
                      { id: "org", label: "Organization", placeholder: "Northside Health System", type: "text" },
                      { id: "email", label: "Work Email", placeholder: "sarah@northsidehealth.com", type: "email" },
                      { id: "phone", label: "Phone (optional)", placeholder: "+1 (555) 000-0000", type: "tel" },
                    ].map((field) => (
                      <div key={field.id}>
                        <label
                          htmlFor={field.id}
                          style={{
                            display: "block",
                            fontFamily: "'Space Grotesk', sans-serif",
                            fontWeight: 500,
                            fontSize: "0.8rem",
                            color: "rgba(232, 237, 245, 0.6)",
                            marginBottom: "0.375rem",
                            letterSpacing: "0.02em",
                          }}
                        >
                          {field.label}
                        </label>
                        <input
                          id={field.id}
                          type={field.type}
                          placeholder={field.placeholder}
                          value={formData[field.id as keyof typeof formData]}
                          onChange={(e) => setFormData({ ...formData, [field.id]: e.target.value })}
                          required={field.id !== "phone"}
                          style={{
                            width: "100%",
                            padding: "0.625rem 0.875rem",
                            background: "rgba(255, 255, 255, 0.04)",
                            border: "1px solid rgba(255, 255, 255, 0.1)",
                            borderRadius: "6px",
                            color: "#E8EDF5",
                            fontFamily: "'DM Sans', sans-serif",
                            fontSize: "0.875rem",
                            outline: "none",
                            transition: "border-color 0.2s ease",
                            boxSizing: "border-box",
                          }}
                          onFocus={(e) => { (e.target as HTMLElement).style.borderColor = "rgba(0, 212, 255, 0.4)"; }}
                          onBlur={(e) => { (e.target as HTMLElement).style.borderColor = "rgba(255, 255, 255, 0.1)"; }}
                        />
                      </div>
                    ))}

                    <button
                      type="submit"
                      style={{
                        width: "100%",
                        padding: "0.875rem",
                        background: "linear-gradient(135deg, #00D4FF, #0099CC)",
                        color: "#080C14",
                        fontFamily: "'Space Grotesk', sans-serif",
                        fontWeight: 700,
                        fontSize: "0.9375rem",
                        borderRadius: "6px",
                        border: "none",
                        cursor: "pointer",
                        transition: "all 0.2s cubic-bezier(0.23, 1, 0.32, 1)",
                        marginTop: "0.5rem",
                        letterSpacing: "0.01em",
                      }}
                      onMouseEnter={(e) => {
                        (e.currentTarget as HTMLElement).style.transform = "translateY(-1px)";
                        (e.currentTarget as HTMLElement).style.boxShadow = "0 8px 24px rgba(0, 212, 255, 0.35)";
                      }}
                      onMouseLeave={(e) => {
                        (e.currentTarget as HTMLElement).style.transform = "";
                        (e.currentTarget as HTMLElement).style.boxShadow = "";
                      }}
                    >
                      Request Demo →
                    </button>

                    <div style={{ textAlign: "center", fontFamily: "'DM Sans', sans-serif", fontSize: "0.75rem", color: "rgba(232, 237, 245, 0.3)" }}>
                      Or contact us directly at{" "}
                      <a href="https://cliniqai.hattysites.com" target="_blank" rel="noopener noreferrer" style={{ color: "#00D4FF", textDecoration: "none" }}>
                        cliniqai.hattysites.com
                      </a>
                    </div>
                  </form>
                </>
              ) : (
                <div style={{ textAlign: "center", padding: "2rem 0" }}>
                  <div
                    style={{
                      width: "64px",
                      height: "64px",
                      borderRadius: "50%",
                      background: "rgba(0, 255, 136, 0.12)",
                      border: "1px solid rgba(0, 255, 136, 0.3)",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      margin: "0 auto 1.5rem",
                    }}
                  >
                    <span style={{ fontSize: "1.75rem" }}>✓</span>
                  </div>
                  <div style={{ fontFamily: "'Space Grotesk', sans-serif", fontWeight: 700, fontSize: "1.25rem", color: "#00FF88", marginBottom: "0.75rem" }}>
                    Demo Request Received
                  </div>
                  <p style={{ fontFamily: "'DM Sans', sans-serif", fontSize: "0.9rem", color: "rgba(232, 237, 245, 0.55)", lineHeight: 1.6 }}>
                    We'll reach out within 1 business day to schedule your personalized walkthrough of ClinicAI.
                  </p>
                  <a
                    href="https://cliniqai.hattysites.com"
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: "0.5rem",
                      marginTop: "1.5rem",
                      color: "#00D4FF",
                      fontFamily: "'Space Grotesk', sans-serif",
                      fontWeight: 600,
                      fontSize: "0.875rem",
                      textDecoration: "none",
                    }}
                  >
                    View Live Platform in the meantime <ArrowRight style={{ width: "14px", height: "14px" }} />
                  </a>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      <style>{`
        .cta-grid {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 4rem;
          align-items: start;
        }
        @media (max-width: 1023px) {
          .cta-grid {
            grid-template-columns: 1fr !important;
            gap: 2.5rem !important;
          }
        }
        @media (max-width: 480px) {
          .cta-form-card {
            padding: 1.25rem !important;
          }
        }
        input::placeholder {
          color: rgba(232, 237, 245, 0.25);
        }
      `}</style>
    </section>
  );
}
