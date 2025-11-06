import type { AppConfig } from '../../types/app'
import VocabGameApp from './VocabGameApp'

export const vocabGameConfig: AppConfig = {
  id: 'vocab-game',
  name: '背单词挑战',
  description: '在60秒内尽可能多地答对单词释义，支持英↔中切换。',
  icon: '🧠',
  category: 'games',
  difficulty: 'easy',
  estimatedTime: 5,
  tags: ['英语', '单词', '学习', '游戏'],
  version: '1.0.0',
  author: 'AI课堂',
  component: VocabGameApp
}


