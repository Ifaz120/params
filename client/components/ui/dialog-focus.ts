// Use as `onOpenAutoFocus` on DialogContent. On phones, focusing the first
// input would open the keyboard over the form, so focus the dialog itself;
// on desktop keep the default (first field focused).
export function skipKeyboardFocusOnTouch(event: Event) {
  if (window.matchMedia("(pointer: coarse)").matches) {
    event.preventDefault();
    (event.currentTarget as HTMLElement).focus();
  }
}
