import { addDoc, collection, deleteDoc, doc, getDocs, query, serverTimestamp, updateDoc, where } from 'firebase/firestore';
import { firestore } from './config';
import { deleteR2Asset, uploadR2Asset } from '../r2/client';
import { isR2Configured } from '../r2/config';

export type PublicationCategory = 'regular' | 'brochure' | 'ministerial' | 'guide';
export type PublicationStatus = 'draft' | 'published' | 'archived';

export type PublicationRecord = {
  id: string;
  title: string;
  editionNumber: string;
  category: PublicationCategory;
  description: string;
  publicationDate: string;
  pages: number;
  isFree: true;
  status: PublicationStatus;
  pdfUrl: string;
  thumbnailUrl: string;
  pdfStoragePath: string;
  thumbnailStoragePath: string;
};

function requireFirebase() {
  if (!firestore) throw new Error('Firebase Firestore não está configurado neste ambiente.');
  return { firestore };
}

export async function listPublishedPublications(): Promise<PublicationRecord[]> {
  const { firestore: db } = requireFirebase();
  const snapshot = await getDocs(query(collection(db, 'publications'), where('status', '==', 'published')));
  const items = snapshot.docs.map((item) => ({ id: item.id, ...item.data() } as PublicationRecord));
  return items;
}

export async function listPublications(): Promise<PublicationRecord[]> {
  const { firestore: db } = requireFirebase();
  const snapshot = await getDocs(collection(db, 'publications'));
  const items = snapshot.docs
    .map((item) => ({ id: item.id, ...item.data() } as PublicationRecord))
    .filter((item) => item.status !== 'archived');
  return items;
}

export async function uploadPublicationAsset(file: File, publicationId: string, kind: 'pdf' | 'thumbnail') {
  if (!isR2Configured) throw new Error('Configure VITE_R2_API_URL para carregar ficheiros no Cloudflare R2.');
  const safeName = file.name.toLowerCase().replace(/[^a-z0-9.\-_]+/g, '-');
  const path = `publications/${publicationId}/${kind}/${Date.now()}-${safeName}`;
  const uploaded = await uploadR2Asset(file, path);
  return { path: uploaded.key, url: uploaded.url };
}

export async function createPublication(input: Omit<PublicationRecord, 'id' | 'pdfUrl' | 'thumbnailUrl' | 'pdfStoragePath' | 'thumbnailStoragePath'>, pdf: File, thumbnail?: File) {
  const { firestore: db } = requireFirebase();
  let publication;
  try {
    publication = await addDoc(collection(db, 'publications'), { ...input, isFree: true, createdAt: serverTimestamp(), updatedAt: serverTimestamp() });
  } catch (error) {
    throw error;
  }
  const publicationRef = doc(db, 'publications', publication.id);
  const pdfAsset = await uploadPublicationAsset(pdf, publication.id, 'pdf');
  await updateDoc(publicationRef, { pdfUrl: pdfAsset.url, pdfStoragePath: pdfAsset.path, updatedAt: serverTimestamp() });
  if (thumbnail) {
    const thumbnailAsset = await uploadPublicationAsset(thumbnail, publication.id, 'thumbnail');
    await updateDoc(publicationRef, { thumbnailUrl: thumbnailAsset.url, thumbnailStoragePath: thumbnailAsset.path, updatedAt: serverTimestamp() });
  } else {
    await updateDoc(publicationRef, { thumbnailUrl: '', thumbnailStoragePath: '', updatedAt: serverTimestamp() });
  }
  return publication.id;
}

export async function updatePublication(id: string, changes: Partial<PublicationRecord>) {
  const { firestore: db } = requireFirebase();
  await updateDoc(doc(db, 'publications', id), { ...changes, isFree: true, updatedAt: serverTimestamp() });
}

export async function deletePublication(id: string) {
  const { firestore: db } = requireFirebase();
  const existing = (await getDocs(collection(db, 'publications'))).docs.find((item) => item.id === id)?.data() as Partial<PublicationRecord> | undefined;
  for (const path of [existing?.pdfStoragePath, existing?.thumbnailStoragePath]) {
    if (!path) continue;
    if (!isR2Configured) throw new Error('Configure VITE_R2_API_URL para eliminar ficheiros do Cloudflare R2.');
    await deleteR2Asset(path).catch(() => undefined);
  }
  await deleteDoc(doc(db, 'publications', id));
}
