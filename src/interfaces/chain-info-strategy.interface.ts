import { Request } from 'express';

export interface ChainInfoResponse {
  chainId: string;
  chainName: string;
  networkUrl: string;
  blockExplorer: string;
  nativeCurrency: {
    name: string;
    symbol: string;
    decimals: number;
  };
  customData?: any;
}

export interface ChainInfoStrategy {
  getChainInfo(request: Request): Promise<ChainInfoResponse>;
}

export enum ClientType {
  APP = 'app',
  PLUGIN = 'plugin', 
  WEB = 'web',
  DEFAULT = 'default'
}
