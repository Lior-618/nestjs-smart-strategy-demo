import { Injectable } from '@nestjs/common';
import { Request } from 'express';
import { Strategy, StrategyMethod } from '../decorators/strategy.decorator';
import { ClientType } from '../interfaces/chain-info-strategy.interface';
import { SmartStrategy } from '../interfaces/smart-strategy.interface';

@Injectable()
@Strategy([ClientType.DEFAULT]) // 默认策略，支持所有未明确指定的客户端
export class CommonStrategy implements SmartStrategy {
  @StrategyMethod('getChainInfo')
  async getChainInfo(request: Request): Promise<any> {
    // 通用的链信息逻辑 - App 和 Plugin 都会使用这个
    return {
      chainId: '1',
      chainName: 'Ethereum Mainnet',
      networkUrl: 'https://mainnet.infura.io/v3/your-project-id',
      blockExplorer: 'https://etherscan.io',
      nativeCurrency: {
        name: 'Ether',
        symbol: 'ETH',
        decimals: 18,
      },
      customData: {
        source: 'common-strategy',
        features: ['wallet', 'dapp-browser', 'staking'],
        version: '1.0.0',
        timestamp: new Date().toISOString(),
        requestInfo: {
          clientType: request.clientType || 'unknown',
          userAgent: request.headers['user-agent'],
        },
      },
    };
  }

  @StrategyMethod('getTokenInfo')
  async getTokenInfo(request: Request): Promise<any> {
    return {
      tokens: [
        { symbol: 'ETH', name: 'Ethereum', address: 'native' },
        {
          symbol: 'USDC',
          name: 'USD Coin',
          address: '0xa0b86a33e6dd2310c0132b19e0b2b5b17d8f9b9b',
        },
      ],
      source: 'common-strategy',
    };
  }
}
