import { randomUUID } from 'node:crypto';

const API_BASE = 'https://api.yookassa.ru/v3';
const REQUEST_TIMEOUT_MS = 10_000;

export type YooKassaPaymentStatus =
  | 'pending'
  | 'waiting_for_capture'
  | 'succeeded'
  | 'canceled';

export interface YooKassaAmount {
  value: string;
  currency: string;
}

export interface YooKassaPayment {
  id: string;
  status: YooKassaPaymentStatus | string;
  paid: boolean;
  amount: YooKassaAmount;
  description?: string;
  metadata?: Record<string, string>;
  confirmation?: {
    type?: string;
    confirmation_url?: string;
  };
  created_at?: string;
  captured_at?: string;
}

export interface CreateYooKassaPaymentInput {
  amountKopecks: number;
  currency: string;
  description: string;
  returnUrl: string;
  metadata: Record<string, string>;
  idempotenceKey?: string;
}

/** Ключи ЮKassa не заданы — роут отвечает 503, сборка при этом не падает. */
export class YooKassaConfigError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'YooKassaConfigError';
  }
}

/** Ошибка HTTP-запроса к API ЮKassa. */
export class YooKassaApiError extends Error {
  readonly status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = 'YooKassaApiError';
    this.status = status;
  }
}

function getCredentials(): { shopId: string; secretKey: string } {
  const shopId = process.env.YOOKASSA_SHOP_ID?.trim();
  const secretKey = process.env.YOOKASSA_SECRET_KEY?.trim();

  if (!shopId || !secretKey) {
    throw new YooKassaConfigError(
      'ЮKassa: задайте YOOKASSA_SHOP_ID и YOOKASSA_SECRET_KEY в .env.local'
    );
  }

  return { shopId, secretKey };
}

function authHeader(shopId: string, secretKey: string): string {
  return `Basic ${Buffer.from(`${shopId}:${secretKey}`).toString('base64')}`;
}

/** Копейки → значение amount.value для API ЮKassa: 50000 → "500.00". */
export function kopecksToAmountValue(kopecks: number): string {
  if (!Number.isInteger(kopecks) || kopecks <= 0) {
    throw new Error('ЮKassa: сумма должна быть положительным целым числом копеек');
  }
  return (kopecks / 100).toFixed(2);
}

/** Значение amount.value из ответа ЮKassa → копейки; null при некорректном формате. */
export function amountValueToKopecks(value: unknown): number | null {
  if (typeof value !== 'string') {
    return null;
  }
  const match = /^(\d+)(?:\.(\d{1,2}))?$/.exec(value.trim());
  if (!match) {
    return null;
  }
  const rubles = Number(match[1]);
  const fraction = (match[2] ?? '').padEnd(2, '0');
  const kopecks = rubles * 100 + Number(fraction || '0');
  return Number.isSafeInteger(kopecks) ? kopecks : null;
}

async function readError(response: Response): Promise<string> {
  try {
    const data = (await response.json()) as { description?: unknown; code?: unknown };
    if (typeof data.description === 'string' && data.description) {
      return data.description;
    }
    if (typeof data.code === 'string' && data.code) {
      return data.code;
    }
  } catch {
    // Тело не JSON — вернём хотя бы HTTP-статус.
  }
  return `HTTP ${response.status}`;
}

async function request(path: string, init: RequestInit): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  try {
    return await fetch(`${API_BASE}${path}`, {
      ...init,
      cache: 'no-store',
      signal: controller.signal,
    });
  } finally {
    clearTimeout(timer);
  }
}

/** Создаёт платёж с подтверждением через redirect и возвращает ответ ЮKassa. */
export async function createYooKassaPayment(
  input: CreateYooKassaPaymentInput
): Promise<YooKassaPayment> {
  const { shopId, secretKey } = getCredentials();

  const response = await request('/payments', {
    method: 'POST',
    headers: {
      Authorization: authHeader(shopId, secretKey),
      'Content-Type': 'application/json',
      'Idempotence-Key': input.idempotenceKey ?? randomUUID(),
    },
    body: JSON.stringify({
      amount: {
        value: kopecksToAmountValue(input.amountKopecks),
        currency: input.currency.toUpperCase(),
      },
      capture: true,
      confirmation: {
        type: 'redirect',
        return_url: input.returnUrl,
      },
      description: input.description,
      metadata: input.metadata,
    }),
  });

  if (!response.ok) {
    throw new YooKassaApiError(await readError(response), response.status);
  }

  const payment = (await response.json()) as YooKassaPayment;
  if (!payment || typeof payment.id !== 'string') {
    throw new YooKassaApiError('ЮKassa не вернула id платежа', 502);
  }
  return payment;
}

/** Получает платёж по id — используется вебхуком и страницей /success. */
export async function fetchYooKassaPayment(paymentId: string): Promise<YooKassaPayment> {
  if (!paymentId || typeof paymentId !== 'string') {
    throw new YooKassaApiError('Некорректный id платежа', 400);
  }

  const { shopId, secretKey } = getCredentials();
  const response = await request(`/payments/${encodeURIComponent(paymentId)}`, {
    method: 'GET',
    headers: {
      Authorization: authHeader(shopId, secretKey),
    },
  });

  if (!response.ok) {
    throw new YooKassaApiError(await readError(response), response.status);
  }

  const payment = (await response.json()) as YooKassaPayment;
  if (!payment || typeof payment.id !== 'string') {
    throw new YooKassaApiError('ЮKassa вернула некорректный ответ', 502);
  }
  return payment;
}
