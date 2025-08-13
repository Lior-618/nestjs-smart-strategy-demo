# NestJS 智能策略模式演示项目

<p align="center">
  <a href="http://nestjs.com/" target="blank"><img src="https://nestjs.com/img/logo-small.svg" width="120" alt="Nest Logo" /></a>
</p>

<p align="center">
一个展示如何在 NestJS 中实现智能策略模式的演示项目。通过装饰器和反射机制，实现自动策略发现、智能方法路由和优雅的多客户端支持。
</p>

## 🎯 项目简介

这个项目解决了一个常见的开发问题：**如何为不同的客户端（App、Web、插件）提供相同的 API 路径，但实现不同的业务逻辑？**

### 解决方案亮点

- ✨ **零配置策略注册**：使用装饰器自动发现和注册策略
- 🎯 **智能方法路由**：根据客户端类型自动选择合适的实现
- 🔄 **优雅的回退机制**：未实现的方法自动回退到通用策略
- 📱 **多客户端支持**：同一 API 路径，不同客户端实现
- 🛡️ **类型安全**：完整的 TypeScript 类型支持
- 🔧 **易于扩展**：添加新策略或方法只需几行代码

## 🚀 快速开始

### 安装依赖
```bash
npm install
```

### 启动项目
```bash
# 开发模式
npm run start:dev

# 生产模式
npm run start:prod
```

### 验证安装
```bash
# 测试基础接口
curl http://localhost:3000

# 查看策略注册情况
curl -H "x-client-type: web" http://localhost:3000/api/v1/debug/strategy
```

## 📊 API 接口

所有接口都使用相同的路径，但会根据请求头自动选择不同的策略实现：

| 接口路径 | 方法 | 说明 | 支持的客户端 |
|---------|------|------|-------------|
| `/api/v1/getchaininfo` | GET | 获取链信息 | App(通用), Web(定制), Plugin(通用) |
| `/api/v1/gettokeninfo` | GET | 获取代币信息 | App(定制), Web(定制), Plugin(通用) |
| `/api/v1/gettransactionhistory` | GET | 获取交易历史 | Plugin(定制) |
| `/api/v1/debug/strategy` | GET | 调试信息 | 所有客户端 |

### 客户端识别

系统通过以下请求头识别客户端类型：

| 请求头 | 示例值 | 说明 |
|--------|--------|------|
| `x-client-type` | `app`, `web`, `plugin` | 明确指定客户端类型 |
| `x-extension-id` | `chrome-ext-123` | 插件扩展 ID |
| `x-user-region` | `CN`, `US` | 用户地区（Web 端） |
| `x-user-tier` | `premium`, `pro` | 用户等级（Web 端） |

## 🔧 使用示例

### 基础调用
```bash
# App 客户端获取代币信息（使用 App 特定策略）
curl -H "x-client-type: app" http://localhost:3000/api/v1/gettokeninfo

# Web 客户端获取链信息（使用 Web 定制策略）
curl -H "x-client-type: web" \
     -H "x-user-region: CN" \
     -H "x-user-tier: premium" \
     http://localhost:3000/api/v1/getchaininfo

# Plugin 客户端获取交易历史（Plugin 专有功能）
curl -H "x-client-type: plugin" \
     -H "x-extension-id: chrome-ext-123" \
     http://localhost:3000/api/v1/gettransactionhistory
```

### 回退机制演示
```bash
# App 客户端获取链信息（App 策略未实现，自动回退到通用策略）
curl -H "x-client-type: app" http://localhost:3000/api/v1/getchaininfo

# App 客户端获取交易历史（任何策略都未实现，返回错误）
curl -H "x-client-type: app" http://localhost:3000/api/v1/gettransactionhistory
```

## 🏗️ 架构设计

### 核心组件

```
┌─────────────────┐    ┌──────────────────┐    ┌─────────────────┐
│  HTTP Request   │───▶│ Client Detection │───▶│ Strategy Factory│
│                 │    │   Middleware     │    │                 │
└─────────────────┘    └──────────────────┘    └─────────────────┘
                                                         │
                                                         ▼
┌─────────────────┐    ┌──────────────────┐    ┌─────────────────┐
│   Response      │◀───│  Strategy        │◀───│ Strategy        │
│                 │    │  Implementation  │    │ Selection       │
└─────────────────┘    └──────────────────┘    └─────────────────┘
```

### 策略继承关系

```
SmartStrategy (Interface)
    ├── CommonStrategy (默认实现)
    ├── AppStrategy (App 端特定实现)
    ├── WebStrategy (Web 端特定实现)
    └── PluginStrategy (插件端特定实现)
```

## 🎨 代码示例

### 1. 创建新策略

