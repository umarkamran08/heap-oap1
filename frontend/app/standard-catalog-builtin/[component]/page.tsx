"use client";
// HARNESS: Built-in Agent host for the owner's Standard catalog share (owner 2026-12-14). One route for the 10
// per-component pages (/standard-catalog-builtin/<slug>, slug as in docs.copilotkit.ai/generative-ui/components/standard-catalog/<slug>).
// Doc: generative-ui/components (Built-in Agent) step 3 "Turn on generative UI" (app/providers.tsx + app/page.tsx),
// the provider line as the Standard catalog page's "Use it as it is". A route page instead of the root layout so
// the other routes keep the quickstart provider.
import { CopilotKitProvider, CopilotChat } from "@copilotkit/react-core/v2";
import { standardUI } from "@copilotkit/react-core/v2/generative-ui";
import "@copilotkit/react-core/v2/styles.css";
import { useParams } from "next/navigation"; // HARNESS: which component page this run is for (label only)

export default function Page() {
  const { component } = useParams<{ component: string }>(); // HARNESS
  return (
    // HARNESS: runtimeUrl is the Built-in Agent route (doc: "/api/copilotkit", this repo's OpenAI Agents runtime)
    <CopilotKitProvider runtimeUrl="/api/copilotkit-builtin-catalog" generativeUI={{ ui: standardUI }}>
      {/* HARNESS: label + full-height wrapper so the clip shows which component page is tested */}
      <div style={{ height: "100vh", display: "flex", flexDirection: "column" }}>
        <div style={{ padding: "6px 12px", fontSize: 12, opacity: 0.6 }}>Standard catalog · {component} · Built-in Agent</div>
        <div style={{ flex: 1, minHeight: 0 }}>
          {/* HARNESS: agentId; this repo's root layout sets agent="openai_agent" (OpenAI Agents quickstart), which the nested provider inherits */}
          <CopilotChat agentId="default" />
        </div>
      </div>
    </CopilotKitProvider>
  );
}
