/**
 * components/ui/ImageDropZone.jsx
 *
 * Wraps an upload control so an image file can also be dragged onto it from the
 * desktop or a file manager. The wrapped Upload button keeps working; this only adds
 * the option. Reacts to file drags alone (`dataTransfer.types` has 'Files'), so
 * in-app drags — Session Prep cards, map pins — pass over it untouched.
 *
 * @param {(file: File) => void} onFile   Called with the first dropped image.
 * @param {(msg: string) => void} [onReject]  Called when the drop held no image.
 * @param {boolean} [disabled]  Ignore drops (e.g. while an upload is running).
 */
import { useEffect, useRef, useState } from 'react';

const hasFiles = (e) => Array.from(e.dataTransfer?.types || []).includes('Files');

export function ImageDropZone({ onFile, onReject, disabled = false, className = '', children }) {
  const [over, setOver] = useState(false);
  // dragenter/dragleave fire for every child crossed; count them so the highlight
  // does not flicker off while the pointer moves over the button inside.
  const depth = useRef(0);

  // A file let go just outside the zone would make the browser open it and leave the
  // app. While a zone is on screen, a stray file drop anywhere else does nothing.
  useEffect(() => {
    const swallow = (e) => { if (hasFiles(e)) e.preventDefault(); };
    window.addEventListener('dragover', swallow);
    window.addEventListener('drop', swallow);
    return () => {
      window.removeEventListener('dragover', swallow);
      window.removeEventListener('drop', swallow);
    };
  }, []);

  const enter = (e) => {
    if (disabled || !hasFiles(e)) return;
    e.preventDefault();
    depth.current += 1;
    setOver(true);
  };
  const leave = (e) => {
    if (disabled || !hasFiles(e)) return;
    depth.current = Math.max(0, depth.current - 1);
    if (depth.current === 0) setOver(false);
  };
  const overHandler = (e) => {
    if (disabled || !hasFiles(e)) return;
    e.preventDefault(); // without this the browser opens the file instead of dropping it
    e.dataTransfer.dropEffect = 'copy';
  };
  const drop = (e) => {
    if (disabled || !hasFiles(e)) return;
    e.preventDefault();
    e.stopPropagation();
    depth.current = 0;
    setOver(false);
    const file = Array.from(e.dataTransfer.files || []).find((f) => f.type.startsWith('image/'));
    if (file) onFile(file);
    else onReject?.('That is not an image — drop a PNG, JPEG, WebP or GIF.');
  };

  return (
    <div
      onDragEnter={enter} onDragLeave={leave} onDragOver={overHandler} onDrop={drop}
      className={`${className} rounded-sm transition-colors ${over ? 'outline outline-2 outline-dashed outline-gold bg-surface3' : ''}`}
      title={disabled ? undefined : 'Drop an image here, or use Upload'}
    >
      {children}
    </div>
  );
}
