import { afterEach, expect, mock, spyOn, test } from "bun:test";
import { fetchKeyByteIndices } from "../src/home-page.ts";
import { ClientTransaction } from "../src/transaction.ts";
import {
  createDocument,
  loadXWebPage,
  mockXWebFetch,
  readFixture,
  X_WEB_ENTRY_URL,
  X_WEB_SIGNER_URL,
  X_WEB_STARTUP_URL,
} from "./fixture.ts";

function entryDocument(): Document {
  return createDocument(
    `<html><script>var entryHref="${X_WEB_ENTRY_URL}"</script></html>`,
  );
}

afterEach(() => mock.restore());

test("x-web resolves the signer of the captured bundles from the injected entry", async () => {
  const fetchSpy = await mockXWebFetch({
    [X_WEB_SIGNER_URL]: await readFixture("x-web-signer.js"),
  });
  expect(await fetchKeyByteIndices(entryDocument())).toEqual({
    rowIndex: 34,
    keyBytesIndices: [7, 30, 23],
  });
  expect(fetchSpy.mock.calls.map(([url]) => url)).toEqual([
    X_WEB_ENTRY_URL,
    X_WEB_STARTUP_URL,
    X_WEB_SIGNER_URL,
  ]);
});

test("x-web reproduces the public browser signer including the SVG container", async () => {
  const document = await loadXWebPage();
  await mockXWebFetch();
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

test("x-web picks the factory nearest to the header name", async () => {
  const factory = (name: string) =>
    `import("./${name}.js").then(e=>e.default());`;
  const fetchSpy = await mockXWebFetch({
    [X_WEB_STARTUP_URL]: [
      factory("far"),
      " ".repeat(500),
      factory("cbb5f2c2c15bf"),
      'headers.set("x-client-transaction-id",id);',
      " ".repeat(200),
      factory("after"),
    ].join(""),
  });
  await fetchKeyByteIndices(entryDocument());
  expect(fetchSpy.mock.calls.at(-1)?.[0]).toBe(X_WEB_SIGNER_URL);
});

test("x-web fails explicitly when the startup module changes", async () => {
  const sources = [
    'import("./signer.js").then(e=>e.default())',
    'headers.set("x-client-transaction-id",id)',
  ];
  for (const source of sources) {
    await mockXWebFetch({ [X_WEB_STARTUP_URL]: source });
    await expect(fetchKeyByteIndices(entryDocument())).rejects.toMatchObject({
      code: "X_WEB_MODULE_RESOLUTION_ERROR",
    });
    mock.restore();
  }
});

test("x-web reports bundle HTTP failures", async () => {
  await mockXWebFetch({
    [X_WEB_SIGNER_URL]: () => new Response("unavailable", { status: 503 }),
  });
  await expect(fetchKeyByteIndices(entryDocument())).rejects.toMatchObject({
    code: "X_WEB_MODULE_FETCH_ERROR",
  });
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
