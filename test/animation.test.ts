/**
 * Regression tests for the animation key's browser parity (issue #25)
 *
 * X computes the animation key by running a CSS animation in the
 * browser, so the values to match are the ones Chromium produces.
 * These tests pin the three places where the computed key used to
 * diverge from the browser: colour channels are clamped to 0..255,
 * the easing is solved the way Chromium solves it, and matrix entries
 * are rounded from their printed form the way X's script reads them.
 */
import { expect, test } from "bun:test";
import { getAnimationKey, matrixNumbers } from "../src/animation.ts";
import { decodeBase64 } from "../src/base64.ts";
import { AnimationFrameDataError } from "../src/errors.ts";
import { getAnimationFrameRows } from "../src/home-page.ts";
import {
  ANIMATION_SAMPLE_EXPECTED_KEY,
  ANIMATION_SAMPLE_KEY,
  loadAnimationPage,
} from "./fixture.ts";

// Indices for the captured numerical regression sample
const INDICES = { rowIndex: 14, keyBytesIndices: [20, 19, 30] };

// A 48-byte verification key whose animation drives a colour channel
// to 293 before the browser's clamp (frame row and indices from the
// captured live page in fixtures). Reported in issue #25.
const OVERFLOW_KEY =
  "82gCFB4o3UqR2UZV7LutHF1un2u45+FysCFgrRgyrep9mS9XJH14V2PvG0loA+Dr";
// The animation key Chromium computes for OVERFLOW_KEY when running
// X's browser animation on the captured page. Without the colour
// clamp the key starts with "125e60" instead of "ffe600".
const OVERFLOW_ANIMATION_KEY =
  "ffe600a8f5c28f5c28f80c28f5c28f5c290c28f5c28f5c290a8f5c28f5c28f800";

async function animationKeyFor(key: string): Promise<string> {
  const keyBytes = Array.from(decodeBase64(key));
  const frameRows = getAnimationFrameRows(await loadAnimationPage(), keyBytes);
  return getAnimationKey(keyBytes, INDICES, frameRows);
}

test("animation key of the captured page matches the reference", async () => {
  expect(await animationKeyFor(ANIMATION_SAMPLE_KEY)).toBe(
    ANIMATION_SAMPLE_EXPECTED_KEY,
  );
});

test("animation key clamps colour channels to 0..255 like the browser", async () => {
  expect(await animationKeyFor(OVERFLOW_KEY)).toBe(OVERFLOW_ANIMATION_KEY);
});

test("animation key requires the selected frame row", () => {
  const keyBytes = Array<number>(32).fill(0);
  expect(() => getAnimationKey(keyBytes, INDICES, [])).toThrow(
    AnimationFrameDataError,
  );
});

test("matrixNumbers reads the numbers X's script reads from a matrix entry", () => {
  // Expected values follow Chromium's printing of a computed matrix
  // entry (six significant digits) split on /[\d.-]+/g.
  const cases: [number, number[]][] = [
    [1, [1]],
    [0, [0]],
    [0.7190094, [0.719009]],
    [-0.69499999999, [-0.695]],
    // "5.68575e-05": the exponent is a second number
    [5.68575e-5, [5.68575, -5]],
    [-9.67769e-6, [-9.67769, -6]],
    [0.0001234567, [0.000123457]],
    [-0, [0]],
  ];
  for (const [input, expected] of cases) {
    expect(matrixNumbers(input)).toEqual(expected);
  }
});
