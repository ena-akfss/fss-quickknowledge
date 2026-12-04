/**
 * "Report a problem": reports are sent to the owner by email through Formspree (no login for the reporter,
 * nothing public). The form ID is the last part of the form's endpoint, https://formspree.io/f/<id>. It isn't a
 * secret: it's meant to sit in the page. Empty means reporting is off and the buttons are hidden.
 * VITE_FORMSPREE_FORM overrides it (used for testing).
 */
const FORM_ID = "myejgvoo";
export const FEEDBACK_FORM: string = import.meta.env.VITE_FORMSPREE_FORM || FORM_ID;
export const feedbackEnabled = () => FEEDBACK_FORM !== "";

/** What a report is about, sent along with it so the right record can be found. */
export interface ReportSubject { kind: "location" | "aircraft" | "terrain" | "point" | "general"; id?: string; name?: string }

export async function sendReport(subject: ReportSubject, fields: { message: string; email: string; gotcha: string; dataDate?: string }) {
  // Honeypot: people never see or fill it, bots often do. A filled one is dropped here (the bot sees "sent");
  // it is never sent, so Formspree can't mistake an empty one for spam.
  if (fields.gotcha.trim()) return;
  const res = await fetch(`https://formspree.io/f/${encodeURIComponent(FEEDBACK_FORM)}`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify({
      _subject: `Quick Knowledge report: ${subject.name ?? subject.kind}`,
      message: fields.message,
      // Formspree uses "email" as the reply-to address; optional.
      ...(fields.email ? { email: fields.email } : {}),
      about: subject.kind,
      item_id: subject.id ?? "",
      item_name: subject.name ?? "",
      page: location.href,
      data_date: fields.dataDate ?? "",
      build: __QK_BUILD__,
    }),
  });
  if (!res.ok) {
    let msg = "";
    try { msg = ((await res.json()) as { errors?: { message: string }[] }).errors?.map((e) => e.message).join(" ") ?? ""; } catch { /* not JSON */ }
    throw new Error(msg || `The report couldn't be sent (${res.status}).`);
  }
}
