import { productController } from '../controllers/product.controller.js';

const run = (operation, handler) => async (...args) => {
  try {
    return await handler(...args);
  } catch (error) {
    productController.onError(error, operation);
  }
};

export const resolvers = {
  Query: {
    products: run('products', productController.list),
    product: run('product', productController.get)
  },
  Mutation: {
    createProduct: run('createProduct', productController.create),
    updateProduct: run('updateProduct', productController.update),
    deleteProduct: run('deleteProduct', productController.remove)
  }
};
