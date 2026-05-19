/*
 * HeroSection — ClinicAI by Hatty
 * Full-bleed dark hero with background image, oversized metrics, and dashboard preview
 * Responsive: mobile-first, floating cards hidden on mobile, stacked layout on tablet
 */

import { useEffect, useRef, useState } from "react";
import { ArrowRight, CheckCircle2 } from "lucide-react";
import AnimatedDashboard from "./AnimatedDashboard";

const HERO_BG = "https://d2xsxph8kpxj0f.cloudfront.net/310519663422040646/AAjnaEkxKHJJPCphBoEeUs/clinicai-hero-bg-DYaQaimCVtVeiR9WFRwtDf.webp";


function CountUp({ target, suffix = "", prefix = "" }: { target: number; suffix?: string; prefix?: string }) {
  const [count, setCount] = useState(0);
  const ref = useRef<HTMLSpanElement>(null);
  const started = useRef(false);

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting && !started.current) {
          started.current = true;
          const duration = 1800;
          const steps = 60;
          const increment = target / steps;
          let current = 0;
          const timer = setInterval(() => {
            current += increment;
            if (current >= target) {
              setCount(target);
              clearInterval(timer);
            } else {
              setCount(Math.floor(current));
            }
          }, duration / steps);
        }
      },
      { threshold: 0.3 }
    );
    if (ref.current) observer.observe(ref.current);
    return () => observer.disconnect();
  }, [target]);

  return (
    <span ref={ref}>
      {prefix}{count.toLocaleString()}{suffix}
    </span>
  );
}

