require('dotenv').config();

const app = require('./app');
const pool = require('./config/database');
const { initializeDatabase } = require('./models/schema');
const { validateEnvironment } = require('./utils/envValidator');

const PORT = process.env.PORT || 3000;

/**
 * Start the server
 */
async function startServer() {
  try {
    // Validate environment variables
    const config = validateEnvironment();

    // Test database connection
    console.log('Testing database connection...');
    await pool.query('SELECT NOW()');
    console.log('✓ Database connected successfully');

    // Initialize database schema
    console.log('Initializing database schema...');
    await initializeDatabase();
    console.log('✓ Database schema ready');

    // Start Express server
    app.listen(PORT, () => {
      console.log(`✓ Server running on port ${PORT}`);
      console.log(`Environment: ${config.nodeEnv}`);
      console.log(`\nAPI Documentation:`);
      console.log(`  Health Check: GET http://localhost:${PORT}/health`);
      console.log(`  API Docs: http://localhost:${PORT}/api/docs`);
      console.log(`  Auth Register: POST http://localhost:${PORT}/api/auth/register`);
      console.log(`  Auth Login: POST http://localhost:${PORT}/api/auth/login`);
      console.log(`  Users: GET|POST http://localhost:${PORT}/api/users`);
      console.log(`  Records: GET|POST http://localhost:${PORT}/api/records`);
      console.log(`  Dashboard: GET http://localhost:${PORT}/api/dashboard`);
    });
  } catch (error) {
    console.error('✗ Failed to start server:', error.message);
    console.error('Error details:', error);
    process.exit(1);
  }
}

// Handle graceful shutdown
process.on('SIGINT', async () => {
  console.log('\n✓ Shutting down gracefully...');
  await pool.end();
  process.exit(0);
});

startServer();
