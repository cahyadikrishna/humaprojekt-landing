// Supported formats, straight from the ported extension lists, with who uses each RAW.
import { JPEG_EXTENSIONS, OTHER_EXTENSIONS, RAW_EXTENSIONS } from './app/matching'

export const RAW_MAKERS: Record<string, string> = {
  '.arw': 'Sony',
  '.cr2': 'Canon',
  '.cr3': 'Canon',
  '.nef': 'Nikon',
  '.nrw': 'Nikon',
  '.dng': 'Adobe, Leica, phones',
  '.orf': 'Olympus / OM System',
  '.pef': 'Pentax',
  '.rw2': 'Panasonic',
  '.raw': 'Generic',
  '.raf': 'Fujifilm',
  '.srw': 'Samsung'
}

export const formatGroups = [
  { title: 'RAW', note: 'Preferred in “RAW only”', exts: RAW_EXTENSIONS.map((e) => ({ ext: e, maker: RAW_MAKERS[e] ?? '' })) },
  { title: 'JPEG', note: 'Preferred in “JPG only”', exts: JPEG_EXTENSIONS.map((e) => ({ ext: e, maker: '' })) },
  { title: 'Other images', note: 'Used when a shot has no RAW or JPG', exts: OTHER_EXTENSIONS.map((e) => ({ ext: e, maker: '' })) }
]
