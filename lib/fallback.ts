import type { AiTripPayload } from './schema';
import type { GenerateInput } from './types';

// 兜底行程：AI 超时、额度用尽或输出异常时使用，保证页面不白屏、演示流程不中断
export function buildFallbackTrip(input: GenerateInput): AiTripPayload {
  const perDay = Math.max(1, Math.round(input.budget / Math.max(1, input.days)));
  const slots = [
    { time: '08:30', title: '早餐与出发准备', cost: Math.round(perDay * 0.08), tip: '就近解决早餐，避免为吃早饭绕远路' },
    { time: '09:30', title: `${input.destination}城市漫步`, cost: 0, tip: '优先步行或公共交通，减少打车开销' },
    { time: '12:00', title: '当地特色午餐', cost: Math.round(perDay * 0.2), tip: '避开景区门口餐厅，往街区里走两条街' },
    { time: '14:00', title: '核心景点游览', cost: Math.round(perDay * 0.25), tip: '提前查看是否需要预约入场' },
    { time: '18:30', title: '晚餐与夜间闲逛', cost: Math.round(perDay * 0.2), tip: '夜间注意返程交通末班时间' },
  ];

  const days = Array.from({ length: input.days }, (_, i) => ({
    day: i + 1,
    theme: i === 0 ? '抵达与适应' : i === input.days - 1 ? '收尾与返程' : '深度体验',
    items: slots.map((s, idx) => ({
      time: s.time,
      title: s.title,
      location: `${input.destination}（待补充具体地点）`,
      activity:
        i === 0 && idx === 0
          ? `抵达${input.destination}，办理入住并整理随身物品，随后按当天节奏安排游览。`
          : `按计划安排在${input.destination}的活动，可根据当天体力和天气灵活调整顺序。`,
      cost: s.cost,
      tip: s.tip,
    })),
  }));

  const total = input.budget;
  return {
    title: `${input.destination}${input.days}天行程（示例）`,
    summary: '示例行程，未调用 AI 生成。当前 AI 服务不可用，以下内容由系统按预算自动编排，可手动修改每一项。',
    days,
    budget: {
      transport: Math.round(total * 0.3),
      hotel: Math.round(total * 0.3),
      food: Math.round(total * 0.22),
      ticket: Math.round(total * 0.12),
      other: Math.round(total * 0.06),
      total,
    },
    tips: [
      '此为本地兜底方案，AI 服务恢复后重新生成即可获得真实规划',
      '出发前确认景点开放时间与预约要求',
      '随身携带身份证件与常用药品',
    ],
  };
}
