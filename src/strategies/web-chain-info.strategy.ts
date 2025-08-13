import { Injectable } from '@nestjs/common';
import { Request } from 'express';
import { Strategy, StrategyMethod } from '../decorators/strategy.decorator';
import { ClientType } from '../interfaces/chain-info-strategy.interface';
import { SmartStrategy } from '../interfaces/smart-strategy.interface';

@Injectable()
@Strategy(ClientType.WEB) // 只为 Web 客户端提供策略
export class WebStrategy implements SmartStrategy {
  @StrategyMethod('getChainInfo')
  async getChainInfo(request: Request): Promise<any> {
    // Web 端特有的基础链信息
    const baseInfo = {
      chainId: '1',
      chainName: 'Ethereum Mainnet',
      networkUrl: 'https://mainnet.infura.io/v3/your-project-id',
      blockExplorer: 'https://etherscan.io',
      nativeCurrency: {
        name: 'Ether',
        symbol: 'ETH',
        decimals: 18,
      },
    };

    // Web 端的定制化逻辑
    const userRegion = request.headers['x-user-region'] as string;
    const userTier = request.headers['x-user-tier'] as string;

    // 根据用户地区和等级返回定制化的链信息
    let customChainInfo = { ...baseInfo };

    if (userRegion === 'CN') {
      // 中国用户使用不同的网络节点
      customChainInfo.networkUrl =
        'https://cn-mainnet.infura.io/v3/your-project-id';
      customChainInfo.blockExplorer = 'https://cn.etherscan.io';
    }

    // 根据用户等级提供不同的功能
    const features = ['basic-wallet'];
    if (userTier === 'premium') {
      features.push('advanced-analytics', 'priority-support', 'custom-rpc');
    } else if (userTier === 'pro') {
      features.push('analytics', 'priority-support');
    }

    return {
      ...customChainInfo,
      customData: {
        source: 'web-dashboard',
        features,
        version: '2.0.0',
        timestamp: new Date().toISOString(),
        webSpecific: {
          userRegion,
          userTier,
          sessionId: request.headers['x-session-id'],
          customizations: {
            theme: request.headers['x-theme'] || 'light',
            language: request.headers['x-language'] || 'en',
          },
        },
      },
    };
  }

  @StrategyMethod('getTokenInfo')
  async getTokenInfo(request: Request): Promise<any> {
    const userTier = request.headers['x-user-tier'] as string;

    // Web 端根据用户等级返回不同的代币列表
    const baseTokens = [
      { symbol: 'ETH', name: 'Ethereum', address: 'native' },
      {
        symbol: 'USDC',
        name: 'USD Coin',
        address: '0xa0b86a33e6dd2310c0132b19e0b2b5b17d8f9b9b',
      },
    ];

    if (userTier === 'premium') {
      baseTokens.push(
        {
          symbol: 'WBTC',
          name: 'Wrapped Bitcoin',
          address: '0x2260fac5e5542a773aa44fbcfedf7c193bc2c599',
        },
        {
          symbol: 'UNI',
          name: 'Uniswap',
          address: '0x1f9840a85d5af5bf1d1762f925bdaddc4201f984',
        },
      );
    }

    return {
      tokens: baseTokens,
      source: 'web-strategy',
      userTier,
    };
  }
}
