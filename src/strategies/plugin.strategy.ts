import { Injectable } from '@nestjs/common';
import { Request } from 'express';
import { Strategy, StrategyMethod } from '../decorators/strategy.decorator';
import { ClientType } from '../interfaces/chain-info-strategy.interface';
import { SmartStrategy } from '../interfaces/smart-strategy.interface';

@Injectable()
@Strategy(ClientType.PLUGIN)
export class PluginStrategy implements SmartStrategy {
  // Plugin端也没有实现 getChainInfo，会回退到 CommonStrategy
  // 但实现了插件特有的交易历史方法

  @StrategyMethod('getTransactionHistory')
  async getTransactionHistory(request: Request): Promise<any> {
    const extensionId = request.headers['x-extension-id'] as string;

    return {
      transactions: [
        {
          hash: '0x123...',
          from: '0xabc...',
          to: '0xdef...',
          value: '1000000000000000000',
          timestamp: Date.now() - 3600000,
        },
        {
          hash: '0x456...',
          from: '0xdef...',
          to: '0xabc...',
          value: '500000000000000000',
          timestamp: Date.now() - 7200000,
        },
      ],
      source: 'plugin-strategy',
      extensionId,
      browserOptimized: true,
      features: ['dapp-integration', 'cross-site-tracking'],
    };
  }
}
