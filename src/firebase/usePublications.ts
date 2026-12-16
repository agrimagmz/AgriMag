import { useEffect, useState } from 'react';
import type { Magazine } from '../types';
import { isFirebaseConfigured } from './config';
import { listPublishedPublications } from './publications';

const staticMagazineAssets: Record<string, { pdfUrl: string; thumbnailUrl: string }> = {
  '11': {
    pdfUrl: '/magazines/edicao-11-2019.pdf',
    thumbnailUrl: '/covers/edicao-11-2019.jpg',
  },
};

function toMagazine(id: number, item: Awaited<ReturnType<typeof listPublishedPublications>>[number]): Magazine {
  const editionNumber = item.editionNumber.match(/\d+/)?.[0] || String(id);
  const staticAssets = staticMagazineAssets[editionNumber];
  return {
    id,
    edition: item.editionNumber,
    date: item.publicationDate,
    title: item.title,
    excerpt: item.description,
    price: '150,00 MT',
    coverImage: item.thumbnailUrl || staticAssets?.thumbnailUrl || '',
    pdfUrl: item.pdfUrl || staticAssets?.pdfUrl,
    accent: '#CFEEDC',
    pages: item.pages,
  };
}

export function usePublishedMagazines(fallback: Magazine[]) {
  const [items, setItems] = useState<Magazine[]>(isFirebaseConfigured ? [] : fallback);
  const [loading, setLoading] = useState(isFirebaseConfigured);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isFirebaseConfigured) return;
    let active = true;
    setLoading(true);
    listPublishedPublications()
      .then((records) => { if (active) setItems(records.map((record, index) => toMagazine(Number(record.editionNumber.match(/\d+/)?.[0]) || index + 1, record))); })
      .catch((reason: unknown) => { console.error('[AgriMag][Firestore][public:list:error]', reason); if (active) setError(reason instanceof Error ? reason.message : 'Não foi possível carregar as revistas.'); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [fallback]);

  return { items, loading, error };
}
