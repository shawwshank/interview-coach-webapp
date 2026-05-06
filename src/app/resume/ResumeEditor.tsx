"use client";

import { useState, useTransition } from "react";
import { Loader2, Save } from "lucide-react";
import { toast } from "sonner";
import { saveBaseResume } from "@/lib/commands/resume";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import ResumeUpload from "@/components/ResumeUpload";

export default function ResumeEditor({ initial }: { initial: string }) {
  const [value, setValue] = useState(initial);
  const [savedValue, setSavedValue] = useState(initial);
  const [isPending, startTransition] = useTransition();

  const dirty = value !== savedValue;
  const onSave = () => {
    startTransition(async () => {
      await saveBaseResume(value);
      setSavedValue(value);
      toast.success("Resume saved");
    });
  };

  return (
    <Card>
      <CardContent className="space-y-3 pt-6">
        <div className="flex justify-end">
          <ResumeUpload onText={setValue} />
        </div>
        <Textarea
          value={value}
          onChange={(e) => setValue(e.target.value)}
          rows={28}
          className="font-mono text-sm leading-relaxed"
          placeholder="Paste your full resume in Markdown or plain text…"
        />
        <div className="flex items-center justify-between">
          <p className="text-xs text-muted-foreground">
            {dirty ? (
              <span className="text-amber-600">● Unsaved changes</span>
            ) : (
              <span>Up to date</span>
            )}
          </p>
          <Button onClick={onSave} disabled={isPending || !value.trim() || !dirty}>
            {isPending ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" /> Saving…
              </>
            ) : (
              <>
                <Save className="h-4 w-4" /> Save
              </>
            )}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
