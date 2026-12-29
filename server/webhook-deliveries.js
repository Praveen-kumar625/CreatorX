/* Author: Praveen Kumar Jayswal */
/**
 * Idempotent webhook delivery claims.
 *
 * First delivery wins; retries/replays are acknowledged without re-running
 * side effects. The claim is taken BEFORE processing (so concurrent
 * duplicates can't both run), which means a processing failure must
 * release the claim — otherwise the provider's retry is mistaken for a
 * duplicate and the event is silently lost.
 */

async function claimWebhookDelivery(exec, provider, deliveryId) {
  if (!deliveryId) return true; // unsigned dev mode: no id to dedupe on
  const r = await exec(
    'INSERT INTO webhook_deliveries (provider, delivery_id) VALUES (?, ?) ON CONFLICT(provider, delivery_id) DO NOTHING',
    [provider, String(deliveryId)]
  );
  return (r.rowCount || 0) > 0;
}

async function releaseWebhookDelivery(exec, provider, deliveryId) {
  if (!deliveryId) return;
  try {
    await exec(
      'DELETE FROM webhook_deliveries WHERE provider = ? AND delivery_id = ?',
      [provider, String(deliveryId)]
    );
  } catch { /* best-effort: a stuck claim only drops one retry */ }
}

module.exports = { claimWebhookDelivery, releaseWebhookDelivery };
