import { Router } from 'express';
import { products, carts } from '../store.js';
import { requireUser } from './auth.js';
import { getCauldron, newActionId } from '../cauldron.js';

export const cart = Router();
cart.use(requireUser);

// GET /cart
cart.get('/cart', (req, res) => {
  const startedAt = Date.now();
  const actionId = newActionId();
  const base = {
    action_id: actionId,
    surface: 'cart',
    step: 'view_cart',
  };
  getCauldron().track('cart_view_attempted', {
    ...base,
    userId: req.userId,
  });
  const items = carts.get(req.userId) ?? [];
  getCauldron().track('cart_viewed', {
    ...base,
    userId: req.userId,
    item_count: items.length,
    duration_ms: Date.now() - startedAt,
  });
  res.json(items);
});

// POST /cart/items  { productId, quantity }
cart.post('/cart/items', (req, res) => {
  const startedAt = Date.now();
  const actionId = newActionId();
  const base = {
    action_id: actionId,
    surface: 'cart',
    step: 'add_item',
  };
  getCauldron().track('add_to_cart_attempted', {
    ...base,
    userId: req.userId,
    productId: req.body?.productId,
  });
  const { productId, quantity = 1 } = req.body ?? {};
  const product = products.find((p) => p.id === productId);
  if (!product) {
    getCauldron().track('add_to_cart_product_not_found_failed', {
      ...base,
      userId: req.userId,
      productId,
      error_type: 'NotFoundError',
      error_code: 'product_not_found',
      duration_ms: Date.now() - startedAt,
    });
    return res.status(404).json({ error: 'product not found' });
  }
  const items = carts.get(req.userId) ?? [];
  const existing = items.find((i) => i.productId === productId);
  if (existing) existing.quantity += quantity;
  else items.push({ productId, quantity });
  carts.set(req.userId, items);
  getCauldron().track('item_added_to_cart', {
    ...base,
    userId: req.userId,
    productId,
    duration_ms: Date.now() - startedAt,
  });
  res.status(201).json(items);
});

// DELETE /cart/items/:productId
cart.delete('/cart/items/:productId', (req, res) => {
  const startedAt = Date.now();
  const actionId = newActionId();
  const base = {
    action_id: actionId,
    surface: 'cart',
    step: 'remove_item',
  };
  getCauldron().track('remove_from_cart_attempted', {
    ...base,
    userId: req.userId,
    productId: req.params.productId,
  });
  const items = (carts.get(req.userId) ?? []).filter((i) => i.productId !== req.params.productId);
  carts.set(req.userId, items);
  getCauldron().track('item_removed_from_cart', {
    ...base,
    userId: req.userId,
    productId: req.params.productId,
    duration_ms: Date.now() - startedAt,
  });
  res.json(items);
});
