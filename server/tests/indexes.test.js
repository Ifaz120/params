// The list endpoints ask for "this user's rows, newest first". Without an
// index MongoDB reads every user's rows to answer; these tests make sure the
// models declare one so that stays fast when many people sign up.
const { describe, it } = require("node:test");
const assert = require("node:assert/strict");

const Transaction = require("../src/models/Transaction");
const WorkShift = require("../src/models/WorkShift");

const hasIndex = (model, keys) =>
  model.schema.indexes().some(([fields]) => JSON.stringify(fields) === JSON.stringify(keys));

describe("userId indexes", () => {
  it("Transaction has { userId, date }", () => {
    assert.ok(hasIndex(Transaction, { userId: 1, date: -1 }));
  });

  it("WorkShift has { userId, date }", () => {
    assert.ok(hasIndex(WorkShift, { userId: 1, date: -1 }));
  });
});
