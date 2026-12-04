export const MAX_CART_QUANTITY = 10;
export const MAX_CART_MODELS = 12;

export function restoreCart(value: unknown): Record<string, number> {
  if (!value || typeof value !== "object" || Array.isArray(value)) return {};
  const entries = Object.entries(value)
    .filter(([id, quantity]) =>
      /^[a-zA-Z0-9-]{1,80}$/.test(id) &&
      typeof quantity === "number" && Number.isInteger(quantity) && quantity > 0,
    )
    .slice(0, MAX_CART_MODELS)
    .map(([id, quantity]) => [id, Math.min(MAX_CART_QUANTITY, quantity)]);
  return Object.fromEntries(entries);
}

export function updateCartQuantity(cart: Record<string, number>, id: string, delta: number) {
  const existing = Object.hasOwn(cart, id) ? cart[id] : 0;
  const quantity = existing + delta;
  if (quantity > MAX_CART_QUANTITY || (!existing && Object.keys(cart).length >= MAX_CART_MODELS)) return cart;

  const next = { ...cart };
  if (quantity <= 0) delete next[id];
  else next[id] = quantity;
  return next;
}

export function buildCartInquiry(items: ReadonlyArray<{ name: string; quantity: number }>) {
  const models = items.map(({ name, quantity }) => `• ${name} (szt. ${quantity})`);
  return [
    "Dzień dobry, interesują mnie te torebki A-Bags Handmade:",
    "",
    ...models,
    "",
    "Proszę o informację o dostępności, aktualnej cenie i przewidywanym terminie realizacji.",
  ].join("\n");
}
