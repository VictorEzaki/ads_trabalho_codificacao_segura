require('dotenv').config();

const express = require('express');
const { Sequelize } = require('sequelize');
const cors = require('cors');
const cookieParser = require('cookie-parser');
const app = express();
const errorHandlerMiddleware = require('./middlewares/errorHandler.js');
const csrfMiddleware = require('./middlewares/csrf.js');
const validateContentTypeMiddleware = require('./middlewares/validateContentType.js');
const { createSecurityHeadersMiddleware } = require('./middlewares/securityHeaders.js');
const HttpError = require('./errors/HttpError.js');

app.use(createSecurityHeadersMiddleware());

if (process.env.NODE_ENV !== 'production') {
  const swaggerUi = require('swagger-ui-express');
  const swaggerSpec = require('./swagger');
  app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec));
}

const sequelize = require('./models/database.js');
require('./models/associations');

const ExpenseRouter = require('./routes/expense.js');
const IncomeRouter = require('./routes/income.js');
const UserRouter = require('./routes/user.js');
const CategoryRouter = require('./routes/category.js');

const allowedOrigins = (process.env.CORS_ORIGIN || 'http://localhost:5173')
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean);

app.use(cors({
  origin: (origin, callback) => {
    if (!origin || allowedOrigins.includes(origin)) {
      return callback(null, true);
    }
    return callback(new HttpError(403, 'Origem não permitida pelo CORS.'));
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'X-CSRF-Token'],
}));
app.use(cookieParser());
app.use('/api', validateContentTypeMiddleware);
app.use(express.json({ limit: '10kb' }));
app.use((req, res, next) => {
  if (req.body === undefined) {
    req.body = {};
  }
  return next();
});

app.use('/api', csrfMiddleware);
app.use('/api', ExpenseRouter);
app.use('/api', IncomeRouter);
app.use('/api', UserRouter);
app.use('/api', CategoryRouter);

app.use(errorHandlerMiddleware);

const PORT = Number(process.env.PORT) || 3001;

async function main() {
  try {
    console.log('Iniciando conexão com o banco de dados...');
    await sequelize.authenticate();
    console.log('Autenticação com sucesso!');

    // Garante o schema de dono da categoria mesmo que `npm run db:migrate` não tenha sido rodado.
    const queryInterface = sequelize.getQueryInterface();
    const tables = (await queryInterface.showAllTables()).map((t) => (typeof t === 'string' ? t : t.tableName));
    if (['users', 'categories', 'expenses'].every((t) => tables.includes(t))) {
      const categoryColumns = await queryInterface.describeTable('categories');
      if (!categoryColumns.userId) {
        console.log('Aplicando migration de dono da categoria...');
        await require('./migrations/20261130120000-add-owner-to-categories-and-restrict-fk.js').up(queryInterface, Sequelize);
      }
    }

    await sequelize.sync({ force: false });
    console.log('Sincronização com banco de dados realizada.');
    console.log('Conexão com o banco de dados estabelecida com sucesso.');

    const server = app.listen(PORT, () => {
      console.info(`✅ Servidor rodando na porta ${PORT}`);
    });

    server.on('error', (error) => {
      console.error('❌ Erro no servidor:', error.message);
      process.exit(1);
    });
  } catch (error) {
    console.error('❌ Erro ao conectar ao banco de dados:', error.message);
    console.error('Stack:', error);
    process.exit(1);
  }
}

process.on('unhandledRejection', (reason, promise) => {
  console.error('❌ Promise rejection não tratada:', reason);
  process.exit(1);
});

process.on('uncaughtException', (error) => {
  console.error('❌ Exceção não capturada:', error);
  process.exit(1);
});

main();
