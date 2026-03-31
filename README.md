# Phone Number Classifier API

API REST em Node.js para análise de números telefônicos, com foco em números do Brasil.

---

## Objetivo

Classificar números telefônicos com base em:

- DDI
- DDD válido
- Faixas de numeração móvel
- Identificação de celular vs fixo
- Normalização do número (incluindo 9º dígito quando aplicável)

---

## Como funciona a análise

### 1. Sanitização
Remove caracteres não numéricos.

Ex:
+55 (11) 4914-4247 → 551149144247

---

### 2. Extração do DDI
Primeiros 2 dígitos.

Ex:
551149144247 → DDI = 55

---

### 3. Validação do DDD
Se DDI = 55:

- extrai próximos 2 dígitos
- valida contra lista oficial de DDDs

Se inválido:
```json
"ddd": false
```

---

### 4. Identificação de número móvel

#### Caso 1: número local com 9 dígitos
- usa os 5 primeiros dígitos para buscar faixa

#### Caso 2: número local com 8 dígitos
- testa "9 + número"
- verifica se pertence a faixa móvel

---

### 5. Normalização

- Se celular sem 9º dígito → adiciona
- Se não → mantém original

Campo retornado:

```json
"normalizedNumber"
```

---

## Estrutura do Projeto

```
project/
  app.mjs
  teleco_ranges_optimized.json
  package.json
  README.md
```

---

## Instalação

```bash
npm install
```

---

## Execução

```bash
npm start
```

ou

```bash
node app.mjs
```

---

## Endpoint

```
GET /v1/PhoneNumbers/:phoneNumber
```

---

## Exemplos

### Celular sem 9º dígito

Entrada:
```
+551149144247
```

Saída:
```json
{
  "ddi": "55",
  "ddd": "11",
  "isMobile": true,
  "originOperator": "Vivo",
  "normalizedNumber": "+5511949144247"
}
```

---

### Número fixo

Entrada:
```
+551632340800
```

Saída:
```json
{
  "ddi": "55",
  "ddd": "16",
  "isMobile": false,
  "originOperator": null,
  "normalizedNumber": "+551632340800"
}
```

---

## Funções principais

- sanitizePhone
- isValidBrazilDdd
- findMobileRangeByPrefix
- analyzePhone

---

## Limitações

- Não considera portabilidade
- Base depende de atualização manual
- Suporte limitado a outros países

---

## Melhorias futuras

- Cache Redis
- Busca binária
- Swagger/OpenAPI
- Integração com API externa

---

## Licença

Uso interno
