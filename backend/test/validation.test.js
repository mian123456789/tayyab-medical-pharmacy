const { test } = require("node:test");
const assert = require("node:assert/strict");
const normalizeOrderItems = require("../utils/orderItems");
const errorHandler = require("../middleware/errorHandler");
const Medicine = require("../models/Medicine");
const app = require("../index");
const placeOrder = app._router.stack.find(layer => layer.route?.path === "/api/orders" && layer.route.methods.post).route.stack.at(-1).handle;

const medicineId = "507f1f77bcf86cd799439011";

function checkout(body) {
  return new Promise((resolve, reject) => {
    const response = {
      code: 200,
      status(code) { this.code = code; return this; },
      json(body) { resolve({ status: this.code, body }); },
    };
    placeOrder({ body, user: { _id: medicineId } }, response, reject);
  });
}

test("checkout rejects combined quantities above available stock", async (context) => {
  context.mock.method(Medicine, "findById", async () => ({
    name: "Sample", quantity: 5, expiryDate: new Date("2099-01-01"),
  }));
  const result = await checkout({
    items: [{ medicineId, quantity: 3 }, { medicineId, quantity: 3 }],
    shippingAddress: "12 Test Street", phone: "123456",
  });
  assert.equal(result.status, 400);
  assert.match(result.body.message, /Only 5 unit/);
});

test("checkout rejects blank delivery details before reading medicines", async (context) => {
  const lookup = context.mock.method(Medicine, "findById", () => {
    assert.fail("Invalid delivery details must not query medicines");
  });
  const result = await checkout({
    items: [{ medicineId, quantity: 1 }],
    shippingAddress: "   ", phone: "123456",
  });
  assert.equal(result.status, 400);
  assert.equal(lookup.mock.callCount(), 0);
});

test("checkout combines repeated medicine entries before checking stock", () => {
  assert.deepEqual(normalizeOrderItems([
    { medicineId, quantity: 3 },
    { medicineId: medicineId.toUpperCase(), quantity: 4 },
  ]), [{ medicineId, quantity: 7 }]);
});

test("checkout rejects malformed carts and invalid quantities", () => {
  const invalid = [null, {}, [], [null], [{ medicineId: "bad", quantity: 1 }]];
  for (const quantity of [0, -1, 1.5, Infinity, NaN, "2", true, Number.MAX_SAFE_INTEGER + 1]) {
    invalid.push([{ medicineId, quantity }]);
  }
  invalid.push([
    { medicineId, quantity: Number.MAX_SAFE_INTEGER },
    { medicineId, quantity: 1 },
  ]);
  for (const items of invalid) {
    assert.throws(() => normalizeOrderItems(items), { status: 400 });
  }
});

test("stock quantities must be nonnegative whole numbers", () => {
  for (const quantity of [-1, 1.5, Infinity]) {
    const medicine = new Medicine({
      name: "Sample", price: 10, quantity,
      expiryDate: "2030-01-01", retailer: medicineId,
    });
    assert.ok(medicine.validateSync().errors.quantity);
  }
  const medicine = new Medicine({
    name: "Sample", price: 10, quantity: 0,
    expiryDate: "2030-01-01", retailer: medicineId,
  });
  assert.equal(medicine.validateSync(), undefined);
});

test("API distinguishes invalid input from duplicate records", () => {
  for (const [error, expected] of [
    [{ name: "CastError" }, 400],
    [{ name: "ValidationError", errors: { name: { message: "Name is required" } } }, 400],
    [{ code: 11000 }, 409],
    [{ status: 400, message: "Invalid request" }, 400],
  ]) {
    const response = {
      status(code) { this.code = code; return this; },
      json(body) { this.body = body; },
    };
    errorHandler(error, {}, response, () => assert.fail("Unexpected next call"));
    assert.equal(response.code, expected);
    assert.equal(typeof response.body.message, "string");
  }
});
