import { afterEach, expect, mock, test } from "bun:test";
import { KeyByteIndicesExtractionError } from "../src/errors.ts";
import {
  fetchKeyByteIndices,
  getAnimationFrameRows,
  getVerificationKey,
} from "../src/home-page.ts";
import { createDocument, loadXWebPage, mockXWebFetch } from "./fixture.ts";

afterEach(() => mock.restore());

test("getVerificationKey reads the x-web verification meta tag", async () => {
  const document = await loadXWebPage();
  expect(getVerificationKey(document)).toBe(
    "hXfuJG4s4XRgCTyjqPD5T+uwzIdxi4Ehp5Mg2pEQEv5IDOnJKQBdxH+0hPZ/kZvj",
  );
});

test("fetchKeyByteIndices separates the row index from frame time indices", async () => {
  mockXWebFetch();
  expect(await fetchKeyByteIndices(await loadXWebPage())).toEqual({
    rowIndex: 8,
    keyBytesIndices: [41, 27, 6],
  });
});

test("fetchKeyByteIndices throws when the signer has no indices", async () => {
  mockXWebFetch("nothing here");
  await expect(
    fetchKeyByteIndices(await loadXWebPage()),
  ).rejects.toBeInstanceOf(KeyByteIndicesExtractionError);
});

test("getAnimationFrameRows returns no rows without animation frames", () => {
  expect(
    getAnimationFrameRows(createDocument("<html></html>"), [0, 0, 0, 0, 0, 0]),
  ).toEqual([]);
});
