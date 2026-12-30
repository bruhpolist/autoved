import assert from "node:assert/strict";
import test from "node:test";
import { formatNumberInput, normalizeNumberInput } from "../components/ui/number-input";

test("numeric input groups thousands without losing editable decimal drafts", () => {
  assert.equal(formatNumberInput(20000), "20 000");
  assert.equal(formatNumberInput(1000000), "1 000 000");
  assert.equal(formatNumberInput("1234567.50"), "1 234 567,50");
  assert.equal(formatNumberInput("1."), "1,");
  assert.equal(formatNumberInput(""), "");
  assert.equal(formatNumberInput(2021, false), "2021");
  assert.equal(normalizeNumberInput("1\u202f234\u00a0567,50"), "1234567.50");
});
