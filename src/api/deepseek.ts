// Generic OpenAI-compatible chat completions client.
// Defaults to DeepSeek (https://api-docs.deepseek.com/), but the caller can
// provide any baseURL/model/apiKey that follows the OpenAI Chat Completions
// spec (OpenAI, DeepSeek, Moonshot, Zhipu, etc.).

export interface BookLookupResult {
  author: string;
  publisher: string;
  summary: string;
  category: string;
}

export interface TitleRecognitionResult {
  title: string;
}

export interface AiConfig {
  baseURL: string;
  apiKey: string;
  model: string;
}

export const DEEPSEEK_PRESET: AiConfig = {
  baseURL: 'https://api.deepseek.com',
  apiKey: '',
  model: 'deepseek-chat'
};

const BOOK_LOOKUP_PROMPT = `你是一位图书元数据助手。根据用户提供的书名（与可选的 ISBN/作者），尽可能准确地返回该书的作者、出版社、概要、学科分类。
- 概要：100-200 字，描述这本书的核心内容与阅读价值，避免剧透。
- 学科分类：必须是以下之一：文学、艺术、历史、经管、物理学、科普、哲学、其他。
- 出版社：若不确定，填"未知出版社"。
- 如果你完全不知道这本书，author 填"未知作者"，summary 简要说明"暂无简介信息"。
- 严格只返回 JSON，不要任何额外文字、解释或代码块标记。`;

const TITLE_RECOGNITION_PROMPT = `你是图书封面识别助手。请从用户提供的照片中识别最可能的书名，只返回 JSON。
- 优先识别封面正中央、字号最大、最像正式书名的文本。
- 忽略作者名、出版社名、腰封宣传语、价格贴纸和背景杂物。
- 如果照片里有多本书，只返回最清晰、最居中的那一本书名。
- 如果无法可靠识别，返回 {"title": ""}。
- 严格只返回 JSON，不要附加解释。`;

function buildBookLookupPrompt(title: string, isbn?: string): string {
  const parts: string[] = [`书名：${title.trim()}`];
  if (isbn && isbn.trim()) parts.push(`ISBN：${isbn.trim()}`);
  parts.push('请返回 JSON，字段：author, publisher, summary, category。');
  return parts.join('\n');
}

function stripJsonFence(content: string): string {
  return content.replace(/^```(?:json)?\s*/i, '').replace(/```\s*$/i, '').trim();
}

function extractJson(content: string): BookLookupResult {
  const parsed = JSON.parse(stripJsonFence(content));
  return {
    author: String(parsed.author ?? '未知作者').slice(0, 200),
    publisher: String(parsed.publisher ?? '未知出版社').slice(0, 200),
    summary: String(parsed.summary ?? '暂无简介信息').slice(0, 800),
    category: String(parsed.category ?? '其他').slice(0, 40)
  };
}

function extractTitleJson(content: string): TitleRecognitionResult {
  const parsed = JSON.parse(stripJsonFence(content));
  return {
    title: String(parsed.title ?? '').trim().slice(0, 200)
  };
}

function normalizeBaseURL(baseURL: string): string {
  let url = baseURL.trim().replace(/\/+$/, '');
  if (!/\/chat\/completions$/i.test(url)) {
    url += '/chat/completions';
  }
  return url;
}

function assertConfig(config: AiConfig) {
  const apiKey = (config.apiKey ?? '').trim();
  if (!apiKey) {
    throw new Error('请先在「我的 → AI 模型配置」中填入 API Key 并保存。');
  }
  if (!config.baseURL?.trim()) {
    throw new Error('请先在「我的 → AI 模型配置」中填入服务地址 (Base URL)。');
  }
  if (!config.model?.trim()) {
    throw new Error('请先在「我的 → AI 模型配置」中填入模型名称。');
  }
  return apiKey;
}

async function requestJsonCompletion(config: AiConfig, body: unknown): Promise<string> {
  const apiKey = assertConfig(config);
  const endpoint = normalizeBaseURL(config.baseURL);
  const resp = await fetch(endpoint, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`
    },
    body: JSON.stringify(body)
  });

  if (!resp.ok) {
    const text = await resp.text().catch(() => '');
    throw new Error(`AI 请求失败 (${resp.status})：${text || resp.statusText}`);
  }

  const data = await resp.json();
  const content: string | undefined = data?.choices?.[0]?.message?.content;
  if (!content) {
    throw new Error('AI 返回内容为空。');
  }
  return content;
}

export async function lookupBookByAI(
  config: AiConfig,
  title: string,
  isbn?: string
): Promise<BookLookupResult> {
  const content = await requestJsonCompletion(config, {
    model: config.model.trim(),
    messages: [
      { role: 'system', content: BOOK_LOOKUP_PROMPT },
      { role: 'user', content: buildBookLookupPrompt(title, isbn) }
    ],
    response_format: { type: 'json_object' },
    temperature: 0.3
  });

  return extractJson(content);
}

export async function recognizeBookTitleFromImage(
  config: AiConfig,
  imageDataUrl: string
): Promise<TitleRecognitionResult> {
  const content = await requestJsonCompletion(config, {
    model: config.model.trim(),
    messages: [
      { role: 'system', content: TITLE_RECOGNITION_PROMPT },
      {
        role: 'user',
        content: [
          { type: 'text', text: '请识别这张书封面照片中的书名。' },
          {
            type: 'image_url',
            image_url: {
              url: imageDataUrl
            }
          }
        ]
      }
    ],
    response_format: { type: 'json_object' },
    temperature: 0.1
  });

  return extractTitleJson(content);
}
