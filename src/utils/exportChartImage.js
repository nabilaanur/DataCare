import { toPng } from 'html-to-image'

export function sanitizeExportFileName(rawTitle, fallback = 'DataCare_Chart') {
  const cleaned = String(rawTitle ?? '')
    .trim()
    .replace(/[^a-zA-Z0-9\s_-]/g, '')
    .replace(/\s+/g, '_')
    .replace(/_+/g, '_')
    .replace(/^_|_$/g, '')

  return cleaned || fallback
}

/**
 * Exports a single chart card DOM node to a crisp 2x transparent PNG,
 * stripping card background/border/shadow/outline and excluding decorative
 * or interactive action elements marked with data-export-ignore.
 */
export async function exportNodeToPng(
  node,
  { fileName, pixelRatio = 2 },
) {
  if (!node) return

  const options = {
    pixelRatio,
    backgroundColor: null,
    cacheBust: true,
    width: Math.ceil(node.offsetWidth) + 16,
    height: Math.ceil(node.offsetHeight) + 16,
    style: {
      background: 'transparent',
      backgroundColor: 'transparent',
      border: 'none',
      borderWidth: '0px',
      borderStyle: 'none',
      borderColor: 'transparent',
      outline: 'none',
      outlineWidth: '0px',
      boxShadow: 'none',
      borderRadius: '0px',
      padding: '28px',
      margin: '0px',
      boxSizing: 'border-box',
      overflow: 'visible',
    },
    filter: (domNode) => {
      if (!(domNode instanceof HTMLElement)) return true
      return !domNode.dataset?.exportIgnore
    },
  }

  node.setAttribute('data-transparent-export', 'true')

  let dataUrl
  try {
    dataUrl = await toPng(node, options)
  } finally {
    node.removeAttribute('data-transparent-export')
  }

  const link = document.createElement('a')
  link.download = fileName.endsWith('.png') ? fileName : `${fileName}.png`
  link.href = dataUrl
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
}
