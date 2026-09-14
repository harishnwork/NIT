import 'dotenv/config';

const positiveInteger = (value, fallback) => {
  const parsed = Number.parseInt(value ?? '', 10);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : fallback;
};

export const env = Object.freeze({
  nodeEnv: process.env.NODE_ENV ?? 'development',
  port: positiveInteger(process.env.PORT, 4000),
  logLevel: process.env.LOG_LEVEL ?? 'info',
  databasePath: process.env.DATABASE_PATH ?? './data/service.sqlite',
  graphqlIntrospection: process.env.GRAPHQL_INTROSPECTION !== 'false',
  rateLimitMax: positiveInteger(process.env.RATE_LIMIT_MAX, 100)
});
