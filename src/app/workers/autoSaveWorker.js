import { buildApiUrl } from "../../lib/apiBase";

export {};

console.log('[Worker] Page initiated');

self.postMessage({ status: 'init', message: 'Worker initialized and ready!' });

self.onmessage = async function (event) {
  console.log('[Worker] Received:', event.data);
  const { code, selectedAnswers, timeLeft, currentQuestion, trigger } = event.data;

  try {
    const response = await fetch(buildApiUrl('/api/tests/auto-save'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ code, answers: selectedAnswers, timeLeft, currentQuestion }),
    });
    const result = await response.json();
    self.postMessage({ status: 'success', result, trigger });
  } catch (error) {
    self.postMessage({ status: 'error', error: error.message || error.toString() });
  }
};
