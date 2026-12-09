export function summarizeIntentShadow(shadow) {
  if (!shadow || typeof shadow !== 'object') {
    return {
      status: 'NOT_RUN',
      intent: '—',
      confidence: null,
      requiresClarification: false,
      label: 'Nicht ausgeführt'
    };
  }

  const allowedStatuses = new Set(['CLASSIFIED', 'CLARIFICATION', 'UNAVAILABLE']);
  const status = allowedStatuses.has(shadow.status) ? shadow.status : 'UNAVAILABLE';
  const intent = typeof shadow.intent === 'string' && shadow.intent.trim()
    ? shadow.intent.trim()
    : 'UNKNOWN';
  const rawConfidence = Number(shadow.confidence);
  const confidence = Number.isFinite(rawConfidence)
    ? Math.min(1, Math.max(0, rawConfidence))
    : null;
  const requiresClarification = shadow.requiresClarification === true;
  const labels = {
    CLASSIFIED: 'Klassifiziert',
    CLARIFICATION: 'Rückfrage nötig',
    UNAVAILABLE: 'Nicht verfügbar'
  };

  return {
    status,
    intent,
    confidence,
    requiresClarification,
    label: labels[status]
  };
}
