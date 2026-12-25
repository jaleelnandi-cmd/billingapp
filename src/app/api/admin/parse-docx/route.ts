import mammoth from "mammoth";
import { getSession } from "@/lib/auth";

export const dynamic = "force-dynamic";

/**
 * Accepts a .docx upload and returns the non-empty paragraphs as plain lines,
 * plus whether each paragraph was a heading (for quick header population).
 */
export async function POST(req: Request) {
  const session = await getSession();
  if (session?.role !== "admin") return Response.json({ error: "Forbidden" }, { status: 403 });

  const form = await req.formData().catch(() => null);
  const file = form?.get("file");
  if (!(file instanceof File)) {
    return Response.json({ error: "Upload a .docx file" }, { status: 400 });
  }
  if (!file.name.toLowerCase().endsWith(".docx")) {
    return Response.json({ error: "Only .docx files are supported" }, { status: 400 });
  }
  if (file.size > 5 * 1024 * 1024) {
    return Response.json({ error: "File too large (max 5 MB)" }, { status: 400 });
  }

  try {
    const buffer = Buffer.from(await file.arrayBuffer());
    const html = await mammoth.convertToHtml({ buffer });
    const lines: { text: string; heading: boolean }[] = [];
    const re = /<(h[1-6]|p)>([\s\S]*?)<\/\1>/g;
    let m: RegExpExecArray | null;
    while ((m = re.exec(html.value)) !== null) {
      const text = m[2]
        .replace(/<[^>]+>/g, "")
        .replace(/&amp;/g, "&")
        .replace(/&lt;/g, "<")
        .replace(/&gt;/g, ">")
        .replace(/&quot;/g, '"')
        .replace(/&#39;/g, "'")
        .replace(/\s+/g, " ")
        .trim();
      if (text) lines.push({ text, heading: m[1] !== "p" });
    }
    return Response.json({ lines, warnings: html.messages.map((x) => x.message) });
  } catch {
    return Response.json({ error: "Could not read this .docx file" }, { status: 422 });
  }
}
