'use client';

import { useProducts } from '@/hooks/useProducts';

export default function HomePage() {
  const { products, isLoading, error } = useProducts();

  if (isLoading) {
    return (
      <div className="loading-state">
        <p>Загрузка товаров...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="error-state">
        <p>Ошибка: {error}</p>
      </div>
    );
  }

  if (products.length === 0) {
    return (
      <div className="empty-state" data-testid="empty-state">
        <p>Товары не найдены.</p>
      </div>
    );
  }

  return (
    <div>
      <h2 data-testid="products-heading" style={{ marginBottom: '1rem' }}>
        Все товары ({products.length})
      </h2>
      <div className="grid" data-testid="product-grid">
        {products.map(product => (
          <div key={product.id} data-testid="product-card" className="card">
            <div className="card-img">📦</div>
            <div className="card-body">
              <h3 data-testid="product-name">{product.name}</h3>
              <span data-testid="product-category" className="category">
                {product.category}
              </span>
              <p className="desc">{product.description}</p>
              <div data-testid="product-price" className="price">
                ${product.price}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
