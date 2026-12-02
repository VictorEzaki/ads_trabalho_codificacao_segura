const { DataTypes } = require('sequelize'); 
const sequelize = require('./database.js');

const db = sequelize.define('users', {
    id: {
        type: DataTypes.INTEGER,
        autoIncrement: true,
        primaryKey: true
    },
    email: {
        type: DataTypes.STRING,
        allowNull: false,
        unique: true
    },
    password: {
        type: DataTypes.STRING,
        allowNull: false
    },
    name: {
        type: DataTypes.STRING,
        allowNull: false
    },
    role: {
        type: DataTypes.ENUM('admin', 'user'),
        allowNull: false,
        defaultValue: 'admin'
    },
    parentId: {
        type: DataTypes.INTEGER,
        allowNull: true,
        defaultValue: null,
        references: {
            model: 'users',
            key: 'id'
        },
        onDelete: 'CASCADE',
        onUpdate: 'CASCADE'
    }
});

class UserModel {
    
    constructor() {}
    
    async getAllUsers() {
        return db.findAll();
    }
    
    async createUser(email, password, name, { role = 'admin', parentId = null, transaction } = {}) {
        return db.create({ email, password, name, role, parentId }, { transaction });
    }
    
    async getUserByEmail(email) {
        return db.findOne({ where: { email } });
    }
    
    async getUserById(id) {
        return db.findByPk(id);
    }

    async getUsersByParentId(parentId) {
        return db.findAll({
            where: { parentId },
            order: [['id', 'ASC']]
        });
    }

    async getChildIdsByParentId(parentId) {
        const children = await db.findAll({
            attributes: ['id'],
            where: { parentId },
            raw: true
        });
        return children.map((child) => child.id);
    }

    async getUserByIdAndParent(id, parentId) {
        return db.findOne({
            where: { id, parentId }
        });
    }
    
    async updateUser(id, email, password, name) {
        const user = await db.findByPk(id);
        
        if (!user) {
            return null;
        }
        
        user.email = email;
        if (password) {
            user.password = password;
        }
        user.name = name;
        
        await user.save();
        
        return user;
    }
    
    // As categorias usam FK RESTRICT: apaga despesas da família e categorias antes do usuário.
    // Os usuários filhos (parentId) saem em cascata junto com o admin.
    async deleteUser(id) {
        // require tardio: evita dependência circular entre os models
        const CategoryModel = require('./category.js');
        const ExpenseModel = require('./expense.js');

        return sequelize.transaction(async (transaction) => {
            const children = await db.findAll({ attributes: ['id'], where: { parentId: id }, transaction });
            const familyIds = [id, ...children.map((child) => child.id)];

            await ExpenseModel.Expense.destroy({ where: { userId: familyIds }, transaction });
            await CategoryModel.Category.destroy({ where: { userId: id }, transaction });

            return db.destroy({
                where: { id },
                transaction
            });
        });
    }

    async deleteChildUser(id, parentId) {
        return db.destroy({
            where: { id, parentId }
        });
    }
    
}

const userModel = new UserModel();
userModel.User = db;

module.exports = userModel;