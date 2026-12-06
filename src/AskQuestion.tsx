import React, { useState } from "react";
import { Check } from "lucide-react";

export type AskOption = { label: string; description?: string; recommended?: boolean };
export type AskQuestionSpec = { id: string; header: string; question: string; multiSelect: boolean; options: AskOption[] };
export type AskAnswer = { choices: string[]; other: string };

const OTHER = "__lainnya__";

// Ambil blok ```vibe-questions {json}``` dari jawaban brain. Opsi rekomendasi: tepat satu per pertanyaan, selalu di urutan pertama.
export function extractAsk(text: string): { text: string; questions: AskQuestionSpec[]; done?: boolean } {
  const m = text.match(/```vibe-questions\s*([\s\S]*?)```/i);
  if (!m) return { text, questions: [] };
  try {
    const j = JSON.parse(m[1]);
    const questions: AskQuestionSpec[] = (j.questions || []).slice(0, 12).map((q: any, i: number): AskQuestionSpec => {
      let seen = false;
      const options: AskOption[] = (q.options || []).slice(0, 5).filter((o: any) => o && o.label).map((o: any) => {
        const recommended = !!o.recommended && !seen; seen = seen || recommended;
        return { label: String(o.label).slice(0, 80), description: o.description ? String(o.description).slice(0, 200) : undefined, recommended };
      }).sort((a: AskOption, b: AskOption) => Number(!!b.recommended) - Number(!!a.recommended));
      return { id: String(q.id || `q${i + 1}`), header: String(q.header || `Pertanyaan ${i + 1}`).slice(0, 16), question: String(q.question || ""), multiSelect: !!q.multiSelect, options };
    }).filter((q: AskQuestionSpec) => q.question && q.options.length >= 2);
    return { text: text.replace(m[0], "").trim(), questions, done: !!j.done };
  } catch { return { text, questions: [] }; }
}

export function summarize(questions: AskQuestionSpec[], answers: Record<string, AskAnswer>) {
  return questions.map((q, i) => {
    const a = answers[q.id] || { choices: [], other: "" };
    const parts = [...a.choices.filter((c) => c !== OTHER), ...(a.choices.includes(OTHER) && a.other.trim() ? [a.other.trim()] : [])];
    return `${i + 1}. ${q.header}: ${parts.join(", ")}`;
  }).join("\n");
}

// Kartu pertanyaan ala Claude: tab per pertanyaan, opsi bisa dipilih, "Lainnya" untuk jawaban bebas.
// Hanya opsi rekomendasi yang diberi label "Pilihan gue".
export default function AskQuestion({ questions, onSubmit, answeredText }: { questions: AskQuestionSpec[]; onSubmit: (answers: Record<string, AskAnswer>) => void; answeredText?: string }) {
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState<Record<string, AskAnswer>>({});
  if (answeredText) {
    return (
      <div className="ask-card ask-done" aria-label="Jawaban terkirim">
        <p className="mono text-[10px] tracking-[0.12em] text-[var(--muted)]">JAWABAN TERKIRIM</p>
        <p className="text-[12.5px] mt-1.5 whitespace-pre-line">{answeredText}</p>
      </div>
    );
  }
  const q = questions[step];
  const a = answers[q.id] || { choices: [], other: "" };
  const valid = (x: AskQuestionSpec) => { const v = answers[x.id]; return !!v && v.choices.length > 0 && (!v.choices.includes(OTHER) || v.other.trim().length > 0); };
  const toggle = (label: string) => setAnswers((prev) => {
    const cur = prev[q.id] || { choices: [], other: "" };
    const choices = q.multiSelect ? (cur.choices.includes(label) ? cur.choices.filter((c) => c !== label) : [...cur.choices, label]) : [label];
    return { ...prev, [q.id]: { ...cur, choices } };
  });
  const last = step === questions.length - 1;
  return (
    <div className="ask-card" role="group" aria-label="Pertanyaan dari brain">
      <div className="ask-tabs" role="tablist">
        {questions.map((x, i) => (
          <button key={x.id} role="tab" aria-selected={i === step} onClick={() => setStep(i)} className={`ask-tab ${i === step ? "on" : ""}`}>
            {valid(x) ? <Check size={12} /> : <span className="mono text-[10px]">{i + 1}</span>}<span>{x.header}</span>
          </button>
        ))}
      </div>
      <p className="font-semibold text-[14px] mt-3 leading-snug">{q.question}</p>
      <p className="text-[11.5px] text-[var(--muted)] mt-0.5">{q.multiSelect ? "Bisa pilih lebih dari satu." : "Pilih satu."}</p>
      <div className="mt-2.5 space-y-1.5" role={q.multiSelect ? "group" : "radiogroup"}>
        {[...q.options.map((o) => ({ key: o.label, o })), { key: OTHER, o: { label: "Lainnya", description: "Tulis jawaban sendiri." } as AskOption }].map(({ key, o }) => {
          const on = a.choices.includes(key);
          return (
            <div key={key}>
              <button role={q.multiSelect ? "checkbox" : "radio"} aria-checked={on} onClick={() => toggle(key)} className={`ask-opt ${on ? "on" : ""}`}>
                <span className={`ask-mark ${q.multiSelect ? "sq" : ""}`} aria-hidden="true">{on && <Check size={11} />}</span>
                <span className="min-w-0 flex-1">
                  <span className="flex items-center gap-2 flex-wrap"><b className="text-[13px] font-semibold">{o.label}</b>{o.recommended && <span className="ask-rec">Pilihan gue</span>}</span>
                  {o.description && <span className="block text-[12px] text-[var(--muted)] mt-0.5 leading-snug">{o.description}</span>}
                </span>
              </button>
              {key === OTHER && on && (
                <input autoFocus value={a.other} onChange={(e) => setAnswers((prev) => ({ ...prev, [q.id]: { ...(prev[q.id] || { choices: [OTHER], other: "" }), other: e.target.value } }))} aria-label="Jawaban sendiri" placeholder="Ketik jawaban lo…" className="w-full mt-1.5 glass-input px-3 text-[13px]" style={{ height: 44 }} />
              )}
            </div>
          );
        })}
      </div>
      <div className="flex gap-2 mt-3">
        {step > 0 && <button onClick={() => setStep(step - 1)} className="btn btn-ghost btn-sm">Kembali</button>}
        {last
          ? <button onClick={() => onSubmit(answers)} disabled={!questions.every(valid)} className="btn btn-primary btn-sm ml-auto">Kirim jawaban</button>
          : <button onClick={() => setStep(step + 1)} disabled={!valid(q)} className="btn btn-primary btn-sm ml-auto">Lanjut</button>}
      </div>
    </div>
  );
}
