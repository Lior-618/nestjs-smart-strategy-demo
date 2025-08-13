import 'reflect-metadata';
import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { ModuleRef, Reflector } from '@nestjs/core';
import { Request } from 'express';
import {
  STRATEGY_METADATA_KEY,
  STRATEGY_METHOD_METADATA_KEY,
} from '../decorators/strategy.decorator';
import { ClientType } from '../interfaces/chain-info-strategy.interface';
import {
  SmartStrategy,
  StrategyRegistration,
} from '../interfaces/smart-strategy.interface';

// 导入策略类
import { CommonStrategy } from '../strategies/common.strategy';
import { AppStrategy } from '../strategies/app.strategy';
import { PluginStrategy } from '../strategies/plugin.strategy';
import { WebStrategy } from '../strategies/web-chain-info.strategy';

@Injectable()
export class SmartStrategyFactory implements OnModuleInit {
  private readonly logger = new Logger(SmartStrategyFactory.name);
  private readonly strategies = new Map<string, StrategyRegistration>();
  private commonStrategyInstance: SmartStrategy;

  constructor(
    private readonly moduleRef: ModuleRef,
    private readonly reflector: Reflector,
    // 直接注入所有策略实例
    private readonly commonStrategy: CommonStrategy,
    private readonly appStrategy: AppStrategy,
    private readonly pluginStrategy: PluginStrategy,
    private readonly webStrategy: WebStrategy,
  ) {}

  /**
   * 在模块初始化后自动发现并注册所有策略
   */
  async onModuleInit() {
    await this.discoverStrategies();
  }

  /**
   * 自动发现策略类
   */
  private async discoverStrategies() {
    this.logger.log('开始自动发现策略...');

    // 直接使用注入的策略实例
    const strategies = [
      this.commonStrategy,
      this.appStrategy,
      this.pluginStrategy,
      this.webStrategy,
    ];

    for (const strategy of strategies) {
      if (strategy) {
        await this.registerStrategy(strategy);
      }
    }

    this.logger.log(`策略发现完成，共注册 ${this.strategies.size} 个策略`);
  }

  /**
   * 注册单个策略
   */
  private async registerStrategy(strategy: SmartStrategy) {
    const constructor = strategy.constructor;

    // 获取策略支持的客户端类型
    const clientTypes =
      this.reflector.get<string[]>(STRATEGY_METADATA_KEY, constructor) || [];

    // 获取策略实现的方法
    const implementedMethods = this.getImplementedMethods(strategy);

    const registration: StrategyRegistration = {
      clientTypes,
      strategy,
      implementedMethods,
    };

    // 如果是通用策略，单独保存
    if (clientTypes.includes(ClientType.DEFAULT)) {
      this.commonStrategyInstance = strategy;
      this.logger.log(`注册通用策略: ${constructor.name}`);
    }

    // 为每个客户端类型注册策略
    for (const clientType of clientTypes) {
      this.strategies.set(clientType, registration);
      this.logger.log(
        `注册策略: ${constructor.name} -> ${clientType}, 实现方法: [${implementedMethods.join(', ')}]`,
      );
    }
  }

  /**
   * 获取策略实现的方法列表
   */
  private getImplementedMethods(strategy: SmartStrategy): string[] {
    const methods: string[] = [];

    // 使用 Reflect 直接获取元数据
    const strategyMethods =
      Reflect.getMetadata(STRATEGY_METHOD_METADATA_KEY, strategy.constructor) ||
      [];

    this.logger.debug(
      `获取策略 ${strategy.constructor.name} 的方法元数据:`,
      strategyMethods,
    );

    for (const methodInfo of strategyMethods) {
      if (typeof strategy[methodInfo.propertyKey] === 'function') {
        methods.push(methodInfo.methodName);
      }
    }

    this.logger.debug(`策略 ${strategy.constructor.name} 实现的方法:`, methods);
    return methods;
  }

  /**
   * 根据请求头检测客户端类型
   */
  private detectClientType(request: Request): ClientType {
    const clientType = request.headers['x-client-type'] as string;
    const userAgent = request.headers['user-agent'] as string;

    // 优先使用明确的客户端类型标识
    if (clientType) {
      switch (clientType.toLowerCase()) {
        case 'app':
        case 'mobile':
          return ClientType.APP;
        case 'plugin':
        case 'extension':
          return ClientType.PLUGIN;
        case 'web':
        case 'dashboard':
          return ClientType.WEB;
      }
    }

    // 通过其他头信息推断
    if (request.headers['x-extension-id']) {
      return ClientType.PLUGIN;
    }

    if (request.headers['x-user-region'] || request.headers['x-user-tier']) {
      return ClientType.WEB;
    }

    // 通过 User-Agent 进行模糊匹配
    if (userAgent) {
      if (
        userAgent.includes('Mobile') ||
        userAgent.includes('Android') ||
        userAgent.includes('iPhone')
      ) {
        return ClientType.APP;
      }
      if (
        userAgent.includes('Chrome-Extension') ||
        userAgent.includes('Firefox-Extension')
      ) {
        return ClientType.PLUGIN;
      }
    }

    return ClientType.DEFAULT;
  }

  /**
   * 智能方法调用 - 自动选择最合适的策略
   */
  async callMethod(methodName: string, request: Request): Promise<any> {
    const clientType = this.detectClientType(request);

    // 首先尝试获取特定客户端类型的策略
    let strategy = this.strategies.get(clientType)?.strategy;
    let fromStrategy = clientType;

    // 检查策略是否实现了该方法
    if (strategy && this.hasMethod(strategy, methodName)) {
      this.logger.log(`使用 ${fromStrategy} 策略调用 ${methodName}`);
      return await strategy[methodName](request);
    }

    // 如果特定策略没有实现该方法，回退到通用策略
    if (
      this.commonStrategyInstance &&
      this.hasMethod(this.commonStrategyInstance, methodName)
    ) {
      this.logger.log(
        `${fromStrategy} 策略未实现 ${methodName}，回退到通用策略`,
      );
      return await this.commonStrategyInstance[methodName](request);
    }

    // 如果都没有实现，抛出错误
    throw new Error(`方法 ${methodName} 在任何策略中都未实现`);
  }

  /**
   * 检查策略是否实现了指定方法
   */
  private hasMethod(strategy: SmartStrategy, methodName: string): boolean {
    const registration = Array.from(this.strategies.values()).find(
      (reg) => reg.strategy === strategy,
    ) || { implementedMethods: this.getImplementedMethods(strategy) };

    return registration.implementedMethods.includes(methodName);
  }

  /**
   * 获取客户端类型（用于调试）
   */
  getDetectedClientType(request: Request): ClientType {
    return this.detectClientType(request);
  }

  /**
   * 获取所有已注册的策略信息（用于调试）
   */
  getRegisteredStrategies(): Map<string, StrategyRegistration> {
    return new Map(this.strategies);
  }
}
