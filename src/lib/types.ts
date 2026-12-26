export type Align = "left" | "center" | "right";
export type LogoAlign = "left" | "center" | "right" | "inline";

export type LineConfig = {
  text: string;
  fontFamily: string;
  fontSize: number; // px, 10â€“36
  bold: boolean;
  italic: boolean;
  color: string;
  align: Align;
};

export type HeaderAttachmentMode = "logo" | "header_image";

export type HeaderImageConfig = {
  dataUrl: string | null;
  height: number; // px in 794px A4 / preview frame
  hideLines: boolean;
};

export type LetterheadConfig = {
  logo: {
    dataUrl: string | null; // PNG/JPG/SVG as data URL
    align: LogoAlign;
    size: number; // px height, 24â€“160
  };
  lines: LineConfig[];
  headerBg: string; // background colour of header block ("transparent" allowed)
  headerMode?: HeaderAttachmentMode;
  headerImage?: HeaderImageConfig;
  divider: {
    enabled: boolean;
    color: string;
    thickness: number; // px 1â€“6
  };
  dateAuto: boolean; // Line 4 date is filled automatically on bill
};

export const FONT_OPTIONS: { label: string; value: string; pdfSafe: boolean }[] = [
  { label: "Arial / Helvetica (Sans)", value: "Arial, Helvetica, sans-serif", pdfSafe: true },
  { label: "Times (Serif)", value: "'Times New Roman', Times, serif", pdfSafe: true },
  { label: "Georgia (Serif)", value: "Georgia, serif", pdfSafe: true },
  { label: "Courier (Mono)", value: "'Courier New', Courier, monospace", pdfSafe: true },
  { label: "Roboto (Clean print)", value: "Roboto, Arial, sans-serif", pdfSafe: false },
  { label: "Lato (Modern)", value: "Lato, Arial, sans-serif", pdfSafe: false },
  { label: "Noto Sans (English)", value: "'Noto Sans', Arial, sans-serif", pdfSafe: false },
  { label: "Noto Sans Malayalam", value: "'Noto Sans Malayalam', 'Noto Sans', sans-serif", pdfSafe: false },
  { label: "Manjari (Malayalam)", value: "Manjari, 'Noto Sans Malayalam', sans-serif", pdfSafe: false },
];

const baseLine = (text: string, fontSize: number, bold: boolean): LineConfig => ({
  text,
  fontFamily: FONT_OPTIONS[0].value,
  fontSize,
  bold,
  italic: false,
  color: "#0f172a",
  align: "center",
});

export const DEFAULT_LETTERHEAD: LetterheadConfig = {
  logo: { dataUrl: null, align: "left", size: 64 },
  lines: [
    baseLine("Your Business Name", 32, true),
    baseLine("Category / Services offered", 16, false),
    baseLine("Shop address, City, State", 13, false),
    baseLine("Mobile: 0000000000", 12, false),
  ],
  headerBg: "transparent",
  headerMode: "logo",
  headerImage: { dataUrl: null, height: 120, hideLines: true },
  divider: { enabled: true, color: "#1e3a8a", thickness: 2 },
  dateAuto: true,
};

export function normalizeLetterhead(input: unknown): LetterheadConfig {
  const src = (input ?? {}) as Partial<LetterheadConfig>;
  const lines = DEFAULT_LETTERHEAD.lines.map((d, i) => ({
    ...d,
    ...(src.lines?.[i] ?? {}),
  })) as LetterheadConfig["lines"];
  return {
    ...DEFAULT_LETTERHEAD,
    ...src,
    logo: { ...DEFAULT_LETTERHEAD.logo, ...(src.logo ?? {}) },
    divider: { ...DEFAULT_LETTERHEAD.divider, ...(src.divider ?? {}) },
    lines,
  };
}

export type BillItemDto = {
  id: number;
  slNo: number;
  itemName: string;
  quantity: number;
  rate: number;
  amount: number;
};

export type BillDto = {
  id: number;
  billNumber: number;
  customerName: string;
  billDate: string;
  status: "draft" | "final";
  items: BillItemDto[];
  letterhead: LetterheadConfig;
  mobile: string;
  displayName: string;
};

export const ROWS_PER_PAGE = 20;


