export interface SavedBillItem {
  name?: string;
  description?: string;
  qty?: number;
  quantity?: number;
  rate?: number;
  price?: number;
  amount?: number;
  [key: string]: any;
}

export interface SavedBill {
  billNo: string;
  date: string;
  customerName: string;
  customerMobile: string;
  items: SavedBillItem[];
  total?: number;
  savedAt: string;
}

const STORAGE_KEY = "sks_local_bills_v1";
const MAX_BILLS = 50;

export function getSavedBills(): SavedBill[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveBillLocally(bill: Omit<SavedBill, "savedAt">): SavedBill[] {
  if (typeof window === "undefined") return [];
  const existing = getSavedBills();

  // ഒരേ ബിൽ നമ്പർ വീണ്ടും സേവ് ചെയ്താൽ പഴയത് മാറ്റി പുതിയത് വെക്കും
  const filtered = existing.filter(
    (b) => b.billNo.toString().trim() !== bill.billNo.toString().trim()
  );

  const newEntry: SavedBill = {
    ...bill,
    savedAt: new Date().toISOString(),
  };

  // പുതിയ ബിൽ ഏറ്റവും മുകളിൽ വെച്ച് പരമാവധി 50 എണ്ണം മാത്രം സൂക്ഷിക്കുന്നു (50-ന് മുകളിലുള്ള പഴയവ താനേ ഡിലീറ്റ് ആകും)
  const updated = [newEntry, ...filtered].slice(0, MAX_BILLS);

  localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
  return updated;
}

export function findBillByNo(billNo: string): SavedBill | undefined {
  const target = billNo.toString().trim();
  if (!target) return undefined;
  return getSavedBills().find((b) => b.billNo.toString().trim() === target);
}

export function deleteBillLocally(billNo: string): SavedBill[] {
  if (typeof window === "undefined") return [];
  const updated = getSavedBills().filter(
    (b) => b.billNo.toString().trim() !== billNo.toString().trim()
  );
  localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
  return updated;
}
