# NestJS 智能策略模式演示

这个项目展示了如何在 NestJS 中实现一个智能的策略模式系统，通过装饰器和反射机制实现自动策略发现和路由。

## 🎯 解决的问题

在实际开发中，我们经常遇到这样的场景：
- 同一个 API 接口需要为不同的客户端（App、Web、插件）提供服务
- 不同客户端可能需要不同的业务逻辑实现
- 希望保持 API 路径的一致性，但能够根据客户端自动选择合适的实现

**传统解决方案的问题：**
```typescript
// ❌ 传统方式：在控制器中写大量 if-else
@Get('getchaininfo')
async getChainInfo(@Req() request: Request) {
  const clientType = request.headers['x-client-type'];
  
  if (clientType === 'web') {
    // Web 端逻辑
    return this.webService.getChainInfo(request);
  } else if (clientType === 'app') {
    // App 端逻辑
    return this.appService.getChainInfo(request);
  } else {
    // 默认逻辑
    return this.commonService.getChainInfo(request);
  }
}
```

**我们的智能策略模式解决方案：**
```typescript
// ✅ 智能策略模式：自动路由
@Get('getchaininfo')
async getChainInfo(@Req() request: Request) {
  return this.strategyService.getChainInfo(request); // 自动选择策略
}
```

## 🏗️ 系统架构

### 核心组件

1. **策略装饰器** (`@Strategy`, `@StrategyMethod`)
   - 自动标记策略类和方法
   - 支持元数据驱动的策略注册

2. **智能策略工厂** (`SmartStrategyFactory`)
   - 自动发现和注册策略
   - 智能方法路由和回退机制

3. **客户端检测中间件** (`ClientDetectionMiddleware`)
   - 自动识别客户端类型
   - 记录请求日志和调试信息

4. **策略实现类**
   - 只需实现需要定制的方法
   - 未实现的方法自动回退到通用策略

### 架构流程图

```
请求 → 中间件检测客户端 → 策略工厂选择策略 → 执行业务逻辑 → 返回结果
  ↓           ↓                    ↓              ↓           ↓
HTTP    ClientDetection    SmartStrategy    Strategy      Response
Request  Middleware        Factory          Classes
```

## 🚀 快速开始

### 1. 安装和启动
```bash
# 安装依赖
npm install

# 启动开发服务器
npm run start:dev
```

### 2. 测试 API

#### 基础测试
```bash
# 测试服务是否启动
curl http://localhost:3000

# 查看策略注册情况
curl -H "x-client-type: web" http://localhost:3000/api/v1/debug/strategy
```

#### 场景测试

**场景 1: 链信息获取**
```bash
# App 客户端 - 使用通用策略（AppStrategy 未实现此方法）
curl -H "x-client-type: app" http://localhost:3000/api/v1/getchaininfo

# Web 客户端 - 使用定制策略（WebStrategy 实现了此方法）
curl -H "x-client-type: web" \
     -H "x-user-region: CN" \
     -H "x-user-tier: premium" \
     http://localhost:3000/api/v1/getchaininfo

# Plugin 客户端 - 使用通用策略
curl -H "x-client-type: plugin" \
     -H "x-extension-id: chrome-ext-123" \
     http://localhost:3000/api/v1/getchaininfo
```

**场景 2: 代币信息获取**
```bash
# App 客户端 - 使用 App 特定策略
curl -H "x-client-type: app" http://localhost:3000/api/v1/gettokeninfo

# Web 客户端 - 使用 Web 特定策略
curl -H "x-client-type: web" \
     -H "x-user-tier: premium" \
     http://localhost:3000/api/v1/gettokeninfo

# Plugin 客户端 - 回退到通用策略
curl -H "x-client-type: plugin" http://localhost:3000/api/v1/gettokeninfo
```

**场景 3: 交易历史获取**
```bash
# Plugin 客户端 - 只有 Plugin 实现了此方法
curl -H "x-client-type: plugin" \
     -H "x-extension-id: chrome-ext-123" \
     http://localhost:3000/api/v1/gettransactionhistory

# 其他客户端会返回错误（演示错误处理）
curl -H "x-client-type: app" http://localhost:3000/api/v1/gettransactionhistory
```

## 📋 策略实现详解

### 1. 通用策略 (CommonStrategy)
```typescript
@Injectable()
@Strategy([ClientType.DEFAULT])
export class CommonStrategy implements SmartStrategy {
  @StrategyMethod('getChainInfo')
  async getChainInfo(request: Request): Promise<any> {
    // 所有客户端的默认实现
  }
  
  @StrategyMethod('getTokenInfo')
  async getTokenInfo(request: Request): Promise<any> {
    // 通用代币信息
  }
}
```

### 2. App 策略 (AppStrategy)
```typescript
@Injectable()
@Strategy(ClientType.APP)
export class AppStrategy implements SmartStrategy {
  // 注意：没有实现 getChainInfo，会自动回退到 CommonStrategy
  
  @StrategyMethod('getTokenInfo')
  async getTokenInfo(request: Request): Promise<any> {
    // App 端特有的代币列表和功能
    return {
      tokens: [...],
      mobileOptimized: true,
      features: ['quick-send', 'scan-qr', 'offline-mode']
    };
  }
}
```

