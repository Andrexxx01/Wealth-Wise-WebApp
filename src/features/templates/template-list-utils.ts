import type { FinanceTemplate } from "./template-schema";

function searchable(text: string) {
  return text.normalize("NFKC").toLowerCase().replaceAll("_", " ");
}

export function templateMatchesSearch(template: FinanceTemplate, query: string, assetLabel = ""): boolean {
  const terms = searchable(query).trim().split(/\s+/).filter(Boolean);
  const text = searchable([template.name, template.kind, ...Object.values(template.values), assetLabel].join(" "));
  return terms.every((term) => text.includes(term));
}

export function templateCopyName(name: string): string {
  const suffix = " (Copy)";
  const characters = Array.from(name.trim());
  while (characters.join("").length + suffix.length > 80) characters.pop();
  return characters.join("").trimEnd() + suffix;
}
