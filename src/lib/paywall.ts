/**
 * Временный флаг пейволла.
 * Пока оплаты нет, по умолчанию выключен — /tamagotchi открыт для всех.
 * Чтобы включить обратно, задайте PAYWALL_ENABLED=true в окружении.
 */
export const PAYWALL_ENABLED = process.env.PAYWALL_ENABLED === 'true';
