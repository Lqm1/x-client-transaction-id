import { afterEach, expect, mock, spyOn, test } from "bun:test";
import { fetchKeyByteIndices } from "../src/home-page.ts";
import { ClientTransaction } from "../src/transaction.ts";
import {
  createDocument,
  loadXWebPage,
  mockXWebFetch,
  X_WEB_ENTRY_URL,
  X_WEB_SIGNER_URL,
  X_WEB_STARTUP_URL,
} from "./fixture.ts";

afterEach(() => mock.restore());

test("x-web resolves the signer from the injected entry and relative imports", async () => {
  const fetchSpy = mockXWebFetch();
  const document = createDocument(
    `<html><script>var entryHref="${X_WEB_ENTRY_URL}"</script></html>`,
  );
  expect(await fetchKeyByteIndices(document)).toEqual({
    rowIndex: 8,
    keyBytesIndices: [41, 27, 6],
  });
  expect(fetchSpy.mock.calls.map(([url]) => url)).toEqual([
    X_WEB_ENTRY_URL,
    X_WEB_STARTUP_URL,
    X_WEB_SIGNER_URL,
  ]);
});

test("x-web reproduces the public browser signer including the SVG container", async () => {
  const document = await loadXWebPage();
  mockXWebFetch();
  spyOn(Math, "random").mockReturnValue(0.5);
  const transaction = await ClientTransaction.create(document);
  // Captured from X's public module in Chromium on 2026-12-16, using
  // Date.now() = 1800000000000 and Math.random() = 0.5.
  const cases = [
    [
      "GET",
      "/i/api/graphql/abc/UserByScreenName",
      "gAX3bqTurGH04Im8Iyhwec9rMEwH8QsBoScToFoRkJJ+yIxpSamA3UT/NAR2/xEbYxDueoYmscSrt4roixbeEptym5zsgw",
    ],
    [
      "POST",
      "/1.1/jot/client_event.json",
      "gAX3bqTurGH04Im8Iyhwec9rMEwH8QsBoScToFoRkJJ+yIxpSamA3UT/NAR2/xEbYxDueoZgkQ2ew5Kd9NWid1Nutk6Sgw",
    ],
  ];
  for (const [method, path, expected] of cases) {
    expect(
      await transaction.generateTransactionId(
        method,
        path,
        undefined,
        undefined,
        1800000000 - 1682924400,
      ),
    ).toBe(expected);
  }
});

test("x-web fails explicitly when the startup import changes", async () => {
  spyOn(globalThis, "fetch").mockResolvedValue(new Response("changed"));
  await expect(
    fetchKeyByteIndices(
      createDocument(`<script src="${X_WEB_ENTRY_URL}"></script>`),
    ),
  ).rejects.toMatchObject({ code: "X_WEB_MODULE_RESOLUTION_ERROR" });
});

test("x-web reports bundle HTTP failures", async () => {
  spyOn(globalThis, "fetch").mockResolvedValue(
    new Response("unavailable", { status: 503 }),
  );
  await expect(
    fetchKeyByteIndices(
      createDocument(`<script src="${X_WEB_ENTRY_URL}"></script>`),
    ),
  ).rejects.toMatchObject({ code: "X_WEB_MODULE_FETCH_ERROR" });
});

test("x-web rejects documents without its entry before any network request", async () => {
  const fetchSpy = spyOn(globalThis, "fetch");
  await expect(
    fetchKeyByteIndices(createDocument("<html></html>")),
  ).rejects.toMatchObject({
    code: "X_WEB_MODULE_RESOLUTION_ERROR",
  });
  expect(fetchSpy).not.toHaveBeenCalled();
});
