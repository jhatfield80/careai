/*
 * RoiSection — ClinicAI by Hatty
 * Oversized metric numbers as typographic heroes
 */

import { useEffect, useRef, useState } from "react";
import { TrendingUp, Clock, Zap, DollarSign, Trash2, BarChart3 } from "lucide-react";

function useCountUp(target: number, duration = 1800) {
  const [count, setCount] = useState(0);
  const ref = useRef<HTMLDivElement>(null);
  const started = useRef(false);

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting && !started.current) {
          started.current = true;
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
  }, [target, duration]);

  return { count, ref };
}

function MetricCard({
  icon: Icon,
  value,
  prefix = "",
  suffix = "",
  label,
  sublabel,
  color = "#00D4FF",
  delay = 0,
}: {
  icon: any;
  value: number;
  prefix?: string;
  suffix?: string;
  label: string;
  sublabel: string;
  color?: string;
  delay?: number;
}) {
  const { count, ref } = useCountUp(value);
  const [visible, setVisible] = useState(false);
  const cardRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) setVisible(true);
      },
      { threshold: 0.2 }
    );
    if (cardRef.current) observer.observe(cardRef.current);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      ref={cardRef}
      style={{
        background: "rgba(15, 20, 32, 0.6)",
        border: "1px solid rgba(255, 255, 255, 0.06)",
        borderRadius: "8px",
        padding: "2rem",
        position: "relative",
        overflow: "hidden",
        opacity: visible ? 1 : 0,
        transform: visible ? "translateY(0)" : "translateY(24px)",
        transition: `opacity 0.6s cubic-bezier(0.23, 1, 0.32, 1) ${delay}ms, transform 0.6s cubic-bezier(0.23, 1, 0.32, 1) ${delay}ms`,
      }}
    >
      {/* Top accent line */}
      <div
        style={{
          position: "absolute",
          top: 0,
          left: 0,
          right: 0,
          height: "2px",
          background: `linear-gradient(90deg, transparent, ${color}, transparent)`,
        }}
      />

      <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", marginBottom: "1rem" }}>
        <div
          style={{
            width: "40px",
            height: "40px",
            borderRadius: "8px",
            background: `${color}15`,
            border: `1px solid ${color}30`,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <Icon style={{ width: "18px", height: "18px", color }} />
        </div>
      </div>

      <div
        ref={ref}
        style={{
          fontFamily: "'JetBrains Mono', monospace",
          fontWeight: 700,
          fontSize: "clamp(2rem, 4vw, 2.75rem)",
          lineHeight: 1,
          background: `linear-gradient(135deg, ${color}, ${color === "#00D4FF" ? "#00FF88" : "#00D4FF"})`,
          WebkitBackgroundClip: "text",
          WebkitTextFillColor: "transparent",
          backgroundClip: "text",
          marginBottom: "0.5rem",
        }}
      >
        {prefix}{count.toLocaleString()}{suffix}
      </div>

      <div
        style={{
          fontFamily: "'Space Grotesk', sans-serif",
          fontWeight: 600,
          fontSize: "1rem",
          color: "#E8EDF5",
          marginBottom: "0.25rem",
        }}
      >
        {label}
      </div>
      <div
        style={{
          fontFamily: "'DM Sans', sans-serif",
          fontSize: "0.8rem",
          color: "rgba(232, 237, 245, 0.45)",
        }}
      >
        {sublabel}
      </div>
    </div>
  );
}

export default function RoiSection() {
  return (
    <section id="roi" style={{ padding: "6rem 0", background: "#080C14" }}>
      {/* EKG divider */}
      <div style={{ width: "100%", height: "1px", background: "linear-gradient(90deg, transparent, rgba(0, 212, 255, 0.3), transparent)", marginBottom: "6rem" }} />

      <div className="container">
        {/* Section header */}
        <div style={{ textAlign: "center", marginBottom: "3.5rem" }}>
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
            <span
              style={{
                fontFamily: "'JetBrains Mono', monospace",
                fontSize: "0.7rem",
                color: "#00D4FF",
                letterSpacing: "0.08em",
                textTransform: "uppercase",
              }}
            >
              Platform ROI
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
            The Numbers Don't Lie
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
            Every month you delay replacing manual workflows with AI agents, you are paying for something a machine can do better, faster, and with zero errors.
          </p>
        </div>

        {/* Metrics grid */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))",
            gap: "1.25rem",
          }}
        >
          <MetricCard
            icon={DollarSign}
            value={42695}
            prefix="$"
            label="Monthly Cost Savings"
            sublabel="Per month, per organization"
            color="#00D4FF"
            delay={0}
          />
          <MetricCard
            icon={Trash2}
            value={31432}
            prefix="$"
            label="Operational Waste Eliminated"
            sublabel="Per month in redundant labor"
            color="#00FF88"
            delay={80}
          />
          <MetricCard
            icon={TrendingUp}
            value={89}
            suffix="%"
            label="Efficiency Gain"
            sublabel="Across all automated workflows"
            color="#00D4FF"
            delay={160}
          />
          <MetricCard
            icon={Clock}
            value={127}
            suffix="+ hrs"
            label="Time Saved Per Week"
            sublabel="Reclaimed from manual tasks"
            color="#00FF88"
            delay={240}
          />
          <MetricCard
            icon={Zap}
            value={100}
            suffix="%"
            label="Outreach Automation"
            sublabel="Fully hands-free patient outreach"
            color="#00D4FF"
            delay={320}
          />
          <MetricCard
            icon={BarChart3}
            value={15}
            label="Pipeline Stages Tracked"
            sublabel="Real-time referral visibility"
            color="#00FF88"
            delay={400}
          />
        </div>

        {/* Bottom callout */}
        <div
          style={{
            marginTop: "3rem",
            padding: "2rem",
            background: "rgba(0, 212, 255, 0.04)",
            border: "1px solid rgba(0, 212, 255, 0.12)",
            borderRadius: "8px",
            textAlign: "center",
          }}
        >
          <p
            style={{
              fontFamily: "'Space Grotesk', sans-serif",
              fontWeight: 600,
              fontSize: "clamp(0.9375rem, 2vw, 1.125rem)",
              color: "#E8EDF5",
              lineHeight: 1.6,
            }}
          >
            <span style={{ color: "#00D4FF" }}>$42,695</span> in monthly savings.{" "}
            <span style={{ color: "#00FF88" }}>127 hours</span> per week reclaimed.{" "}
            <span style={{ color: "#00D4FF" }}>89%</span> efficiency gains.
          </p>
          <p
            style={{
              fontFamily: "'DM Sans', sans-serif",
              fontSize: "0.9rem",
              color: "rgba(232, 237, 245, 0.45)",
              marginTop: "0.5rem",
            }}
          >
            The math is simple. The platform is ready.
          </p>
        </div>
      </div>
    </section>
  );
}
