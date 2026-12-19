import { useEffect, useState } from 'react';
import type { Magazine } from '../types';
import { isFirebaseConfigured } from './config';
import { listPublishedPublications } from './publications';

function toMagazine(id: number, item: Awaited<ReturnType<typeof listPublishedPublications>>[number]): Magazine {
  return {
    id,
    edition: item.editionNumber,
    date: item.publicationDate,
    title: item.title,
    excerpt: item.description,
    price: '150,00 MT',
    coverImage: item.thumbnailUrl,
    pdfUrl: item.pdfUrl,
    accent: '#CFEEDC',
    pages: item.pages,
  };
}

function editionNumber(edition: string) {
  return Number(edition.match(/\d+/)?.[0] || 0);
}

function sortByNewestEdition(items: Magazine[]) {
  return [...items].sort((left, right) => editionNumber(right.edition) - editionNumber(left.edition));
}

export function usePublishedMagazines(fallback: Magazine[]) {
  const [items, setItems] = useState<Magazine[]>(isFirebaseConfigured ? [] : sortByNewestEdition(fallback));
  const [loading, setLoading] = useState(isFirebaseConfigured);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isFirebaseConfigured) return;
    let active = true;
    setLoading(true);
    listPublishedPublications()
      .then((records) => { if (active) setItems(sortByNewestEdition(records.map((record, index) => toMagazine(Number(record.editionNumber.match(/\d+/)?.[0]) || index + 1, record)))); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [fallback]);

  return { items, loading, error };
}
