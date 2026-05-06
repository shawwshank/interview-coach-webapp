"use client";

import { useMemo, useState, useTransition } from "react";
import { Check, Copy, FileCheck2, Sparkles, Undo2, X } from "lucide-react";
import { toast } from "sonner";
import {
  applyAcceptedChanges,
  setAcceptedChanges,
  type TailorChange,
} from "@/lib/commands/resume";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

type Props = {
  tailoringId: number;
  before: string;
  after: string;
  changes: TailorChange[];
  initialAccepted: string[];
  jdText: string;
};

export default function TailorView({
  tailoringId,
  before,
  after,
  changes,
  initialAccepted,
  jdText,
}: Props) {
  const [accepted, setAccepted] = useState<Set<string>>(new Set(initialAccepted));
  const [savingAccept, startSaving] = useTransition();
  const [showJd, setShowJd] = useState(false);
  const [applied, setApplied] = useState<string | null>(null);
  const [pulsing, setPulsing] = useState<string | null>(null);

  const edits = useMemo(() => changes.filter((c) => c.type !== "structural_gap"), [changes]);
  const gaps = useMemo(() => changes.filter((c) => c.type === "structural_gap"), [changes]);

  const persist = (next: Set<string>) => {
    setAccepted(next);
    startSaving(async () => {
      await setAcceptedChanges(tailoringId, [...next]);
    });
  };

  const toggle = (id: string) => {
    const next = new Set(accepted);
    if (next.has(id)) {
      next.delete(id);
    } else {
      next.add(id);
      setPulsing(id);
      setTimeout(() => setPulsing((p) => (p === id ? null : p)), 600);
    }
    persist(next);
  };

  const acceptAll = () => persist(new Set(edits.map((c) => c.id)));
  const rejectAll = () => persist(new Set());

  const onApply = async () => {
    const finalText = await applyAcceptedChanges(tailoringId);
    setApplied(finalText);
    toast.success(`Applied ${accepted.size} change${accepted.size === 1 ? "" : "s"}`);
  };

  const copy = async (text: string, label: string) => {
    await navigator.clipboard.writeText(text);
    toast.success(`${label} copied`);
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardContent className="flex flex-wrap items-center gap-2 pt-6">
          <Button variant="outline" size="sm" onClick={acceptAll}>
            <Check className="h-3.5 w-3.5" /> Accept all
          </Button>
          <Button variant="outline" size="sm" onClick={rejectAll}>
            <X className="h-3.5 w-3.5" /> Reject all
          </Button>
          <Badge variant="secondary" className="font-normal">
            {accepted.size} of {edits.length} accepted
            {savingAccept ? " · saving…" : ""}
          </Badge>

          <div className="ml-auto flex items-center gap-2">
            <Button variant="ghost" size="sm" onClick={() => setShowJd((v) => !v)}>
              {showJd ? "Hide" : "Show"} JD
            </Button>
            <Button variant="outline" size="sm" onClick={() => copy(after, "Tailored resume")}>
              <Copy className="h-3.5 w-3.5" /> Copy tailored
            </Button>
            <Button size="sm" onClick={onApply} disabled={accepted.size === 0}>
              <FileCheck2 className="h-3.5 w-3.5" /> Apply accepted
            </Button>
          </div>
        </CardContent>
      </Card>

      {showJd && (
        <Card>
          <CardContent className="pt-6">
            <pre className="max-h-64 overflow-auto whitespace-pre-wrap font-mono text-xs text-muted-foreground">
              {jdText}
            </pre>
          </CardContent>
        </Card>
      )}

      <div className="grid gap-4 lg:grid-cols-3">
        <Pane title="Original" body={before} mono />
        <Pane title="Tailored" body={after} mono accent />
        <ChangesList
          edits={edits}
          gaps={gaps}
          accepted={accepted}
          toggle={toggle}
          pulsing={pulsing}
        />
      </div>

      {applied && (
        <Card className="border-emerald-300 bg-emerald-50/50">
          <CardContent className="space-y-3 pt-6">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-emerald-900">
                <Sparkles className="h-4 w-4" />
                <h3 className="text-sm font-medium">
                  Final resume — original + {accepted.size} accepted edit
                  {accepted.size === 1 ? "" : "s"}
                </h3>
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={() => copy(applied, "Final resume")}
              >
                <Copy className="h-3.5 w-3.5" /> Copy
              </Button>
            </div>
            <pre className="max-h-96 overflow-auto rounded-md border border-emerald-200 bg-white p-4 font-mono text-xs whitespace-pre-wrap text-zinc-800">
              {applied}
            </pre>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

function Pane({
  title,
  body,
  mono,
  accent,
}: {
  title: string;
  body: string;
  mono?: boolean;
  accent?: boolean;
}) {
  return (
    <Card className={accent ? "border-zinc-900/20 ring-1 ring-zinc-900/5" : undefined}>
      <div className="border-b border-border px-4 py-2.5 text-xs font-medium uppercase tracking-wider text-muted-foreground">
        {title}
      </div>
      <pre
        className={`max-h-[70vh] overflow-auto p-4 text-xs whitespace-pre-wrap text-foreground ${mono ? "font-mono" : ""} leading-relaxed`}
      >
        {body}
      </pre>
    </Card>
  );
}

function ChangesList({
  edits,
  gaps,
  accepted,
  toggle,
  pulsing,
}: {
  edits: TailorChange[];
  gaps: TailorChange[];
  accepted: Set<string>;
  toggle: (id: string) => void;
  pulsing: string | null;
}) {
  return (
    <Card>
      <div className="border-b border-border px-4 py-2.5 text-xs font-medium uppercase tracking-wider text-muted-foreground">
        Changes
      </div>
      <div className="max-h-[70vh] divide-y divide-border overflow-auto">
        {edits.length === 0 && gaps.length === 0 && (
          <p className="p-4 text-xs text-muted-foreground">No changes returned.</p>
        )}
        {edits.map((c) => {
          const isAccepted = accepted.has(c.id);
          const isPulsing = pulsing === c.id;
          return (
            <div
              key={c.id}
              className={`space-y-2.5 p-4 text-xs transition-colors duration-500 ${
                isPulsing ? "bg-emerald-200/60" : isAccepted ? "bg-emerald-50/40" : ""
              }`}
            >
              <div className="font-medium text-foreground">{c.section}</div>
              {c.before && (
                <div className="leading-relaxed">
                  <span className="font-mono text-rose-700">−</span>{" "}
                  <span className="text-rose-700 line-through decoration-rose-300">
                    {c.before}
                  </span>
                </div>
              )}
              {c.after && (
                <div className="leading-relaxed">
                  <span className="font-mono text-emerald-700">+</span>{" "}
                  <span className="text-emerald-700">{c.after}</span>
                </div>
              )}
              <div className="rounded-md bg-muted/60 p-2.5 leading-relaxed">
                <div>
                  <span className="font-medium">Why:</span> {c.rationale}
                </div>
                {c.jd_hook && (
                  <div className="mt-1 text-muted-foreground">
                    <span className="font-medium">JD hook:</span> {c.jd_hook}
                  </div>
                )}
              </div>
              <div className="flex gap-2 pt-1">
                {isAccepted ? (
                  <>
                    <Button size="sm" variant="default" onClick={() => toggle(c.id)} disabled>
                      <Check className="h-3.5 w-3.5" /> Accepted
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => toggle(c.id)}
                    >
                      <Undo2 className="h-3.5 w-3.5" /> Undo
                    </Button>
                  </>
                ) : (
                  <Button size="sm" variant="outline" onClick={() => toggle(c.id)}>
                    <Check className="h-3.5 w-3.5" /> Accept
                  </Button>
                )}
              </div>
            </div>
          );
        })}
        {gaps.length > 0 && (
          <div className="bg-amber-50 p-4 text-xs">
            <div className="mb-2 font-medium uppercase tracking-wider text-amber-800">
              Structural gaps (not edited)
            </div>
            <ul className="space-y-2">
              {gaps.map((g) => (
                <li key={g.id} className="leading-relaxed text-amber-900">
                  <span className="font-medium">{g.section}:</span> {g.rationale}
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </Card>
  );
}
