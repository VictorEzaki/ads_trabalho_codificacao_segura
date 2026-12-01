"use strict";
 
const bcrypt = require('bcrypt');
const crypto = require('crypto');
 
function assertNotProduction() {
    if (process.env.NODE_ENV === 'production') {
        throw new Error('Seeders de demonstração não podem ser executados em produção.');
    }
}
 
/** @type {import('sequelize-cli').Migration} */
module.exports = {
    async up(queryInterface, Sequelize) {
        assertNotProduction();
 
        // Gera uma senha aleatória automaticamente
        const demoPassword = crypto.randomBytes(12).toString('hex');
 
        // Criptografa a senha com bcrypt
        const passwordHash = await bcrypt.hash(demoPassword, 10);
 
        const date = new Date();
 
        await queryInterface.bulkInsert("users", [
            {
                name: "Admin",
                email: "admin@email.com",
                password: passwordHash,
                createdAt: date,
                updatedAt: date
            },
            {
                name: "João Silva",
                email: "joao@email.com",
                password: passwordHash,
                createdAt: date,
                updatedAt: date
            },
            {
                name: "Maria Souza",
                email: "maria@email.com",
                password: passwordHash,
                createdAt: date,
                updatedAt: date
            }
        ]);
 
        console.log("Usuários de demonstração criados.");
    },
 
    async down(queryInterface, Sequelize) {
        assertNotProduction();
 
        await queryInterface.bulkDelete("users", {
            email: [
                "admin@email.com",
                "joao@email.com",
                "maria@email.com"
            ]
        });
    }
};