import pages from "./pages.json";
export const tabs = pages.map((p) => p.label);
export const paths = pages.map((p) => p.slug);
export const primaryTabs = [4, 0, 1, 2, 3] as const;
export function routeHref(view: number) {
  return "#/" + paths[view];
}
export function routeIndex(hash = location.hash) {
  const h = hash.replace(/^#?\/?/, "").replace(/\/$/, "");
  if (!h) return 4; // Home
  const i = paths.indexOf(h);
  return i < 0 ? 4 : i;
}
export const help = [
  "Describe what a product should do, not its name. Add a price limit to narrow the results.",
  "Ask in your own words. Each answer shows the products it is based on, so you can check it.",
  "AI compares meanings as lists of numbers. Try the idea here with just three.",
  "See what happens between your question and the answer, step by step.",
  "",
  "Connect Gemini, choose your models and check the search index.",
];
