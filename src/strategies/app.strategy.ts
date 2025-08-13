import { Injectable } from '@nestjs/common';
import { Request } from 'express';
import { Strategy, StrategyMethod } from '../decorators/strategy.decorator';
import { ClientType } from '../interfaces/chain-info-strategy.interface';
import { SmartStrategy } from '../interfaces/smart-strategy.interface';

@Injectable()
@Strategy(ClientType.APP)
export class AppStrategy implements SmartStrategy {
  // App端没有实现 getChainInfo，所以会自动回退到 CommonStrategy
  // 但可以实现其他特定的方法

  @StrategyMethod('getTokenInfo')
  async getTokenInfo(request: Request): Promise<any> {
    // App端特有的代币信息逻辑
    return {
      tokens: [
        { symbol: 'ETH', name: 'Ethereum', address: 'native' },
        {
          symbol: 'USDC',
          name: 'USD Coin',
          address: '0xa0b86a33e6dd2310c0132b19e0b2b5b17d8f9b9b',
        },
        // App端特有的代币
        {
          symbol: 'BNB',
          name: 'Binance Coin',
          address: '0xb8c77482e45f1f44de1745f52c74426c631bdd52',
        },
      ],
      source: 'app-strategy',
      mobileOptimized: true,
      features: ['quick-send', 'scan-qr', 'offline-mode'],
    };
  }
}
