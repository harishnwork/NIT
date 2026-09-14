export const typeDefs = `#graphql
  type Product {
    id: ID!
    name: String!
    description: String!
    price: Float!
    createdAt: String!
    updatedAt: String!
  }

  input ProductInput {
    name: String!
    description: String
    price: Float!
  }

  type Query {
    products: [Product!]!
    product(id: ID!): Product!
  }

  type Mutation {
    createProduct(input: ProductInput!): Product!
    updateProduct(id: ID!, input: ProductInput!): Product!
    deleteProduct(id: ID!): Boolean!
  }
`;
