import test from "node:test";
import assert from "node:assert/strict";
import { ratingBatcher, reviewDate, reviewsWord, scoreText } from "../src/reviews/reviews.ts";

test("the word after a number", () => {
  assert.deepEqual([0, 1, 2, 4, 5, 11, 12, 14, 21, 22, 25, 101, 111, 256].map(reviewsWord), [
    "відгуків", "відгук", "відгуки", "відгуки", "відгуків", "відгуків", "відгуків", "відгуків",
    "відгук", "відгуки", "відгуків", "відгук", "відгуків", "відгуків",
  ]);
});

test("score with one decimal", () => {
  assert.equal(scoreText(5), "5.0");
  assert.equal(scoreText(4.3), "4.3");
});

test("date of a review", () => {
  assert.equal(reviewDate("2026-12-18T12:00:00Z"), "18.12.2026");
  assert.equal(reviewDate("nonsense"), "");
});

test("cards on one screen share one request", async () => {
  const calls = [];
  const load = ratingBatcher(async (ids) => {
    calls.push(ids);
    return ids.filter((id) => id !== 2).map((id) => ({ productId: id, rating: 4.5, total: id }));
  });
  const [a, b, c, again] = await Promise.all([load(1), load(2), load(3), load(1)]);
  assert.deepEqual(calls, [[1, 2, 3]]);
  assert.deepEqual(a, { productId: 1, rating: 4.5, total: 1 });
  assert.deepEqual(again, a);
  assert.deepEqual(b, { productId: 2, rating: 5, total: 0 }, "one the server left out is 5.0");
  assert.equal(c.total, 3);
});

test("at most 100 ids a request", async () => {
  const calls = [];
  const load = ratingBatcher(async (ids) => (calls.push(ids.length), []));
  await Promise.all(Array.from({ length: 230 }, (_, i) => load(i)));
  assert.deepEqual(calls, [100, 100, 30]);
});

test("a server without reviews gives 5.0, nothing is hidden", async () => {
  const load = ratingBatcher(async () => {
    throw Object.assign(new Error("Not Found"), { status: 404 });
  });
  assert.deepEqual(await load(7), { productId: 7, rating: 5, total: 0 });
});
