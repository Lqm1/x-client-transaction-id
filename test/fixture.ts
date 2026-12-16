import { spyOn } from "bun:test";
import { parseHTML } from "linkedom";

/** Verification key in the captured page */
export const ANIMATION_SAMPLE_KEY =
  "DBvIZ0xwwkWXaB3H5ryhjd/137RFDskbsDZvRr6cG0uCWYCdxhOvMwV86MRGVP5m";
/** Animation key of the captured numerical regression sample */
export const ANIMATION_SAMPLE_EXPECTED_KEY =
  "5eaf6b100ccccccccccccd00ccccccccccccd100";
/** Public x-web entry and the module imports used in isolated tests. */
export const X_WEB_ENTRY_URL =
  "https://abs.twimg.com/x-web/x-web/entry-client-logged-out-test.js";
export const X_WEB_STARTUP_URL =
  "https://abs.twimg.com/x-web/x-web/assets/startup-dynamic-test.js";
export const X_WEB_SIGNER_URL =
  "https://abs.twimg.com/x-web/x-web/assets/current-signer.js";
export const X_WEB_SIGNER_SOURCE = "(t[8],16)(t[41],16)(t[27],16)(t[6],16)";

export function mockXWebFetch(signerSource = X_WEB_SIGNER_SOURCE) {
  return spyOn(globalThis, "fetch")
    .mockRejectedValue(new Error("Unexpected module request"))
    .mockResolvedValueOnce(
      new Response('import {x} from "./assets/startup-dynamic-test.js";'),
    )
    .mockResolvedValueOnce(
      new Response(
        'function load(){return import("./current-signer.js").then(e=>e.default())}',
      ),
    )
    .mockResolvedValueOnce(new Response(signerSource));
}

export async function loadXWebPage(): Promise<Document> {
  const html = await Bun.file(
    new URL("./fixtures/x-web-page.html", import.meta.url),
  ).text();
  const document = createDocument(html);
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
  const html = await Bun.file(
    new URL("./fixtures/animation-page.html", import.meta.url),
  ).text();
  return createDocument(html);
}
