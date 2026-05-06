"use client";

import { useState, useTransition } from "react";
import { ChevronLeft, ChevronRight, Loader2 } from "lucide-react";
import { runKickoff, type KickoffInput } from "@/lib/commands/kickoff";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import ResumeUpload from "@/components/ResumeUpload";

const STEPS = [
  { key: "target_roles", title: "What role are you going after?", helper: "Include seniority if you know it.", placeholder: "Senior PM at consumer tech companies", multiline: false },
  { key: "seniority_band", title: "What's your seniority band?", helper: "e.g. IC4, Senior, Staff, Director.", placeholder: "Senior", multiline: false },
  { key: "interview_timeline", title: "When's your next interview?", helper: "A specific date or range is best.", placeholder: "Two weeks out", multiline: false },
  { key: "interview_history", title: "Have you been interviewing for this type of role?", helper: "How many, how have they gone?", placeholder: "Active for 3 months — getting to final rounds at 2 places, no offers yet.", multiline: true },
  { key: "biggest_concern", title: "What's your biggest concern?", helper: "The one thing you're most worried about.", placeholder: "Articulating impact when scope was shared", multiline: true },
  { key: "resume_raw", title: "Paste your resume.", helper: "Plain text or Markdown both work.", placeholder: "Paste here…", multiline: true, big: true },
] as const;

type StepKey = (typeof STEPS)[number]["key"];

export default function KickoffWizard() {
  const [step, setStep] = useState(0);
  const [values, setValues] = useState<Record<StepKey, string>>({
    target_roles: "",
    seniority_band: "",
    interview_timeline: "",
    interview_history: "",
    biggest_concern: "",
    resume_raw: "",
  });
  const [directness, setDirectness] = useState(5);
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const current = STEPS[step];
  const isLast = step === STEPS.length - 1;
  const value = values[current.key];
  const progress = ((step + 1) / STEPS.length) * 100;

  const onNext = () => {
    if (!value.trim()) return;
    if (isLast) {
      const payload: KickoffInput = {
        target_roles: values.target_roles,
        seniority_band: values.seniority_band,
        feedback_directness: directness,
        interview_timeline: values.interview_timeline,
        interview_history: values.interview_history,
        biggest_concern: values.biggest_concern,
        resume_raw: values.resume_raw,
      };
      setError(null);
      startTransition(async () => {
        try {
          await runKickoff(payload);
        } catch (e) {
          setError(e instanceof Error ? e.message : "Something went wrong.");
        }
      });
    } else {
      setStep((s) => s + 1);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <div className="flex-1">
          <div className="h-1 overflow-hidden rounded-full bg-zinc-200">
            <div
              className="h-full rounded-full bg-zinc-900 transition-all duration-300"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>
        <Badge variant="secondary" className="font-normal">
          {step + 1} / {STEPS.length}
        </Badge>
      </div>

      <Card>
        <CardHeader>
          <h1 className="text-2xl font-semibold tracking-tight">{current.title}</h1>
          <p className="text-sm text-muted-foreground">{current.helper}</p>
        </CardHeader>
        <CardContent className="space-y-6">
          {current.multiline ? (
            <div className="space-y-2">
              {current.key === "resume_raw" && (
                <div className="flex justify-end">
                  <ResumeUpload
                    onText={(text) => setValues((v) => ({ ...v, resume_raw: text }))}
                  />
                </div>
              )}
              <Textarea
                value={value}
                onChange={(e) => setValues((v) => ({ ...v, [current.key]: e.target.value }))}
                placeholder={current.placeholder}
                rows={"big" in current && current.big ? 18 : 4}
                className="font-mono text-sm"
                autoFocus
              />
            </div>
          ) : (
            <Input
              type="text"
              value={value}
              onChange={(e) => setValues((v) => ({ ...v, [current.key]: e.target.value }))}
              placeholder={current.placeholder}
              autoFocus
            />
          )}

          {isLast && (
            <div className="space-y-2 rounded-lg border border-border bg-muted/30 p-4">
              <div className="flex items-baseline justify-between">
                <Label>Feedback directness</Label>
                <span className="text-sm tabular-nums text-muted-foreground">
                  {directness} / 10
                </span>
              </div>
              <input
                type="range"
                min={1}
                max={10}
                value={directness}
                onChange={(e) => setDirectness(Number(e.target.value))}
                className="w-full accent-zinc-900"
              />
              <p className="text-xs text-muted-foreground">10 = brutally honest.</p>
            </div>
          )}

          {error && (
            <p className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>
          )}
        </CardContent>
      </Card>

      <div className="flex items-center justify-between">
        <Button
          type="button"
          variant="ghost"
          onClick={() => setStep((s) => Math.max(0, s - 1))}
          disabled={step === 0 || isPending}
        >
          <ChevronLeft className="h-4 w-4" />
          Back
        </Button>
        <Button type="button" onClick={onNext} disabled={!value.trim() || isPending}>
          {isPending ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Analyzing…
            </>
          ) : isLast ? (
            "Finish"
          ) : (
            <>
              Next
              <ChevronRight className="h-4 w-4" />
            </>
          )}
        </Button>
      </div>
    </div>
  );
}
