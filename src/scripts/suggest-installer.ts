// Marks the installer for the visitor's system. It never hides the others, because the
// guess can be wrong. Used by every download page.
import { detectPlatform } from './detect-platform'

const platform = detectPlatform(navigator.userAgent, navigator.maxTouchPoints)
document.querySelector(`[data-installer="${platform}"]`)?.setAttribute('data-suggested', '')
