"use client";
import { useState } from "react";

type Props = { avgUsd: number };

function Field({ label, value, onChange, step = 1 }: { label: string; value: number; onChange: (v: number) => void; step?: number }) {
  return (
    <label className="flex flex-col gap-1 text-sm">
      <span className="text-muted">{label}</span>
      <input
        type="number"
        min={0}
        step={step}
        value={Number.isFinite(value) ? value : 0}
        onChange={(e) => onChange(Math.max(0, Number(e.target.value) || 0))}
        className="min-h-11 rounded-lg border border-black/15 bg-white px-3 tabular-nums"
      />
    </label>
  );
}

export default function CostCalculator({ avgUsd }: Props) {
  const [ashas, setAshas] = useState(1000);
  const [perDay, setPerDay] = useState(5);
  const [days, setDays] = useState(30);
  const [hitPct, setHitPct] = useState(0);
  const [costUsd, setCostUsd] = useState(avgUsd);
  const [rate, setRate] = useState(84);
  const hit = Math.min(100, hitPct) / 100;
  const calls = ashas * perDay * days;
  const billed = calls * (1 - hit);
  const inr = billed * costUsd * rate;
  return (
    <div className="space-y-3">
      <p className="text-xs font-semibold uppercase tracking-wide text-accent">Example inputs — change them</p>
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
        <Field label="ASHAs" value={ashas} onChange={setAshas} />
        <Field label="AI questions per ASHA per day" value={perDay} onChange={setPerDay} />
        <Field label="Days per month" value={days} onChange={setDays} />
        <Field label="Cache-hit rate %" value={hitPct} onChange={setHitPct} step={0.1} />
        <Field label="Cost per call (USD)" value={costUsd} onChange={setCostUsd} step={0.000001} />
        <Field label="USD → INR" value={rate} onChange={setRate} step={0.5} />
      </div>
      <div className="rounded-xl bg-paper p-4">
        <p className="text-xs uppercase tracking-wide text-muted">Monthly AI cost</p>
        <p className="mt-1 text-2xl font-semibold tabular-nums">₹{inr.toLocaleString("en-IN", { maximumFractionDigits: 2 })}</p>
        <p className="mt-1 text-sm text-muted tabular-nums">
          {calls.toLocaleString("en-IN")} questions, {Math.round(billed).toLocaleString("en-IN")} billed after cache hits
        </p>
      </div>
      <p className="text-xs text-muted">
        Formula: ASHAs × questions/day × days × (1 − cache-hit rate) × cost per call × USD→INR. Cost per call is prefilled
        with the measured eval average; /ask answers are longer than eval MCQ answers, so raise it if you measure more.
      </p>
    </div>
  );
}
