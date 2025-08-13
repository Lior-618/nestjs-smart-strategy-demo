import { Injectable } from '@nestjs/common';
import { Request } from 'express';
import { SmartStrategyFactory } from '../factories/smart-strategy.factory';

@Injectable()
export class StrategyDemoService {
  constructor(private readonly strategyFactory: SmartStrategyFactory) {}

  /**
   * 获取链信息 - 自动选择合适的策略
   */
  async getChainInfo(request: Request): Promise<any> {
    return this.strategyFactory.callMethod('getChainInfo', request);
  }

  /**
   * 获取代币信息 - 自动选择合适的策略
   */
  async getTokenInfo(request: Request): Promise<any> {
    return this.strategyFactory.callMethod('getTokenInfo', request);
  }

  /**
   * 获取交易历史 - 自动选择合适的策略
   */
  async getTransactionHistory(request: Request): Promise<any> {
    return this.strategyFactory.callMethod('getTransactionHistory', request);
  }

  /**
   * 获取策略调试信息
   */
  getStrategyDebugInfo(request: Request): any {
    const clientType = this.strategyFactory.getDetectedClientType(request);
    const strategies = this.strategyFactory.getRegisteredStrategies();

    return {
      detectedClientType: clientType,
      availableStrategies: Array.from(strategies.entries()).map(
        ([type, registration]) => ({
          clientType: type,
          strategyName: registration.strategy.constructor.name,
          implementedMethods: registration.implementedMethods,
        }),
      ),
    };
  }
}
