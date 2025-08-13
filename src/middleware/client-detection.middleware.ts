import { Injectable, NestMiddleware, Logger } from '@nestjs/common';
import { Request, Response, NextFunction } from 'express';
import { SmartStrategyFactory } from '../factories/smart-strategy.factory';

// 扩展 Request 接口以包含客户端信息
declare global {
  namespace Express {
    interface Request {
      clientType?: string;
      strategyContext?: any;
    }
  }
}

@Injectable()
export class ClientDetectionMiddleware implements NestMiddleware {
  private readonly logger = new Logger(ClientDetectionMiddleware.name);

  constructor(private readonly strategyFactory: SmartStrategyFactory) {}

  use(req: Request, res: Response, next: NextFunction) {
    // 检测客户端类型
    const clientType = this.strategyFactory.getDetectedClientType(req);

    // 将客户端类型添加到请求对象中
    req.clientType = clientType;

    // 记录请求信息（用于调试和监控）
    this.logger.log(`Request from ${clientType} client`, {
      path: req.path,
      method: req.method,
      userAgent: req.headers['user-agent'],
      clientHeaders: {
        'x-client-type': req.headers['x-client-type'],
        'x-extension-id': req.headers['x-extension-id'],
        'x-user-region': req.headers['x-user-region'],
        'x-user-tier': req.headers['x-user-tier'],
      },
    });

    // 为响应添加客户端类型标识
    res.setHeader('X-Detected-Client-Type', clientType);

    next();
  }
}
