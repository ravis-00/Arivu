// Only for the backend's idempotent submitV2Assessment route.
// Never use this helper to retry creation of a new attempt.
export async function submitWithRecovery(url, attemptId, answers, onRecovery = () => {}, options = {}) {
  const fetcher = options.fetcher || fetch;
  const timeoutMs = options.timeoutMs ?? 60000;
  // Freeze the exact request before sending either copy.
  const body = JSON.stringify({ action: "submitV2Assessment", attemptId, answers });
  for (let request = 0; request < 2; request++) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const response = await fetcher(url, {
        method: "POST", body, signal: controller.signal,
        // Keep default redirect handling; never reuse an echo URL.
      });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const result = await response.json();
      if (result?.message === "Unknown GET action") throw new Error("Submission redirect failed");
      if (result?.status === "error") return result; // Business errors are not transport failures.
      if (result?.status !== "ok" || result.attemptId !== attemptId ||
          typeof result.passed !== "boolean" || !Number.isFinite(result.score)) {
        throw new Error("Invalid submission response");
      }
      return result;
    } catch (error) {
      if (request === 1) throw error;
      onRecovery();
    } finally {
      clearTimeout(timeout);
    }
  }
}
