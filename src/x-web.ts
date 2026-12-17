/** Locates the transaction signer in X's public x-web module graph. */
import type { KeyByteIndices } from "./animation.ts";
import {
  ClientTransactionInitializationError,
  KeyByteIndicesExtractionError,
} from "./errors.ts";

const ENTRY_URL_REGEX =
  /https:\/\/abs\.twimg\.com\/x-web\/x-web\/entry-client[\w-]*\.js/;
const STARTUP_PATH_REGEX =
  /["'`]((?:\.\/)?assets\/startup-dynamic-[\w-]+\.js)["'`]/;
const DYNAMIC_IMPORT_REGEX =
  /import\(\s*["'`](\.{1,2}\/[\w./-]+\.js)["'`]\s*\)/g;
// Each index appears as a `byte % 16` operand, such as `(e[34],16)`
const KEY_BYTE_INDEX_REGEX = /\(\s*[\w$]+\[(\d{1,2})\]\s*,\s*16\s*\)/g;

/**
 * The request middleware names the header it sets, and a header name
 * cannot be minified, so its position marks the code that loads the signer.
 */
const HEADER_NAME = "x-client-transaction-id";
/** How far from the header name, in characters, the signer import may sit */
const SIGNER_IMPORT_RADIUS = 4000;
/** Upper bound on the modules fetched to find the signer */
const MAX_SIGNER_CANDIDATES = 5;
/** One index selects the frame row and three set the frame time */
const KEY_BYTE_INDEX_COUNT = 4;

function resolutionError(
  message: string,
): ClientTransactionInitializationError {
  return new ClientTransactionInitializationError(message, {
    code: "X_WEB_MODULE_RESOLUTION_ERROR",
  });
}

export function getXWebEntryUrl(document: Document): string {
  // The logged-out page injects its module script from an inline loader.
  const url = document.documentElement.outerHTML.match(ENTRY_URL_REGEX)?.[0];
  if (!url) {
    throw resolutionError(
      "Unable to locate the X web entry module in the document.",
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

/**
 * Lists the modules imported dynamically near the transaction header name,
 * nearest first. The shape of the call around each import is ignored, so
 * the result survives changes in how the bundler writes the lazy load.
 */
export function findSignerCandidates(startup: string): string[] {
  const anchors = Array.from(
    startup.matchAll(new RegExp(HEADER_NAME, "g")),
    (match) => match.index,
  );
  if (anchors.length === 0) {
    throw resolutionError(
      `Unable to locate the "${HEADER_NAME}" middleware in the X web startup module.`,
    );
  }
  const imports = Array.from(
    startup.matchAll(DYNAMIC_IMPORT_REGEX),
    (match) => ({
      path: match[1],
      distance: Math.min(
        ...anchors.map((anchor) => Math.abs(match.index - anchor)),
      ),
    }),
  )
    .filter(({ distance }) => distance <= SIGNER_IMPORT_RADIUS)
    .sort((a, b) => a.distance - b.distance);
  const candidates = [...new Set(imports.map(({ path }) => path))].slice(
    0,
    MAX_SIGNER_CANDIDATES,
  );
  if (candidates.length === 0) {
    throw resolutionError(
      `Unable to locate a dynamic import near the "${HEADER_NAME}" middleware in the X web startup module.`,
    );
  }
  return candidates;
}

/**
 * Reads the key byte indices of a signer in source order.
 * @param keyLength Length of the verification key the indices address
 * @returns The indices, or null if the source is not a signer for the key
 */
export function parseKeyByteIndices(
  source: string,
  keyLength: number,
): KeyByteIndices | null {
  const indices = Array.from(source.matchAll(KEY_BYTE_INDEX_REGEX), (match) =>
    Number(match[1]),
  );
  if (
    indices.length !== KEY_BYTE_INDEX_COUNT ||
    indices.some((index) => index >= keyLength)
  ) {
    return null;
  }
  const [rowIndex, ...keyBytesIndices] = indices;
  return { rowIndex, keyBytesIndices };
}

/**
 * Follows the entry module to the signer and reads its key byte indices.
 *
 * The modules imported near the header middleware are all fetched, and the
 * signer is the one whose source yields a valid set of indices.
 */
export async function fetchXWebKeyByteIndices(
  entryUrl: string,
  keyLength: number,
): Promise<KeyByteIndices> {
  const entry = await fetchSource(entryUrl);
  const startupPath = entry.match(STARTUP_PATH_REGEX)?.[1];
  if (!startupPath) {
    throw resolutionError(
      "Unable to locate the X web startup module in the entry module.",
    );
  }
  const startupUrl = new URL(startupPath, entryUrl).href;
  const candidates = findSignerCandidates(await fetchSource(startupUrl));
  const results = await Promise.allSettled(
    candidates.map((path) => fetchSource(new URL(path, startupUrl).href)),
  );
  const signers: KeyByteIndices[] = [];
  for (const result of results) {
    const indices =
      result.status === "fulfilled" &&
      parseKeyByteIndices(result.value, keyLength);
    if (indices) {
      signers.push(indices);
    }
  }
  if (signers.length === 1) {
    return signers[0];
  }
  // A module that failed to load may have been the signer
  const failure = results.find((result) => result.status === "rejected");
  if (signers.length === 0 && failure) {
    throw failure.reason;
  }
  throw new KeyByteIndicesExtractionError(
    `${signers.length} of the ${candidates.length} modules imported near the "${HEADER_NAME}" middleware hold ${KEY_BYTE_INDEX_COUNT} key byte indices; expected exactly 1.`,
  );
}
