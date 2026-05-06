"use client";

import { useState, useTransition } from "react";
import { Loader2, Wand2 } from "lucide-react";
import { runTailor } from "@/lib/commands/resume";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";

export default function TailorForm({ disabled }: { disabled?: boolean }) {
  const [company, setCompany] = useState("");
  const [role, setRole] = useState("");
  const [jd, setJd] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const onSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!jd.trim() || disabled) return;
    setError(null);
    startTransition(async () => {
      try {
        await runTailor({
          company: company || undefined,
          role_title: role || undefined,
          jd_text: jd,
        });
      } catch (e) {
        setError(e instanceof Error ? e.message : "Something went wrong.");
      }
    });
  };

  return (
    <Card>
      <CardContent className="pt-6">
        <form onSubmit={onSubmit} className="space-y-5">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="company">
                Company <span className="text-muted-foreground font-normal">(optional)</span>
              </Label>
              <Input
                id="company"
                value={company}
                onChange={(e) => setCompany(e.target.value)}
                placeholder="Airbnb"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="role">
                Role title <span className="text-muted-foreground font-normal">(optional)</span>
              </Label>
              <Input
                id="role"
                value={role}
                onChange={(e) => setRole(e.target.value)}
                placeholder="Senior PM, Guest Discovery"
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="jd">Job description</Label>
            <Textarea
              id="jd"
              value={jd}
              onChange={(e) => setJd(e.target.value)}
              rows={14}
              placeholder="Paste the full JD here…"
              className="font-mono text-sm"
            />
          </div>

          {error && (
            <p className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>
          )}

          <Button type="submit" disabled={disabled || !jd.trim() || isPending}>
            {isPending ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Tailoring… (60–90s)
              </>
            ) : (
              <>
                <Wand2 className="h-4 w-4" />
                Tailor resume
              </>
            )}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
