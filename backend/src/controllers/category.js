// validações e regra de negócio
const HttpError = require('../errors/HttpError');
const CategoryModel = require('../models/category');
const ExpenseModel = require('../models/expense');
const { parsePositiveId, sanitizeText } = require('../utils/inputValidator');

function validateCategoryPayload(name, description) {
    const safeName = sanitizeText(name, {
        fieldName: 'Nome da categoria',
        minLength: 1,
        maxLength: 255,
        required: true,
    });

    const safeDescription = sanitizeText(description, {
        fieldName: 'Descrição da categoria',
        minLength: 0,
        maxLength: 255,
        required: false,
    });

    return { safeName, safeDescription };
}

// ownerId = id do dono das categorias (admin da família), já resolvido pela view
class CategoryController {
    async getAll(ownerId) {
        return await CategoryModel.getAll(ownerId);
    }

    async getById(id, ownerId) {
        const safeId = parsePositiveId(id, 'ID');

        // categoria de outro dono se comporta como inexistente (404)
        const category = await CategoryModel.getById(safeId, ownerId);
        if (!category) {
            throw new HttpError(404, 'Categoria não encontrada.');
        }

        return category;
    }

    async create(name, description, ownerId) {
        const { safeName, safeDescription } = validateCategoryPayload(name, description);

        const categoryCreated = await CategoryModel.create(safeName, safeDescription, ownerId);
        if (!categoryCreated) {
            throw new HttpError(500, 'Erro ao criar categoria.');
        }

        return categoryCreated;
    }

    async update(name, description, id, ownerId) {
        const safeId = parsePositiveId(id, 'ID');
        const { safeName, safeDescription } = validateCategoryPayload(name, description);

        const category = await CategoryModel.getById(safeId, ownerId);
        if (!category) {
            throw new HttpError(404, 'Categoria não encontrada.');
        }

        const categoryUpdated = await CategoryModel.update(safeName, safeDescription, safeId, ownerId);
        if (!categoryUpdated) {
            throw new HttpError(500, 'Ocorreu um erro ao editar a categoria!');
        }

        return categoryUpdated;
    }

    async delete(id, ownerId) {
        const safeId = parsePositiveId(id, 'ID');

        const category = await CategoryModel.getById(safeId, ownerId);
        if (!category) {
            throw new HttpError(404, 'Categoria não encontrada.');
        }

        // FK com RESTRICT: não permite excluir categoria que ainda tem despesas
        const totalExpenses = await ExpenseModel.countByCategory(safeId);
        if (totalExpenses > 0) {
            throw new HttpError(409, 'Não é possível excluir uma categoria que possui despesas vinculadas.');
        }

        return CategoryModel.delete(safeId, ownerId);
    }
}

module.exports = new CategoryController();
