import { Request } from 'express';

export interface SmartStrategy {
  // 可选方法 - 如果实现了就使用该策略，否则回退到通用策略
  getChainInfo?(request: Request): Promise<any>;

  // 可以扩展更多方法
  getTokenInfo?(request: Request): Promise<any>;
  getTransactionHistory?(request: Request): Promise<any>;
}

export interface StrategyMethodInfo {
  methodName: string;
  propertyKey: string;
}

export interface StrategyRegistration {
  clientTypes: string[];
  strategy: SmartStrategy;
  implementedMethods: string[];
}
