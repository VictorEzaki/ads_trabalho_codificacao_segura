const { DataTypes } = require('sequelize'); 
const sequelize = require('./database.js');

const db = sequelize.define('categories', {
    id: {
        type: DataTypes.INTEGER, 
        primaryKey: true,
        autoIncrement: true 
    },
    name: {
        type: DataTypes.STRING,
        allowNull: false
    },
    description: {
        type: DataTypes.STRING,
        allowNull: false
    },
    userId: {
        type: DataTypes.INTEGER,
        allowNull: false,
        references: {
            model: 'users',
            key: 'id'
        },
        onDelete: 'RESTRICT',
        onUpdate: 'CASCADE'
    }
});

// Categorias que todo usuário novo recebe (cada um fica com a sua própria cópia)
const DEFAULT_CATEGORIES = [
    { name: 'Alimentação', description: 'Gastos com comida, restaurantes e supermercado' },
    { name: 'Transporte', description: 'Uber, ônibus, combustível e deslocamentos' },
    { name: 'Moradia', description: 'Aluguel, contas de casa e manutenção' },
    { name: 'Saúde', description: 'Consultas, remédios e exames' },
    { name: 'Lazer', description: 'Cinema, viagens, jogos e entretenimento' },
    { name: 'Educação', description: 'Cursos, faculdade e materiais de estudo' }
];

class CategoryModel {
    constructor() {}
    
    // Lista somente as categorias do dono informado
    async getAll(userId) {
        return db.findAll({
            where: { userId }
        });
    }
    
    // Busca a categoria pelo id, restrita ao dono
    async getById(id, userId) {
        return db.findOne({
            where: { id, userId }
        });
    }
    
    async create(name, description, userId) {
        return db.create({name, description, userId})
    }

    // Cria o conjunto padrão de categorias para o usuário
    async createDefaults(userId, transaction) {
        return db.bulkCreate(
            DEFAULT_CATEGORIES.map((category) => ({ ...category, userId })),
            { transaction }
        );
    }
    
    async update(name, description, id, userId) {
        const category = await db.findOne({ where: { id, userId } });
        
        if (!category) {
            return null;
        }
        
        category.name = name;
        category.description = description;
        
        await category.save();
        
        return category;
    }
    
    async delete(id, userId) {
        return db.destroy({
            where: { id, userId }
        });
    }
}

const categoryModel = new CategoryModel();
categoryModel.Category = db;
categoryModel.DEFAULT_CATEGORIES = DEFAULT_CATEGORIES;

module.exports = categoryModel;
