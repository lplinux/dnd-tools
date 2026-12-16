/**
 * api/labels.js — labels for backlog and session cards. DM-only server-side.
 *
 * A label has a `grp` (a group: one per card) or none (a free tag).
 */

import { client } from './client';

export const labelsApi = {
  list:   (cid)              => client.get(`/campaigns/${cid}/labels`),
  /** `{ group, name }`; no group makes a free tag. 409 if it exists. */
  add:    (cid, data)        => client.post(`/campaigns/${cid}/labels`, data),
  rename: (cid, id, name)    => client.put(`/campaigns/${cid}/labels/${id}`, { name }),
  /** Also takes it off every card. */
  remove: (cid, id)          => client.del(`/campaigns/${cid}/labels/${id}`),
  /** Adds the starter set's missing labels; returns the whole list. */
  starter: (cid)             => client.post(`/campaigns/${cid}/labels/starter`, {}),
  renameGroup: (cid, from, to) => client.patch(`/campaigns/${cid}/labels/group`, { from, to }),
  removeGroup: (cid, name)   => client.del(`/campaigns/${cid}/labels/group?name=${encodeURIComponent(name)}`),
};
