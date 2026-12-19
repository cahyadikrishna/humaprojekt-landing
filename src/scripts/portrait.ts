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
button.addEventListener('click', (e) => {
  if ((e as PointerEvent).pointerType !== 'mouse') show(!portrait.hasAttribute('data-real'))
})
