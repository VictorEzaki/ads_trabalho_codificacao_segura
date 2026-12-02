"use strict";

/**
 * 1) Cria categories.userId (dono da categoria = admin da família) com FK RESTRICT.
 * 2) Troca a FK expenses.categoryId de CASCADE para RESTRICT.
 *
 * Categorias que já existiam passam a ser do admin da família da primeira despesa
 * que as usa (ou do primeiro usuário, se não tiverem despesas). Quando outra
 * família também usava essa categoria, ela ganha uma cópia própria e as despesas
 * dessa família passam a apontar para a cópia.
 */
async function replaceCategoryFk(queryInterface, onDelete) {
    const refs = await queryInterface.getForeignKeyReferencesForTable("expenses");
    const current = refs.find((r) => r.columnName === "categoryId");

    if (current) {
        await queryInterface.removeConstraint("expenses", current.constraintName);
    }

    await queryInterface.addConstraint("expenses", {
        fields: ["categoryId"],
        type: "foreign key",
        name: "expenses_categoryId_fk",
        references: { table: "categories", field: "id" },
        onDelete,
        onUpdate: "CASCADE"
    });
}

module.exports = {
    async up(queryInterface, Sequelize) {
        const sequelize = queryInterface.sequelize;

        // idempotente: se a coluna já existe, não faz nada
        const columns = await queryInterface.describeTable("categories");
        if (columns.userId) {
            return;
        }

        // id do admin da família de quem registrou a despesa (usuário filho -> parentId)
        const userColumns = await queryInterface.describeTable("users");
        const familyOwner = userColumns.parentId ? "COALESCE(u.parentId, u.id)" : "u.id";

        // coluna nullable primeiro, para poder preencher os dados antigos
        await queryInterface.addColumn("categories", "userId", {
            type: Sequelize.INTEGER,
            allowNull: true
        });

        // dono = admin da família da primeira despesa da categoria
        await sequelize.query(`
            UPDATE categories c
            SET c.userId = (
                SELECT ${familyOwner}
                FROM expenses e
                JOIN users u ON u.id = e.userId
                WHERE e.categoryId = c.id
                ORDER BY e.id LIMIT 1
            )
            WHERE c.userId IS NULL
        `);

        // sem despesas: fica com o primeiro usuário
        await sequelize.query(`
            UPDATE categories
            SET userId = (SELECT MIN(id) FROM users)
            WHERE userId IS NULL
        `);

        // categoria usada por outra família: cada família ganha a sua cópia
        const [pairs] = await sequelize.query(`
            SELECT DISTINCT e.categoryId, ${familyOwner} AS ownerId
            FROM expenses e
            JOIN users u ON u.id = e.userId
            JOIN categories c ON c.id = e.categoryId
            WHERE c.userId <> ${familyOwner}
        `);

        for (const { categoryId, ownerId } of pairs) {
            const [[category]] = await sequelize.query(
                "SELECT name, description FROM categories WHERE id = :categoryId",
                { replacements: { categoryId } }
            );

            const [newId] = await sequelize.query(
                `INSERT INTO categories (name, description, userId, createdAt, updatedAt)
                 VALUES (:name, :description, :ownerId, NOW(), NOW())`,
                { replacements: { name: category.name, description: category.description, ownerId } }
            );

            await sequelize.query(
                `UPDATE expenses e JOIN users u ON u.id = e.userId
                 SET e.categoryId = :newId
                 WHERE e.categoryId = :categoryId AND ${familyOwner} = :ownerId`,
                { replacements: { newId, categoryId, ownerId } }
            );
        }

        // sem usuários não há dono possível: remove categorias órfãs
        await sequelize.query("DELETE FROM categories WHERE userId IS NULL");

        await queryInterface.changeColumn("categories", "userId", {
            type: Sequelize.INTEGER,
            allowNull: false
        });

        await queryInterface.addConstraint("categories", {
            fields: ["userId"],
            type: "foreign key",
            name: "categories_userId_fk",
            references: { table: "users", field: "id" },
            onDelete: "RESTRICT",
            onUpdate: "CASCADE"
        });

        // expenses.categoryId: CASCADE -> RESTRICT
        await replaceCategoryFk(queryInterface, "RESTRICT");
    },

    async down(queryInterface) {
        await replaceCategoryFk(queryInterface, "CASCADE");

        await queryInterface.removeConstraint("categories", "categories_userId_fk");
        await queryInterface.removeColumn("categories", "userId");
    }
};
