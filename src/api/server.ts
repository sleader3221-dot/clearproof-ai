import { createServer, type IncomingMessage, type ServerResponse } from 'node:http';
import clearSample from '../../examples/proof-packages/sample-clear.json';
import { runVerificationPipeline } from '../verifier/proofEnvelope';
import { parseVerificationRequest } from '../verifier/schemaVerifier';

const PORT = Number(process.env.PORT ?? 8787);

const server = createServer(async (req, res) => {
  setCors(res);

  if (req.method === 'OPTIONS') {
    res.writeHead(204);
    res.end();
    return;
  }

  try {
    if (req.method === 'GET' && req.url === '/health') {
      json(res, 200, { ok: true, service: 'clearproof-ai' });
      return;
    }

    if (req.method === 'GET' && req.url === '/sample/proof') {
      json(res, 200, clearSample);
      return;
    }

    if (req.method === 'POST' && req.url === '/verify') {
      const body = await readJson(req);
      const request = parseVerificationRequest(body);
      const envelope = runVerificationPipeline(request, {
        order_id: 'api_preview_order',
        negotiation_id: 'api_preview_negotiation',
        service_id: 'clearproof.clearing.v1',
        sdk_methods_used: ['api.preview', 'runVerificationPipeline']
      });
      json(res, 200, envelope);
      return;
    }

    json(res, 404, { error: 'not_found' });
  } catch (error) {
    json(res, 400, {
      error: 'bad_request',
      message: error instanceof Error ? error.message : String(error)
    });
  }
});

server.listen(PORT, () => {
  console.log(`ClearProof API listening on http://localhost:${PORT}`);
});

function setCors(res: ServerResponse): void {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,POST,OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
}

function json(res: ServerResponse, status: number, data: unknown): void {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify(data, null, 2));
}

async function readJson(req: IncomingMessage): Promise<unknown> {
  const chunks: Buffer[] = [];
  for await (const chunk of req) {
    chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
  }
  const raw = Buffer.concat(chunks).toString('utf8');
  return raw ? JSON.parse(raw) : {};
}
