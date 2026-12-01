const { DataTypes } = require('sequelize'); 
const sequelize = require('./database.js');
const CategoryModel = require('./category.js');
const ExpenseModel = require('./expense.js');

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
    }
});

class UserModel {
    
    constructor() {}
    
    async getAllUsers() {
        return db.findAll();
    }
    
    async createUser(email, password, name, transaction) {
        return db.create({ email, password, name }, { transaction });
    }
    
    async getUserByEmail(email) {
        return db.findOne({ where: { email } });
    }
    
    async getUserById(id) {
        return db.findByPk(id);
    }
    
    async updateUser(id, email, password, name) {
        const user = await db.findByPk(id);
        
        if (!user) {
            return null;
        }
        
        user.email = email;
        user.password = password;
        user.name = name;
        
        await user.save();
        
        return user;
    }
    
    // As categorias usam FK RESTRICT, então apaga despesas e categorias do usuário antes dele
    async deleteUser(id) {
        return sequelize.transaction(async (transaction) => {
            await ExpenseModel.Expense.destroy({ where: { userId: id }, transaction });
            await CategoryModel.Category.destroy({ where: { userId: id }, transaction });

            return db.destroy({
                where: { id },
                transaction
            });
        });
    }
    
}

const userModel = new UserModel();
userModel.User = db;

module.exports = userModel;