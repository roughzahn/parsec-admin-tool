(function (root, factory) {
  const api = factory();
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (root) root.ParsecIntentShadow = api;
})(typeof window !== 'undefined' ? window : globalThis, function () {
  function summarizeIntentShadow(shadow) {
    if (!shadow || typeof shadow !== 'object') {
      return { status: 'NOT_RUN', intent: '—', confidence: null, requiresClarification: false, label: 'Nicht ausgeführt' };
    }
    const labels = {
      CLASSIFIED: 'Klassifiziert',
      CLARIFICATION: 'Rückfrage nötig',
      UNAVAILABLE: 'Nicht verfügbar'
    };
    const status = Object.prototype.hasOwnProperty.call(labels, shadow.status) ? shadow.status : 'UNAVAILABLE';
    const intent = typeof shadow.intent === 'string' && shadow.intent.trim() ? shadow.intent.trim() : 'UNKNOWN';
    const rawConfidence = Number(shadow.confidence);
    const confidence = Number.isFinite(rawConfidence) ? Math.min(1, Math.max(0, rawConfidence)) : null;
    return {
      status,
      intent,
      confidence,
      requiresClarification: shadow.requiresClarification === true,
      label: labels[status]
    };
  }
  return { summarizeIntentShadow };
});
