import { productService } from '../services/product.service.js';
import { logger } from '../utils/logger.js';

export const productController = {
  list() {
    return productService.list();
  },
  get(_, { id }) {
    return productService.get(id);
  },
  create(_, { input }) {
    return productService.create(input);
  },
  update(_, { id, input }) {
    return productService.update(id, input);
  },
  remove(_, { id }) {
    return productService.remove(id);
  },
  onError(error, operation) {
    logger.error({ err: error, operation }, 'GraphQL resolver failed');
    throw error;
  }
};
