/**
 * Конфигурация для загрузки данных из GitHub Raw.
 *
 * ⚠️ ВАЖНО: Замените <USER> и <REPO> на ваши реальные значения.
 *
 * Пример:
 *   GITHUB_RAW_BASE_URL='https://raw.githubusercontent.com/myuser/myrepo/main'
 *
 * Переменная окружения GITHUB_RAW_BASE_URL переопределяет дефолтное значение.
 */

export const GITHUB_RAW_BASE_URL =
	process.env.GITHUB_RAW_BASE_URL ||
	"https://raw.githubusercontent.com/fl2761009/passwordly/main";

/**
 * Полные URL к статическим JSON файлам в tmp/.
 */
export const DATA_URLS = {
	products: `${GITHUB_RAW_BASE_URL}/tmp/products.json`,
	users: `${GITHUB_RAW_BASE_URL}/tmp/users.json`,
};

/**
 * Загрузка данных из GitHub Raw с кэшированием на уровне модуля.
 */
const _cache = new Map();

export async function loadFromGitHubRaw(url, cacheKey = url) {
	// Если уже закэшировано — возвращаем
	if (_cache.has(cacheKey)) {
		return _cache.get(cacheKey);
	}

	const res = await fetch(url);
	if (!res.ok) {
		throw new Error(`Failed to load ${url}: ${res.status} ${res.statusText}`);
	}

	const data = await res.json();
	_cache.set(cacheKey, data);
	return data;
}

/**
 * Сброс кэша (для тестов и отладки).
 */
export function clearDataCache() {
	_cache.clear();
}
