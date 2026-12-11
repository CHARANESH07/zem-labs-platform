// GST business rule (spec §6/§11/§12): GST is charged on documents only where
// it is legally applicable AND the company is actually registered for GST.
// While ZEM Labs is not registered ("Not applicable / not registered") tax is
// ₹0, matching the authoritative example pack.

import { isGstinLike } from "@/lib/currency";

export const GST_RATE_PERCENT = 18;

const NOT_REGISTERED_MARKERS = ["NOT APPLICABLE", "NOT REGISTERED", "N/A", "NA", "UNREGISTERED"];

/**
 * True when the company's GSTIN is a valid registration. A blank value, the
 * "Not applicable / not registered" marker, or any non-GSTIN string means the
 * company is not registered and no GST is charged.
 */
export function isCompanyRegisteredForGst(gstin: string | null | undefined): boolean {
  if (!gstin) return false;
  const t = gstin.trim().toUpperCase();
  if (!t) return false;
  if (NOT_REGISTERED_MARKERS.some((m) => t === m || t.includes(m))) return false;
  return isGstinLike(t);
}

/** Tax paise on a subtotal under the current GST rule. */
export function computeTaxPaise(subtotalPaise: number, gstin: string | null | undefined): number {
  if (!isCompanyRegisteredForGst(gstin)) return 0;
  return Math.round(subtotalPaise * (GST_RATE_PERCENT / 100));
}
