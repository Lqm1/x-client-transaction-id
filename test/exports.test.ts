import { expect, test } from "bun:test";
import * as mod from "../src/index.ts";

test("the entry point exports the x-web API", () => {
  expect(Object.keys(mod).sort()).toEqual([
    "AnimationFrameDataError",
    "ClientTransaction",
    "ClientTransactionError",
    "ClientTransactionInitializationError",
    "ClientTransactionNotInitializedError",
    "Cubic",
    "InterpolationInputError",
    "KeyByteIndicesExtractionError",
    "SiteVerificationKeyNotFoundError",
    "XHomePageFetchError",
    "activateGuestToken",
    "convertRotationToMatrix",
    "decodeBase64",
    "default",
    "encodeBase64",
    "fetchXDocument",
    "floatToHex",
    "interpolate",
    "interpolateNum",
    "isOdd",
    "matrixNumbers",
  ]);
  expect(mod.default).toBe(mod.ClientTransaction);
});
