"use client";
// HARNESS: the Standard catalog component pages (Built-in Agent, owner 2026-12-14) mount their own provider
// as the docs' app does (one CopilotKitProvider with generativeUI); every other route keeps the quickstart
// provider. Nested under it, the page's render_ui renderer never registered (CI 49290724866).
import { usePathname } from "next/navigation";

export function SkipOnBuiltinCatalog({ bare, children }: { bare: React.ReactNode; children: React.ReactNode }) {
  return usePathname()?.startsWith("/standard-catalog-builtin") ? <>{bare}</> : <>{children}</>;
}
