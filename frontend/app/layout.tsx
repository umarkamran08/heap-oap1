import { CopilotKit } from "@copilotkit/react-core/v2";
import "@copilotkit/react-core/v2/styles.css";
import "./globals.css";
import { SkipOnBuiltinCatalog } from "./_shared/root-provider"; // HARNESS: Standard catalog (Built-in Agent) pages use their own provider

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <SkipOnBuiltinCatalog bare={children}>{/* HARNESS */}
        <CopilotKit runtimeUrl="/api/copilotkit" agent="openai_agent">
          {children}
        </CopilotKit>
        </SkipOnBuiltinCatalog>{/* HARNESS */}
      </body>
    </html>
  );
}
