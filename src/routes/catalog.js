import { Router } from 'express';
import { products } from '../store.js';
import { getCauldron, newActionId } from '../cauldron.js';

export const catalog = Router();

// GET /products?q=mug
catalog.get('/products', (req, res) => {
  const q = String(req.query.q ?? '').toLowerCase();
  const matches = products.filter((p) => p.name.toLowerCase().includes(q));
  getCauldron().track('catalog_viewed', {
    action_id: newActionId(),
    surface: 'catalog',
    step: 'list',
    result_count: matches.length,
  });
  if (q) {
    const startedAt = Date.now();
    getCauldron().track('search_performed', {
      action_id: newActionId(),
      surface: 'catalog',
      step: 'search',
      result_count: matches.length,
      duration_ms: Date.now() - startedAt,
    });
  }
  res.json(matches);
});

// GET /products/:id
catalog.get('/products/:id', (req, res) => {
  const startedAt = Date.now();
  const actionId = newActionId();
  const base = {
    action_id: actionId,
    surface: 'product',
    step: 'view_product',
  };
  getCauldron().track('product_view_attempted', {
    ...base,
    productId: req.params.id,
  });
  const product = products.find((p) => p.id === req.params.id);
  if (!product) {
    getCauldron().track('product_view_not_found_failed', {
      ...base,
      productId: req.params.id,
      error_type: 'NotFoundError',
      error_code: 'product_not_found',
      duration_ms: Date.now() - startedAt,
    });
    return res.status(404).json({ error: 'product not found' });
  }
  getCauldron().track('product_viewed', {
    ...base,
    productId: product.id,
    duration_ms: Date.now() - startedAt,
  });
  res.json(product);
});
