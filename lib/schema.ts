import { z } from 'zod';

// 前端表单入参校验：目的地、天数、人数都有范围限制，防止构造异常请求打爆 AI 额度
export const generateInputSchema = z.object({
  destination: z.string().trim().min(1, '请填写目的地').max(20, '目的地不要超过 20 个字'),
  startDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, '出发日期格式不正确'),
  days: z.coerce.number().int().min(1, '至少 1 天').max(10, '最多 10 天'),
  people: z.coerce.number().int().min(1, '至少 1 人').max(10, '最多 10 人'),
  budget: z.coerce.number().int().min(0).max(1000000),
  tags: z.array(z.string().max(10)).max(8).default([]),
  preferences: z.string().max(200, '补充要求不要超过 200 字').optional().default(''),
});

export const tripItemSchema = z.object({
  time: z.string().max(20).default(''),
  title: z.string().max(60).default(''),
  location: z.string().max(80).default(''),
  activity: z.string().max(300).default(''),
  cost: z.coerce.number().min(0).default(0),
  tip: z.string().max(200).default(''),
});

export const aiTripSchema = z.object({
  title: z.string().min(1).max(60),
  summary: z.string().min(1).max(300),
  days: z
    .array(
      z.object({
        day: z.coerce.number().int().min(1),
        theme: z.string().max(60).default(''),
        items: z.array(tripItemSchema).min(1),
      })
    )
    .min(1),
  budget: z.object({
    transport: z.coerce.number().min(0),
    hotel: z.coerce.number().min(0),
    food: z.coerce.number().min(0),
    ticket: z.coerce.number().min(0),
    other: z.coerce.number().min(0),
    total: z.coerce.number().min(0),
  }),
  tips: z.array(z.string().max(200)).max(10).default([]),
});

export type AiTripPayload = z.infer<typeof aiTripSchema>;
