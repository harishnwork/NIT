import { db } from '../database/database.js';

const selectColumns = `
  id,
  name,
  description,
  price_cents AS priceCents,
  created_at AS createdAt,
  updated_at AS updatedAt
`;

const toProduct = (row) => (row ? { ...row, price: row.priceCents / 100 } : null);

export const productModel = {
  findAll() {
    return db.prepare(`SELECT ${selectColumns} FROM products ORDER BY created_at DESC`).all().map(toProduct);
  },

  findById(id) {
    return toProduct(db.prepare(`SELECT ${selectColumns} FROM products WHERE id = ?`).get(id));
  },

  create(product) {
    db.prepare(`
      INSERT INTO products (id, name, description, price_cents, created_at, updated_at)
      VALUES (@id, @name, @description, @priceCents, @createdAt, @updatedAt)
    `).run(product);
    return this.findById(product.id);
  },

  update(id, product) {
    db.prepare(`
      UPDATE products
      SET name = @name, description = @description, price_cents = @priceCents, updated_at = @updatedAt
      WHERE id = @id
    `).run({ ...product, id });
    return this.findById(id);
  },

  delete(id) {
    return db.prepare('DELETE FROM products WHERE id = ?').run(id).changes > 0;
  }
};
