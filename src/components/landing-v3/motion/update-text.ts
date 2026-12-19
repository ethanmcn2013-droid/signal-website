/** Keep the same text node while counters change so the browser can reuse its layout. */
export function updateText(el: Element, value: string) {
  const node = el.firstChild;
  if (node?.nodeType === Node.TEXT_NODE && !node.nextSibling) {
    if (node.nodeValue !== value) node.nodeValue = value;
  } else if (node || value) {
    el.textContent = value;
  }
}
