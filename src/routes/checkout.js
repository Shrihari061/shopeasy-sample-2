import { Router } from 'express';
import { products, carts, orders, newId } from '../store.js';
import { requireUser } from './auth.js';
import { getCauldron, newActionId } from '../cauldron.js';

export const checkout = Router();
checkout.use(requireUser);

// POST /checkout -> creates a pending order from the cart
checkout.post('/checkout', (req, res) => {
  const startedAt = Date.now();
  const actionId = newActionId();
  const base = {
    action_id: actionId,
    surface: 'checkout',
    step: 'create_order',
  };
  getCauldron().track('checkout_attempted', {
    ...base,
    userId: req.userId,
  });
  const items = carts.get(req.userId) ?? [];
  if (items.length === 0) {
    getCauldron().track('checkout_empty_cart_failed', {
      ...base,
      userId: req.userId,
      error_type: 'ValidationError',
      error_code: 'empty_cart',
      duration_ms: Date.now() - startedAt,
    });
    return res.status(400).json({ error: 'cart is empty' });
  }
  const total = items.reduce((sum, i) => sum + products.find((p) => p.id === i.productId).price * i.quantity, 0);
  const order = { id: newId('ord'), userId: req.userId, items, total: Math.round(total * 100) / 100, status: 'pending', createdAt: new Date().toISOString() };
  orders.push(order);
  getCauldron().track('checkout_initiated', {
    ...base,
    userId: req.userId,
    orderId: order.id,
    total: order.total,
    duration_ms: Date.now() - startedAt,
  });
  res.status(201).json(order);
});

// POST /payments  { orderId, card } -> marks the order paid (mock payment, any 4242 card works)
checkout.post('/payments', (req, res) => {
  const startedAt = Date.now();
  const actionId = newActionId();
  const base = {
    action_id: actionId,
    surface: 'payment',
    step: 'submit_payment',
  };
  getCauldron().track('payment_attempted', {
    ...base,
    userId: req.userId,
    orderId: req.body?.orderId,
  });
  const { orderId, card } = req.body ?? {};
  const order = orders.find((o) => o.id === orderId && o.userId === req.userId);
  if (!order) {
    getCauldron().track('payment_order_not_found_failed', {
      ...base,
      userId: req.userId,
      orderId,
      error_type: 'NotFoundError',
      error_code: 'order_not_found',
      duration_ms: Date.now() - startedAt,
    });
    return res.status(404).json({ error: 'order not found' });
  }
  if (!String(card ?? '').startsWith('4242')) {
    getCauldron().track('payment_card_declined_failed', {
      ...base,
      userId: req.userId,
      orderId: order.id,
      error_type: 'PaymentError',
      error_code: 'card_declined',
      duration_ms: Date.now() - startedAt,
    });
    return res.status(402).json({ error: 'card declined' });
  }
  order.status = 'paid';
  carts.set(req.userId, []);
  getCauldron().track('payment_submitted', {
    ...base,
    userId: req.userId,
    orderId: order.id,
    total: order.total,
    duration_ms: Date.now() - startedAt,
  });
  res.json({ orderId: order.id, status: order.status, total: order.total });
});

// GET /orders
checkout.get('/orders', (req, res) => {
  const startedAt = Date.now();
  const actionId = newActionId();
  const base = {
    action_id: actionId,
    surface: 'orders',
    step: 'view_orders',
  };
  getCauldron().track('orders_view_attempted', {
    ...base,
    userId: req.userId,
  });
  const userOrders = orders.filter((o) => o.userId === req.userId);
  getCauldron().track('orders_viewed', {
    ...base,
    userId: req.userId,
    order_count: userOrders.length,
    duration_ms: Date.now() - startedAt,
  });
  res.json(userOrders);
});
