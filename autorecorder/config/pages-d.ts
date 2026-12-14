/**
 * Group D: the owner's share of the team's Standard catalog split (owner 2026-12-14, QA-RULES §9 exception).
 * Ten per-component pages of the Built-in Agent docs (the docs' default framework, no framework prefix),
 * so docPath is the full URL. One HARNESS route serves them all: frontend/app/standard-catalog-builtin/[component]
 * on the Built-in Agent runtime frontend/app/api/copilotkit-builtin-catalog (no Python backend).
 * Appended after group C so the existing clip numbers (01-48) stay as they are.
 */
const DOC = 'https://docs.copilotkit.ai/generative-ui/components/standard-catalog/';
const IDE = 'frontend/app/standard-catalog-builtin/[component]/page.tsx';
const RUNTIME = { filePath: 'frontend/app/api/copilotkit-builtin-catalog/[[...slug]]/route.ts', startLine: 6, endLine: 42 };
const SLOW = { replyStartMs: 180000, replyStreamMs: 180000 };

const page = (slug: string, name: string, prompt: string) => ({
  id: `stdcat-${slug}`, name: `Standard catalog (Built-in Agent) - ${name}`, videoName: `StdCatalog${name}`,
  docPath: `${DOC}${slug}`, route: `standard-catalog-builtin/${slug}`,
  ideFile: IDE, startLine: 7, endLine: 27,
  extraTabs: [RUNTIME],
  prompt,
  timeouts: SLOW,
});

export const PAGES_D = [
  page('code', 'Code', "Show this Python snippet in a Code component with language python: print('hi')"),
  page('markdown', 'Markdown', "Show a bar chart of sales (Mon 3, Tue 5, Wed 2) and next to it a Markdown component with the text: **Total:** 10 sales, best day _Tuesday_."),
  page('math', 'Math', 'Show the formula E = mc^2 with the Math component, block true.'),
  page('shimmer-text', 'ShimmerText', "Show a ShimmerText component with the text 'Loading your report...' and size lg."),
  page('link', 'Link', "Show a Link component with text 'CopilotKit docs' and href https://docs.copilotkit.ai."),
  page('tooltip', 'Tooltip', "Show a Tooltip whose trigger is a Badge reading 'Beta' and whose content is a Text 'This feature is experimental'."),
  page('button', 'Button', "Show a Button component with label 'Buy now', variant primary and color primary."),
  page('pressable', 'Pressable', "Show a Pressable with href https://copilotkit.ai, border true and padding 12, containing a Text 'Open CopilotKit'."),
  page('form', 'Form', "Show a Form with a TextField labeled 'Email' and a Button 'Subscribe' with submit true."),
  page('text-field', 'TextField', "Show a TextField component with label 'Your name', placeholder 'Jane Doe' and variant shortText."),
];
