import cors from 'cors';
import express from 'express';
import { DATA_URLS, loadFromGitHubRaw } from './config.js';

const app = express();
const PORT = 4002;

app.use(cors());
app.use(express.json());

// Кэш продуктов при старте сервера
let PRODUCTS_CACHE = null;

async function loadProducts() {
  if (PRODUCTS_CACHE) return PRODUCTS_CACHE;

  try {
    PRODUCTS_CACHE = await loadFromGitHubRaw(DATA_URLS.products, 'products');
    console.log(`[api-main] Loaded ${PRODUCTS_CACHE.length} products from GitHub Raw`);
  } catch (err) {
    console.error('[api-main] Failed to load products:', err.message);
    PRODUCTS_CACHE = [];
  }

  return PRODUCTS_CACHE;
}

// Инициализация при старте
loadProducts();

// Список всех товаров
app.get('/api/products', async (req, res) => {
  try {
    const products = await loadProducts();
    const { category } = req.query;
    const items = category ? products.filter(p => p.category === category) : products;
    res.json({ products: items, total: items.length });
  } catch (err) {
    res.status(500).json({ error: 'Failed to load products' });
  }
});

// Один товар
app.get('/api/products/:id', async (req, res) => {
  try {
    const products = await loadProducts();
    const product = products.find(p => p.id === parseInt(req.params.id, 10));
    if (!product) {
      return res.status(404).json({ error: 'Product not found' });
    }
    res.json({ product });
  } catch (err) {
    res.status(500).json({ error: 'Failed to load product' });
  }
});

// Health check
app.get('/health', (_req, res) => res.json({ service: 'api-main', status: 'ok' }));

app.listen(PORT, () => {
  console.log(`[api-main] running on http://localhost:${PORT}`);
});
