import { randomUUID } from 'node:crypto';
import { z } from 'zod';
import { productModel } from '../models/product.model.js';
import { invalidInput, notFound } from '../utils/errors.js';
import { logger } from '../utils/logger.js';

const productInput = z.object({
  name: z.string().trim().min(1).max(150),
  description: z.string().trim().max(2000).optional().default(''),
  price: z.number().finite().min(0).max(10_000_000)
});

const validate = (input) => {
  const result = productInput.safeParse(input);
  if (!result.success) {
    throw invalidInput('Product input is invalid', result.error.flatten());
  }
  return { ...result.data, priceCents: Math.round(result.data.price * 100) };
};

export const productService = {
  list() {
    logger.debug('Listing products');
    return productModel.findAll();
  },

  get(id) {
    const product = productModel.findById(id);
    if (!product) throw notFound('Product');
    return product;
  },

  create(input) {
    const valid = validate(input);
    const now = new Date().toISOString();
    const product = productModel.create({
      id: randomUUID(),
      ...valid,
      createdAt: now,
      updatedAt: now
    });
    logger.info({ productId: product.id }, 'Product created');
    return product;
  },

  update(id, input) {
    this.get(id);
    const valid = validate(input);
    const product = productModel.update(id, { ...valid, updatedAt: new Date().toISOString() });
    logger.info({ productId: id }, 'Product updated');
    return product;
  },

  remove(id) {
    this.get(id);
    productModel.delete(id);
    logger.info({ productId: id }, 'Product deleted');
    return true;
  }
};
