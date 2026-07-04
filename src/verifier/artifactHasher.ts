import { createHash } from 'node:crypto';

export interface ArtifactFingerprint {
  kind: string;
  mediaType: string;
  byteLength: number;
  inputSha256: string;
  summary: string;
}

export function canonicalize(value: unknown): unknown {
  if (value === null || typeof value !== 'object') {
    return value;
  }

  if (Array.isArray(value)) {
    return value.map((item) => canonicalize(item));
  }

  const record = value as Record<string, unknown>;
  return Object.keys(record)
    .filter((key) => record[key] !== undefined)
    .sort()
    .reduce<Record<string, unknown>>((acc, key) => {
      acc[key] = canonicalize(record[key]);
      return acc;
    }, {});
}

export function stableStringify(value: unknown): string {
  return JSON.stringify(canonicalize(value));
}

export function sha256Hex(input: string | Buffer): string {
  return createHash('sha256').update(input).digest('hex');
}

export function sha256Uri(input: string | Buffer): string {
  return `sha256:${sha256Hex(input)}`;
}

export function artifactContentToString(artifact: unknown): string {
  if (artifact === null || artifact === undefined) {
    return '';
  }

  if (typeof artifact === 'string') {
    return artifact;
  }

  if (typeof artifact === 'object' && 'content' in artifact) {
    const content = (artifact as { content?: unknown }).content;
    return typeof content === 'string' ? content : stableStringify(content);
  }

  return stableStringify(artifact);
}

export function fingerprintArtifact(artifact: unknown): ArtifactFingerprint {
  const content = artifactContentToString(artifact);
  const bytes = Buffer.from(content, 'utf8');
  const artifactRecord = typeof artifact === 'object' && artifact !== null ? (artifact as Record<string, unknown>) : {};

  return {
    kind: String(artifactRecord.kind ?? 'inline'),
    mediaType: String(artifactRecord.mediaType ?? artifactRecord.media_type ?? 'application/octet-stream'),
    byteLength: bytes.byteLength,
    inputSha256: sha256Uri(bytes),
    summary: content.length > 120 ? `${content.slice(0, 117)}...` : content
  };
}
