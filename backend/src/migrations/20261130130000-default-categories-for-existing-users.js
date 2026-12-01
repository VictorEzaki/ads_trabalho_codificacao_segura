"use strict";

const DEFAULT_CATEGORIES = [
    ["Alimentação", "Gastos com comida, restaurantes e supermercado"],
    ["Transporte", "Uber, ônibus, combustível e deslocamentos"],
    ["Moradia", "Aluguel, contas de casa e manutenção"],
    ["Saúde", "Consultas, remédios e exames"],
    ["Lazer", "Cinema, viagens, jogos e entretenimento"],
    ["Educação", "Cursos, faculdade e materiais de estudo"]
];

/**
 * Dá o conjunto padrão de categorias aos usuários que já existiam e
 * ainda não têm nenhuma categoria. Quem já tem categorias não é alterado.
 */
module.exports = {
    async up(queryInterface) {
        const sequelize = queryInterface.sequelize;

        const [users] = await sequelize.query(`
            SELECT u.id FROM users u
            WHERE NOT EXISTS (SELECT 1 FROM categories c WHERE c.userId = u.id)
        `);

        for (const { id } of users) {
            for (const [name, description] of DEFAULT_CATEGORIES) {
                await sequelize.query(
                    `INSERT INTO categories (name, description, userId, createdAt, updatedAt)
                     VALUES (:name, :description, :userId, NOW(), NOW())`,
                    { replacements: { name, description, userId: id } }
                );
            }
        }
    },

    async down() {
        // não há como distinguir as categorias padrão das criadas pelo usuário
    }
};