### 3. Web 策略 (WebStrategy)
```typescript
@Injectable()
@Strategy(ClientType.WEB)
export class WebStrategy implements SmartStrategy {
  @StrategyMethod('getChainInfo')
  async getChainInfo(request: Request): Promise<any> {
    // Web 端的定制化逻辑
    const userRegion = request.headers['x-user-region'];
    const userTier = request.headers['x-user-tier'];
    
    // 根据地区和用户等级返回不同的配置
  }
  
  @StrategyMethod('getTokenInfo')
  async getTokenInfo(request: Request): Promise<any> {
    // Web 端根据用户等级返回不同代币
  }
}
```

### 4. Plugin 策略 (PluginStrategy)
```typescript
@Injectable()
@Strategy(ClientType.PLUGIN)
export class PluginStrategy implements SmartStrategy {
  // 注意：只实现了 getTransactionHistory
  
  @StrategyMethod('getTransactionHistory')
  async getTransactionHistory(request: Request): Promise<any> {
    // 插件专有功能
    return {
      transactions: [...],
      browserOptimized: true,
      features: ['dapp-integration', 'cross-site-tracking']
    };
  }
}
```

## 🎨 智能路由逻辑

系统的核心逻辑如下：

```typescript
async callMethod(methodName: string, request: Request): Promise<any> {
  const clientType = this.detectClientType(request);
  
  // 1. 尝试获取特定客户端策略
  const strategy = this.strategies.get(clientType)?.strategy;
  
  // 2. 检查是否实现了目标方法
  if (strategy && this.hasMethod(strategy, methodName)) {
    return await strategy[methodName](request);
  }
  
  // 3. 回退到通用策略
  if (this.commonStrategy && this.hasMethod(this.commonStrategy, methodName)) {
    return await this.commonStrategy[methodName](request);
  }
  
  // 4. 抛出错误
  throw new Error(`方法 ${methodName} 在任何策略中都未实现`);
}
```

## 🔧 如何扩展

### 添加新的客户端类型

1. **扩展客户端类型枚举**
```typescript
// src/interfaces/chain-info-strategy.interface.ts
export enum ClientType {
  APP = 'app',
  PLUGIN = 'plugin', 
  WEB = 'web',
  DESKTOP = 'desktop', // 新增
  DEFAULT = 'default'
}
```

2. **创建新策略类**
```typescript
// src/strategies/desktop.strategy.ts
@Injectable()
@Strategy(ClientType.DESKTOP)
export class DesktopStrategy implements SmartStrategy {
  @StrategyMethod('getChainInfo')
  async getChainInfo(request: Request): Promise<any> {
    // 桌面端特有逻辑
  }
}
```

3. **注册到模块**
```typescript
// src/app.module.ts
@Module({
  providers: [
    // 其他策略...
    DesktopStrategy, // 自动发现和注册
  ],
})
export class AppModule {}
```

### 添加新的业务方法

1. **在策略类中实现**
```typescript
@StrategyMethod('getUserProfile')
async getUserProfile(request: Request): Promise<any> {
  // 业务逻辑实现
}
```

2. **在服务中添加调用方法**
```typescript
async getUserProfile(request: Request): Promise<any> {
  return this.strategyFactory.callMethod('getUserProfile', request);
}
```

3. **在控制器中添加端点**
```typescript
@Get('getuserprofile')
async getUserProfile(@Req() request: Request) {
  return this.strategyService.getUserProfile(request);
}
```

## 📊 日志和调试

### 启动日志示例
```
[SmartStrategyFactory] 开始自动发现策略...
[SmartStrategyFactory] 注册通用策略: CommonStrategy
[SmartStrategyFactory] 注册策略: CommonStrategy -> default, 实现方法: [getChainInfo, getTokenInfo]
[SmartStrategyFactory] 注册策略: AppStrategy -> app, 实现方法: [getTokenInfo]
[SmartStrategyFactory] 注册策略: PluginStrategy -> plugin, 实现方法: [getTransactionHistory]
[SmartStrategyFactory] 注册策略: WebStrategy -> web, 实现方法: [getChainInfo, getTokenInfo]
[SmartStrategyFactory] 策略发现完成，共注册 4 个策略
```

### 请求处理日志
```
[ClientDetectionMiddleware] Request from web client
[SmartStrategyFactory] 使用 web 策略调用 getChainInfo
```

### 调试端点
```bash
# 获取当前策略注册信息
curl -H "x-client-type: web" http://localhost:3000/api/v1/debug/strategy
```

## 🎯 最佳实践

### 1. 策略设计原则
- **单一职责**：每个策略只处理特定客户端的逻辑
- **开闭原则**：通过装饰器扩展，无需修改现有代码
- **依赖倒置**：依赖抽象接口，不依赖具体实现

### 2. 方法实现建议
- **优先实现通用策略**：确保所有方法都有默认实现
- **按需覆盖**：只在特定策略中实现需要定制的方法
- **保持接口一致**：所有策略的同名方法应返回兼容的数据结构

### 3. 错误处理
- **方法未实现**：会抛出明确的错误信息
- **策略未找到**：自动回退到通用策略
- **参数验证**：在各策略中进行必要的参数检查

## 🚀 生产环境注意事项

1. **性能优化**
   - 策略实例在启动时创建，运行时无额外开销
   - 使用 Map 进行 O(1) 策略查找
   - 避免在热路径中使用反射

2. **监控和日志**
   - 记录策略选择决策过程
   - 监控各策略的使用频率
   - 设置异常告警

3. **安全考虑**
   - 验证客户端类型标识的合法性
   - 对敏感操作进行额外权限检查
   - 避免在策略中泄露敏感信息

这个智能策略模式的实现展示了如何用优雅的方式解决多客户端服务的复杂性，既保持了代码的可维护性，又提供了足够的灵活性来应对不同的业务需求。