export default function HeroSection() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => setVisible(true), 100);
    return () => clearTimeout(t);
  }, []);

  return (
    <section
      id="hero"
      style={{
        position: "relative",
        minHeight: "100vh",
        display: "flex",
        alignItems: "center",
        overflow: "hidden",
        paddingTop: "4rem",
      }}
    >
      {/* Background image */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          backgroundImage: `url(${HERO_BG})`,
          backgroundSize: "cover",
          backgroundPosition: "center",
          opacity: 0.18,
        }}
      />
      {/* Gradient overlay */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          background:
            "linear-gradient(135deg, rgba(8,12,20,0.95) 0%, rgba(8,12,20,0.7) 50%, rgba(8,12,20,0.9) 100%)",
        }}
      />
      {/* Bottom fade */}
      <div
        style={{
          position: "absolute",
          bottom: 0,
          left: 0,
          right: 0,
          height: "200px",
          background: "linear-gradient(to bottom, transparent, #080C14)",
        }}
      />

      <div className="container" style={{ position: "relative", zIndex: 1, paddingTop: "4rem", paddingBottom: "6rem" }}>
        <div className="hero-grid">
          {/* Left: Text content */}
          <div
            className="hero-text"
            style={{
              opacity: visible ? 1 : 0,
              transform: visible ? "translateY(0)" : "translateY(32px)",
              transition: "opacity 0.7s cubic-bezier(0.23, 1, 0.32, 1), transform 0.7s cubic-bezier(0.23, 1, 0.32, 1)",
            }}
          >
            {/* Badge */}
            <div
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "0.5rem",
                background: "rgba(0, 212, 255, 0.08)",
                border: "1px solid rgba(0, 212, 255, 0.25)",
                borderRadius: "4px",
                padding: "0.3rem 0.75rem",
                marginBottom: "1.5rem",
              }}
            >
              <span
                style={{
                  width: "6px",
                  height: "6px",
                  borderRadius: "50%",
                  background: "#00FF88",
                  animation: "pulse-dot 2s ease-in-out infinite",
                  display: "inline-block",
                  flexShrink: 0,
                }}
              />
              <span
                style={{
                  fontFamily: "'JetBrains Mono', monospace",
                  fontSize: "0.65rem",
                  color: "#00D4FF",
                  letterSpacing: "0.08em",
                  textTransform: "uppercase",
                }}
              >
                Enterprise AI Platform — Healthcare Operations
              </span>
            </div>

            {/* Headline */}
            <h1
              style={{
                fontFamily: "'Space Grotesk', sans-serif",
                fontWeight: 700,
                fontSize: "clamp(2rem, 5vw, 3.75rem)",
                lineHeight: 1.1,
                letterSpacing: "-0.02em",
                color: "#E8EDF5",
                marginBottom: "1.25rem",
              }}
            >
              Replace Repetitive{" "}
              <span
                style={{
                  background: "linear-gradient(135deg, #00D4FF, #00FF88)",
                  WebkitBackgroundClip: "text",
                  WebkitTextFillColor: "transparent",
                  backgroundClip: "text",
                }}
              >
                Workflows
              </span>{" "}
              with Intelligent AI Agents
            </h1>

            {/* Subheadline */}
            <p
              style={{
                fontFamily: "'DM Sans', sans-serif",
                fontSize: "clamp(0.9375rem, 2vw, 1.125rem)",
                lineHeight: 1.65,
                color: "rgba(232, 237, 245, 0.65)",
                marginBottom: "2rem",
                maxWidth: "520px",
              }}
            >
              ClinicAI by Hatty is an enterprise-grade AI automation platform purpose-built to replace manual back-office and operations roles — permanently, reliably, and at a fraction of the cost.
            </p>

            {/* Trust bullets */}
            <div style={{ display: "flex", flexDirection: "column", gap: "0.5rem", marginBottom: "2rem" }}>
              {[
                "Never calls in sick or needs onboarding",
                "Live in days, not months",
                "Full HIPAA-aware audit trail",
              ].map((item) => (
                <div key={item} style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
                  <CheckCircle2 style={{ width: "16px", height: "16px", color: "#00FF88", flexShrink: 0 }} />
                  <span style={{ fontFamily: "'DM Sans', sans-serif", fontSize: "0.9rem", color: "rgba(232, 237, 245, 0.75)" }}>
                    {item}
                  </span>
                </div>
              ))}
            </div>

            {/* CTAs */}
            <div className="hero-ctas">
              <a
                href="#cta"
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: "0.5rem",
                  background: "linear-gradient(135deg, #00D4FF, #0099CC)",
                  color: "#080C14",
                  fontFamily: "'Space Grotesk', sans-serif",
                  fontWeight: 700,
                  fontSize: "0.9375rem",
                  padding: "0.8125rem 1.75rem",
                  borderRadius: "4px",
                  textDecoration: "none",
                  transition: "all 0.2s cubic-bezier(0.23, 1, 0.32, 1)",
                  letterSpacing: "0.01em",
                }}
                onMouseEnter={(e) => {
                  (e.currentTarget as HTMLElement).style.transform = "translateY(-2px)";
                  (e.currentTarget as HTMLElement).style.boxShadow = "0 12px 36px rgba(0, 212, 255, 0.4)";
                }}
                onMouseLeave={(e) => {
                  (e.currentTarget as HTMLElement).style.transform = "";
                  (e.currentTarget as HTMLElement).style.boxShadow = "";
                }}
              >
                Request a Demo <ArrowRight style={{ width: "16px", height: "16px" }} />
              </a>
              <a
                href="https://cliniqai.hattysites.com"
                target="_blank"
                rel="noopener noreferrer"
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: "0.5rem",
                  background: "transparent",
                  color: "#00D4FF",
                  fontFamily: "'Space Grotesk', sans-serif",
                  fontWeight: 600,
                  fontSize: "0.9375rem",
                  padding: "0.8125rem 1.75rem",
                  borderRadius: "4px",
                  border: "1px solid rgba(0, 212, 255, 0.35)",
                  textDecoration: "none",
                  transition: "all 0.2s cubic-bezier(0.23, 1, 0.32, 1)",
                }}
                onMouseEnter={(e) => {
                  (e.currentTarget as HTMLElement).style.background = "rgba(0, 212, 255, 0.08)";
                  (e.currentTarget as HTMLElement).style.borderColor = "#00D4FF";
                }}
                onMouseLeave={(e) => {
                  (e.currentTarget as HTMLElement).style.background = "transparent";
                  (e.currentTarget as HTMLElement).style.borderColor = "rgba(0, 212, 255, 0.35)";
                }}
              >
                View Live Platform →
              </a>
            </div>
          </div>

          {/* Right: Dashboard preview + floating stats */}
          <div
            className="hero-visual"
            style={{
              position: "relative",
              opacity: visible ? 1 : 0,
              transform: visible ? "translateY(0)" : "translateY(24px)",
              transition: "opacity 0.9s cubic-bezier(0.23, 1, 0.32, 1) 0.2s, transform 0.9s cubic-bezier(0.23, 1, 0.32, 1) 0.2s",
            }}
          >
            {/* Animated Dashboard */}
            <AnimatedDashboard />

            {/* Mobile inline stats (shown only on small screens) */}
            <div className="hero-mobile-stats">
              <div
                style={{
                  flex: 1,
                  padding: "0.875rem",
                  background: "rgba(8, 12, 20, 0.9)",
                  border: "1px solid rgba(0, 255, 136, 0.2)",
                  borderRadius: "8px",
                  textAlign: "center",
                }}
              >
                <div style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: "1.5rem", fontWeight: 700, color: "#00FF88" }}>89%</div>
                <div style={{ fontFamily: "'DM Sans', sans-serif", fontSize: "0.7rem", color: "rgba(232, 237, 245, 0.5)", marginTop: "0.2rem" }}>Efficiency Gain</div>
              </div>
              <div
                style={{
                  flex: 1,
                  padding: "0.875rem",
                  background: "rgba(8, 12, 20, 0.9)",
                  border: "1px solid rgba(0, 212, 255, 0.2)",
                  borderRadius: "8px",
                  textAlign: "center",
                }}
              >
                <div style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: "1.5rem", fontWeight: 700, color: "#00D4FF" }}>$42,695</div>
                <div style={{ fontFamily: "'DM Sans', sans-serif", fontSize: "0.7rem", color: "rgba(232, 237, 245, 0.5)", marginTop: "0.2rem" }}>Monthly Savings</div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <style>{`
        .hero-grid {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 4rem;
          align-items: center;
        }
        .hero-ctas {
          display: flex;
          gap: 1rem;
          flex-wrap: wrap;
        }
        .hero-stat-card {
          position: absolute;
          background: rgba(8, 12, 20, 0.95);
          border-radius: 8px;
          padding: 1rem 1.25rem;
          backdrop-filter: blur(12px);
          box-shadow: 0 8px 32px rgba(0, 0, 0, 0.4);
        }
        .hero-stat-bottom {
          bottom: -1.5rem;
          left: -1.5rem;
          border: 1px solid rgba(0, 255, 136, 0.25);
          box-shadow: 0 8px 32px rgba(0, 0, 0, 0.4), 0 0 20px rgba(0, 255, 136, 0.1);
        }
        .hero-stat-top {
          top: -1rem;
          right: -1rem;
          border: 1px solid rgba(0, 212, 255, 0.25);
          box-shadow: 0 8px 32px rgba(0, 0, 0, 0.4), 0 0 20px rgba(0, 212, 255, 0.1);
        }
        .hero-mobile-stats {
          display: none;
        }

        /* Tablet (768px – 1023px) */
        @media (max-width: 1023px) {
          .hero-grid {
            grid-template-columns: 1fr !important;
            gap: 2.5rem !important;
          }
          .hero-visual {
            padding: 0 1rem;
          }
          .hero-stat-bottom {
            bottom: -1rem;
            left: 0;
          }
          .hero-stat-top {
            top: -0.75rem;
            right: 0;
          }
        }

        /* Mobile (< 640px) */
        @media (max-width: 639px) {
          .hero-ctas {
            flex-direction: column;
          }
          .hero-ctas a {
            width: 100%;
          }
          .hero-stat-card {
            display: none !important;
          }
          .hero-mobile-stats {
            display: flex !important;
            gap: 0.75rem;
            margin-top: 1rem;
          }
          .hero-visual {
            padding: 0 !important;
          }
        }
      `}</style>
    </section>
  );
}
