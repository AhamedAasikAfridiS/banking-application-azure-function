import dotenv from 'dotenv';

dotenv.config();

export const config = {
  port: process.env.PORT || 5000,
  nodeEnv: process.env.NODE_ENV || 'development',
  
  // Database
  db: {
    host: process.env.DB_HOST,
    port: parseInt(process.env.DB_PORT || '5432'),
    database: process.env.DB_NAME,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    ssl: true,
    max: 20,
    idleTimeoutMillis: 30000,
    connectionTimeoutMillis: 2000,
  },
  
  // Azure Storage
  azure: {
    storageConnectionString: process.env.STORAGE_CONNECTION_STRING,
    storageContainer: process.env.STORAGE_CONTAINER || 'kyc-documents',
    aiEndpoint: process.env.AZURE_AI_ENDPOINT,
    aiKey: process.env.AZURE_AI_KEY,
    serviceBusConnection: process.env.SERVICE_BUS_CONNECTION_STRING,
    serviceBusQueue: process.env.SERVICE_BUS_QUEUE || 'kyc-notifications',
  },
  
  // Session
  session: {
    secret: process.env.SESSION_SECRET || 'your-super-secret-key-change-in-production',
    maxAge: 24 * 60 * 60 * 1000, // 24 hours
  },
};

// Validate required configs
const requiredConfigs = [
  'DB_HOST',
  'DB_USER',
  'DB_PASSWORD',
  'DB_NAME',
  'STORAGE_CONNECTION_STRING',
];

const missing = requiredConfigs.filter(key => !process.env[key]);
if (missing.length > 0) {
  console.error('❌ Missing required environment variables:', missing);
  process.exit(1);
}

export default config;
