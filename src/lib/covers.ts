// Pictures that content entries name by file: everything in src/assets/home/.
import type { ImageMetadata } from 'astro'

const files = import.meta.glob<{ default: ImageMetadata }>('../assets/home/*.webp', { eager: true })

export function getCover(name: string): ImageMetadata {
  const file = files[`../assets/home/${name}`]
  if (!file) throw new Error(`No picture named ${name} in src/assets/home/`)
  return file.default
}
