"use client";
// Doc: generative-ui/components/theming - the `theme` option (first block) with the "Colors for each
// mode" dark block merged in. HARNESS: chat + agentId openai_agent (quickstart agent).
import { CopilotKitProvider, CopilotChat } from "@copilotkit/react-core/v2";
import "@copilotkit/react-core/v2/styles.css";
import { standardUI } from "@copilotkit/react-core/v2/generative-ui";

// Doc: "Dark mode", the script that follows the system setting.
const colorSchemeScript = `(() => {
  const media = matchMedia("(prefers-color-scheme: dark)");
  const apply = () => document.documentElement.classList.toggle("dark", media.matches);
  apply();
  media.addEventListener("change", apply);
})();`;

export default function Page() {
  return (
    <CopilotKitProvider
      runtimeUrl="/api/copilotkit"
      generativeUI={{
        ui: standardUI,
        theme: {
          "--a2ui-color-accent": "#d97706",
          "--a2ui-font-family": "Inter, sans-serif",
          "--a2ui-radius-md": "10px",
          dark: {
            "--a2ui-color-panel": "#1f2937",
            "--a2ui-color-surface": "#111827",
          },
        },
      }}
    >
      {/* HARNESS: placed here for this demo; the doc puts this script in the <head>. */}
      <script dangerouslySetInnerHTML={{ __html: colorSchemeScript }} />
      <div style={{ height: "100vh" }}><CopilotChat agentId="openai_agent" /></div>
    </CopilotKitProvider>
  );
}
