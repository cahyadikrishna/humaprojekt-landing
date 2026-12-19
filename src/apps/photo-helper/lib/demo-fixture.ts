// A fake memory card for the demos. The page runs the real app logic against it,
// so every number shown on the page is computed, never typed in by hand.

import type { SourceFile } from './app/types'

const pad = (n: number): string => String(n).padStart(5, '0')

// Deterministic, Finder-like sizes: RAW 24–26 MB, JPG 8–10 MB
const rawSize = (n: number): number => 24_000_000 + ((n * 7919) % 2_000_000)
const jpgSize = (n: number): number => 8_000_000 + ((n * 104_729) % 2_000_000)

// Shots the main body saved as RAW only (no JPG twin)
const RAW_ONLY = new Set([3194, 3207])

function mainCamera(): SourceFile[] {
  const files: SourceFile[] = []
  for (let n = 3180; n <= 3220; n++) {
    files.push({ name: `DSC${pad(n)}.ARW`, size: rawSize(n) })
    if (!RAW_ONLY.has(n)) files.push({ name: `DSC${pad(n)}.JPG`, size: jpgSize(n) })
  }
  return files
}

export const SOURCE_FILES: SourceFile[] = [
  ...mainCamera(),
  // A second shooter's body that names files DSC_nnnn: 3202 now matches two shots
  { name: 'DSC_3202.ARW', size: rawSize(13_202) },
  { name: 'DSC_3202.JPG', size: jpgSize(13_202) },
  { name: 'DSC_3210.ARW', size: rawSize(13_210) },
  { name: 'IMG_1234.HEIC', size: 2_400_000 },
  // Never matched: AppleDouble companion and Finder metadata
  { name: '._DSC03185.ARW', size: 4096 },
  { name: '.DS_Store', size: 6148 }
]

export const SOURCE_PATH = '/Volumes/EOS_DIGITAL/DCIM/100CANON'

// Folders that already exist in ~/Downloads, with their contents
export const DOWNLOADS: Record<string, string[]> = {
  'Wedding-Rina': ['DSC03185.ARW', 'DSC03185.JPG', 'DSC03190.ARW']
}

// What the client sent, exactly as pasted (bullets, numbering, a duplicate, a typo)
export const CLIENT_LIST = '3185\n• 3190\n1. 3194\n3201, 3202\nDSC_3210\n3185\n9999'

export const HERO_FOLDER = 'Wedding-Rina-Selects'
export const STEPS_FOLDER = 'Wedding-Rina'
