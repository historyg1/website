(() => {
  const prepositions = /(?<![\p{L}\p{N}_@/.-])(?:в|во|к|ко|с|со|о|об|обо|у|на|по|из|от|ото|до|за|для|без|безо|над|надо|под|подо|при|про|через|перед|между|около|после|из-за|из-под)[ \t]+(?=\S)/giu;
  const excluded = "script,style,textarea,input,select,pre,code,[contenteditable]";

  function formatText(node) {
    if (!node.parentElement || node.parentElement.closest(excluded)) return;
    const formatted = node.data.replace(prepositions, match => match.trimEnd() + "\u00a0");
    if (node.data !== formatted) node.data = formatted;
  }

  function formatTree(root) {
    if (root.nodeType === Node.TEXT_NODE) return formatText(root);
    if (root.nodeType !== Node.ELEMENT_NODE) return;
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    while (walker.nextNode()) formatText(walker.currentNode);
  }

  formatTree(document.body);
  new MutationObserver(records => {
    for (const record of records) {
      if (record.type === "characterData") formatText(record.target);
      else record.addedNodes.forEach(formatTree);
    }
  }).observe(document.body, { childList: true, subtree: true, characterData: true });
})();
