// A mouse shows the photo while it is over the portrait. Touch and keyboard switch it on and off.
const button = document.querySelector<HTMLButtonElement>('.portrait > button')!
const portrait = button.parentElement!

const show = (real: boolean) => {
  portrait.toggleAttribute('data-real', real)
  button.setAttribute('aria-pressed', String(real))
}

const onMouse = (real: boolean) => (e: PointerEvent) => {
  if (e.pointerType === 'mouse') show(real)
}
button.addEventListener('pointerenter', onMouse(true))
button.addEventListener('pointerleave', onMouse(false))

// Safari on iOS calls every click a mouse click, so the pointer is noted as it goes down.
// A keyboard click has no pointer and a `detail` of 0.
let pressedWith = ''
button.addEventListener('pointerdown', (e) => (pressedWith = e.pointerType))
button.addEventListener('click', (e) => {
  if (e.detail === 0 || pressedWith !== 'mouse') show(!portrait.hasAttribute('data-real'))
})
button.hidden = false
