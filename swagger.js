const swaggerJsDoc = require('swagger-jsdoc');
const swaggerUiExpress = require('swagger-ui-express');

const options = {
  definition: {
    openapi: '3.0.0',
    info: {
      title: 'Finance Backend API',
      version: '1.0.0',
      description: 'A comprehensive backend for a finance dashboard system with role-based access control',
      contact: {
        name: 'Finance Team',
        email: 'support@finance.com'
      }
    },
    servers: [
      {
        url: 'http://localhost:3000',
        description: 'Development server'
      },
      {
        url: 'https://api.finance.com',
        description: 'Production server'
      }
    ],
    components: {
      securitySchemes: {
        BearerAuth: {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT',
          description: 'JWT Bearer token for authentication'
        }
      },
      schemas: {
        User: {
          type: 'object',
          properties: {
            id: { type: 'integer' },
            username: { type: 'string' },
            email: { type: 'string', format: 'email' },
            role: { type: 'string', enum: ['Viewer', 'Analyst', 'Admin'] },
            created_at: { type: 'string', format: 'date-time' }
          }
        },
        Record: {
          type: 'object',
          properties: {
            id: { type: 'integer' },
            user_id: { type: 'integer' },
            category: { type: 'string' },
            type: { type: 'string', enum: ['income', 'expense'] },
            amount: { type: 'number' },
            date: { type: 'string', format: 'date' },
            description: { type: 'string' }
          }
        },
        Error: {
          type: 'object',
          properties: {
            message: { type: 'string' },
            status: { type: 'integer' },
            error: { type: 'string' }
          }
        }
      }
    },
    security: [{ BearerAuth: [] }]
  },
  apis: ['./routes/*.js']
};

const specs = swaggerJsDoc(options);

module.exports = {
  swaggerUiExpress,
  specs
};
