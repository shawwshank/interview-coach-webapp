import Anthropic from "@anthropic-ai/sdk";
import fs from "fs/promises";
import path from "path";

const SKILL_ROOT =
  process.env.SKILL_ROOT ??
  path.resolve(process.cwd(), "../../../context-directory/interview-coach-skill");

let _client: Anthropic | null = null;
function client(): Anthropic {
  if (_client) return _client;
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) throw new Error("ANTHROPIC_API_KEY is not set");
  _client = new Anthropic({ apiKey });
  return _client;
}

export const MODEL = "claude-sonnet-4-6";

export function skillPath(rel: string): string {
  return path.join(SKILL_ROOT, rel);
}

async function readSkillFile(rel: string): Promise<string> {
  const p = skillPath(rel);
  return fs.readFile(p, "utf-8");
}

export type CallClaudeArgs = {
  /** Skill repo file paths (relative to SKILL_ROOT) loaded as cached system blocks. */
  systemRefs: string[];
  /** Serialized profile snapshot — also cached. */
  profileSnapshot: string;
  /** The user-turn content. */
  userMessage: string;
  /** Optional max tokens (default 8000). */
  maxTokens?: number;
};

export async function callClaude({
  systemRefs,
  profileSnapshot,
  userMessage,
  maxTokens = 8000,
}: CallClaudeArgs) {
  const refTexts = await Promise.all(systemRefs.map(readSkillFile));

  // Anthropic caps cache_control at 4 blocks per request. Cache the (large, stable)
  // skill refs; leave the profile snapshot uncached — it's small and per-user-state.
  const MAX_CACHED = 4;
  const systemBlocks: Anthropic.TextBlockParam[] = refTexts.map((text, i) => ({
    type: "text",
    text: `# Reference: ${systemRefs[i]}\n\n${text}`,
    ...(i < MAX_CACHED ? { cache_control: { type: "ephemeral" as const } } : {}),
  }));
  systemBlocks.push({ type: "text", text: profileSnapshot });

  const resp = await client().messages.create({
    model: MODEL,
    max_tokens: maxTokens,
    system: systemBlocks,
    messages: [{ role: "user", content: userMessage }],
  });

  const text = resp.content
    .filter((b): b is Anthropic.TextBlock => b.type === "text")
    .map((b) => b.text)
    .join("\n");

  return { text, raw: resp };
}
