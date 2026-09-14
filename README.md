# GraphQL CRUD Microservice

A Node.js 20+ GraphQL service with an MVC-oriented application structure, SQLite persistence, validation, security middleware, rate limiting, and structured JSON logging.

## Run

```bash
npm install
cp .env.example .env
npm start
```

The API is available at `http://localhost:4000/graphql`; the liveness endpoint is `GET /health`. SQLite is created automatically at `data/service.sqlite` and can be moved with `DATABASE_PATH`.

## Example mutation

```graphql
mutation {
  createProduct(input: { name: "Keyboard", description: "USB keyboard", price: 49.99 }) {
    id
    name
    price
  }
}
```

## Structure

- `models`: SQLite queries and persistence mapping.
- `services`: validation and business rules.
- `controllers`: resolver-facing orchestration.
- `graphql`: schema and resolver adapters.
- `config`, `utils`, `database`: runtime configuration, logging, errors, and infrastructure.

Errors use GraphQL error codes (`BAD_USER_INPUT`, `NOT_FOUND`, and `INTERNAL_SERVER_ERROR`) and are logged with operation context. Set `LOG_LEVEL=debug` for diagnostic logs and disable introspection in production with `GRAPHQL_INTROSPECTION=false`.
