import { usePageReady, signalPageReady } from "../lib/pageReady.ts";
export function Placeholder({ title, phase, text }: { title: string; phase: number; text: string }) {
  usePageReady(true);
  return (
    <div class="page">
      <h1>{title}</h1>
      <div class="card">
        <p><span class="badge neutral">Planned for phase {phase}</span></p>
        <p style="margin:0">{text}</p>
      </div>
    </div>
  );
}
