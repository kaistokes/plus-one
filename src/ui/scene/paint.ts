import ridges from './ridges.json';

export type Light = 'Dawn' | 'Day' | 'Dusk';
/** A mountain is violet ice until its sets are logged, then green. */
export type Tone = 'Ice' | 'Green';

export const LIGHTS: readonly Light[] = ['Dawn', 'Day', 'Dusk'];

type Picture = HTMLImageElement | HTMLCanvasElement;

const urls = import.meta.glob<string>('./art/*.webp', { eager: true, query: '?url', import: 'default' });

/** Near-white paint that takes the colour of the hour. */
const TINTS: Record<'cloud' | 'sun', Record<Light, string>> = {
  cloud: { Dawn: '#ffd6c4', Day: '#ffffff', Dusk: '#f2b49c' },
  sun: { Dawn: '#ffb98a', Day: '#fff0c4', Dusk: '#ff9c5c' },
};
const TINTED: Record<string, keyof typeof TINTS> = { Cloud1: 'cloud', Cloud2: 'cloud', Cloud3: 'cloud', Halo: 'sun', Disc: 'sun' };

const pictures = new Map<string, Picture>();

export const picture = (name: string) => pictures.get(name);

export function canvas(width: number, height: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = width;
  c.height = height;
  return [c, c.getContext('2d')!];
}

function tint(image: HTMLImageElement, color: string): HTMLCanvasElement {
  const [c, g] = canvas(image.width, image.height);
  g.drawImage(image, 0, 0);
  g.globalCompositeOperation = 'multiply';
  g.fillStyle = color;
  g.fillRect(0, 0, c.width, c.height);
  g.globalCompositeOperation = 'destination-in';
  g.drawImage(image, 0, 0);
  return c;
}

function load(name: string, url: string): Promise<void> {
  return new Promise((resolve) => {
    const image = new Image();
    image.onload = () => {
      const role = TINTED[name];
      if (role) for (const light of LIGHTS) pictures.set(name + light, tint(image, TINTS[role][light]));
      else pictures.set(name, image);
      resolve();
    };
    // The screens work without the scenery, so a picture that fails to load is left out.
    image.onerror = () => resolve();
    image.src = url;
  });
}

const named = Object.entries(urls).map(([path, url]) => [path.slice(path.lastIndexOf('/') + 1, -'.webp'.length), url] as const);

/** Loads the wide view first and the big mountains after it. `onReady` runs once for each. */
export async function loadPaint(onReady: () => void) {
  const big = named.filter(([name]) => name.startsWith('Peak'));
  const rest = named.filter(([name]) => !name.startsWith('Peak'));
  for (const group of [rest, big]) {
    await Promise.all(group.map(([name, url]) => load(name, url)));
    onReady();
  }
}

/** Height of each big mountain's skyline above its foot, left to right, in screen widths. */
export const skylines: readonly (readonly number[])[] = ridges;

/** One column of the ice-to-green blend: clear at the top, solid at the foot, easing at both ends. */
export function blendColumn(): HTMLCanvasElement {
  const [c, g] = canvas(1, 256);
  const pixels = g.createImageData(1, 256);
  for (let i = 0; i < 256; i++) {
    const f = i / 255;
    pixels.data[i * 4 + 3] = 255 * f * f * f * (f * (f * 6 - 15) + 10);
  }
  g.putImageData(pixels, 0, 0);
  return c;
}
