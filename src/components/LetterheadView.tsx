import type { CSSProperties } from "react";
import type { LetterheadConfig, LineConfig } from "@/lib/types";

export function lineStyle(l: LineConfig): CSSProperties {
  return {
    fontFamily: l.fontFamily,
    fontSize: `${l.fontSize}px`,
    fontWeight: l.bold ? 700 : 400,
    fontStyle: l.italic ? "italic" : "normal",
    color: l.color,
    textAlign: l.align,
    lineHeight: 1.25,
    margin: 0,
    whiteSpace: "pre-wrap",
    wordBreak: "break-word",
  };
}

/** Renders either the admin-designed letterhead lines + logo, or a full-width attached header image. */
export default function LetterheadView({ config }: { config: LetterheadConfig }) {
  const { logo, lines, divider, headerBg, headerMode, headerImage } = config;
  const useHeaderImage = headerMode === "header_image" && !!headerImage?.dataUrl;

  const logoEl = logo.dataUrl ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={logo.dataUrl} alt="Logo" style={{ height: logo.size, maxWidth: "100%", objectFit: "contain" }} />
  ) : null;

  const textBlock = (
    <div>
      {lines.map((l, i) => (
        <p key={i} style={lineStyle(l)}>
          {l.text || "\u00a0"}
        </p>
      ))}
    </div>
  );

  let body: React.ReactNode;
  if (useHeaderImage) {
    const imgHeight = Math.min(260, Math.max(60, Number(headerImage?.height) || 120));
    body = (
      <div style={{ width: "100%" }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={headerImage!.dataUrl!}
          alt="Header"
          style={{
            display: "block",
            width: "100%",
            height: `${imgHeight}px`,
            maxWidth: "100%",
            objectFit: "contain",
          }}
        />
        {!headerImage?.hideLines && <div style={{ marginTop: 6 }}>{textBlock}</div>}
      </div>
    );
  } else if (logo.align === "inline") {
    body = (
      <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
        {logoEl && <div style={{ flex: "0 0 auto" }}>{logoEl}</div>}
        <div style={{ flex: 1, minWidth: 0 }}>{textBlock}</div>
      </div>
    );
  } else {
    const justify = logo.align === "left" ? "flex-start" : logo.align === "right" ? "flex-end" : "center";
    body = (
      <>
        {logoEl && <div style={{ display: "flex", justifyContent: justify, marginBottom: 4 }}>{logoEl}</div>}
        {textBlock}
      </>
    );
  }

  return (
    <div style={{ background: headerBg || "transparent", padding: "4px 0 0", width: "100%" }}>
      {body}
      {divider.enabled && (
        <div
          style={{
            marginTop: 8,
            borderBottom: `${divider.thickness}px solid ${divider.color}`,
          }}
        />
      )}
    </div>
  );
}
