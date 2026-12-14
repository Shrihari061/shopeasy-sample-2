import { Router } from 'express';
import { products } from '../store.js';
import { getCauldron } from '../cauldron.js';

export const catalog = Router();

// GET /products?q=mug
catalog.get('/products', (req, res) => {
  const q = String(req.query.q ?? '').toLowerCase();
  if (q) {
    getCauldron().track('search_performed', { query: q });
  }
  res.json(products.filter((p) => p.name.toLowerCase().includes(q)));
});

// GET /products/:id
catalog.get('/products/:id', (req, res) => {
  const product = products.find((p) => p.id === req.params.id);
  if (!product) return res.status(404).json({ error: 'product not found' });
  getCauldron().track('product_viewed', { productId: product.id });
  res.json(product);
});
