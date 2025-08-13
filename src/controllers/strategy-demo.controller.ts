import { Controller, Get, Req } from '@nestjs/common';
import { Request } from 'express';
import { StrategyDemoService } from '../services/strategy-demo.service';

@Controller('api/v1')
export class StrategyDemoController {
  constructor(private readonly strategyDemoService: StrategyDemoService) {}

  /**
   * 获取链信息 - 智能策略路由
   * 不同客户端会自动使用不同的策略实现
   */
  @Get('getchaininfo')
  async getChainInfo(@Req() request: Request) {
    return this.strategyDemoService.getChainInfo(request);
  }

  /**
   * 获取代币信息 - 智能策略路由
   */
  @Get('gettokeninfo')
  async getTokenInfo(@Req() request: Request) {
    return this.strategyDemoService.getTokenInfo(request);
  }

  /**
   * 获取交易历史 - 智能策略路由
   */
  @Get('gettransactionhistory')
  async getTransactionHistory(@Req() request: Request) {
    return this.strategyDemoService.getTransactionHistory(request);
  }

  /**
   * 获取策略调试信息 - 查看当前请求使用的策略
   */
  @Get('debug/strategy')
  async getStrategyDebugInfo(@Req() request: Request) {
    return this.strategyDemoService.getStrategyDebugInfo(request);
  }
}
