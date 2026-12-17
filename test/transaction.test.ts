import { afterEach, expect, mock, spyOn, test } from "bun:test";
import {
  ClientTransaction,
  ClientTransactionInitializationError,
  ClientTransactionNotInitializedError,
  decodeBase64,
  encodeBase64,
  SiteVerificationKeyNotFoundError,
} from "../src/index.ts";
import {
  createDocument,
  loadXWebPage,
  mockXWebFetch,
  X_WEB_ENTRY_URL,
} from "./fixture.ts";

afterEach(() => {
  mock.restore();
});

test("generateTransactionId uses the key and animation key it is given", async () => {
  await mockXWebFetch();
  // A zero random byte leaves the other bytes unmasked
  spyOn(Math, "random").mockReturnValue(0);
  const transaction = await ClientTransaction.create(await loadXWebPage());
  const generate = (key?: string, animationKey?: string) =>
    transaction.generateTransactionId("GET", "/x", key, animationKey, 1);

  const defaultId = await generate();
  const bytes = decodeBase64(defaultId);
  const key = encodeBase64(bytes.slice(1, 49));
  expect(await generate(key)).toBe(defaultId);
  expect(await generate(undefined, "0")).not.toBe(defaultId);
  const customBytes = decodeBase64(
    await generate(encodeBase64(new Uint8Array([1, 2, 3]))),
  );
  expect(Array.from(customBytes.slice(0, 4))).toEqual([0, 1, 2, 3]);
});

test("initialize runs once", async () => {
  const fetchSpy = await mockXWebFetch();
  const transaction = new ClientTransaction(await loadXWebPage());

  await transaction.initialize();
  const requests = fetchSpy.mock.calls.length;
  expect(requests).toBeGreaterThan(0);
  await transaction.initialize();
  expect(fetchSpy).toHaveBeenCalledTimes(requests);
});

test("generateTransactionId requires initialization", async () => {
  const transaction = new ClientTransaction(
    createDocument("<html><head></head><body></body></html>"),
  );

  const error = await transaction
    .generateTransactionId("GET", "/graphql/test")
    .catch((e: unknown) => e);
  expect(error).toBeInstanceOf(ClientTransactionNotInitializedError);
  expect((error as Error).message).toContain(
    "ClientTransaction has not been initialized",
  );
});

test("initialize throws a typed error when the verification key is missing", async () => {
  const fetchSpy = spyOn(globalThis, "fetch").mockResolvedValue(
    new Response("(a[1], 16)(b[2], 16)"),
  );
  const transaction = new ClientTransaction(
    createDocument(
      `<html><body><script src="${X_WEB_ENTRY_URL}"></script></body></html>`,
    ),
  );

  const error = await transaction.initialize().catch((e: unknown) => e);
  expect(error).toBeInstanceOf(SiteVerificationKeyNotFoundError);
  expect((error as Error).message).toContain(
    "twitter-site-verification meta tag",
  );
  expect(fetchSpy).not.toHaveBeenCalled();
});

test("initialize surfaces x-web module fetch failures as typed errors", async () => {
  spyOn(globalThis, "fetch").mockResolvedValue(
    new Response("missing", {
      status: 503,
      statusText: "Service Unavailable",
    }),
  );
  const transaction = new ClientTransaction(
    createDocument(
      `<html><head><meta name="twitter-site-verification" content="AQIDBAUGBwg="/></head><body><script src="${X_WEB_ENTRY_URL}"></script></body></html>`,
    ),
  );

  const error = await transaction.initialize().catch((e: unknown) => e);
  expect(error).toBeInstanceOf(ClientTransactionInitializationError);
  expect((error as ClientTransactionInitializationError).code).toBe(
    "X_WEB_MODULE_FETCH_ERROR",
  );
  expect((error as Error).message).toContain("503 Service Unavailable");
});
