"use client";
import { useState } from "react";
import MicButton from "@/components/MicButton";
import { tr, type VisitType } from "@/lib/visit/rules";
import { EN } from "@/lib/visit/strings.en";
import { parseVisitSpeech, type VoiceAnswers } from "@/lib/visit/voice";

/**
 * "Speak the visit": the ASHA describes what she sees; fixed word rules (lib/visit/voice.ts)
 * tick the matching checklist items. Nothing is submitted: she checks each highlighted item.
 */
export default function VoiceVisit({
  type,
  onFill,
  filledCount,
}: {
  type: VisitType;
  onFill: (answers: VoiceAnswers, filled: string[]) => void;
  filledCount: number;
}) {
  const [heard, setHeard] = useState("");
  const [matched, setMatched] = useState<number | null>(null);

  function onTranscript(t: string) {
    setHeard(t);
    const r = parseVisitSpeech(type, t);
    setMatched(r.filled.length);
    if (r.filled.length) onFill(r.answers, r.filled);
  }

  return (
    <section aria-labelledby="voice-h" className="space-y-3 rounded-2xl border-2 border-brand/30 bg-white p-4 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="voice-h" className="text-lg font-semibold">
          <span className="odia">{tr("voice.title")}</span> <span className="text-base text-muted">· {EN["voice.title"]}</span>
        </h2>
        <MicButton onTranscript={onTranscript} />
      </div>
      <p className="text-sm text-ink">
        <span className="odia block">{tr("voice.hint")}</span>
        <span className="block text-muted">{EN["voice.hint"]}</span>
      </p>
      {heard && (
        <div aria-live="polite" className="space-y-2 rounded-xl bg-paper px-3 py-2">
          <p className="text-sm">
            <span className="font-semibold">
              <span className="odia">{tr("voice.heard")}</span> · {EN["voice.heard"]}:
            </span>{" "}
            <span className="odia">“{heard}”</span>
          </p>
          {matched === 0 ? (
            <p className="text-sm text-accent">
              <span className="odia">{tr("voice.none")}</span> · {EN["voice.none"]}
            </p>
          ) : filledCount > 0 ? (
            <p className="text-sm">
              <span className="mr-1 inline-block rounded-full bg-sky-700 px-2.5 py-0.5 text-xs font-bold text-white">
                <span className="odia">{tr("voice.check")}</span> · {EN["voice.check"]} ({filledCount})
              </span>
              <span className="odia block">{tr("voice.check_note")}</span>
              <span className="block text-muted">{EN["voice.check_note"]}</span>
            </p>
          ) : null}
          <p className="text-xs text-muted">
            <span className="odia">{tr("voice.rules")}</span> · {EN["voice.rules"]}
          </p>
        </div>
      )}
    </section>
  );
}