```typescript
import { Injectable } from '@nestjs/common';
import { Strategy, StrategyMethod } from '../decorators/strategy.decorator';
import { ClientType } from '../interfaces/chain-info-strategy.interface';
import { SmartStrategy } from '../interfaces/smart-strategy.interface';

@Injectable()
@Strategy(ClientType.DESKTOP) // 新的客户端类型
export class DesktopStrategy implements SmartStrategy {
  
  @StrategyMethod('getChainInfo')
  async getChainInfo(request: Request): Promise<any> {
    return {
      chainId: '1',
      chainName: 'Ethereum Mainnet',
      // 桌面端特有的配置
      desktopFeatures: ['hardware-wallet', 'local-node']
    };
  }
}
```

### 2. 注册新策略

```typescript
// app.module.ts
@Module({
  providers: [
    // 现有策略...
    DesktopStrategy, // 自动发现和注册
  ],
})
export class AppModule {}
```

### 3. 扩展新方法

```typescript
// 在任意策略中添加新方法
@StrategyMethod('getUserSettings')
async getUserSettings(request: Request): Promise<any> {
  // 实现逻辑
}

// 在服务中添加调用
async getUserSettings(request: Request): Promise<any> {
  return this.strategyFactory.callMethod('getUserSettings', request);
}

// 在控制器中添加端点
@Get('getusersettings')
async getUserSettings(@Req() request: Request) {
  return this.strategyService.getUserSettings(request);
}
```

## 🛠️ 开发指南

### 项目结构
```
src/
├── controllers/          # 控制器
│   └── strategy-demo.controller.ts
├── services/            # 服务层
│   └── strategy-demo.service.ts
├── strategies/          # 策略实现
│   ├── common.strategy.ts
│   ├── app.strategy.ts
│   ├── web.strategy.ts
│   └── plugin.strategy.ts
├── factories/           # 策略工厂
│   └── smart-strategy.factory.ts
├── decorators/          # 装饰器
│   └── strategy.decorator.ts
├── interfaces/          # 接口定义
│   ├── chain-info-strategy.interface.ts
│   └── smart-strategy.interface.ts
├── middleware/          # 中间件
│   └── client-detection.middleware.ts
└── main.ts
```

### 开发流程

1. **定义新的客户端类型**（如需要）
2. **创建策略类**并添加 `@Strategy` 装饰器
3. **实现需要的方法**并添加 `@StrategyMethod` 装饰器
4. **在模块中注册**策略类
5. **测试和验证**功能

### 调试技巧

```bash
# 查看所有注册的策略
curl http://localhost:3000/api/v1/debug/strategy

# 查看特定客户端的策略选择
curl -H "x-client-type: web" http://localhost:3000/api/v1/debug/strategy

# 开启详细日志
LOG_LEVEL=debug npm run start:dev
```

## 📋 测试

```bash
# 单元测试
npm run test

# 端到端测试
npm run test:e2e

# 测试覆盖率
npm run test:cov
```

## 🎯 最佳实践

### 策略设计原则
- **单一职责**：每个策略只处理特定客户端的逻辑
- **开闭原则**：通过装饰器扩展，无需修改现有代码
- **优雅降级**：确保关键功能有通用实现

### 方法实现建议
- **优先实现通用策略**：确保所有方法都有默认实现
- **按需覆盖**：只在特定策略中实现需要定制的方法
- **保持接口一致**：同名方法应返回兼容的数据结构

### 性能考虑
- 策略实例在启动时创建，运行时无额外开销
- 使用 Map 进行 O(1) 策略查找
- 避免在热路径中使用反射

## 📖 详细文档

- [完整使用指南](./DEMO.md) - 详细的使用说明和示例
- [API 文档](./docs/api.md) - 完整的 API 接口文档
- [架构设计](./docs/architecture.md) - 深入的架构设计说明

## 🤝 贡献指南

1. Fork 项目
2. 创建特性分支 (`git checkout -b feature/AmazingFeature`)
3. 提交更改 (`git commit -m 'Add some AmazingFeature'`)
4. 推送到分支 (`git push origin feature/AmazingFeature`)
5. 打开 Pull Request

## 📄 许可证

本项目基于 [MIT 许可证](LICENSE) 开源。

## 🙏 致谢

- [NestJS](https://nestjs.com/) - 强大的 Node.js 框架
- [TypeScript](https://www.typescriptlang.org/) - 类型安全的 JavaScript
- [Reflect Metadata](https://github.com/rbuckton/reflect-metadata) - 元数据反射支持

## 📞 联系方式

如果您有任何问题或建议，欢迎：

- 创建 [Issue](https://github.com/your-repo/nestjs-smart-strategy-demo/issues)
- 发起 [Discussion](https://github.com/your-repo/nestjs-smart-strategy-demo/discussions)
- 联系项目维护者

---

⭐ 如果这个项目对您有帮助，请给我们一个 Star！