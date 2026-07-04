import { artifactContentToString } from './artifactHasher';
import { makeCheck, type ModuleCheck, type VerificationRequest } from './schemaVerifier';

const URL_RE = /https?:\/\/[^\s)"'<>]+/gi;

export function extractUrls(text: string): string[] {
  return Array.from(new Set((text.match(URL_RE) ?? []).map((url) => url.replace(/[.,;:]+$/, ''))));
}

export function verifySources(request: VerificationRequest): ModuleCheck {
  const content = artifactContentToString(request.artifact);
  const criteriaText = (request.acceptance_criteria ?? []).join('\n');
  const urls = extractUrls(`${content}\n${criteriaText}`);
  const requirements = request.source_requirements ?? {};
  const minSources = requirements.min_sources ?? (request.deliverable_type === 'research' ? 2 : 0);
  const allowedDomains = requirements.allowed_domains ?? [];
  const messages: string[] = [];
  const metrics: Record<string, unknown> = {
    discovered_urls: urls,
    discovered_count: urls.length,
    min_sources: minSources
  };

  let score = 100;

  if (urls.length < minSources) {
    const missing = minSources - urls.length;
    score -= missing * 25;
    messages.push(`Missing ${missing} required source URL(s).`);
  } else if (minSources > 0) {
    messages.push(`Source count satisfies minimum requirement (${urls.length}/${minSources}).`);
  } else {
    messages.push('No source minimum required for this deliverable type.');
  }

  const invalidUrls = urls.filter((url) => {
    try {
      new URL(url);
      return false;
    } catch {
      return true;
    }
  });

  if (invalidUrls.length) {
    score -= invalidUrls.length * 10;
    messages.push(`Found malformed URLs: ${invalidUrls.join(', ')}`);
  }

  if (allowedDomains.length) {
    const blocked = urls.filter((url) => {
      try {
        const host = new URL(url).hostname.toLowerCase();
        return !allowedDomains.some((domain) => host === domain.toLowerCase() || host.endsWith(`.${domain.toLowerCase()}`));
      } catch {
        return true;
      }
    });
    metrics.allowed_domains = allowedDomains;
    metrics.blocked_domains = blocked;

    if (blocked.length) {
      score -= blocked.length * 15;
      messages.push(`Some sources are outside the allowed domain policy (${blocked.length}).`);
    }
  }

  if (requirements.require_primary_sources && urls.length > 0) {
    score -= 5;
    messages.push('Primary-source requirement is declared; ClearProof flags this for manual review unless domain policy proves primary status.');
  }

  return makeCheck('sources', score, messages, metrics);
}
