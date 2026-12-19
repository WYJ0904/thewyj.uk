import test from "node:test";
import assert from "node:assert/strict";
import { cardStep } from "../../js/curriculum/cards.js";

test("one gesture can reach at most one existing neighbour", () => {
  for (const count of [1, 2, 15]) {
    for (let i=0; i<count; i++) {
      for (const direction of [-1, 1]) {
        const step=cardStep(i, count, direction*9000, direction*50000, 320);
        assert.equal(step, i-direction<0 || i-direction>=count ? 0 : -direction);
      }
    }
  }
});

test("ignore jitter, return after reversal and distinguish a flick from a slow drag", () => {
  assert.equal(cardStep(3, 6, -10, -2400, 390),0);
  assert.equal(cardStep(3, 6, -40, -180, 390),0);
  assert.equal(cardStep(3, 6, -40, -900, 390),1);
  assert.equal(cardStep(3, 6, 40, 900, 390),-1);
  assert.equal(cardStep(3, 6, 120, -900, 390),0);
  assert.equal(cardStep(3, 6, 102, 0, 608),0);
  assert.equal(cardStep(3, 6, 102, 0, 320),-1);
});
