/** Locates the transaction signer in X's public x-web module graph. */
import { ClientTransactionInitializationError } from "./errors.ts";

const ENTRY_URL_REGEX =
  /https:\/\/abs\.twimg\.com\/x-web\/x-web\/entry-client[\w-]*\.js/;
const STARTUP_PATH_REGEX =
  /["'`]((?:\.\/)?assets\/startup-dynamic-[\w-]+\.js)["'`]/;
// The request middleware lazy-loads a default factory that returns a signer,
// such as `import("./signer.js").then(e=>e.default())`
const SIGNER_FACTORY_REGEX =
  /import\(\s*["'`](\.\/[\w.-]+\.js)["'`]\s*\)\s*\.then\(\s*(\w+)\s*=>\s*\2\.default\(\)/g;
/** Header the middleware sets; minification cannot rename it */
const HEADER_NAME = "x-client-transaction-id";

export function getXWebEntryUrl(document: Document): string {
  // The logged-out page injects its module script from an inline loader.
  const url = document.documentElement.outerHTML.match(ENTRY_URL_REGEX)?.[0];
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
  const startupPath = entry.match(STARTUP_PATH_REGEX)?.[1];
  if (!startupPath) {
    throw new ClientTransactionInitializationError(
      "Unable to locate the X web startup module in the entry module.",
      { code: "X_WEB_MODULE_RESOLUTION_ERROR" },
    );
  }
  const startupUrl = new URL(startupPath, entryUrl).href;
  const startup = await fetchSource(startupUrl);
  // Other modules can share the factory shape, so take the import nearest
  // to the header name. Resolving the import itself lets content hashes
  // change between deployments.
  const header = startup.indexOf(HEADER_NAME);
  const signer = Array.from(startup.matchAll(SIGNER_FACTORY_REGEX)).sort(
    (a, b) => Math.abs(a.index - header) - Math.abs(b.index - header),
  )[0];
  if (!signer || header === -1) {
    throw new ClientTransactionInitializationError(
      "Unable to locate the X web signer factory in the startup module.",
      { code: "X_WEB_MODULE_RESOLUTION_ERROR" },
    );
  }
  return fetchSource(new URL(signer[1], startupUrl).href);
}
