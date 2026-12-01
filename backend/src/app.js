const express = require("express");
const cors = require('cors');
const app = express();
const errorHandlerMiddleware = require('./middlewares/errorHandler.js');

const swaggerUi = require('swagger-ui-express');
const swaggerSpec = require('./swagger');
app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec));

const { Sequelize } = require('sequelize');
const sequelize = require('./models/database.js');
require('./models/associations');

const ExpenseRouter = require('./routes/expense.js');
const UserRouter = require('./routes/user.js');
const CategoryRouter = require('./routes/category.js');

app.use(cors());
app.use(express.json());

app.use('/api', ExpenseRouter);
app.use('/api', UserRouter);
app.use('/api', CategoryRouter);

app.use(errorHandlerMiddleware);

async function main() {
  try {
    console.log('Iniciando conexão com o banco de dados...');
    await sequelize.authenticate();
    console.log('Autenticação com sucesso!');
    
    // Garante o schema novo (dono da categoria) mesmo que `npm run db:migrate` não tenha sido rodado.
    const queryInterface = sequelize.getQueryInterface();
    const tables = await queryInterface.showAllTables();
    const tableNames = tables.map((t) => (typeof t === 'string' ? t : t.tableName));
    if (tableNames.includes('categories') && tableNames.includes('expenses') && tableNames.includes('users')) {
      const categoryColumns = await queryInterface.describeTable('categories');
      if (!categoryColumns.userId) {
        console.log('Aplicando migration de dono da categoria...');
        await require('./migrations/20261130120000-add-owner-to-categories-and-restrict-fk.js').up(queryInterface, Sequelize);
      }
    }

    await sequelize.sync({ force: false });
    console.log('Sincronização com banco de dados realizada.');
    console.log('Conexão com o banco de dados estabelecida com sucesso.');
    
    const server = app.listen(3001, () => {
      console.info(`✅ Servidor rodando na porta 3001`);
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
