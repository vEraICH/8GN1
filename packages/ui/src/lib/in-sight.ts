/** Whether a person sees it, in each box around it that has more in it than it shows: at least half of the control, or
 *  of the box when the control is the larger. */
export function inSight(control: HTMLElement, win: HTMLElement) {
  const it = control.getBoundingClientRect();
  for (let box = control.parentElement; box; box = box === win ? null : box.parentElement) {
    const tall = box.scrollHeight > box.clientHeight + 1;
    const wide = box.scrollWidth > box.clientWidth + 1;
    if ((!tall && !wide) || getComputedStyle(box).overflow === "visible") continue;
    const around = box.getBoundingClientRect();
    if (tall && Math.min(it.bottom, around.bottom) - Math.max(it.top, around.top) < Math.min(it.height, around.height) / 2) return false;
    if (wide && Math.min(it.right, around.right) - Math.max(it.left, around.left) < Math.min(it.width, around.width) / 2) return false;
  }
  return true;
}
