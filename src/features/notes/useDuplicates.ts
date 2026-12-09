import { useEffect, useState } from 'react';
import type { Id, Note } from '@/domain/types';
import { findDuplicates } from '@/data/repositories/notes';

/** Sucht (verzögert) nach gleichen Begriffen in allen Decks. */
export function useDuplicates(term: string, excludeId: Id = ''): Note[] {
  const [duplicates, setDuplicates] = useState<Note[]>([]);
  useEffect(() => {
    let cancelled = false;
    const timer = window.setTimeout(() => {
      void findDuplicates(term, excludeId).then((found) => {
        if (!cancelled) setDuplicates(found);
      });
    }, 250);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [term, excludeId]);
  return term.trim() ? duplicates : [];
}
