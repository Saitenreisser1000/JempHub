// HTML aus dem CMS säubern: kleine Erlaubnisliste, keine Skripte, Rahmen, Formulare oder Stile.
import DOMPurify from '../lib/purify.js'

export function sauber(html) {
  const teil = DOMPurify.sanitize(html, {
    ALLOWED_TAGS: ['p', 'br', 'h2', 'h3', 'h4', 'ul', 'ol', 'li', 'strong', 'b', 'em', 'i', 'blockquote', 'cite', 'code', 'pre', 'hr', 'a', 'figure', 'figcaption', 'img', 'table', 'thead', 'tbody', 'tr', 'th', 'td', 'sup', 'sub'],
    ALLOWED_ATTR: ['href', 'src', 'alt', 'width', 'height', 'title', 'scope', 'colspan', 'rowspan'],
    ALLOW_DATA_ATTR: false, ALLOW_ARIA_ATTR: false, ALLOWED_URI_REGEXP: /^(?:https:|mailto:|\/(?!\/)|#)/i, RETURN_DOM_FRAGMENT: true,
  })
  for (const a of teil.querySelectorAll('a')) a.rel = 'noopener noreferrer'
  for (const i of teil.querySelectorAll('img')) { if (!i.hasAttribute('src')) i.remove(); else { i.loading = 'lazy'; i.alt ||= '' } }
  for (const t of teil.querySelectorAll('table')) { const d = document.createElement('div'); d.className = 'breit-rollen'; d.tabIndex = 0; t.replaceWith(d); d.append(t) }
  return teil
}
