import { DeliverableType, EventType } from '@croo-network/sdk';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { createCrooClient, isMockMode } from './client';
import { parseVerificationRequest, type VerificationRequest } from '../verifier/schemaVerifier';
import { runVerificationPipeline } from '../verifier/proofEnvelope';

const PROOF_SCHEMA = JSON.stringify({
  type: 'object',
  required: ['proof_id', 'verdict', 'score', 'hashes'],
  properties: {
    proof_id: { type: 'string' },
    verdict: { enum: ['CLEAR', 'REVIEW', 'REJECT'] },
    score: { type: 'number' },
    hashes: { type: 'object' }
  }
});

async function main(): Promise<void> {
  if (isMockMode()) {
    await runMockProvider();
    return;
  }

  await runLiveProvider();
}

async function runMockProvider(): Promise<void> {
  const samplePath = fileURLToPath(new URL('../../examples/sample-research-input.json', import.meta.url));
  const sample = parseVerificationRequest(await readFile(samplePath, 'utf8'));
  const envelope = runVerificationPipeline(sample, {
    order_id: 'mock_order_clearproof_001',
    negotiation_id: 'mock_neg_clearproof_001',
    service_id: 'clearproof.clearing.v1',
    sdk_methods_used: ['connectWebSocket', 'getNegotiation', 'acceptNegotiation', 'deliverOrder']
  });

  console.log('[mock] connectWebSocket');
  console.log('[mock] EventType.NegotiationCreated');
  console.log('[mock] getNegotiation');
  console.log('[mock] acceptNegotiation');
  console.log('[mock] EventType.OrderPaid');
  console.log('[mock] run verification pipeline');
  console.log('[mock] deliverOrder');
  console.log(JSON.stringify(envelope, null, 2));
}

async function runLiveProvider(): Promise<void> {
  const client = createCrooClient();
  const stream = await client.connectWebSocket();
  const pending = new Map<string, VerificationRequest>();

  console.log('ClearProof provider connected to CROO WebSocket.');

  stream.on(EventType.NegotiationCreated, async (event) => {
    const negotiationId = event.negotiation_id;
    if (!negotiationId) {
      return;
    }

    try {
      const negotiation = await client.getNegotiation(negotiationId);
      const request = parseVerificationRequest(negotiation.requirements);
      const accepted = await client.acceptNegotiation(negotiationId);
      pending.set(accepted.order.orderId, request);
      console.log(`Accepted negotiation ${negotiationId}; order ${accepted.order.orderId}.`);
    } catch (error) {
      const reason = error instanceof Error ? error.message : String(error);
      console.error(`Rejecting negotiation ${negotiationId}: ${reason}`);
      await client.rejectNegotiation(negotiationId, reason.slice(0, 240));
    }
  });

  stream.on(EventType.OrderPaid, async (event) => {
    const orderId = event.order_id;
    if (!orderId) {
      return;
    }

    try {
      const order = await client.getOrder(orderId);
      let request = pending.get(orderId);

      if (!request) {
        const negotiation = await client.getNegotiation(order.negotiationId);
        request = parseVerificationRequest(negotiation.requirements);
      }

      const envelope = runVerificationPipeline(request, {
        order_id: order.orderId,
        negotiation_id: order.negotiationId,
        service_id: order.serviceId,
        requester_agent_id: order.requesterAgentId,
        provider_agent_id: order.providerAgentId,
        upstream_order_id: request.upstream_cap_order_id,
        sdk_methods_used: ['connectWebSocket', 'getNegotiation', 'acceptNegotiation', 'uploadFile', 'deliverOrder']
      });

      let deliverableText = JSON.stringify(envelope, null, 2);
      if (Buffer.byteLength(deliverableText, 'utf8') > 24000) {
        const objectKey = await client.uploadFile(`${envelope.proof_id}.json`, Buffer.from(deliverableText));
        deliverableText = JSON.stringify({
          ...envelope,
          full_proof_object_key: objectKey,
          human_summary: `${envelope.human_summary} Full proof package uploaded with object key ${objectKey}.`
        });
      }

      await client.deliverOrder(orderId, {
        deliverableType: DeliverableType.Schema,
        deliverableSchema: PROOF_SCHEMA,
        deliverableText
      });
      pending.delete(orderId);
      console.log(`Delivered ClearProof envelope for order ${orderId}.`);
    } catch (error) {
      const reason = error instanceof Error ? error.message : String(error);
      console.error(`Rejecting order ${orderId}: ${reason}`);
      await client.rejectOrder(orderId, reason.slice(0, 240));
    }
  });

  process.on('SIGINT', () => {
    stream.close();
    process.exit(0);
  });
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
