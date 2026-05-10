"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { callClaude } from "@/lib/claude";
import { db, getProfile, upsertProfile, serializeProfileSnapshot } from "@/lib/db";
import { extractJsonBlock } from "@/lib/parse";
import { getUserId } from "@/lib/user";

export type KickoffInput = {
  target_roles: string;
  seniority_band: string;
  feedback_directness: number;
  interview_timeline: string;
  interview_history: string;
  biggest_concern: string;
  resume_raw: string;
};

type ResumeAnalysis = {
  positioning_strengths: string[];
  likely_concerns: string[];
  career_narrative_gaps: string[];
  story_seeds: string[];
  career_transition?: string;
  transition_narrative_status?: string;
};

export async function runKickoff(input: KickoffInput) {
  const userId = await getUserId();

  upsertProfile(userId, {
    target_roles: input.target_roles,
    seniority_band: input.seniority_band,
    feedback_directness: input.feedback_directness,
    interview_timeline: input.interview_timeline,
    interview_history: input.interview_history,
    biggest_concern: input.biggest_concern,
    resume_raw: input.resume_raw,
  });

  const profileSnapshot = serializeProfileSnapshot(getProfile(userId));

  const userMessage = `The user has just completed the kickoff form. Their inputs are in the profile snapshot above (Profile section + Resume).

Run **Step 2.5 (Resume Analysis)** and **Step 2.55 (Career Transition Detection)** from the kickoff workflow on their resume + target.

Return ONLY a single fenced \`\`\`json\`\`\` block, no prose, with this exact shape:

\`\`\`json
{
  "positioning_strengths": ["..."],
  "likely_concerns": ["..."],
  "career_narrative_gaps": ["..."],
  "story_seeds": ["..."],
  "career_transition": "none | function change | domain shift | IC↔management | industry pivot | career restart",
  "transition_narrative_status": "not started | in progress | strong"
}
\`\`\`

Each array should have 2-5 short, specific bullets. No markdown formatting inside the strings.`;

  const { text } = await callClaude({
    systemRefs: ["CLAUDE.md", "references/commands/kickoff.md"],
    profileSnapshot,
    userMessage,
    maxTokens: 4000,
  });

  const analysis = extractJsonBlock<ResumeAnalysis>(text);

  if (analysis) {
    upsertProfile(userId, {
      positioning_strengths: JSON.stringify(analysis.positioning_strengths ?? []),
      likely_concerns: JSON.stringify(analysis.likely_concerns ?? []),
      career_narrative_gaps: JSON.stringify(analysis.career_narrative_gaps ?? []),
      story_seeds: JSON.stringify(analysis.story_seeds ?? []),
      career_transition: analysis.career_transition ?? null,
      transition_narrative_status: analysis.transition_narrative_status ?? null,
    });
  }

  db()
    .prepare("INSERT INTO sessions (user_id, command, input_json, output_md) VALUES (?, ?, ?, ?)")
    .run(userId, "kickoff", JSON.stringify(input), text);

  revalidatePath("/");
  redirect("/");
}
