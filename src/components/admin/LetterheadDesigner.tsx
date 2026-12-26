"use client";

import { useEffect, useRef, useState } from "react";
import LetterheadView from "@/components/LetterheadView";
import { FONT_OPTIONS, normalizeLetterhead, type HeaderAttachmentMode, type LetterheadConfig, type LineConfig, type LogoAlign } from "@/lib/types";
import type { AdminUser } from "@/components/admin/UsersPanel";

const LINE_LABELS = ["Line 1 · Business / Shop name", "Line 2 · Category / Services", "Line 3 · Place / Address", "Line 4 · Mobile number"];

export default function LetterheadDesigner({ user, onClose }: { user: AdminUser; onClose: () => void }) {
  const [config, setConfig] = useState<LetterheadConfig | null>(null);
  const [status, setStatus] = useState<{ type: "ok" | "err"; text: string } | null>(null);
  const [saving, setSaving] = useState(false);
  const [pasteText, setPasteText] = useState("");
  const [docBusy, setDocBusy] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const logoRef = useRef<HTMLInputElement>(null);
  const headerRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    let alive = true;
    setConfig(null);
    fetch(`/api/admin/users/${user.id}`, { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => {
        if (alive) setConfig(normalizeLetterhead(d.user?.letterhead));
      });
    return () => {
      alive = false;
    };
  }, [user.id]);

  function flash(type: "ok" | "err", text: string) {
    setStatus({ type, text });
    setTimeout(() => setStatus(null), 4000);
  }

  function updateLine(i: number, patch: Partial<LineConfig>) {
    setConfig((c) => {
      if (!c) return c;
      const lines = [...c.lines];
      lines[i] = { ...lines[i], ...patch };
      return { ...c, lines };
    });
  }

  function applyLines(items: { text: string; heading?: boolean }[]) {
    setConfig((c) => {
      if (!c) return c;
      const lines = [...c.lines];
      items.slice(0, lines.length).forEach((it, i) => {
        lines[i] = {
          ...lines[i],
          text: it.text,
          ...(it.heading !== undefined ? { bold: it.heading || (i === 0 && lines[i].bold) } : {}),
        };
      });
      return { ...c, lines };
    });
    flash("ok", `Applied ${Math.min(items.length, config?.lines.length ?? 4)} line(s) to the header. Review and save.`);
  }

  function applyPaste() {
    const items = pasteText
      .split(/\r?\n/)
      .map((t) => t.trim())
      .filter(Boolean)
      .map((text) => ({ text }));
    if (!items.length) return flash("err", "Paste some text first");
    applyLines(items);
    setPasteText("");
  }

  async function importDocx(file: File) {
    setDocBusy(true);
    const form = new FormData();
    form.append("file", file);
    const res = await fetch("/api/admin/parse-docx", { method: "POST", body: form });
    const data = await res.json();
    setDocBusy(false);
    if (!res.ok) return flash("err", data.error || "Import failed");
    if (!data.lines?.length) return flash("err", "No text found in document");
    applyLines(data.lines);
  }

  function readLogo(file: File) {
    if (file.size > 800 * 1024) return flash("err", "Logo too large (max 800 KB)");
    const reader = new FileReader();
    reader.onload = () => {
      setConfig((c) => (c ? { ...c, headerMode: "logo" as HeaderAttachmentMode, logo: { ...c.logo, dataUrl: String(reader.result) } } : c));
    };
    reader.readAsDataURL(file);
  }

  function readHeaderImage(file: File) {
    if (file.size > 1500 * 1024) return flash("err", "Header image too large (max 1.5 MB)");
    const reader = new FileReader();
    reader.onload = () => {
      setConfig((c) =>
        c
          ? {
              ...c,
              headerMode: "header_image" as HeaderAttachmentMode,
              headerImage: {
                dataUrl: String(reader.result),
                height: c.headerImage?.height ?? 120,
                hideLines: c.headerImage?.hideLines ?? true,
              },
            }
          : c
      );
    };
    reader.readAsDataURL(file);
  }

  async function save() {
    if (!config) return;
    setSaving(true);
    const res = await fetch(`/api/admin/users/${user.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ letterhead: config }),
    });
    setSaving(false);
    if (!res.ok) return flash("err", "Could not save letterhead");
    flash("ok", "Letterhead saved to " + user.mobile);
  }

  if (!config) {
    return <div className="rounded-2xl bg-white p-6 text-center text-slate-500 shadow-sm">Loading designer…</div>;
  }

  const card = "rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-200";
  const label = "mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-600";
  const input = "w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-slate-900";
  const mode: HeaderAttachmentMode = config.headerMode ?? "logo";
  const headerImg = config.headerImage ?? { dataUrl: null, height: 120, hideLines: true };

  return (
    <div className="grid gap-4">
      <section className={card}>
        <div className="mb-3 flex items-center justify-between gap-2">
          <div>
            <h2 className="text-lg font-bold text-slate-950">Letterhead designer</h2>
            <p className="text-xs text-slate-600">For user <strong>{user.mobile}</strong></p>
          </div>
          <button onClick={onClose} className="rounded-md bg-slate-200 px-2.5 py-1.5 text-xs font-semibold">
            Close
          </button>
        </div>

        <h3 className="mb-2 text-sm font-bold text-slate-900">Live preview</h3>
        <div className="rounded-xl border border-dashed border-slate-300 bg-white p-3">
          <LetterheadView config={config} />
          <div className="mt-2 flex justify-between text-xs text-slate-500">
            <span>Customer: sample</span>
            <span>Bill No: 1 · Date: auto</span>
          </div>
        </div>
      </section>

      <section className={card}>
        <h3 className="mb-3 text-sm font-bold text-slate-900">Logo & Header attachment</h3>
        <div className="mb-3 grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => setConfig({ ...config, headerMode: "logo" })}
            className={`rounded-lg border py-2 text-xs font-bold ${mode === "logo" ? "border-blue-900 bg-blue-900 text-white" : "border-slate-300 bg-white text-slate-800"}`}
          >
            Logo + Lines
          </button>
          <button
            type="button"
            onClick={() => setConfig({ ...config, headerMode: "header_image" })}
            className={`rounded-lg border py-2 text-xs font-bold ${mode === "header_image" ? "border-blue-900 bg-blue-900 text-white" : "border-slate-300 bg-white text-slate-800"}`}
          >
            Full Header Image
          </button>
        </div>

        <div className="grid gap-3">
          <div className="rounded-xl border border-blue-200 bg-blue-50/50 p-3">
            <span className={label}>Attach complete header (PNG / JPG)</span>
            <input
              ref={headerRef}
              type="file"
              accept="image/png,image/jpeg,.png,.jpg,.jpeg"
              className="block w-full text-xs"
              onChange={(e) => e.target.files?.[0] && readHeaderImage(e.target.files[0])}
            />
            {headerImg.dataUrl && (
              <div className="mt-2 flex items-center justify-between gap-2">
                <span className="text-[11px] font-semibold text-emerald-700">Header image attached</span>
                <button
                  type="button"
                  onClick={() => {
                    setConfig({ ...config, headerMode: "logo", headerImage: { ...headerImg, dataUrl: null } });
                    if (headerRef.current) headerRef.current.value = "";
                  }}
                  className="text-xs font-semibold text-red-600"
                >
                  Remove header image
                </button>
              </div>
            )}
            <div className="mt-2">
              <span className={label}>Header height: {headerImg.height}px</span>
              <input
                type="range"
                min={60}
                max={260}
                value={headerImg.height}
                onChange={(e) => setConfig({ ...config, headerImage: { ...headerImg, height: Number(e.target.value) } })}
                className="w-full"
              />
            </div>
            <label className="mt-2 flex items-center gap-2 text-xs text-slate-700">
              <input
                type="checkbox"
                checked={headerImg.hideLines}
                onChange={(e) => setConfig({ ...config, headerImage: { ...headerImg, hideLines: e.target.checked } })}
              />
              Hide text lines when using header image
            </label>
          </div>

          <div>
            <span className={label}>Logo upload (PNG / JPG / SVG)</span>
            <input
              ref={logoRef}
              type="file"
              accept="image/png,image/jpeg,image/svg+xml,.svg,.png,.jpg,.jpeg"
              className="block w-full text-xs"
              onChange={(e) => e.target.files?.[0] && readLogo(e.target.files[0])}
            />
            {config.logo.dataUrl && (
              <button
                onClick={() => {
                  setConfig({ ...config, logo: { ...config.logo, dataUrl: null } });
                  if (logoRef.current) logoRef.current.value = "";
                }}
                className="mt-1 text-xs font-semibold text-red-600"
              >
                Remove logo
              </button>
            )}
          </div>
          <div>
            <span className={label}>Alignment</span>
            <select
              className={input}
              value={config.logo.align}
              onChange={(e) => setConfig({ ...config, logo: { ...config.logo, align: e.target.value as LogoAlign } })}
            >
              <option value="left">Left (above text)</option>
              <option value="center">Center (above text)</option>
              <option value="right">Right (above text)</option>
              <option value="inline">Inline (beside text)</option>
            </select>
          </div>
          <div>
            <span className={label}>Logo size: {config.logo.size}px</span>
            <input
              type="range"
              min={24}
              max={160}
              value={config.logo.size}
              onChange={(e) => setConfig({ ...config, logo: { ...config.logo, size: Number(e.target.value) } })}
              className="w-full"
            />
          </div>
        </div>
      </section>

      <section className={card}>
        <h3 className="mb-1 text-sm font-bold text-slate-900">Quick fill from Word</h3>
        <p className="mb-3 text-xs text-slate-600">
          Upload a .docx (first 4 paragraphs fill Lines 1–4; headings become bold), or paste text copied from Word
          (one line per row).
        </p>
        <div className="grid gap-3">
          <div>
            <span className={label}>Upload .docx</span>
            <input
              ref={fileRef}
              type="file"
              accept=".docx,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
              disabled={docBusy}
              className="block w-full text-xs"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) importDocx(f);
                e.target.value = "";
              }}
            />
            {docBusy && <p className="mt-1 text-xs text-slate-500">Reading document…</p>}
          </div>
          <div>
            <span className={label}>Paste from Word</span>
            <textarea
              rows={3}
              value={pasteText}
              onChange={(e) => setPasteText(e.target.value)}
              placeholder={"Shree Lakshmi Stores\nAll types of hardware\nMG Road, Kochi\n9876543210"}
              className={input}
            />
            <button onClick={applyPaste} className="mt-1 rounded-md bg-slate-800 px-3 py-1.5 text-xs font-semibold text-white">
              Apply pasted lines
            </button>
          </div>
        </div>
      </section>

      <section className={card}>
        <h3 className="mb-3 text-sm font-bold text-slate-900">Header lines</h3>
        <div className="grid gap-4">
          {config.lines.map((l, i) => (
            <div key={i} className="rounded-xl bg-slate-50 p-3 ring-1 ring-slate-200">
              <p className="mb-2 text-xs font-bold text-blue-900">{LINE_LABELS[i] ?? `Line ${i + 1}`}</p>
              <input
                className={`${input} mb-2`}
                value={l.text}
                onChange={(e) => updateLine(i, { text: e.target.value })}
              />
              <div className="grid grid-cols-2 gap-2">
                <div className="col-span-2">
                  <span className={label}>Font</span>
                  <select className={input} value={l.fontFamily} onChange={(e) => updateLine(i, { fontFamily: e.target.value })}>
                    {FONT_OPTIONS.map((f) => (
                      <option key={f.value} value={f.value}>
                        {f.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <span className={label}>Size (px)</span>
                  <input
                    type="number"
                    min={10}
                    max={36}
                    className={input}
                    value={l.fontSize}
                    onChange={(e) => updateLine(i, { fontSize: Math.min(36, Math.max(10, Number(e.target.value) || 10)) })}
                  />
                </div>
                <div>
                  <span className={label}>Color</span>
                  <input
                    type="color"
                    value={l.color}
                    onChange={(e) => updateLine(i, { color: e.target.value })}
                    className="h-[38px] w-full cursor-pointer rounded-lg border border-slate-300 bg-white p-1"
                  />
                </div>
                <div>
                  <span className={label}>Align</span>
                  <select className={input} value={l.align} onChange={(e) => updateLine(i, { align: e.target.value as LineConfig["align"] })}>
                    <option value="left">Left</option>
                    <option value="center">Center</option>
                    <option value="right">Right</option>
                  </select>
                </div>
                <div className="flex items-end gap-2">
                  <button
                    type="button"
                    onClick={() => updateLine(i, { bold: !l.bold })}
                    className={`h-[38px] flex-1 rounded-lg border text-sm font-bold ${l.bold ? "border-blue-900 bg-blue-900 text-white" : "border-slate-300 bg-white"}`}
                  >
                    B
                  </button>
                  <button
                    type="button"
                    onClick={() => updateLine(i, { italic: !l.italic })}
                    className={`h-[38px] flex-1 rounded-lg border text-sm italic ${l.italic ? "border-blue-900 bg-blue-900 text-white" : "border-slate-300 bg-white"}`}
                  >
                    I
                  </button>
                </div>
              </div>
              <input
                type="range"
                min={10}
                max={36}
                value={l.fontSize}
                onChange={(e) => updateLine(i, { fontSize: Number(e.target.value) })}
                className="mt-2 w-full"
                aria-label={`Line ${i + 1} font size`}
              />
            </div>
          ))}
        </div>
      </section>

      <section className={card}>
        <h3 className="mb-3 text-sm font-bold text-slate-900">Colors & divider</h3>
        <div className="grid gap-3">
          <div>
            <span className={label}>Header background</span>
            <div className="flex gap-2">
              <input
                type="color"
                value={config.headerBg === "transparent" ? "#ffffff" : config.headerBg}
                onChange={(e) => setConfig({ ...config, headerBg: e.target.value })}
                className="h-[38px] w-14 cursor-pointer rounded-lg border border-slate-300 p-1"
              />
              <button onClick={() => setConfig({ ...config, headerBg: "transparent" })} className="rounded-lg bg-slate-200 px-2 text-xs font-semibold">
                None
              </button>
            </div>
          </div>
          <div>
            <span className={label}>Divider</span>
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={config.divider.enabled}
                onChange={(e) => setConfig({ ...config, divider: { ...config.divider, enabled: e.target.checked } })}
              />
              Show accent line
            </label>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <span className={label}>Divider color</span>
              <input
                type="color"
                value={config.divider.color}
                onChange={(e) => setConfig({ ...config, divider: { ...config.divider, color: e.target.value } })}
                className="h-[38px] w-full cursor-pointer rounded-lg border border-slate-300 p-1"
              />
            </div>
            <div>
              <span className={label}>Thickness: {config.divider.thickness}px</span>
              <input
                type="range"
                min={1}
                max={6}
                value={config.divider.thickness}
                onChange={(e) => setConfig({ ...config, divider: { ...config.divider, thickness: Number(e.target.value) } })}
                className="w-full"
              />
            </div>
          </div>
        </div>
      </section>

      <div className="sticky bottom-0 z-10 flex items-center gap-3 rounded-2xl bg-white/95 p-3 shadow-lg ring-1 ring-slate-200 backdrop-blur">
        <button
          onClick={save}
          disabled={saving}
          className="flex-1 rounded-xl bg-blue-900 py-3 font-semibold text-white disabled:opacity-60"
        >
          {saving ? "Saving…" : "Save letterhead"}
        </button>
        {status && (
          <p className={`text-xs font-semibold ${status.type === "ok" ? "text-emerald-700" : "text-red-700"}`}>{status.text}</p>
        )}
      </div>
    </div>
  );
}
