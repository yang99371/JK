import { aiTripSchema, type AiTripPayload } from './schema';
import type { GenerateInput } from './types';

const ARK_URL = 'https://ark.cn-beijing.volces.com/api/v3/chat/completions';

const SYSTEM_PROMPT = `你是资深旅行规划师，请根据用户条件输出一份可直接执行的行程。
硬性要求：
1. 只输出一个 JSON 对象，第一个字符必须是左花括号，最后一个字符必须是右花括号；
2. 不要输出 markdown 代码块标记，不要输出任何解释文字、前言或结尾说明；
3. 结构固定为 {"title":"","summary":"","days":[{"day":1,"theme":"","items":[{"time":"09:00","title":"","location":"","activity":"","cost":0,"tip":""}]}],"budget":{"transport":0,"hotel":0,"food":0,"ticket":0,"other":0,"total":0},"tips":[]}；
4. 每天给 4 到 6 个安排，必须包含交通衔接和用餐，禁止出现"自由活动一整天"这类空项；
5. cost 为该项人均预估花费的整数，单位元；budget 各分项为整趟行程总花费估算；
6. 内容要贴合目的地真实存在的景点、街区或餐饮类型，不要编造不存在的地标。`;

function buildUserPrompt(input: GenerateInput) {
  const tags = input.tags.length > 0 ? input.tags.join('、') : '无特别偏好';
  return [
    `目的地：${input.destination}`,
    `出发日期：${input.startDate}`,
    `行程天数：${input.days} 天`,
    `出行人数：${input.people} 人`,
    `总预算：约 ${input.budget} 元（人均 ${Math.round(input.budget / input.people)} 元）`,
    `偏好标签：${tags}`,
    `补充要求：${input.preferences?.trim() || '无'}`,
    `请输出 ${input.days} 天的完整行程 JSON。`,
  ].join('\n');
}

// 模型常把 JSON 包在 ```json 代码块里，直接 JSON.parse 会失败，先剥离标记再截取首尾花括号
function extractJson(raw: string): string {
  let text = raw.trim();
  if (text.startsWith('```')) {
    text = text.replace(/^```[a-zA-Z]*\s*/, '').replace(/```$/, '').trim();
  }
  const start = text.indexOf('{');
  const end = text.lastIndexOf('}');
  if (start >= 0 && end > start) {
    text = text.slice(start, end + 1);
  }
  return text;
}

async function callArk(input: GenerateInput, extraHint = ''): Promise<AiTripPayload> {
  const apiKey = process.env.ARK_API_KEY;
  const modelId = process.env.ARK_MODEL_ID;
  if (!apiKey || !modelId) {
    throw new Error('ARK_NOT_CONFIGURED');
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 55000);

  try {
    const res = await fetch(ARK_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: modelId,
        messages: [
          { role: 'system', content: SYSTEM_PROMPT },
          { role: 'user', content: buildUserPrompt(input) + extraHint },
        ],
        temperature: 0.7,
        max_tokens: 3500,
      }),
      signal: controller.signal,
    });

    if (res.status === 401 || res.status === 403) throw new Error('ARK_UNAUTHORIZED');
    if (res.status === 429) throw new Error('ARK_RATE_LIMIT');
    if (!res.ok) throw new Error(`ARK_HTTP_${res.status}`);

    const json = (await res.json()) as {
      choices?: { message?: { content?: string } }[];
    };
    const content = json.choices?.[0]?.message?.content ?? '';
    if (!content) throw new Error('ARK_EMPTY');

    const parsed = JSON.parse(extractJson(content));
    return aiTripSchema.parse(parsed);
  } finally {
    clearTimeout(timer);
  }
}

// 生成入口：解析或结构校验失败时自动重试一次，两次都失败则抛出交给上层降级
export async function generateTrip(input: GenerateInput): Promise<AiTripPayload> {
  try {
    return await callArk(input);
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    if (message === 'ARK_NOT_CONFIGURED' || message === 'ARK_UNAUTHORIZED') {
      throw err;
    }
    return await callArk(input, '\n上一次输出不是合法 JSON，请只输出 JSON，不要任何多余文字。');
  }
}
