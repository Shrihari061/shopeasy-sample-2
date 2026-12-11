import { Router } from 'express';
import { products } from '../store.js';

export const catalog = Router();

// GET /products?q=mug
catalog.get('/products', (req, res) => {
  const q = String(req.query.q ?? '').toLowerCase();
  res.json(products.filter((p) => p.name.toLowerCase().includes(q)));
});

// GET /products/:id
catalog.get('/products/:id', (req, res) => {
  const product = products.find((p) => p.id === req.params.id);
  if (!product) return res.status(404).json({ error: 'product not found' });
  res.json(product);
});
