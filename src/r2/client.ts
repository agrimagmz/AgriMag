import { firebaseAuth } from '../firebase/config';
import { isR2Configured, r2ApiUrl } from './config';

function requireR2() {
  if (!isR2Configured) throw new Error('Cloudflare R2 ainda não está configurado neste ambiente.');
  if (!firebaseAuth?.currentUser) throw new Error('É necessário iniciar sessão como administrador.');
  return firebaseAuth.currentUser;
}

function encodeKey(key: string) {
  return key.split('/').map(encodeURIComponent).join('/');
}

export async function checkR2Health() {
  if (!isR2Configured) return { ok: false, message: 'VITE_R2_API_URL não está configurado.' };
  try {
    const response = await fetch(`${r2ApiUrl}/health`, { headers: { Accept: 'application/json' } });
    const body = await response.json().catch(() => null) as { service?: string; ok?: boolean } | null;
    const result = { ok: response.ok && body?.ok === true, status: response.status, service: body?.service || 'unknown', url: r2ApiUrl };
    return result;
  } catch (error) {
    return { ok: false, message: error instanceof Error ? error.message : 'Falha de rede ao contactar o Worker R2.', url: r2ApiUrl };
  }
}

export async function uploadR2Asset(file: File, key: string) {
  const user = requireR2();
  const token = await user.getIdToken(true);
  const encodedKey = encodeKey(key);
  const url = `${r2ApiUrl}/api/admin/assets/${encodedKey}`;
  const response = await fetch(url, {
    method: 'PUT',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': file.type, 'X-File-Size': String(file.size) },
    body: file,
  });
  const body = await response.json().catch(() => null) as { error?: string; url?: string } | null;
  if (!response.ok) {
    throw new Error(body?.error || `R2 respondeu com HTTP ${response.status}.`);
  }
  const result = { key, url: body?.url || `${r2ApiUrl}/assets/${encodedKey}`, status: response.status };
  return result;
}

export async function deleteR2Asset(key: string) {
  const user = requireR2();
  const token = await user.getIdToken(true);
  const url = `${r2ApiUrl}/api/admin/assets/${encodeKey(key)}`;
  const response = await fetch(url, { method: 'DELETE', headers: { Authorization: `Bearer ${token}` } });
  if (!response.ok && response.status !== 404) {
    const body = await response.json().catch(() => null) as { error?: string } | null;
    throw new Error(body?.error || `R2 respondeu com HTTP ${response.status}.`);
  }
}
