import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  const form = await req.formData();
  const file = form.get("file");
  if (!(file instanceof File)) {
    return NextResponse.json({ error: "Missing file" }, { status: 400 });
  }
  const buf = Buffer.from(await file.arrayBuffer());

  if (file.name.toLowerCase().endsWith(".pdf") || file.type === "application/pdf") {
    try {
      // pdf-parse uses CJS; require lazily so it's not bundled into edge.
      const { PDFParse } = await import("pdf-parse");
      const parser = new PDFParse({ data: new Uint8Array(buf) });
      try {
        const result = await parser.getText();
        // v2 returns { pages: [...], text: "concatenated string" } — fall back if shape changes.
        const text =
          (result as { text?: string }).text ??
          (result as { pages?: { text: string }[] }).pages?.map((p) => p.text).join("\n\n") ??
          "";
        return NextResponse.json({ text: text.trim() });
      } finally {
        await parser.destroy().catch(() => {});
      }
    } catch (e) {
      return NextResponse.json(
        { error: e instanceof Error ? e.message : "PDF parse failed" },
        { status: 500 }
      );
    }
  }

  // Plain text / Markdown — return as-is.
  return NextResponse.json({ text: buf.toString("utf-8") });
}
