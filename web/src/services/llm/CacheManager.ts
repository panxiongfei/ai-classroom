interface CacheEntry {
  data: unknown
  timestamp: number
  ttl: number
}

export class LLMCacheManager {
  private static instance: LLMCacheManager
  private cache: Map<string, CacheEntry> = new Map()
  private maxSize: number = 100 // 最大缓存条目数

  private constructor() {}

  public static getInstance(): LLMCacheManager {
    if (!LLMCacheManager.instance) {
      LLMCacheManager.instance = new LLMCacheManager()
    }
    return LLMCacheManager.instance
  }

  public generateKey(messages: unknown[], options: unknown): string {
    try {
      const content = JSON.stringify({ messages, options })
      // 使用简单的哈希函数
      let hash = 0
      for (let i = 0; i < content.length; i++) {
        const char = content.charCodeAt(i)
        hash = (hash << 5) - hash + char
        hash |= 0 // Convert to 32bit integer
      }
      return `llm_cache_${hash}`
    } catch (e) {
      console.warn('Failed to generate cache key:', e)
      return ''
    }
  }

  public get(key: string): unknown | null {
    const entry = this.cache.get(key)
    if (!entry) return null

    // 检查TTL
    if (Date.now() - entry.timestamp > entry.ttl) {
      this.cache.delete(key)
      return null
    }

    return entry.data
  }

  public set(key: string, data: unknown, ttl: number = 3600 * 1000): void { // 默认1小时
    if (this.cache.size >= this.maxSize) {
      // 随机删除一个旧条目
      const oldestKey = this.cache.keys().next().value
      this.cache.delete(oldestKey)
    }

    const entry: CacheEntry = { data, timestamp: Date.now(), ttl }
    this.cache.set(key, entry)
  }

  public clear(): void {
    this.cache.clear()
  }
}

export default LLMCacheManager.getInstance()
