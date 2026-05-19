/*
 * Navbar — ClinicAI by Hatty
 * Sticky top nav with blur backdrop, Space Grotesk font
 */

import { useState, useEffect } from "react";
import { Menu, X, Activity } from "lucide-react";

const navLinks = [
  { label: "Platform", href: "#modules" },
  { label: "ROI", href: "#roi" },
  { label: "Integrations", href: "#integrations" },
  { label: "Security", href: "#security" },
  { label: "Who It's For", href: "#who" },
];

export default function Navbar() {
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <nav
      className="fixed top-0 left-0 right-0 z-50 transition-all duration-300"
      style={{
        background: scrolled
          ? "rgba(8, 12, 20, 0.92)"
          : "rgba(8, 12, 20, 0.6)",
        backdropFilter: "blur(16px)",
        borderBottom: scrolled
          ? "1px solid rgba(0, 212, 255, 0.1)"
          : "1px solid transparent",
      }}
    >
      <div className="container">
        <div className="flex items-center justify-between h-16">
          {/* Logo */}
          <a href="#" className="flex items-center gap-2.5 group">
            <div
              className="w-8 h-8 rounded flex items-center justify-center"
              style={{
                background: "linear-gradient(135deg, #00D4FF, #00FF88)",
              }}
            >
              <Activity className="w-4 h-4" style={{ color: "#080C14" }} />
            </div>
            <span
              style={{
                fontFamily: "'Space Grotesk', sans-serif",
                fontWeight: 700,
                fontSize: "1.1rem",
                color: "#E8EDF5",
                letterSpacing: "-0.01em",
              }}
            >
              ClinicAI{" "}
              <span
                style={{
                  fontWeight: 400,
                  color: "#00D4FF",
                  fontSize: "0.9rem",
                }}
              >
                by Hatty
              </span>
            </span>
          </a>

          {/* Desktop nav */}
          <div className="hidden md:flex items-center gap-6">
            {navLinks.map((link) => (
              <a
                key={link.label}
                href={link.href}
                style={{
                  fontFamily: "'DM Sans', sans-serif",
                  fontWeight: 500,
                  fontSize: "0.875rem",
                  color: "rgba(232, 237, 245, 0.7)",
                  transition: "color 0.2s ease",
                  textDecoration: "none",
                }}
                onMouseEnter={(e) =>
                  ((e.target as HTMLElement).style.color = "#00D4FF")
                }
                onMouseLeave={(e) =>
                  ((e.target as HTMLElement).style.color =
                    "rgba(232, 237, 245, 0.7)")
                }
              >
                {link.label}
              </a>
            ))}
          </div>

          {/* CTA */}
          <div className="hidden md:flex items-center gap-3">
            <a
              href="https://cliniqai.hattysites.com"
              target="_blank"
              rel="noopener noreferrer"
              style={{
                fontFamily: "'Space Grotesk', sans-serif",
                fontWeight: 600,
                fontSize: "0.875rem",
                color: "rgba(232, 237, 245, 0.7)",
                textDecoration: "none",
                transition: "color 0.2s ease",
              }}
              onMouseEnter={(e) =>
                ((e.target as HTMLElement).style.color = "#E8EDF5")
              }
              onMouseLeave={(e) =>
                ((e.target as HTMLElement).style.color =
                  "rgba(232, 237, 245, 0.7)")
              }
            >
              View Platform →
            </a>
            <a
              href="#cta"
              className="btn-primary"
              style={{
                fontFamily: "'Space Grotesk', sans-serif",
                fontWeight: 700,
                fontSize: "0.875rem",
                background: "linear-gradient(135deg, #00D4FF, #0099CC)",
                color: "#080C14",
                padding: "0.5rem 1.25rem",
                borderRadius: "4px",
                textDecoration: "none",
                transition: "all 0.2s cubic-bezier(0.23, 1, 0.32, 1)",
                display: "inline-block",
              }}
              onMouseEnter={(e) => {
                (e.currentTarget as HTMLElement).style.transform =
                  "translateY(-1px)";
                (e.currentTarget as HTMLElement).style.boxShadow =
                  "0 8px 24px rgba(0, 212, 255, 0.35)";
              }}
              onMouseLeave={(e) => {
                (e.currentTarget as HTMLElement).style.transform = "";
                (e.currentTarget as HTMLElement).style.boxShadow = "";
              }}
            >
              Request Demo
            </a>
          </div>

          {/* Mobile toggle */}
          <button
            className="md:hidden"
            onClick={() => setMobileOpen(!mobileOpen)}
            style={{ color: "#E8EDF5" }}
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>

        {/* Mobile menu */}
        {mobileOpen && (
          <div
            style={{
              borderTop: "1px solid rgba(255,255,255,0.06)",
              padding: "1rem 0",
            }}
          >
            {navLinks.map((link) => (
              <a
                key={link.label}
                href={link.href}
                onClick={() => setMobileOpen(false)}
                style={{
                  display: "block",
                  padding: "0.625rem 0",
                  fontFamily: "'DM Sans', sans-serif",
                  fontWeight: 500,
                  fontSize: "0.9rem",
                  color: "rgba(232, 237, 245, 0.8)",
                  textDecoration: "none",
                }}
              >
                {link.label}
              </a>
            ))}
            <a
              href="#cta"
              onClick={() => setMobileOpen(false)}
              style={{
                display: "inline-block",
                marginTop: "0.75rem",
                background: "linear-gradient(135deg, #00D4FF, #0099CC)",
                color: "#080C14",
                fontFamily: "'Space Grotesk', sans-serif",
                fontWeight: 700,
                fontSize: "0.875rem",
                padding: "0.625rem 1.5rem",
                borderRadius: "4px",
                textDecoration: "none",
              }}
            >
              Request Demo
            </a>
          </div>
        )}
      </div>
    </nav>
  );
}
