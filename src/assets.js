// In the stand-alone file every asset is embedded; otherwise they are plain files next to the page.
const E = typeof window !== 'undefined' && window.__EMBED;
export const url = (p) => (E && E[p]) || new URL('assets/' + p, document.baseURI).href;
