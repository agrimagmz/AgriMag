import { collection, doc, getDocs, runTransaction, serverTimestamp, type Firestore } from 'firebase/firestore';
import { firestore } from './config';

export type LeadSource = 'newsletter' | 'quote';

function requireFirestore(): Firestore {
  if (!firestore) throw new Error('Firebase Firestore não está configurado neste ambiente.');
  return firestore;
}

export function normalizeEmail(value: string) {
  return value.trim().toLowerCase();
}

async function sha256(value: string) {
  const bytes = new TextEncoder().encode(value);
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(digest)).map((byte) => byte.toString(16).padStart(2, '0')).join('');
}

function duplicateError() {
  return new Error('Este email já está registado.');
}

export async function createSubscriber(input: { email: string; language: string; consent: boolean; source?: string }) {
  const db = requireFirestore();
  const email = normalizeEmail(input.email);
  const emailHash = await sha256(email);
  const subscriberRef = doc(db, 'subscribers', emailHash);
  await runTransaction(db, async (transaction) => {
    const existing = await transaction.get(subscriberRef);
    if (existing.exists()) throw duplicateError();
    transaction.set(subscriberRef, {
      email,
      emailHash,
      source: input.source || 'homepage-newsletter',
      language: input.language,
      consent: input.consent,
      status: 'active',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  });
  return { email, emailHash };
}

export async function createQuote(input: { name: string; organization: string; email: string; message: string; service?: string; language: string; consent: boolean }) {
  const db = requireFirestore();
  const email = normalizeEmail(input.email);
  const signature = `${email}|${input.organization.trim().toLowerCase()}|${input.message.trim().toLowerCase()}`;
  const quoteHash = await sha256(signature);
  const quoteRef = doc(db, 'quotes', quoteHash);
  await runTransaction(db, async (transaction) => {
    const existing = await transaction.get(quoteRef);
    if (existing.exists()) throw new Error('Este pedido de cotação já foi recebido.');
    transaction.set(quoteRef, {
      name: input.name.trim(),
      organization: input.organization.trim(),
      email,
      message: input.message.trim(),
      service: input.service || '',
      language: input.language,
      consent: input.consent,
      source: 'homepage-quote',
      status: 'new',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  });
  return { email, quoteHash };
}

export async function recordAnalyticsEvent(input: { eventType: 'page_view' | 'subscription' | 'download' | 'quote'; language: string; metadata?: Record<string, string> }) {
  const db = requireFirestore();
  const eventRef = doc(collection(db, 'analyticsEvents'));
  await runTransaction(db, async (transaction) => {
    transaction.set(eventRef, {
      eventType: input.eventType,
      language: input.language,
      path: window.location.pathname,
      metadata: input.metadata || {},
      createdAt: serverTimestamp(),
    });
  });
}

export type AnalyticsEventRecord = {
  eventType: 'page_view' | 'subscription' | 'download' | 'quote';
  language: string;
  path: string;
  metadata?: Record<string, string>;
  createdAt?: { toDate?: () => Date };
};

export type SubscriberRecord = {
  email: string;
  source: string;
  language: string;
  consent: boolean;
  status: string;
  createdAt?: { toDate?: () => Date };
};

export async function listAnalyticsEvents() {
  const db = requireFirestore();
  const snapshot = await getDocs(collection(db, 'analyticsEvents'));
  return snapshot.docs.map((item) => item.data() as AnalyticsEventRecord);
}

export async function listSubscribers() {
  const db = requireFirestore();
  const snapshot = await getDocs(collection(db, 'subscribers'));
  return snapshot.docs.map((item) => item.data() as SubscriberRecord);
}

export function subscribersToCsv(items: SubscriberRecord[]) {
  const escape = (value: unknown) => `"${String(value ?? '').replaceAll('"', '""')}"`;
  const rows = items.map((item) => [item.email, item.source, item.language, item.consent, item.status, item.createdAt?.toDate?.()?.toISOString() || ''].map(escape).join(','));
  return ['email,source,language,consent,status,createdAt', ...rows].join('\n');
}

export async function sendLatestEditionEmail(email: string, language: string, pdfUrl: string, edition: string) {
  const endpoint = `${(import.meta.env.VITE_R2_API_URL || '').replace(/\/$/, '')}/api/public/send-latest-edition`;
  if (!endpoint.startsWith('https://')) throw new Error('O serviço de email não está configurado.');
  const response = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: normalizeEmail(email), language, pdfUrl, edition }),
  });
  const body = await response.json().catch(() => ({})) as { error?: string };
  if (!response.ok) throw new Error(body.error || 'Não foi possível enviar a edição por email.');
}
