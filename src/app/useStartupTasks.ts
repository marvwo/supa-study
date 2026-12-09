import { useEffect } from 'react';
import { purgeExpiredTrash } from '@/data/repositories/trash';
import { purgeOrphanMedia } from '@/data/repositories/media';

/** Hausputz beim Start: abgelaufener Papierkorb, verwaiste Medien. */
export function useStartupTasks() {
  useEffect(() => {
    void purgeExpiredTrash().catch(console.error);
    void purgeOrphanMedia().catch(console.error);
  }, []);
}
