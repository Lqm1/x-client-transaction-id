import { afterEach, expect, mock, spyOn, test } from "bun:test";
import { KeyByteIndicesExtractionError } from "../src/errors.ts";
import { fetchKeyByteIndices } from "../src/home-page.ts";
import { ClientTransaction } from "../src/transaction.ts";
import { findSignerCandidates, parseKeyByteIndices } from "../src/x-web.ts";
import {
  createDocument,
  loadXWebPage,
  mockXWebFetch,
  readFixture,
  X_WEB_ENTRY_URL,
  X_WEB_NEIGHBOR_URLS,
  X_WEB_SIGNER_SOURCE,
  X_WEB_SIGNER_URL,
  X_WEB_STARTUP_URL,
} from "./fixture.ts";

const KEY_LENGTH = 48;
const HEADER_MIDDLEWARE = 'headers.set("x-client-transaction-id",id);';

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
  expect(await fetchKeyByteIndices(entryDocument(), KEY_LENGTH)).toEqual({
    rowIndex: 34,
    keyBytesIndices: [7, 30, 23],
  });
  const urls = fetchSpy.mock.calls.map(([url]) => url);
  expect(urls.slice(0, 2)).toEqual([X_WEB_ENTRY_URL, X_WEB_STARTUP_URL]);
  expect(urls.slice(2).sort()).toEqual(
    [X_WEB_SIGNER_URL, ...X_WEB_NEIGHBOR_URLS].sort(),
  );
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

test("findSignerCandidates ignores how the lazy load is written", () => {
  const shapes = [
    "import(`./signer.js`).then(e=>e.default())",
    'async()=>(await import("./signer.js")).default()',
    "import( './signer.js' ).then(function(m){return m.default()})",
  ];
  for (const shape of shapes) {
    expect(
      findSignerCandidates(
        `function load(){return ${shape}}${HEADER_MIDDLEWARE}`,
      ),
    ).toEqual(["./signer.js"]);
  }
});

test("findSignerCandidates orders nearby imports and drops distant ones", () => {
  const startup = [
    'import("./far.js");',
    " ".repeat(5000),
    'import("./near.js");',
    " ".repeat(100),
    'import("./nearest.js");',
    HEADER_MIDDLEWARE,
    " ".repeat(50),
    'import("./nearest.js");import("./after.js");',
  ].join("");
  expect(findSignerCandidates(startup)).toEqual([
    "./nearest.js",
    "./after.js",
    "./near.js",
  ]);
});

test("findSignerCandidates fails without the header middleware or a nearby import", () => {
  for (const startup of ['import("./signer.js")', HEADER_MIDDLEWARE]) {
    expect(() => findSignerCandidates(startup)).toThrow(
      expect.objectContaining({ code: "X_WEB_MODULE_RESOLUTION_ERROR" }),
    );
  }
});

test("parseKeyByteIndices accepts only four indices inside the key", () => {
  expect(
    parseKeyByteIndices(
      "f($a[8], 16),g(bc[41],16)*h(e[27],16)*i(e[6] ,16 )",
      48,
    ),
  ).toEqual({ rowIndex: 8, keyBytesIndices: [41, 27, 6] });
  expect(parseKeyByteIndices("(e[8],16)(e[41],16)(e[27],16)", 48)).toBeNull();
  expect(parseKeyByteIndices(`${X_WEB_SIGNER_SOURCE}(e[1],16)`, 48)).toBeNull();
  expect(parseKeyByteIndices(X_WEB_SIGNER_SOURCE, 41)).toBeNull();
});

test("x-web refuses to choose between two modules that hold indices", async () => {
  await mockXWebFetch({
    [X_WEB_NEIGHBOR_URLS[0]]: "(e[1],16)(e[2],16)(e[3],16)(e[4],16)",
  });
  const error = await fetchKeyByteIndices(entryDocument(), KEY_LENGTH).catch(
    (e: unknown) => e,
  );
  expect(error).toBeInstanceOf(KeyByteIndicesExtractionError);
  expect((error as Error).message).toContain("2 of the 3 modules");
});

test("x-web ignores a failing module that is not the signer", async () => {
  await mockXWebFetch({
    [X_WEB_NEIGHBOR_URLS[0]]: () => new Response("gone", { status: 404 }),
  });
  expect(await fetchKeyByteIndices(entryDocument(), KEY_LENGTH)).toEqual({
    rowIndex: 8,
    keyBytesIndices: [41, 27, 6],
  });
});

test("x-web reports the HTTP failure when the signer cannot be fetched", async () => {
  await mockXWebFetch({
    [X_WEB_SIGNER_URL]: () => new Response("unavailable", { status: 503 }),
  });
  await expect(
    fetchKeyByteIndices(entryDocument(), KEY_LENGTH),
  ).rejects.toMatchObject({ code: "X_WEB_MODULE_FETCH_ERROR" });
});

test("x-web fails explicitly when the entry no longer imports the startup module", async () => {
  await mockXWebFetch({ [X_WEB_ENTRY_URL]: "changed" });
  await expect(
    fetchKeyByteIndices(entryDocument(), KEY_LENGTH),
  ).rejects.toMatchObject({ code: "X_WEB_MODULE_RESOLUTION_ERROR" });
});

test("x-web rejects documents without its entry before any network request", async () => {
  const fetchSpy = spyOn(globalThis, "fetch");
  await expect(
    fetchKeyByteIndices(createDocument("<html></html>"), KEY_LENGTH),
  ).rejects.toMatchObject({
    code: "X_WEB_MODULE_RESOLUTION_ERROR",
  });
  expect(fetchSpy).not.toHaveBeenCalled();
});
