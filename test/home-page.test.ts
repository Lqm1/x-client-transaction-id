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
  expect(await fetchKeyByteIndices(await loadXWebPage())).toEqual({
    rowIndex: 8,
    keyBytesIndices: [41, 27, 6],
  });
});

test("fetchKeyByteIndices throws unless the signer holds four indices", async () => {
  for (const source of ["nothing here", "(e[8],16)(e[41],16)(e[27],16)"]) {
    await mockXWebFetch({ [X_WEB_SIGNER_URL]: source });
    await expect(
      fetchKeyByteIndices(await loadXWebPage()),
    ).rejects.toBeInstanceOf(KeyByteIndicesExtractionError);
    mock.restore();
  }
});

test("getAnimationFrameRows returns no rows without animation frames", () => {
  expect(
    getAnimationFrameRows(createDocument("<html></html>"), [0, 0, 0, 0, 0, 0]),
  ).toEqual([]);
});
