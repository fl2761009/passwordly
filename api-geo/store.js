/**
 * Хранилище данных geo-сервиса (POC, in-memory).
 *
 * Модели:
 *   Pin:    { id, username, displayName, lat, lng, statusText, expiresAt, createdAt }
 *   Block:  { blockerUsername, blockedUsername }
 *   Report: { id, reporterUsername, targetUsername, pinId, reason, createdAt }
 *
 * TTL: каждые 60 секунд очищает просроченные точки.
 */

const STOP_WORDS = new Set([
  "спам", "мусор", "оффтоп", "trash", "spam", "scam", "fake",
  "bad", "hate", "abuse", "violence", "insult", "угроза", "спам",
]);

const PIN_TTL_MS = 24 * 60 * 60 * 1000; // 24 часа
const MAX_STATUS_LENGTH = 140;
const REPORT_THRESHOLD = 3;

let nextPinId = 1;
let nextReportId = 1;

// Хранилища
const pins = new Map();          // pinId -> Pin
const blocks = new Map();        // "blockerUsername:blockedUsername" -> Block
const reports = new Map();       // reportId -> Report

// Счётчик жалоб на pinId -> Set(reporterUsername)
const pinReportCounts = new Map();

/**
 * Округление координат до 3 знаков (~110-150 м).
 */
function roundCoord(value) {
  return Math.round(value * 1000) / 1000;
}

/**
 * Проверка стоп-слов в тексте (case-insensitive).
 */
function containsStopWords(text) {
  const lower = text.toLowerCase();
  for (const word of STOP_WORDS) {
    if (lower.includes(word)) {
      return true;
    }
  }
  return false;
}

/**
 * Получить "сегодня" как строку YYYY-MM-DD (UTC).
 */
function getTodayUTC() {
  const d = new Date();
  return d.getUTCFullYear() +
    "-" + String(d.getUTCMonth() + 1).padStart(2, "0") +
    "-" + String(d.getUTCDate()).padStart(2, "0");
}

/**
 * Создать новую точку (или обновить существующую одного пользователя за сегодня).
 * Возвращает Pin.
 */
export function createOrUpdatePin(username, displayName, lat, lng, statusText) {
  const today = getTodayUTC();
  const roundedLat = roundCoord(lat);
  const roundedLng = roundCoord(lng);
  const trimmedStatus = statusText.trim();

  // Валидация
  if (trimmedStatus.length > MAX_STATUS_LENGTH) {
    throw new Error(`Статус не должен превышать ${MAX_STATUS_LENGTH} символов`);
  }
  if (containsStopWords(trimmedStatus)) {
    throw new Error("Статус содержит недопустимые слова");
  }

  // Ищем существующую активную точку пользователя за сегодня
  for (const pin of pins.values()) {
    if (pin.username === username && pin.createdAt.startsWith(today)) {
      // Обновляем существующую
      pin.lat = roundedLat;
      pin.lng = roundedLng;
      pin.statusText = trimmedStatus;
      pin.displayName = displayName;
      pin.expiresAt = Date.now() + PIN_TTL_MS;
      return { ...pin };
    }
  }

  // Создаём новую
  const pin = {
    id: nextPinId++,
    username,
    displayName,
    lat: roundedLat,
    lng: roundedLng,
    statusText: trimmedStatus,
    expiresAt: Date.now() + PIN_TTL_MS,
    createdAt: new Date().toISOString(),
  };
  pins.set(pin.id, pin);
  return { ...pin };
}

/**
 * Удалить свою активную точку.
 * Возвращает true если удалена, false если не найдена.
 */
export function deleteMyPin(username) {
  const today = getTodayUTC();
  for (const [id, pin] of pins.entries()) {
    if (pin.username === username && pin.createdAt.startsWith(today)) {
      pins.delete(id);
      // Удаляем связанные жалобы
      pinReportCounts.delete(id);
      return true;
    }
  }
  return false;
}

/**
 * Получить список активных точек.
 * Фильтрует: истёкшие TTL, заблокированных текущего пользователя, точки с >= 3 жалобами.
 */
export function getPins(requesterUsername) {
  const now = Date.now();
  const blockedUsers = new Set();

  if (requesterUsername) {
    for (const key of blocks.keys()) {
      const [blocker, blocked] = key.split(":");
      if (blocker === requesterUsername) {
        blockedUsers.add(blocked);
      }
    }
  }

  const result = [];
  for (const pin of pins.values()) {
    // TTL
    if (pin.expiresAt <= now) continue;

    // Заблокированные пользователи
    if (requesterUsername && blockedUsers.has(pin.username)) continue;

    // >= 3 жалоб
    const reporterSet = pinReportCounts.get(pin.id);
    if (reporterSet && reporterSet.size >= REPORT_THRESHOLD) continue;

    result.push({ ...pin });
  }

  return result;
}

/**
 * Заблокировать пользователя.
 */
export function blockUser(blockerUsername, blockedUsername) {
  const key = `${blockerUsername}:${blockedUsername}`;
  blocks.set(key, { blockerUsername, blockedUsername });
}

/**
 * Отправить жалобу на точку/пользователя.
 * Возвращает { reported, totalReports }.
 */
export function reportPin(reporterUsername, targetUsername, pinId, reason) {
  const key = `${pinId}`;
  if (!pinReportCounts.has(key)) {
    pinReportCounts.set(key, new Set());
  }
  const reporterSet = pinReportCounts.get(key);
  reporterSet.add(reporterUsername);

  const report = {
    id: nextReportId++,
    reporterUsername,
    targetUsername,
    pinId,
    reason,
    createdAt: new Date().toISOString(),
  };
  reports.set(report.id, report);

  return {
    reported: true,
    totalReports: reporterSet.size,
  };
}

/**
 * Очистить просроченные точки (TTL).
 */
export function cleanupExpiredPins() {
  const now = Date.now();
  for (const [id, pin] of pins.entries()) {
    if (pin.expiresAt <= now) {
      pins.delete(id);
      pinReportCounts.delete(id);
    }
  }
}

/**
 * Получить все отчёты (для тестов).
 */
export function getAllReports() {
  return Array.from(reports.values());
}

/**
 * Получить счётчики жалоб (для тестов).
 */
export function getPinReportCounts() {
  const result = {};
  for (const [key, set] of pinReportCounts.entries()) {
    result[key] = set.size;
  }
  return result;
}

/**
 * Сброс хранилища (для тестов).
 */
export function resetStore() {
  clearInterval(cleanupInterval);
  pins.clear();
  blocks.clear();
  reports.clear();
  pinReportCounts.clear();
  nextPinId = 1;
  nextReportId = 1;
}

/**
 * Получить Map всех pin'ов (для report-эндпоинта в index.js).
 */
export function getPinsStore() {
  return pins;
}

// Запускаем фоновую очистку каждую минуту
let cleanupInterval = setInterval(cleanupExpiredPins, 60 * 1000);

// Перезапуск интервала (для тестов после resetStore)
export function restartCleanupInterval() {
  cleanupInterval = setInterval(cleanupExpiredPins, 60 * 1000);
}

// Очистка при остановке процесса
if (typeof process !== "undefined" && process.on) {
  process.on("SIGINT", () => {
    clearInterval(cleanupInterval);
    process.exit(0);
  });
  process.on("SIGTERM", () => {
    clearInterval(cleanupInterval);
    process.exit(0);
  });
}
