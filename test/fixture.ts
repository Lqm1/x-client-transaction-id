import { spyOn } from "bun:test";
import { parseHTML } from "linkedom";

/** Verification key in the captured page */
export const ANIMATION_SAMPLE_KEY =
  "DBvIZ0xwwkWXaB3H5ryhjd/137RFDskbsDZvRr6cG0uCWYCdxhOvMwV86MRGVP5m";
/** Animation key of the captured numerical regression sample */
export const ANIMATION_SAMPLE_EXPECTED_KEY =
  "5eaf6b100ccccccccccccd00ccccccccccccd100";
/**
 * The x-web module graph of the isolated tests. The entry, startup and
 * signer fixtures are excerpts of X's public bundles, captured on
 * 2026-12-17, so the URLs carry the content hashes of that deployment.
 */
export const X_WEB_ENTRY_URL =
  "https://abs.twimg.com/x-web/x-web/entry-client-logged-out-c184da864e33e.js";
export const X_WEB_STARTUP_URL =
  "https://abs.twimg.com/x-web/x-web/assets/startup-dynamic-cb751966142e2.js";
export const X_WEB_SIGNER_URL =
  "https://abs.twimg.com/x-web/x-web/assets/cbb5f2c2c15bf.js";
/** Modules the startup excerpt also imports near the header middleware */
export const X_WEB_NEIGHBOR_URLS = [
  "https://abs.twimg.com/x-web/x-web/assets/c6caf6ffca101.js",
  "https://abs.twimg.com/x-web/x-web/assets/c75cdd1887691.js",
];
/** Signer indices matching the IDs recorded from the browser */
export const X_WEB_SIGNER_SOURCE = "(t[8],16)(t[41],16)(t[27],16)(t[6],16)";

export function readFixture(name: string): Promise<string> {
  return Bun.file(new URL(`./fixtures/${name}`, import.meta.url)).text();
}

/**
 * Serves the x-web module graph from the fixtures.
 * @param overrides Sources or responses that replace a module, by URL
 */
export async function mockXWebFetch(
  overrides: Record<string, string | (() => Response)> = {},
) {
  const modules: Record<string, string | (() => Response)> = {
    [X_WEB_ENTRY_URL]: await readFixture("x-web-entry.js"),
    [X_WEB_STARTUP_URL]: await readFixture("x-web-startup-dynamic.js"),
    [X_WEB_SIGNER_URL]: X_WEB_SIGNER_SOURCE,
    ...Object.fromEntries(X_WEB_NEIGHBOR_URLS.map((url) => [url, "export{};"])),
    ...overrides,
  };
  return spyOn(globalThis, "fetch").mockImplementation((async (
    input: string | URL | Request,
  ) => {
    const module =
      modules[String(input instanceof Request ? input.url : input)];
    if (module === undefined) {
      throw new Error(`Unexpected module request: ${String(input)}`);
    }
    return typeof module === "string" ? new Response(module) : module();
  }) as typeof fetch);
}

export async function loadXWebPage(): Promise<Document> {
  const document = createDocument(await readFixture("x-web-page.html"));
  const script = document.createElement("script");
  script.src = X_WEB_ENTRY_URL;
  document.head.appendChild(script);
  return document;
}

export function createDocument(html: string): Document {
  return parseHTML(html).window.document;
}

/** Loads animation data for the numerical regression tests. */
export async function loadAnimationPage(): Promise<Document> {
  return createDocument(await readFixture("animation-page.html"));
}
