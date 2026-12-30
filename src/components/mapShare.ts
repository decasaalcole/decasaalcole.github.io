import type { IControl } from 'maplibre-gl';

const SVG = 'http://www.w3.org/2000/svg';
const SHARE_PATH =
  'M18 16.1c-.8 0-1.5.3-2 .8l-7.1-4.2a3.3 3.3 0 0 0 0-1.4l7-4.1a3 3 0 1 0-1-2.2c0 .2 0 .5.1.7L8 9.8a3 3 0 1 0 0 4.4l7.1 4.2c0 .2-.1.4-.1.6a3 3 0 1 0 3-2.9Z';

export type ShareResult = 'copied' | 'failed';

// Phones open their share menu. Elsewhere the link is copied, as few people use that menu there.
// It gives nothing when there is nothing to tell: the menu was used, or closed
export async function shareLink(url: string, title: string): Promise<ShareResult | null> {
  if ('share' in navigator && window.matchMedia('(pointer: coarse)').matches) {
    try {
      await navigator.share({ title, url });
      return null;
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') return null;
    }
  }
  try {
    await navigator.clipboard.writeText(url);
    return 'copied';
  } catch {
    return 'failed';
  }
}

// A button with the look of the ones of MapLibre
export function shareControl(label: string, onClick: () => void): IControl {
  const container = document.createElement('div');
  container.className = 'maplibregl-ctrl maplibregl-ctrl-group';

  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'map-share';
  button.title = label;
  button.setAttribute('aria-label', label);
  button.addEventListener('click', onClick);

  const icon = document.createElementNS(SVG, 'svg');
  icon.setAttribute('viewBox', '0 0 24 24');
  icon.setAttribute('aria-hidden', 'true');
  const path = document.createElementNS(SVG, 'path');
  path.setAttribute('d', SHARE_PATH);
  icon.append(path);

  button.append(icon);
  container.append(button);
  return { onAdd: () => container, onRemove: () => container.remove() };
}
