const ALLOWED_TAGS = new Set([
  'B', 'STRONG', 'I', 'EM', 'U', 'S', 'P', 'BR', 'UL', 'OL', 'LI', 'A', 'DIV', 'SPAN', 'H3', 'BLOCKQUOTE',
  'TABLE', 'THEAD', 'TBODY', 'TFOOT', 'TR', 'TH', 'TD',
]);

// Removed together with their content: unwrapping these would print their source as text
// (Word's clipboard carries a whole stylesheet).
const DROPPED_ELEMENTS = 'head, style, script, title, meta, link, xml, template, noscript';

const removeHidden = (doc: Document) => {
  doc.body.querySelectorAll(DROPPED_ELEMENTS).forEach(el => el.remove());
  const comments = doc.createTreeWalker(doc.body, NodeFilter.SHOW_COMMENT);
  const found: Node[] = [];
  while (comments.nextNode()) found.push(comments.currentNode);
  found.forEach(node => node.parentNode?.removeChild(node));
};

/** Strip everything except a small allowlist of formatting tags/attributes. */
export const sanitizeHtml = (html: string): string => {
  if (!html) return '';
  const doc = new DOMParser().parseFromString(`<body>${html}</body>`, 'text/html');
  removeHidden(doc);
  const walk = (node: Element) => {
    // Re-scan after unwrapping so promoted children are checked too.
    let child = node.firstElementChild;
    while (child) {
      if (!ALLOWED_TAGS.has(child.tagName)) {
        child.replaceWith(...Array.from(child.childNodes));
        // Restart from the first child so every promoted node is validated.
        child = node.firstElementChild;
        continue;
      }
      Array.from(child.attributes).forEach(attr => {
        if (child!.tagName === 'A' && attr.name === 'href' && /^https?:\/\//i.test(attr.value)) return;
        // Merged table cells.
        if (/^T[DH]$/.test(child!.tagName) && /^(col|row)span$/.test(attr.name) && /^\d+$/.test(attr.value))
          return;
        child!.removeAttribute(attr.name);
      });
      if (child.tagName === 'A') {
        child.setAttribute('target', '_blank');
        child.setAttribute('rel', 'noopener noreferrer');
      }
      walk(child);
      child = child.nextElementSibling;
    }
  };
  walk(doc.body);
  return doc.body.innerHTML;
};

// Word writes list items as ordinary paragraphs: the list level is in the style and the
// bullet or number is literal text. Turn consecutive ones back into real (nested) lists.
const convertWordLists = (doc: Document) => {
  const isItem = (el: Element | null): el is Element =>
    !!el && /mso-list:\s*l\d+/i.test(el.getAttribute('style') ?? '');
  Array.from(doc.body.querySelectorAll('p, h1, h2, h3, h4, h5, h6'))
    .filter(isItem)
    .forEach(first => {
      if (!first.parentNode) return; // already moved into an earlier list
      const items: Element[] = [];
      for (let el: Element | null = first; isItem(el); el = el.nextElementSibling) items.push(el);
      const open: HTMLElement[] = []; // one list per nesting level
      items.forEach(item => {
        const level = Number(/level(\d+)/i.exec(item.getAttribute('style') ?? '')?.[1] ?? 1);
        const marker = Array.from(item.querySelectorAll('span')).find(span =>
          /mso-list:\s*ignore/i.test(span.getAttribute('style') ?? '')
        );
        const tag = /^\s*(\d+|[a-z]|[ivx]+)[.)]/i.test(marker?.textContent ?? '') ? 'ol' : 'ul';
        marker?.remove();
        open.length = Math.min(open.length, level);
        if (open.length < level) {
          const list = doc.createElement(tag);
          const parent = open[open.length - 1];
          if (parent) (parent.lastElementChild ?? parent).appendChild(list);
          else first.before(list);
          open.push(list);
        }
        const li = doc.createElement('li');
        li.append(...Array.from(item.childNodes));
        open[open.length - 1].appendChild(li);
      });
      items.forEach(item => item.remove());
    });
};

/** Clipboard HTML (Word, Google Docs, web pages) reduced to what the editor supports. */
export const cleanPastedHtml = (html: string): string => {
  const doc = new DOMParser().parseFromString(html, 'text/html');
  removeHidden(doc);
  convertWordLists(doc);
  doc.body.querySelectorAll('h1, h2, h4, h5, h6').forEach(heading => {
    const h3 = doc.createElement('h3');
    h3.append(...Array.from(heading.childNodes));
    heading.replaceWith(h3);
  });
  // The reading view keeps line breaks (for plain-text posts), so the source's own line
  // wrapping has to go.
  const texts = doc.createTreeWalker(doc.body, NodeFilter.SHOW_TEXT);
  const nodes: Text[] = [];
  while (texts.nextNode()) nodes.push(texts.currentNode as Text);
  nodes.forEach(node => {
    const collapsed = node.data.replace(/[ \t\r\n]+/g, ' ');
    const inContainer = /^(BODY|DIV|TABLE|THEAD|TBODY|TFOOT|TR|UL|OL)$/.test(
      node.parentElement?.tagName ?? ''
    );
    if (collapsed === ' ' && inContainer) node.remove();
    else node.data = collapsed;
  });
  const clean = sanitizeHtml(doc.body.innerHTML);
  // Leave somewhere to type after a table that ends the content.
  return /<\/table>\s*(<\/div>\s*)*$/i.test(clean) ? `${clean}<p><br></p>` : clean;
};

/** Plain-text version of (possibly HTML) content, for cards and search. */
export const htmlToText = (html: string): string => {
  if (!html) return '';
  const doc = new DOMParser().parseFromString(
    html.replace(/<\/(p|div|li|h3|blockquote|td|th|tr)>|<br\s*\/?>/gi, ' '),
    'text/html'
  );
  return (doc.body.textContent || '').replace(/\s+/g, ' ').trim();
};
