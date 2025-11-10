const swaggerJSDoc = require('swagger-jsdoc');

const options = {
  definition: {
    openapi: '3.0.3',
    info: {
      title: 'Student Innovation API',
      version: '1.0.0',
      description: 'REST API documentation for the Student Innovation backend',
    },
    servers: [
      { url: 'http://localhost:' + (process.env.PORT || 3000) }
    ],
    components: {
      securitySchemes: {
        bearerAuth: {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT',
        },
      },
    },
    security: [{ bearerAuth: [] }],
  },
  apis: [
    './routes.auth.js',
    './routes.courses.js',
    './routes.users.js',
    './routes.lessons.js',
  ],
};

const swaggerSpec = swaggerJSDoc(options);

module.exports = { swaggerSpec };


