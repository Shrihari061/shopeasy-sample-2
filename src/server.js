import express from 'express';
import { initCauldron, getCauldron, newActionId } from './cauldron.js';
import { auth } from './routes/auth.js';
import { catalog } from './routes/catalog.js';
import { cart } from './routes/cart.js';
import { checkout } from './routes/checkout.js';

initCauldron();

const app = express();
app.use(express.json());

app.get('/', (_req, res) => {
  const startedAt = Date.now();
  getCauldron().track('root_viewed', {
    action_id: newActionId(),
    surface: 'root',
    step: 'view_root',
    duration_ms: Date.now() - startedAt,
  });
  res.json({ name: 'ShopEasy demo store', docs: 'see README.md' });
});
app.use(auth);
app.use(catalog);
app.use(cart);
app.use(checkout);

const port = Number(process.env.PORT ?? 3100);
app.listen(port, () => console.log(`ShopEasy demo listening on http://localhost:${port}`));
