import { Router } from 'express';
import { products, carts, orders, newId } from '../store.js';
import { requireUser } from './auth.js';

export const checkout = Router();
checkout.use(requireUser);

// POST /checkout -> creates a pending order from the cart
checkout.post('/checkout', (req, res) => {
  const items = carts.get(req.userId) ?? [];
  if (items.length === 0) return res.status(400).json({ error: 'cart is empty' });
  const total = items.reduce((sum, i) => sum + products.find((p) => p.id === i.productId).price * i.quantity, 0);
  const order = { id: newId('ord'), userId: req.userId, items, total: Math.round(total * 100) / 100, status: 'pending', createdAt: new Date().toISOString() };
  orders.push(order);
  req.app.locals.cauldron.track('checkout_started', { orderId: order.id, total: order.total });
  res.status(201).json(order);
});

// POST /payments  { orderId, card } -> marks the order paid (mock payment, any 4242 card works)
checkout.post('/payments', (req, res) => {
  const { orderId, card } = req.body ?? {};
  const order = orders.find((o) => o.id === orderId && o.userId === req.userId);
  if (!order) return res.status(404).json({ error: 'order not found' });
  if (!String(card ?? '').startsWith('4242')) return res.status(402).json({ error: 'card declined' });
  order.status = 'paid';
  carts.set(req.userId, []);
  req.app.locals.cauldron.track('payment_completed', { orderId: order.id, total: order.total });
  res.json({ orderId: order.id, status: order.status, total: order.total });
});

// GET /orders
checkout.get('/orders', (req, res) => {
  const userOrders = orders.filter((o) => o.userId === req.userId);
  req.app.locals.cauldron.track('order_viewed', { orderCount: userOrders.length });
  res.json(userOrders);
});
