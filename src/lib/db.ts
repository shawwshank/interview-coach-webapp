import Database from "better-sqlite3";
import path from "path";
import fs from "fs";

const DB_PATH = process.env.DB_PATH ?? path.join(process.cwd(), "data", "coach.db");

let _db: Database.Database | null = null;

export function db(): Database.Database {
  if (_db) return _db;
  fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });
  _db = new Database(DB_PATH);
  _db.pragma("journal_mode = WAL");
  _db.pragma("foreign_keys = ON");
  migrate(_db);
  return _db;
}

function migrate(d: Database.Database) {
  d.exec(`
    CREATE TABLE IF NOT EXISTS profile (
      id INTEGER PRIMARY KEY CHECK (id = 1),
      target_roles TEXT,
      seniority_band TEXT,
      feedback_directness INTEGER DEFAULT 5,
      interview_timeline TEXT,
      interview_history TEXT,
      biggest_concern TEXT,
      career_transition TEXT,
      transition_narrative_status TEXT,
      resume_raw TEXT,
      positioning_strengths TEXT,
      likely_concerns TEXT,
      career_narrative_gaps TEXT,
      story_seeds TEXT,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS companies (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      jd_text TEXT,
      fit_verdict TEXT,
      prep_brief_md TEXT,
      usage_json TEXT,
      duration_ms INTEGER,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS resume_tailorings (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      company_id INTEGER REFERENCES companies(id) ON DELETE SET NULL,
      jd_text TEXT NOT NULL,
      resume_before TEXT NOT NULL,
      resume_after TEXT NOT NULL,
      changes_json TEXT NOT NULL,
      accepted_changes_json TEXT,
      usage_json TEXT,
      duration_ms INTEGER,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS sessions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      command TEXT NOT NULL,
      input_json TEXT,
      output_md TEXT,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    );
  `);

  // Idempotent column adds for existing DBs (try/catch since SQLite has no IF NOT EXISTS for ALTER).
  for (const sql of [
    "ALTER TABLE companies ADD COLUMN usage_json TEXT",
    "ALTER TABLE companies ADD COLUMN duration_ms INTEGER",
    "ALTER TABLE resume_tailorings ADD COLUMN usage_json TEXT",
    "ALTER TABLE resume_tailorings ADD COLUMN duration_ms INTEGER",
  ]) {
    try {
      d.exec(sql);
    } catch {
      // column already exists — ignore
    }
  }
}

export type ProfileRow = {
  id: 1;
  target_roles: string | null;
  seniority_band: string | null;
  feedback_directness: number;
  interview_timeline: string | null;
  interview_history: string | null;
  biggest_concern: string | null;
  career_transition: string | null;
  transition_narrative_status: string | null;
  resume_raw: string | null;
  positioning_strengths: string | null;
  likely_concerns: string | null;
  career_narrative_gaps: string | null;
  story_seeds: string | null;
  created_at: string;
  updated_at: string;
};

export function getProfile(): ProfileRow | null {
  return (db().prepare("SELECT * FROM profile WHERE id = 1").get() as ProfileRow) ?? null;
}

export function upsertProfile(patch: Partial<Omit<ProfileRow, "id" | "created_at" | "updated_at">>) {
  const existing = getProfile();
  const merged = { ...(existing ?? {}), ...patch };
  const cols = Object.keys(merged).filter((k) => k !== "id" && k !== "created_at" && k !== "updated_at");
  const placeholders = cols.map((c) => `@${c}`).join(", ");
  const setClause = cols.map((c) => `${c} = @${c}`).join(", ");
  if (existing) {
    db()
      .prepare(`UPDATE profile SET ${setClause}, updated_at = CURRENT_TIMESTAMP WHERE id = 1`)
      .run(merged);
  } else {
    db()
      .prepare(`INSERT INTO profile (id, ${cols.join(", ")}) VALUES (1, ${placeholders})`)
      .run(merged);
  }
  return getProfile()!;
}

export function serializeProfileSnapshot(p: ProfileRow | null): string {
  if (!p) return "# Coaching State\n\n(No profile yet — user has not completed kickoff.)";
  const json = (s: string | null) => {
    if (!s) return "[]";
    try {
      return JSON.stringify(JSON.parse(s), null, 2);
    } catch {
      return s;
    }
  };
  return `# Coaching State

## Profile
- Target roles: ${p.target_roles ?? "—"}
- Seniority band: ${p.seniority_band ?? "—"}
- Feedback directness: ${p.feedback_directness}/10
- Interview timeline: ${p.interview_timeline ?? "—"}
- Interview history: ${p.interview_history ?? "—"}
- Biggest concern: ${p.biggest_concern ?? "—"}
- Career transition: ${p.career_transition ?? "—"}
- Transition narrative status: ${p.transition_narrative_status ?? "—"}

## Resume Analysis
### Positioning Strengths
${json(p.positioning_strengths)}

### Likely Concerns
${json(p.likely_concerns)}

### Career Narrative Gaps
${json(p.career_narrative_gaps)}

### Story Seeds
${json(p.story_seeds)}

## Resume (raw)
${p.resume_raw ?? "(none)"}
`;
}
