// Pictures that content entries name by file: covers in src/assets/home/, icons in src/assets/icons/.
import type { ImageMetadata } from 'astro'

const files = import.meta.glob<{ default: ImageMetadata }>('../assets/home/*.webp', { eager: true })
const icons = import.meta.glob<{ default: ImageMetadata }>('../assets/icons/*.svg', { eager: true })

export function getIcon(name: string): ImageMetadata {
  const file = icons[`../assets/icons/${name}`]
  if (!file) throw new Error(`No icon named ${name} in src/assets/icons/`)
  return file.default
}

export function getCover(name: string): ImageMetadata {
  const file = files[`../assets/home/${name}`]
  if (!file) throw new Error(`No picture named ${name} in src/assets/home/`)
  return file.default
}
