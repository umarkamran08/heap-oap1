"use client";
// HARNESS: the doc's "Expose every tool" layout.tsx snippet (a fragment) as this sub-route's layout,
// so defaultWebMCPTools does not change every other page. Import and wrapper added; JSX verbatim.
import { CopilotKitProvider } from "@copilotkit/react-core/v2";

export default function ExposeEveryLayout({ children }: { children: React.ReactNode }) {
  return (
    <CopilotKitProvider runtimeUrl="/api/copilotkit" defaultWebMCPTools>
      {children}
    </CopilotKitProvider>
  );
}
