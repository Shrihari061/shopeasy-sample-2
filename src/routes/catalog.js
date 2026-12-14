import { Router } from 'express';
import { products } from '../store.js';

export const catalog = Router();

// GET /products?q=mug
catalog.get('/products', (req, res) => {
  const q = String(req.query.q ?? '').toLowerCase();
  const filtered = products.filter((p) => p.name.toLowerCase().includes(q));
  req.app.locals.cauldron.track('catalog_viewed');
  res.json(filtered);
});

// GET /products/:id
catalog.get('/products/:id', (req, res) => {
  const product = products.find((p) => p.id === req.params.id);
  if (!product) return res.status(404).json({ error: 'product not found' });
  req.app.locals.cauldron.track('product_viewed', { productId: req.params.id });
  res.json(product);
});
