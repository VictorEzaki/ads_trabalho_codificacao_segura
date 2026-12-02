// Dono das categorias: o admin da família.
// Admin usa as próprias categorias; usuário filho (role 'user') usa as do admin que o criou.
function getCategoryOwnerId(user) {
    if (user && user.role === 'user' && user.parentId) {
        return Number(user.parentId);
    }

    return Number(user.id);
}

module.exports = { getCategoryOwnerId };
