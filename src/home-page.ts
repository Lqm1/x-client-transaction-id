/**
 * Reading transaction inputs from X's x-web document and signer module.
 */
import type { KeyByteIndices } from "./animation.ts";
import { SiteVerificationKeyNotFoundError } from "./errors.ts";
import { fetchXWebKeyByteIndices, getXWebEntryUrl } from "./x-web.ts";

/**
 * Reads the base64 verification key from the twitter-site-verification
 * meta tag.
 * @throws {SiteVerificationKeyNotFoundError} If the tag is missing or empty.
 */
export function getVerificationKey(document: Document): string {
  const key = document
    .querySelector("[name='twitter-site-verification']")
    ?.getAttribute("content");
  if (!key) {
    throw new SiteVerificationKeyNotFoundError();
  }
  return key;
}

/**
 * Fetches the x-web signer and reads its key byte indices in source order.
 * @param keyLength Length of the verification key the indices address
 * @throws {ClientTransactionInitializationError} If the module cannot be resolved or fetched.
 * @throws {KeyByteIndicesExtractionError} If no module holds a valid set of indices.
 */
export async function fetchKeyByteIndices(
  document: Document,
  keyLength: number,
): Promise<KeyByteIndices> {
  return await fetchXWebKeyByteIndices(getXWebEntryUrl(document), keyLength);
}

/**
 * Reads the frame rows of the loading animation the key selects: key
 * byte 5 picks one of the four `loading-x-anim-*` SVGs, whose path data
 * holds one row of numbers per cubic segment.
 * @returns The rows, or an empty array if the frame or its path is missing
 */
export function getAnimationFrameRows(
  document: Document,
  keyBytes: number[],
): number[][] {
  const frames = document.querySelectorAll("svg[id^='loading-x-anim-']");
  const path =
    frames[keyBytes[5] % 4]?.children[0]?.children[1]?.getAttribute("d");
  if (!path) {
    return [];
  }
  return path
    .substring(9)
    .split("C")
    .map((segment) => (segment.match(/\d+/g) ?? []).map(Number));
}
