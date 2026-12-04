import { useEffect, useRef, useState } from "preact/hooks";
import { Icon } from "./Icon.tsx";
import { reduced } from "../lib/presence.ts";
import { feedbackEnabled, sendReport, type ReportSubject } from "../lib/feedback.ts";

/** A "Report a problem" link that opens a small form. Hidden until a Formspree form is configured. */
export function ReportProblem({ subject, dataDate, label = "Report a problem" }: { subject: ReportSubject; dataDate?: string; label?: string }) {
  const [open, setOpen] = useState(false);
  if (!feedbackEnabled()) return null;
  return (
    <>
      <button class="link-btn report-btn" onClick={() => setOpen(true)}><Icon name="flag" size={14} /> {label}</button>
      {open && <ReportDialog subject={subject} dataDate={dataDate} onClose={() => setOpen(false)} />}
    </>
  );
}

/** The form itself, also opened directly (for example from the map menu). */
export function ReportDialog({ subject, dataDate, onClose }: { subject: ReportSubject; dataDate?: string; onClose: () => void }) {
  const dlg = useRef<HTMLDialogElement>(null);
  const [closing, setClosing] = useState(false);
  const [state, setState] = useState<"edit" | "sending" | "sent" | "error">("edit");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [email, setEmail] = useState("");
  const [gotcha, setGotcha] = useState("");
  const close = () => { if (closing) return; setClosing(true); window.setTimeout(() => dlg.current?.close(), reduced() ? 0 : 180); };

  useEffect(() => {
    const d = dlg.current!;
    if (!d.open) d.showModal?.();
    const onClosed = () => onClose();
    const onCancel = (e: Event) => { e.preventDefault(); e.stopPropagation(); close(); }; // Esc closes only this dialog
    d.addEventListener("close", onClosed);
    d.addEventListener("cancel", onCancel);
    return () => { d.removeEventListener("close", onClosed); d.removeEventListener("cancel", onCancel); };
  }, []);

  const submit = async (e: Event) => {
    e.preventDefault();
    if (!message.trim()) return;
    setState("sending");
    try {
      await sendReport(subject, { message: message.trim(), email: email.trim(), gotcha, dataDate });
      setState("sent");
    } catch (err) {
      setError((err as Error).message || "The report couldn't be sent.");
      setState("error");
    }
  };

  return (
    <dialog ref={dlg} class={`chart-modal report-modal${closing ? " closing" : ""}`} aria-labelledby="report-h">
      <div class="chart-modal-head">
        <h2 id="report-h">Report a problem</h2>
        <button class="icon-btn" onClick={close} aria-label="Close report form"><Icon name="x" /></button>
      </div>
      {state === "sent" ? (
        <div class="report-body">
          <p role="status"><strong>Thanks, your report was sent.</strong> It goes to the site owner, who checks it against the public source.</p>
          <div class="row"><button class="btn primary" onClick={close}>Done</button></div>
        </div>
      ) : (
        <form class="report-body" onSubmit={submit}>
          {subject.name && <p class="small">About: <strong>{subject.name}</strong>{subject.id ? <span class="muted"> ({subject.id})</span> : null}</p>}
          <label class="report-field">
            <span>What's wrong?</span>
            <textarea class="field" rows={5} required maxLength={4000} value={message} onInput={(e) => setMessage(e.currentTarget.value)}
              placeholder="For example: a typo, a wrong identifier, or a location in the wrong place. A link to a public source helps." />
          </label>
          <label class="report-field">
            <span>Your email <span class="muted">(optional, only if you'd like a reply)</span></span>
            <input class="field" type="email" autocomplete="email" value={email} onInput={(e) => setEmail(e.currentTarget.value)} />
          </label>
          {/* Honeypot for bots: hidden from people and screen readers. */}
          <input class="report-gotcha" type="text" name="_gotcha" tabIndex={-1} autocomplete="off" aria-hidden="true" value={gotcha} onInput={(e) => setGotcha(e.currentTarget.value)} />
          <p class="muted small">Public information only, please: no internal procedures, phone numbers or other non-public details. The page and item are sent with your report.</p>
          {state === "error" && <p class="small" role="alert" style="color:var(--bad)">{error} Try again in a moment.</p>}
          <div class="row">
            <button class="btn primary" type="submit" disabled={state === "sending" || !message.trim()}>{state === "sending" ? "Sending…" : "Send report"}</button>
            <button class="btn" type="button" onClick={close}>Cancel</button>
          </div>
        </form>
      )}
    </dialog>
  );
}
