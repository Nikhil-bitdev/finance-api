/**
 * Environment Configuration Validator
 * Ensures all required environment variables are set and valid
 */

const requiredEnvVars = [
  'DB_HOST',
  'DB_PORT',
  'DB_NAME',
  'DB_USER',
  'DB_PASSWORD',
  'JWT_SECRET',
  'JWT_EXPIRY',
  'NODE_ENV'
];

const optionalEnvVars = {
  PORT: { default: '3000' },
  LOG_LEVEL: { default: 'info' }
};

/**
 * Validate all required environment variables are set
 * @throws {Error} if any required variable is missing or invalid
 */
function validateEnvironment() {
  console.log('Validating environment configuration...');

  const missing = [];
  const invalid = [];

  // Check required variables
  for (const envVar of requiredEnvVars) {
    const value = process.env[envVar];
    
    if (!value) {
      missing.push(envVar);
      continue;
    }

    // Validate specific variables
    if (envVar === 'DB_PORT' && isNaN(value)) {
      invalid.push(`${envVar}: must be a number`);
    }
    if (envVar === 'NODE_ENV' && !['development', 'production', 'test'].includes(value)) {
      invalid.push(`${envVar}: must be 'development', 'production', or 'test'`);
    }
    if (envVar === 'JWT_SECRET' && value.length < 8) {
      invalid.push(`${envVar}: must be at least 8 characters`);
    }
  }

  // Report errors
  if (missing.length > 0 || invalid.length > 0) {
    console.error('\n❌ Environment Configuration Issues:');
    
    if (missing.length > 0) {
      console.error('Missing required variables:', missing.join(', '));
    }
    
    if (invalid.length > 0) {
      console.error('Invalid values:');
      invalid.forEach(msg => console.error(`  - ${msg}`));
    }

    throw new Error('Environment configuration is invalid');
  }

  // Set optional variables with defaults
  for (const [envVar, config] of Object.entries(optionalEnvVars)) {
    if (!process.env[envVar]) {
      process.env[envVar] = config.default;
    }
  }

  console.log('✓ Environment configuration is valid\n');

  return {
    nodeEnv: process.env.NODE_ENV,
    port: process.env.PORT,
    dbHost: process.env.DB_HOST,
    isDevelopment: process.env.NODE_ENV === 'development',
    isProduction: process.env.NODE_ENV === 'production'
  };
}

module.exports = {
  validateEnvironment
};
