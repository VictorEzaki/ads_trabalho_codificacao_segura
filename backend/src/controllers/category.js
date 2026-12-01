// validações e regra de negócio
const HttpError = require('../errors/HttpError');
const CategoryModel = require('../models/category');
const ExpenseModel = require('../models/expense');

class CategoryController {
    async getAll(userId) {
        return await CategoryModel.getAll(userId);
    }

    async getById(id, userId) {
        if (!id) {
            throw new HttpError(400, 'ID é obrigatório.');
        }

        if (id < 1) {
            throw new HttpError(400, 'ID não pode ser menor que 1.');
        }

        // categoria de outro usuário se comporta como inexistente (404)
        const category = await CategoryModel.getById(id, userId);
        if (!category) {
            throw new HttpError(404, 'Categoria não encontrada.');
        }

        return category;
    }

    async create(name, description, userId) {
        // verifica se foi enviado com o tipo correto(string)
        if (description !== undefined && typeof description !== "string") {
            throw new HttpError(400, "Descrição de categoria ausente ou inválido.");
        }

        const categoryCreated = await CategoryModel.create(name, description, userId);

        if (!categoryCreated) {
            throw new HttpError(500, 'Erro ao criar categoria.');
        }

        return categoryCreated;
    }

    async update(name, description, id, userId) {
        // validações da regra de negócio
        // ID é obrigatório para edição
        if (!id) {
            throw new HttpError(400, 'ID é obrigatório.');
        }

        // verifica se ID é maior que zero
        if (id < 1) {
            throw new HttpError(400, 'ID não pode ser menor que 1.');
        }

        // verifica se foi enviado com o tipo correto(string)
        if (description !== undefined && typeof description !== "string") {
            throw new HttpError(400, "Descrição de categoria ausente ou inválido.");
        }

        const category = await CategoryModel.getById(id, userId);
        if (!category) {
            throw new HttpError(404, 'Categoria não encontrada.');
        }

        const categoryUpdated = await CategoryModel.update(name, description, id, userId);
        if (!categoryUpdated) {
            throw new HttpError(500, 'Ocorreu um erro ao editar a categoria!');
        }

        return categoryUpdated;
    }

    async delete(id, userId) {
        // ID é obrigatório para exclusão
        if (!id) {
            throw new HttpError(400, 'ID é obrigatório.');
        }

        // verifica se ID é maior que zero
        if (id < 1) {
            throw new HttpError(400, 'ID não pode ser menor que 1.');
        }

        const category = await CategoryModel.getById(Number(id), userId);
        if (!category) {
            throw new HttpError(404, 'Categoria não encontrada.');
        }

        // FK com RESTRICT: não permite excluir categoria que ainda tem despesas
        const totalExpenses = await ExpenseModel.countByCategory(Number(id));
        if (totalExpenses > 0) {
            throw new HttpError(409, 'Não é possível excluir uma categoria que possui despesas vinculadas.');
        }

        return CategoryModel.delete(Number(id), userId);
    }
}

module.exports = new CategoryController();
