import { Router } from 'express';
import { products, carts } from '../store.js';
import { requireUser } from './auth.js';
import { getCauldron } from '../cauldron.js';

export const cart = Router();
cart.use(requireUser);

// GET /cart
cart.get('/cart', (req, res) => {
  getCauldron().track('cart_viewed', { userId: req.userId });
  res.json(carts.get(req.userId) ?? []);
});

// POST /cart/items  { productId, quantity }
cart.post('/cart/items', (req, res) => {
  const { productId, quantity = 1 } = req.body ?? {};
  const product = products.find((p) => p.id === productId);
  if (!product) return res.status(404).json({ error: 'product not found' });
  const items = carts.get(req.userId) ?? [];
  const existing = items.find((i) => i.productId === productId);
  if (existing) existing.quantity += quantity;
  else items.push({ productId, quantity });
  carts.set(req.userId, items);
  getCauldron().track('item_added_to_cart', { userId: req.userId, productId });
  res.status(201).json(items);
});

// DELETE /cart/items/:productId
cart.delete('/cart/items/:productId', (req, res) => {
  const items = (carts.get(req.userId) ?? []).filter((i) => i.productId !== req.params.productId);
  carts.set(req.userId, items);
  getCauldron().track('item_removed_from_cart', { userId: req.userId, productId: req.params.productId });
  res.json(items);
});
