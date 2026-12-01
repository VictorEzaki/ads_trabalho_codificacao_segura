"use strict";

const BASE_CATEGORIES = [
  { name: "Alimentação", description: "Gastos com comida, restaurantes e supermercado" },
  { name: "Transporte", description: "Uber, ônibus, combustível e deslocamentos" },
  { name: "Moradia", description: "Aluguel, contas de casa e manutenção" },
  { name: "Saúde", description: "Consultas, remédios e exames" },
  { name: "Lazer", description: "Cinema, viagens, jogos e entretenimento" },
  { name: "Educação", description: "Cursos, faculdade e materiais de estudo" }
];

// Cada usuário tem o seu próprio conjunto de categorias (ids dos usuários: 1, 2 e 3).
// Ids gerados: usuário 1 => 1..6, usuário 2 => 7..12, usuário 3 => 13..18.
const USER_IDS = [1, 2, 3];

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    const rows = USER_IDS.flatMap((userId) =>
      BASE_CATEGORIES.map((category) => ({
        ...category,
        userId,
        createdAt: new Date(),
        updatedAt: new Date()
      }))
    );

    await queryInterface.bulkInsert("categories", rows);
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.bulkDelete("categories", { userId: USER_IDS });
  }
};
