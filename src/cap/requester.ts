import { EventType } from '@croo-network/sdk';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { createMockEventLog } from './events';
import { createCrooClient, isMockMode, requireTargetServiceId } from './client';
import { parseVerificationRequest } from '../verifier/schemaVerifier';
import { runVerificationPipeline } from '../verifier/proofEnvelope';

async function main(): Promise<void> {
  if (isMockMode()) {
    await runMockRequester();
    return;
  }

  await runLiveRequester();
}

async function loadSampleRequirements(): Promise<string> {
  const samplePath = fileURLToPath(new URL('../../examples/sample-research-input.json', import.meta.url));
  return readFile(samplePath, 'utf8');
}

async function runMockRequester(): Promise<void> {
  const requirements = await loadSampleRequirements();
  const request = parseVerificationRequest(requirements);
  const envelope = runVerificationPipeline(request, {
    order_id: 'mock_order_clearproof_001',
    negotiation_id: 'mock_neg_clearproof_001',
    service_id: 'clearproof.clearing.v1',
    sdk_methods_used: ['connectWebSocket', 'negotiateOrder', 'payOrder', 'getDelivery']
  });

  console.log('[mock requester] CAP event flow');
  console.table(createMockEventLog());
  console.log('[mock requester] delivered ProofEnvelope');
  console.log(JSON.stringify(envelope, null, 2));
}

async function runLiveRequester(): Promise<void> {
  const client = createCrooClient();
  const serviceId = requireTargetServiceId();
  const requirements = await loadSampleRequirements();
  const stream = await client.connectWebSocket();

  const completed = new Promise<void>((resolve, reject) => {
    const timeout = setTimeout(() => reject(new Error('Timed out waiting for OrderCompleted.')), 10 * 60 * 1000);

    stream.on(EventType.OrderCreated, async (event) => {
      if (!event.order_id) {
        return;
      }
      const result = await client.payOrder(event.order_id);
      console.log(`Paid order ${event.order_id}; tx=${result.txHash}`);
    });

    stream.on(EventType.OrderCompleted, async (event) => {
      if (!event.order_id) {
        return;
      }
      const delivery = await client.getDelivery(event.order_id);
      console.log(`Delivery for ${event.order_id}:`);
      console.log(delivery.deliverableText);
      clearTimeout(timeout);
      stream.close();
      resolve();
    });
  });

  const negotiation = await client.negotiateOrder({
    serviceId,
    requirements,
    metadata: JSON.stringify({
      requester: 'clearproof-demo',
      purpose: 'A2A verification before settlement'
    })
  });
  console.log(`Negotiation started: ${negotiation.negotiationId}`);

  await completed;
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
