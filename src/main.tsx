import { render } from "preact";
import { App } from "./app.tsx";
import { registerServiceWorker } from "./lib/offline.ts";
import { captureInstallPrompt } from "./lib/install.ts";
import "./styles.css";

render(<App />, document.getElementById("app")!);
captureInstallPrompt();
registerServiceWorker();
