import { Module, NestModule, MiddlewareConsumer } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';

// 策略相关导入
import { SmartStrategyFactory } from './factories/smart-strategy.factory';
import { CommonStrategy } from './strategies/common.strategy';
import { AppStrategy } from './strategies/app.strategy';
import { PluginStrategy } from './strategies/plugin.strategy';
import { WebStrategy } from './strategies/web-chain-info.strategy';

// 服务和控制器
import { StrategyDemoService } from './services/strategy-demo.service';
import { StrategyDemoController } from './controllers/strategy-demo.controller';

// 中间件
import { ClientDetectionMiddleware } from './middleware/client-detection.middleware';

@Module({
  imports: [],
  controllers: [AppController, StrategyDemoController],
  providers: [
    AppService,
    // 策略工厂
    SmartStrategyFactory,
    // 所有策略
    CommonStrategy,
    AppStrategy,
    PluginStrategy,
    WebStrategy,
    // 服务
    StrategyDemoService,
  ],
})
export class AppModule implements NestModule {
  configure(consumer: MiddlewareConsumer) {
    // 为所有 API 路由应用客户端检测中间件
    consumer.apply(ClientDetectionMiddleware).forRoutes('api/*');
  }
}
