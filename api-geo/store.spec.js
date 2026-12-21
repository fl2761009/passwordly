import { describe, it, expect, beforeEach, vi, afterAll } from "vitest";
import {
  createOrUpdatePin,
  deleteMyPin,
  getPins,
  blockUser,
  reportPin,
  resetStore,
  cleanupExpiredPins,
  getPinReportCounts,
  restartCleanupInterval,
} from "./store.js";

describe("api-geo store", () => {
  beforeEach(() => {
    resetStore();
    vi.useFakeTimers();
    // Перезапускаем интервал, чтобы он управлялся fake timers
    restartCleanupInterval();
  });

  afterAll(() => {
    vi.useRealTimers();
  });

  // ---- Создание и обновление точки ----

  it("создаёт новую точку", () => {
    const pin = createOrUpdatePin("alice", "Alice", 55.755, 37.617, "Привет, мир!");
    expect(pin.id).toBe(1);
    expect(pin.username).toBe("alice");
    expect(pin.displayName).toBe("Alice");
    expect(pin.lat).toBe(55.755);
    expect(pin.lng).toBe(37.617);
    expect(pin.statusText).toBe("Привет, мир!");
    expect(pin.expiresAt).toBeGreaterThan(Date.now());
  });

  it("округляет координаты до 3 знаков", () => {
    const pin = createOrUpdatePin("bob", "Bob", 55.755123456, 37.617999999, "Тест");
    expect(pin.lat).toBe(55.755);
    expect(pin.lng).toBe(37.618);
  });

  it("обновляет существующую точку пользователя за сегодня", () => {
    createOrUpdatePin("alice", "Alice", 55.755, 37.617, "Первый статус");
    const updated = createOrUpdatePin("alice", "Alice", 55.756, 37.618, "Второй статус");
    expect(updated.id).toBe(1); // тот же id
    expect(updated.statusText).toBe("Второй статус");
    expect(updated.lat).toBe(55.756);
    // Количество точек не должно увеличиться
    expect(getPins()).toHaveLength(1);
  });

  // ---- Удаление точки ----

  it("удаляет свою активную точку", () => {
    createOrUpdatePin("alice", "Alice", 55.755, 37.617, "Статус");
    const deleted = deleteMyPin("alice");
    expect(deleted).toBe(true);
    expect(getPins()).toHaveLength(0);
  });

  it("возвращает false если точка не найдена", () => {
    const deleted = deleteMyPin("nobody");
    expect(deleted).toBe(false);
  });

  // ---- Валидация статуса ----

  it("отклоняет статус длиннее 140 символов", () => {
    const longText = "a".repeat(141);
    expect(() => createOrUpdatePin("alice", "Alice", 55.755, 37.617, longText)).toThrow(
      "Статус не должен превышать 140 символов",
    );
  });

  it("отклоняет статус со стоп-словами", () => {
    expect(() => createOrUpdatePin("alice", "Alice", 55.755, 37.617, "Это спам!")).toThrow(
      "Статус содержит недопустимые слова",
    );
    expect(() => createOrUpdatePin("alice", "Alice", 55.755, 37.617, "trash here")).toThrow(
      "Статус содержит недопустимые слова",
    );
  });

  it("принимает чистый статус", () => {
    const pin = createOrUpdatePin("alice", "Alice", 55.755, 37.617, "Хороший день!");
    expect(pin.statusText).toBe("Хороший день!");
  });

  // ---- TTL ----

  it("автоматически истёкшие точки не возвращаются в getPins", () => {
    createOrUpdatePin("alice", "Alice", 55.755, 37.617, "Статус");
    expect(getPins()).toHaveLength(1);

    // Проматываем время на 25 часов
    vi.advanceTimersByTime(25 * 60 * 60 * 1000);
    expect(getPins()).toHaveLength(0);
  });

  it("cleanupExpiredPins удаляет просроченные точки", () => {
    createOrUpdatePin("alice", "Alice", 55.755, 37.617, "Статус");
    cleanupExpiredPins();
    expect(getPins()).toHaveLength(1);

    vi.advanceTimersByTime(25 * 60 * 60 * 1000);
    cleanupExpiredPins();
    expect(getPins()).toHaveLength(0);
  });

  // ---- Блокировка ----

  it("блокирует пользователя: точки скрыты для инициатора", () => {
    createOrUpdatePin("alice", "Alice", 55.755, 37.617, "Статус");
    createOrUpdatePin("bob", "Bob", 55.756, 37.618, "Статус боба");
    blockUser("alice", "bob");

    // alice не видит точки bob
    const alicePins = getPins("alice");
    expect(alicePins).toHaveLength(1);
    expect(alicePins[0].username).toBe("alice");

    // bob видит все точки
    const bobPins = getPins("bob");
    expect(bobPins).toHaveLength(2);
  });

  it("неблокированный пользователь видит все точки", () => {
    createOrUpdatePin("alice", "Alice", 55.755, 37.617, "Статус");
    createOrUpdatePin("bob", "Bob", 55.756, 37.618, "Статус боба");

    const allPins = getPins(null);
    expect(allPins).toHaveLength(2);
  });

  // ---- Жалобы ----

  it("скрывает точку после 3 уникальных жалоб", () => {
    const pin = createOrUpdatePin("alice", "Alice", 55.755, 37.617, "Статус");

    reportPin("bob", "alice", pin.id, "Спам");
    expect(getPins()).toHaveLength(1);

    reportPin("charlie", "alice", pin.id, "Мусор");
    expect(getPins()).toHaveLength(1);

    reportPin("dave", "alice", pin.id, "Оффтоп");
    expect(getPins()).toHaveLength(0);
  });

  it("дублирующая жалоба от того же пользователя не считается", () => {
    const pin = createOrUpdatePin("alice", "Alice", 55.755, 37.617, "Статус");

    reportPin("bob", "alice", pin.id, "Спам");
    reportPin("bob", "alice", pin.id, "Спам повторно"); // дубль

    expect(getPinReportCounts()).toEqual({ "1": 1 });
    expect(getPins()).toHaveLength(1);
  });

  it("точка не скрывается при < 3 жалобах", () => {
    const pin = createOrUpdatePin("alice", "Alice", 55.755, 37.617, "Статус");

    reportPin("bob", "alice", pin.id, "Спам");
    reportPin("charlie", "alice", pin.id, "Мусор");

    expect(getPinReportCounts()).toEqual({ "1": 2 });
    expect(getPins()).toHaveLength(1);
  });
});
