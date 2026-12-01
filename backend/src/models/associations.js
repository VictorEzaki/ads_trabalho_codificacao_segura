const CategoryModel = require('./category');
const ExpenseModel = require('./expense');
const UserModel = require('./user');

const Category = CategoryModel.Category;
const Expense = ExpenseModel.Expense;
const User = UserModel.User;


// Categoria e despesa (não deixa excluir categoria que tem despesas)
Category.hasMany(Expense, {
    foreignKey: 'categoryId',
    as: 'expenses',
    onDelete: 'RESTRICT',
    onUpdate: 'CASCADE'
});

Expense.belongsTo(Category, {
    foreignKey: 'categoryId',
    as: 'categories'
});


// Usuário e despesa
User.hasMany(Expense, {
    foreignKey: 'userId',
    as: 'expenses'
});

Expense.belongsTo(User, {
    foreignKey: 'userId',
    as: 'users'
});


// Usuário e categoria (dono da categoria)
User.hasMany(Category, {
    foreignKey: 'userId',
    as: 'categories',
    onDelete: 'RESTRICT',
    onUpdate: 'CASCADE'
});

Category.belongsTo(User, {
    foreignKey: 'userId',
    as: 'users'
});
