/*
 * WhoIsItForSection — ClinicAI by Hatty
 * Target customer segments
 */

import { useEffect, useRef, useState } from "react";
import { Home, Stethoscope, Activity, Users, Building2, Briefcase } from "lucide-react";

const segments = [
  {
    icon: Home,
    title: "Home Health & Home Care Agencies",
    desc: "Automate referral intake, patient scheduling, and wound tracking across your entire patient population.",
    color: "#00D4FF",
  },
  {
    icon: Stethoscope,
    title: "Medical Practices & Clinics",
    desc: "Replace front-desk and scheduling staff with AI agents that never call in sick and never make errors.",
    color: "#00FF88",
  },
  {
    icon: Activity,
    title: "Specialty Care Providers",
    desc: "Automate post-visit case management and order tracking for labs, radiology, and specialist referrals.",
    color: "#00D4FF",
  },
  {
    icon: Users,
    title: "Healthcare Staffing Organizations",
    desc: "Manage AI and human workforce side-by-side. Track the transition from human headcount to AI coverage.",
    color: "#00FF88",
  },
  {
    icon: Building2,
    title: "Multi-Location Health Systems",
    desc: "Centralized visibility across all sites from one dashboard. Scale AI agents across every location.",
    color: "#00D4FF",
  },
  {
    icon: Briefcase,
    title: "High Administrative Overhead",
    desc: "If you have staff doing repetitive data tasks, ClinicAI can do it better, faster, and cheaper.",
    color: "#00FF88",
  },
];

export default function WhoIsItForSection() {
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
    <section id="who" style={{ padding: "6rem 0", background: "rgba(10, 14, 22, 0.8)" }} ref={ref}>
      <div style={{ width: "100%", height: "1px", background: "linear-gradient(90deg, transparent, rgba(0, 255, 136, 0.3), transparent)", marginBottom: "6rem" }} />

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
              Who Is ClinicAI For?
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
            Purpose-Built for{" "}
            <span
              style={{
                background: "linear-gradient(135deg, #00FF88, #00D4FF)",
                WebkitBackgroundClip: "text",
                WebkitTextFillColor: "transparent",
                backgroundClip: "text",
              }}
            >
              Healthcare Organizations
            </span>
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
            ClinicAI is especially powerful for organizations that want to reduce labor costs by replacing manual employees with AI agents.
          </p>
        </div>

        {/* Segments grid */}
        <div className="segments-grid">
          {segments.map((seg, i) => {
            const Icon = seg.icon;
            return (
              <div
                key={seg.title}
                style={{
                  background: "rgba(15, 20, 32, 0.6)",
                  border: "1px solid rgba(255, 255, 255, 0.05)",
                  borderRadius: "10px",
                  padding: "1.75rem",
                  position: "relative",
                  overflow: "hidden",
                  opacity: visible ? 1 : 0,
                  transform: visible ? "translateY(0)" : "translateY(20px)",
                  transition: `opacity 0.5s cubic-bezier(0.23, 1, 0.32, 1) ${i * 70}ms, transform 0.5s cubic-bezier(0.23, 1, 0.32, 1) ${i * 70}ms`,
                  cursor: "default",
                }}
                onMouseEnter={(e) => {
                  (e.currentTarget as HTMLElement).style.borderColor = `${seg.color}20`;
                  (e.currentTarget as HTMLElement).style.transform = "translateY(-3px)";
                }}
                onMouseLeave={(e) => {
                  (e.currentTarget as HTMLElement).style.borderColor = "rgba(255, 255, 255, 0.05)";
                  (e.currentTarget as HTMLElement).style.transform = visible ? "translateY(0)" : "translateY(20px)";
                }}
              >
                <div
                  style={{
                    width: "48px",
                    height: "48px",
                    borderRadius: "10px",
                    background: `${seg.color}12`,
                    border: `1px solid ${seg.color}25`,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    marginBottom: "1.25rem",
                  }}
                >
                  <Icon style={{ width: "22px", height: "22px", color: seg.color }} />
                </div>
                <div
                  style={{
                    fontFamily: "'Space Grotesk', sans-serif",
                    fontWeight: 700,
                    fontSize: "1rem",
                    color: "#E8EDF5",
                    marginBottom: "0.625rem",
                    lineHeight: 1.3,
                  }}
                >
                  {seg.title}
                </div>
                <p
                  style={{
                    fontFamily: "'DM Sans', sans-serif",
                    fontSize: "0.875rem",
                    color: "rgba(232, 237, 245, 0.5)",
                    lineHeight: 1.6,
                  }}
                >
                  {seg.desc}
                </p>
              </div>
            );
          })}
        </div>
      </div>

      <style>{`
        .segments-grid {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(260px, 1fr));
          gap: 1.25rem;
        }
        @media (max-width: 480px) {
          .segments-grid {
            grid-template-columns: 1fr !important;
          }
        }
      `}</style>
    </section>
  );
}
