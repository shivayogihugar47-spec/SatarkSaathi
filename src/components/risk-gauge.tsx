"use client";

import { useEffect, useState } from "react";
import type { ScamVerdict } from "@/lib/scam/types";

interface RiskGaugeProps {
  score: number;
  verdict: ScamVerdict;
  label: string;
}

export function RiskGauge({ score, verdict, label }: RiskGaugeProps) {
  const clamped = Math.max(0, Math.min(100, score));
  const [animatedScore, setAnimatedScore] = useState(0);

  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      setAnimatedScore(clamped);
    });
    return () => cancelAnimationFrame(frame);
  }, [clamped]);

  const radius = 56;
  const circumference = Math.PI * radius; // semicircle arc length
  const strokeDashoffset = circumference - (animatedScore / 100) * circumference;

  const strokeColor =
    verdict === "scam"
      ? "#dc2626"
      : verdict === "suspicious"
        ? "#d97706"
        : "#059669";

  const textColor =
    verdict === "scam"
      ? "text-red-700"
      : verdict === "suspicious"
        ? "text-amber-700"
        : "text-emerald-700";

  return (
    <div className="flex flex-col items-center justify-center">
      <div className="relative h-28 w-44">
        <svg viewBox="0 0 140 80" className="h-full w-full overflow-visible">
          <path
            d="M 14 70 A 56 56 0 0 1 126 70"
            fill="none"
            stroke="#e2e8f0"
            strokeWidth="12"
            strokeLinecap="round"
          />
          <path
            d="M 14 70 A 56 56 0 0 1 126 70"
            fill="none"
            stroke={strokeColor}
            strokeWidth="12"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={strokeDashoffset}
            style={{
              transition: "stroke-dashoffset 700ms cubic-bezier(0.22, 1, 0.36, 1)",
            }}
          />
        </svg>
        <div className="absolute inset-x-0 bottom-1 flex flex-col items-center">
          <span className={`text-3xl font-bold tabular-nums ${textColor}`}>
            {Math.round(animatedScore)}
          </span>
          <span className="text-[11px] font-medium uppercase tracking-wider text-slate-500">
            {label} / 100
          </span>
        </div>
      </div>
    </div>
  );
}
