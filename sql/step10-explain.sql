-- После заполнения тестовыми товарами выполните запросы по порядку.
USE shop_db;

-- До создания составного индекса.
EXPLAIN SELECT id, title, price FROM products WHERE category_id = 1 ORDER BY price LIMIT 8;

CREATE INDEX idx_products_category_price ON products (category_id, price);

-- После создания составного индекса.
EXPLAIN SELECT id, title, price FROM products WHERE category_id = 1 ORDER BY price LIMIT 8;
