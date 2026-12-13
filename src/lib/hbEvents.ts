/**
 * Tiny browser messages between parts of the page, e.g. the header's
 * "Sample report" button opening the report pop-up, or a task card filling
 * in the request form.
 */
export type RequestPrefill = {
  category?: string;
  /** A task's slug, e.g. "welfare-visit": picks that task (and its group) in the form. */
  task?: string;
  details?: string;
};

export function openReport() {
  window.dispatchEvent(new Event("hb:open-report"));
}

export function prefillRequest(p: RequestPrefill) {
  window.dispatchEvent(new CustomEvent<RequestPrefill>("hb:prefill", { detail: p }));
}
