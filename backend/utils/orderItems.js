const { isObjectIdOrHexString } = require("mongoose");

function normalizeOrderItems(items) {
  if (!Array.isArray(items) || items.length === 0) {
    throw Object.assign(new Error("Cart is empty"), { status: 400 });
  }

  const quantities = new Map();
  for (const item of items) {
    if (!item || !isObjectIdOrHexString(item.medicineId)) {
      throw Object.assign(new Error("Invalid medicine ID"), { status: 400 });
    }
    const quantity = item.quantity;
    if (!Number.isSafeInteger(quantity) || quantity < 1) {
      throw Object.assign(new Error("Quantity must be a positive whole number"), {
        status: 400,
      });
    }
    const id = String(item.medicineId).toLowerCase();
    const total = (quantities.get(id) || 0) + quantity;
    if (!Number.isSafeInteger(total)) {
      throw Object.assign(new Error("Quantity is too large"), { status: 400 });
    }
    quantities.set(id, total);
  }
  return Array.from(quantities, ([medicineId, quantity]) => ({
    medicineId,
    quantity,
  }));
}

module.exports = normalizeOrderItems;
