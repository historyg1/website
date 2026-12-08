(() => {
  const excluded = "script,style,textarea,input,select,pre,code,[contenteditable]";
  const boundary = "body,main,header,footer,section,article,nav,div,p,h1,h2,h3,h4,ul,ol,li,form,fieldset,label,button,dialog,summary,details,legend,.intro-copy h1 > span";
  const shortWord = /(?<![\p{L}\p{N}_@/.\-])(?:[а-яё]{1,2}|для|без|над|под|при|про|или|что|как|это|уже|ещё|еще|все|всё|его|она|они|оно|обо|ото|безо|надо|подо|через|перед|между|около|после|из-за|из-под)([ \t]+)(?=[«„"([\p{L}\p{N}])/giu;
  const particle = /([\p{L}\p{N}])([ \t]+)(же|ли|бы)(?![\p{L}\p{N}])/giu;
  function format(value) {
    return value.replace(shortWord, (match, space) => match.slice(0, -space.length) + "\u00a0".repeat(space.length))
      .replace(particle, (_, last, space, word) => last + "\u00a0".repeat(space.length) + word);
  }

  // Format inline links and emphasis as part of their surrounding sentence.
  // Replacing spaces one-for-one keeps offsets in the original nodes intact.
  function formatTree(root) {
    let nodes = [];
    function flush() {
      const raw = nodes.map(n => n.data).join("");
      const result = format(raw);
      if (raw !== result) {
        let offset = 0;
        for (const n of nodes) {
          const part = result.slice(offset, offset + n.length);
          offset += n.length;
          if (n.data !== part) n.data = part;
        }
      }
      nodes = [];
    }
    function visit(n) {
      if (n.nodeType === Node.TEXT_NODE) { nodes.push(n); return; }
      if (n.nodeType !== Node.ELEMENT_NODE) return;
      if (n.matches(excluded + ",br")) { flush(); return; }
      const separate = n.matches(boundary);
      if (separate) flush();
      n.childNodes.forEach(visit);
      if (separate) flush();
    }
    visit(root);
    flush();
  }

  formatTree(document.body);
  new MutationObserver(records => {
    const roots = new Set();
    for (const {target} of records) {
      const parent = target.nodeType === Node.TEXT_NODE ? target.parentElement : target;
      if (parent?.isConnected && !parent.closest(excluded)) roots.add(parent.closest(boundary) || parent);
    }
    roots.forEach(formatTree);
  }).observe(document.body, { childList: true, subtree: true, characterData: true });

  function formatDraft(event) {
    const field = event.target;
    if (!field.matches("textarea") || event.isComposing) return;
    const formatted = format(field.value);
    if (formatted === field.value) return;
    const {selectionStart, selectionEnd, selectionDirection} = field;
    field.value = formatted;
    field.setSelectionRange(selectionStart, selectionEnd, selectionDirection);
  }
  document.addEventListener("input", formatDraft);
  document.addEventListener("compositionend", formatDraft);
})();
