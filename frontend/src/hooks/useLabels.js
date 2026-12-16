/**
 * hooks/useLabels.js — a campaign's card labels, kept fresh.
 *
 * The backlog and the session above it each hold the list; a change made in
 * either (or in the label manager) announces itself and both reload.
 */

import { useCallback, useEffect, useState } from 'react';

import { labelsApi } from '@/api/labels';
import { LABELS_CHANGED, withHues } from '@/data/labels';

export function useLabels(campaignId) {
  const [labels, setLabels] = useState([]);
  const reload = useCallback(async () => {
    if (!campaignId) { setLabels([]); return; }
    try { setLabels(withHues((await labelsApi.list(campaignId)) ?? [])); } catch { /* the cards still work without */ }
  }, [campaignId]);
  useEffect(() => { reload(); }, [reload]);
  useEffect(() => {
    window.addEventListener(LABELS_CHANGED, reload);
    return () => window.removeEventListener(LABELS_CHANGED, reload);
  }, [reload]);
  return { labels, reload };
}
