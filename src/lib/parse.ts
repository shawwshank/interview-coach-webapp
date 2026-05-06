/** Extract the first ```json ... ``` block from a markdown string and parse it. */
export function extractJsonBlock<T = unknown>(md: string): T | null {
  const match = md.match(/```json\s*([\s\S]*?)```/);
  if (!match) return null;
  try {
    return JSON.parse(match[1]) as T;
  } catch {
    return null;
  }
}
