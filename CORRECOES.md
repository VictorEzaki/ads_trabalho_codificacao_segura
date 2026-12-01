# Relatório de Correções de Segurança

Este documento apresenta, de forma objetiva, as correções de segurança aplicadas ao projeto **FinanceApp** após a etapa de auditoria e testes, bem como o ponto que permanece pendente para um cenário real de produção.

---

## Correções feitas

### 1. Dono por categoria
- **Problema:** As categorias não possuíam controle de propriedade por usuário, permitindo que categorias fossem manipuladas sem vinculação ao seu criador.
- **Correção:** Implementada a associação de dono às categorias em conjunto com a restrição das operações de criação, edição e exclusão ao perfil administrador (`requireRole('admin')`), garantindo que cada usuário/família gerencie apenas seus próprios recursos.

### 2. Limitação de taxa (*Rate Limit*) e tratamento de respostas
- **Problema:** A rota de login não possuía limite de requisições, facilitando ataques de força bruta, e falhas internas precisavam evitar exposição de detalhes técnicos.
- **Correção:**
  - Aplicado o middleware `rateLimiteLogin.js` na rota `POST /api/auth/login`, limitando a no máximo **5 tentativas malsucedidas a cada 15 minutos por IP**.
  - Padronizadas as respostas de erro em `errorHandler.js` (retornando mensagem genérica `"Erro interno do servidor."` em falhas `500`, sem expor *stack traces*) e no login (`"Credenciais inválidas."`), evitando enumeração de usuários e vazamento de informações do servidor.

### 3. Remoção de senha fixa (*hardcoded*) no Seeder
- **Problema:** O seeder de usuários de demonstração (`backend/src/seeders/20260627185409-demo-users.js`) possuía senha fixa no código-fonte.
- **Correção:** A senha padrão fixa foi removida e substituída por geração aleatória em tempo de execução com `crypto.randomBytes(12).toString('hex')`, armazenada com hash `bcrypt` (custo `10`), além do bloqueio explícito para impedir a execução do seeder quando `NODE_ENV === 'production'`.

### 4. Redução do tempo de expiração do *Access Token*
- **Problema:** O *access token* JWT possuía validade de `15m`, aumentando a janela de exposição caso o token fosse interceptado.
- **Correção:** O tempo padrão configurado para `JWT_ACCESS_EXPIRES_IN` em `backend/.env.example` e na documentação foi reduzido de `15m` para **`5m`**, mantendo a renovação contínua via *refresh token* com rotação.

### 5. Validação de tipo de dados e `Content-Type`
- **Problema:** A API não validava estritamente o cabeçalho `Content-Type` em requisições que enviam corpo, e o parser JSON não definia um limite reduzido de tamanho.
- **Correção:**
  - Criado o middleware `backend/src/middlewares/validateContentType.js` para interceptar requisições `POST`, `PUT` e `PATCH`, exigindo `application/json` (e tratando explicitamente as rotas de upload de despesas e receitas para aceitar `multipart/form-data` com `boundary` válido ou `application/json`), retornando `415 Unsupported Media Type` em formato JSON padronizado quando ausente ou incompatível.
  - Configurado `express.json({ limit: '10kb' })` em `backend/src/app.js` e adicionado tratamento em `errorHandler.js` para JSON malformado (`400 Bad Request`), payload acima do limite (`413 Payload Too Large`) e codificação inválida (`415`).
  - Mantida a validação de entradas em `inputValidator.js` e a conferência de arquivos enviados (extensão, MIME type e assinatura binária/*magic bytes* em PDF e PNG).

### 6. Cabeçalhos de segurança HTTP (`CSP`, `frame-ancestors`, `X-Frame-Options` e `nosniff`) no Frontend e Backend
- **Problema:** Embora o backend já aplicasse cabeçalhos de segurança com `helmet` (`backend/src/middlewares/securityHeaders.js`), o frontend (Vite/React) não enviava cabeçalhos HTTP de segurança nas respostas das páginas HTML e ainda utilizava `<iframe>` para pré-visualizar comprovantes.
- **Correção:**
  - Removida a funcionalidade de visualização de comprovantes em modal com `<iframe>` nas páginas de Despesas e Receitas, mantendo apenas a opção de **baixar** o arquivo.
  - Centralizados os cabeçalhos do frontend em `frontend/securityHeaders.js` e aplicados em `frontend/vite.config.js` (`server.headers` e `preview.headers`), garantindo nas respostas do frontend:
    - `X-Content-Type-Options: nosniff`
    - `X-Frame-Options: DENY`
    - `Content-Security-Policy` com `frame-ancestors 'none'`, `frame-src 'none'`, `child-src 'none'`, `object-src 'none'` e diretivas compatíveis com os recursos da aplicação (React, Axios, ApexCharts e FontAwesome).

---

## O que não foi corrigido

### HTTPS com HSTS e cookies `Secure` ativos em produção
- **Situação atual:** O código do backend já possui suporte condicional para habilitar o cabeçalho `Strict-Transport-Security` (`helmet` em `backend/src/middlewares/securityHeaders.js`) e a flag `secure: true` nos cookies de autenticação (`backend/src/utils/cookie.js`) quando `NODE_ENV === 'production'`.
- **O que falta:** O projeto ainda é executado apenas em ambiente local via **HTTP** (`http://localhost:3001` e `http://localhost:5173`, com `NODE_ENV=development`), sem certificado TLS/HTTPS configurado e sem ambiente de produção ativo para validar o funcionamento completo de **HTTPS**, **HSTS** e cookies **`Secure`** em tráfego criptografado.
