const ALLOWED_TAGS = new Set([
  'B', 'STRONG', 'I', 'EM', 'U', 'S', 'P', 'BR', 'UL', 'OL', 'LI', 'A', 'DIV', 'SPAN', 'H3', 'BLOCKQUOTE',
]);

/** Strip everything except a small allowlist of formatting tags/attributes. */
export const sanitizeHtml = (html: string): string => {
  if (!html) return '';
  const doc = new DOMParser().parseFromString(`<body>${html}</body>`, 'text/html');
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

/** Plain-text version of (possibly HTML) content, for cards and search. */
export const htmlToText = (html: string): string => {
  if (!html) return '';
  const doc = new DOMParser().parseFromString(
    html.replace(/<\/(p|div|li|h3|blockquote)>|<br\s*\/?>/gi, ' '),
    'text/html'
  );
  return (doc.body.textContent || '').replace(/\s+/g, ' ').trim();
};
