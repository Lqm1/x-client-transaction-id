/** Locates the transaction module in X's public x-web module graph. */
import { ClientTransactionInitializationError } from "./errors.ts";

export function getXWebEntryUrl(document: Document): string {
  // The logged-out page injects its module script from an inline loader.
  const url = document.documentElement.outerHTML.match(
    /https:\/\/abs\.twimg\.com\/x-web\/x-web\/entry-client[\w-]*\.js/,
  )?.[0];
  if (!url) {
    throw new ClientTransactionInitializationError(
      "Unable to locate the X web entry module in the document.",
      { code: "X_WEB_MODULE_RESOLUTION_ERROR" },
    );
  }
  return url;
}

async function fetchSource(url: string): Promise<string> {
  const response = await fetch(url);
  if (!response.ok) {
    throw new ClientTransactionInitializationError(
      `Unable to fetch the X web module "${url}": ${response.status} ${response.statusText}.`,
      { code: "X_WEB_MODULE_FETCH_ERROR" },
    );
  }
  return response.text();
}

export async function fetchXWebSignerSource(entryUrl: string): Promise<string> {
  const entry = await fetchSource(entryUrl);
  const startupPath = entry.match(
    /["'`]((?:\.\/)?assets\/startup-dynamic-[\w-]+\.js)["'`]/,
  )?.[1];
  if (!startupPath) {
    throw new ClientTransactionInitializationError(
      "Unable to locate the X web startup module in the entry module.",
      { code: "X_WEB_MODULE_RESOLUTION_ERROR" },
    );
  }
  const startupUrl = new URL(startupPath, entryUrl).href;
  const startup = await fetchSource(startupUrl);
  // The request middleware lazy-loads a default factory that returns a signer.
  // Resolve the import itself so content hashes can change between deployments.
  const factories = Array.from(
    startup.matchAll(
      /import\(\s*["'`](\.\/[\w.-]+\.js)["'`]\s*\)\s*\.then\(\s*(\w+)\s*=>\s*\2\.default\(\)/g,
    ),
    (match) => match[1],
  );
  const candidates = [...new Set(factories)];
  if (candidates.length !== 1) {
    throw new ClientTransactionInitializationError(
      "Unable to unambiguously locate the X web signer factory in the startup module.",
      { code: "X_WEB_MODULE_RESOLUTION_ERROR" },
    );
  }
  return fetchSource(new URL(candidates[0], startupUrl).href);
}
