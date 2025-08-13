import { SetMetadata } from '@nestjs/common';
import { ClientType } from '../interfaces/chain-info-strategy.interface';

// 策略元数据键
export const STRATEGY_METADATA_KEY = 'strategy:client-type';
export const STRATEGY_METHOD_METADATA_KEY = 'strategy:methods';

/**
 * 策略装饰器 - 标记类支持的客户端类型
 */
export const Strategy = (clientTypes: ClientType | ClientType[]) => {
  const types = Array.isArray(clientTypes) ? clientTypes : [clientTypes];
  return SetMetadata(STRATEGY_METADATA_KEY, types);
};

/**
 * 策略方法装饰器 - 标记方法为策略方法
 */
export const StrategyMethod = (methodName: string) => {
  return (target: any, propertyKey: string, descriptor: PropertyDescriptor) => {
    const existingMethods =
      Reflect.getMetadata(STRATEGY_METHOD_METADATA_KEY, target.constructor) ||
      [];
    const newMethods = [...existingMethods, { methodName, propertyKey }];
    Reflect.defineMetadata(
      STRATEGY_METHOD_METADATA_KEY,
      newMethods,
      target.constructor,
    );
    return descriptor;
  };
};
