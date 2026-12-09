/**
 * components/ShareLinkModal.jsx
 *
 * A public link, shown in the app's own dialog instead of the browser's
 * `alert` / `prompt`. Opened only when copying it to the clipboard failed;
 * when the copy works a toast says so and nothing opens.
 *
 * `note` says what the link shows — two links can look the same and share
 * very different things.
 */

import { Modal, Button } from '@/components/ui';
import { useToast } from '@/hooks/useToast';
import { copyText } from '@/utils/copyText';

export default function ShareLinkModal({ open, onClose, title = 'Public link', note, url }) {
  const { toast } = useToast();

  async function copy() {
    toast(await copyText(url) ? 'Link copied.' : 'Could not copy — select the link and copy it.');
  }

  return (
    <Modal open={open} onClose={onClose} title={title}>
      {note && <p className="text-text-dim text-sm mb-2">{note}</p>}
      <input
        readOnly
        value={url || ''}
        aria-label="Public link"
        onFocus={(e) => e.target.select()}
        className="w-full bg-surface2 border border-border2 text-text px-2 py-1.5 rounded-sm text-[11px] focus:outline-none focus:border-[var(--gold-dim)]"
      />
      <div className="flex justify-end gap-2 mt-4">
        <Button variant="ghost" onClick={onClose}>Close</Button>
        <Button variant="accent" onClick={copy}>Copy link</Button>
      </div>
    </Modal>
  );
}

/**
 * Copy a share link the standard way: a toast when the clipboard takes it,
 * the dialog above (through `openFallback`) when it does not.
 */
export async function copyShareLink(url, note, toast, openFallback) {
  if (await copyText(url)) toast(`Public link copied — ${note}`);
  else openFallback({ url, note });
}
