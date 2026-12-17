import { afterEach, expect, mock, test } from "bun:test";
import { KeyByteIndicesExtractionError } from "../src/errors.ts";
import {
  fetchKeyByteIndices,
  getAnimationFrameRows,
  getVerificationKey,
} from "../src/home-page.ts";
import {
  createDocument,
  loadXWebPage,
  mockXWebFetch,
  X_WEB_SIGNER_URL,
} from "./fixture.ts";

afterEach(() => mock.restore());

test("getVerificationKey reads the x-web verification meta tag", async () => {
  const document = await loadXWebPage();
  expect(getVerificationKey(document)).toBe(
    "hXfuJG4s4XRgCTyjqPD5T+uwzIdxi4Ehp5Mg2pEQEv5IDOnJKQBdxH+0hPZ/kZvj",
  );
});

test("fetchKeyByteIndices separates the row index from frame time indices", async () => {
  await mockXWebFetch();
  expect(await fetchKeyByteIndices(await loadXWebPage(), 48)).toEqual({
    rowIndex: 8,
    keyBytesIndices: [41, 27, 6],
  });
});

test("fetchKeyByteIndices throws when no module holds the indices", async () => {
  await mockXWebFetch({ [X_WEB_SIGNER_URL]: "nothing here" });
  await expect(
    fetchKeyByteIndices(await loadXWebPage(), 48),
  ).rejects.toBeInstanceOf(KeyByteIndicesExtractionError);
});

test("getAnimationFrameRows returns no rows without animation frames", () => {
  expect(
    getAnimationFrameRows(createDocument("<html></html>"), [0, 0, 0, 0, 0, 0]),
  ).toEqual([]);
});
