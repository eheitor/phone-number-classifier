import express from "express";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 3000;

// Carrega a base gerada no passo anterior
const rangesDbPath = path.join(__dirname, "teleco_ranges_optimized.json");
const rangesDb = JSON.parse(fs.readFileSync(rangesDbPath, "utf8"));

// Lista oficial/prática de DDDs válidos do Brasil
const VALID_DDDS = new Set([
  "11", "12", "13", "14", "15", "16", "17", "18", "19",
  "21", "22", "24", "27", "28",
  "31", "32", "33", "34", "35", "37", "38",
  "41", "42", "43", "44", "45", "46",
  "47", "48", "49",
  "51", "53", "54", "55",
  "61", "62", "63", "64", "65", "66", "67",
  "68", "69",
  "71", "73", "74", "75", "77", "79",
  "81", "82", "83", "84", "85", "86", "87", "88", "89",
  "91", "92", "93", "94", "95", "96", "97", "98", "99"
]);

function sanitizePhone(value) {
  return String(value || "").replace(/\D/g, "");
}

function formatWithPlus(value) {
  if (!value) return null;
  return `+${value}`;
}

function isValidBrazilDdd(ddd) {
  return VALID_DDDS.has(ddd);
}

/**
 * Busca operadora por prefixo de 5 dígitos dentro do DDD.
 * Ex.: local 949144247 -> prefixo5 = 94914
 */
function findMobileRangeByPrefix(ddd, prefixo5) {
  const ranges = rangesDb?.ddds?.[ddd];
  if (!ranges || !Array.isArray(ranges)) {
    return null;
  }

  for (const item of ranges) {
    if (prefixo5 >= item.inicio && prefixo5 <= item.fim) {
      return item;
    }
  }

  return null;
}

function analyzePhone(rawInput) {
  const sanitized = sanitizePhone(rawInput);

  const result = {
    input: rawInput,
    inputSanitized: sanitized,
    ddi: null,
    ddd: false,
    isMobile: false,
    originOperator: null,
    normalizedNumber: formatWithPlus(sanitized),
  };

  // Regra mínima: pelo menos DDI + algo
  if (!sanitized || sanitized.length < 3) {
    return result;
  }

  // Para este serviço, vamos tentar extrair os 2 primeiros como DDI
  const ddi = sanitized.slice(0, 2);
  result.ddi = ddi;

  // Só valida DDD real para Brasil
  if (ddi !== "55") {
    return result;
  }

  if (sanitized.length < 4) {
    return result;
  }

  const ddd = sanitized.slice(2, 4);
  if (!isValidBrazilDdd(ddd)) {
    result.ddd = false;
    return result;
  }

  result.ddd = ddd;

  const localNumber = sanitized.slice(4);

  // Esperado no Brasil:
  // fixo: 8 dígitos
  // móvel atual: 9 dígitos
  // se vier outro tamanho, mantemos sem classificar
  if (localNumber.length !== 8 && localNumber.length !== 9) {
    result.normalizedNumber = formatWithPlus(sanitized);
    return result;
  }

  // Cenário 1: local já tem 9 dígitos
  // Ex.: 949144247 -> prefixo 94914
  if (localNumber.length === 9) {
    const prefixo5 = Number(localNumber.slice(0, 5));

    if (!Number.isNaN(prefixo5)) {
      const found = findMobileRangeByPrefix(ddd, prefixo5);
      if (found) {
        result.isMobile = true;
        result.originOperator = found.operadora;
        result.normalizedNumber = formatWithPlus(sanitized);
        return result;
      }
    }

    // Se não encontrou em faixa móvel, tratamos como não móvel
    result.normalizedNumber = formatWithPlus(sanitized);
    return result;
  }

  // Cenário 2: local tem 8 dígitos
  // Para descobrir se é um celular antigo sem nono dígito,
  // testamos "9" + local na base móvel
  if (localNumber.length === 8) {
    const localWithNinth = `9${localNumber}`;
    const prefixo5 = Number(localWithNinth.slice(0, 5));

    if (!Number.isNaN(prefixo5)) {
      const found = findMobileRangeByPrefix(ddd, prefixo5);
      if (found) {
        result.isMobile = true;
        result.originOperator = found.operadora;
        result.normalizedNumber = formatWithPlus(`${ddi}${ddd}${localWithNinth}`);
        return result;
      }
    }

    // Não caiu em faixa móvel => considera não móvel
    result.normalizedNumber = formatWithPlus(sanitized);
    return result;
  }

  return result;
}

// Healthcheck simples
app.get("/health", (req, res) => {
  res.json({
    ok: true,
    service: "phone-number-classifier",
    version: "1.0.0",
  });
});

app.get("/v1/PhoneNumbers/:phoneNumber", (req, res) => {
  const { phoneNumber } = req.params;
  const analysis = analyzePhone(phoneNumber);
  return res.json(analysis);
});

app.listen(PORT, () => {
  console.log(`API listening on port ${PORT}`);
});
