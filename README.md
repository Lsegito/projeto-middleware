# XML Middleware Project (Entrega)
Este projeto é uma **implementação de exemplo** de um Middleware REST que converte JSON→XML e usa criptografia simétrica (AES) para proteger campos sensíveis (ex.: CPF) antes de enviar para um sistema legado que só aceita XML.

## Tecnologias
- Node.js + Express
- xml2js (conversão XML ↔ JSON)
- crypto (módulo Node) — AES-128-CBC (exercício)
- dotenv
- axios (para comunicação com o legado)
- Postman collection (exemplos)

## Estrutura
- `index.js` – servidor middleware + simulação de sistema legado.
- `crypto.js` – funções `encryptAES` e `decryptAES`.
- `xmlTemplates.js` – funções para montar XML de cadastro/consulta.
- `.env.example` – variáveis de ambiente de exemplo.
- `examples/` – XML de requisição de cadastro e resposta de consulta.
- `postman_collection.json` – coleção com exemplos para importação.

## Como executar (local)
1. `npm install`
3. `npm start`
4. Use o header `Authorization: ApiToken test-api-token` nas chamadas para `/api/*`

## Endpoints (demo)
Invoke-WebRequest -Method POST `
  -Uri "http://localhost:3000/api/clientes" `
  -Headers @{ "Content-Type"="application/json"; "Authorization"="ApiToken test-api-token" } `
  -Body '{"nome":"Fulano","email":"fulano@example.com","cpf":"12345678900"}'

Invoke-WebRequest -Method GET `
  -Uri "http://localhost:3000/api/clientes/SEU_ID_AQUI" `
  -Headers @{ "Authorization"="ApiToken test-api-token" }

## Criptografia
- Algoritmo: AES-128-CBC (simetrico)
- Chave: definida via variável `AES_KEY` (ex: `1234567890abcdef` — apenas para exercício)
- Dados criptografados: campo `<cpf>` no XML (armazenado no formato `base64(iv):base64(ciphertext)`)

## Segurança da Comunicação
- Para ambiente local usamos HTTP para simplicidade; em produção deve-se:
  - Habilitar HTTPS com um certificado válido (Let's Encrypt ou CA corporativa).
  - Colocar o Middleware em uma rede DMZ e o legado em rede interna sem exposição direta.
  - Trocar a chave AES por um KMS (AWS KMS, Azure Key Vault) e não deixá-la fixa em arquivos.

## Autenticação
- Implementado um token simples via header `Authorization: ApiToken <token>`.
- Para produção recomenda-se JWT ou OAuth2.

## XML de exemplo
Os exemplos estão na pasta `examples/` dentro do pacote.

## Observação
Este projeto é uma base funcional e educativa. Para uso em produção adapte práticas de segurança (armazenamento de chaves, TLS, autenticação forte).
