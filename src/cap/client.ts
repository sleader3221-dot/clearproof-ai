import { AgentClient, type Config } from '@croo-network/sdk';

export interface CrooEnv {
  CROO_API_URL: string;
  CROO_WS_URL: string;
  CROO_SDK_KEY: string;
  BASE_RPC_URL?: string;
  CROO_TARGET_SERVICE_ID?: string;
  CLEARPROOF_MODE: 'mock' | 'live';
}

export function readCrooEnv(): CrooEnv {
  return {
    CROO_API_URL: process.env.CROO_API_URL ?? 'https://api.croo.network',
    CROO_WS_URL: process.env.CROO_WS_URL ?? 'wss://api.croo.network/ws',
    CROO_SDK_KEY: process.env.CROO_SDK_KEY ?? '',
    BASE_RPC_URL: process.env.BASE_RPC_URL,
    CROO_TARGET_SERVICE_ID: process.env.CROO_TARGET_SERVICE_ID,
    CLEARPROOF_MODE: process.env.CLEARPROOF_MODE === 'live' ? 'live' : 'mock'
  };
}

export function isMockMode(): boolean {
  return readCrooEnv().CLEARPROOF_MODE !== 'live';
}

export function createCrooClient(sdkKey = readCrooEnv().CROO_SDK_KEY): AgentClient {
  const env = readCrooEnv();
  if (!sdkKey || sdkKey.includes('provider_key_here')) {
    throw new Error('CROO_SDK_KEY is required for live CAP mode.');
  }

  const config: Config = {
    baseURL: env.CROO_API_URL,
    wsURL: env.CROO_WS_URL,
    rpcURL: env.BASE_RPC_URL,
    logger: console
  };

  return new AgentClient(config, sdkKey);
}

export function requireTargetServiceId(): string {
  const serviceId = readCrooEnv().CROO_TARGET_SERVICE_ID;
  if (!serviceId || serviceId.includes('service_id_for_requester_demo')) {
    throw new Error('CROO_TARGET_SERVICE_ID is required for live requester mode.');
  }
  return serviceId;
}
