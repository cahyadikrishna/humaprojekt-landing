// Pointing at a project chooses it, as clicking it does.
for (const row of document.querySelectorAll<HTMLElement>('#work li'))
  row.addEventListener('pointerenter', (e) => {
    if (e.pointerType === 'mouse') row.querySelector('input')!.checked = true
  })
