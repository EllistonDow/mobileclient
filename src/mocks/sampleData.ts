export type SampleCategory = {
  id: string;
  name: string;
  description?: string;
  heroImage?: string;
  level?: number;
  tags?: string[];
  children?: SampleCategory[];
};

export const sampleCategories: SampleCategory[] = [
  {
    id: 'apparel',
    name: 'Apparel',
    description: '连帽衫、展会制服、联名周边一站式备货。',
    heroImage: 'https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?auto=format&fit=crop&w=800&q=80',
    level: 2,
    tags: ['Merch', 'Uniform'],
  },
  {
    id: 'needles',
    name: 'Needles',
    description: 'Round Liner / Magnum / Bugpin 系列齐全。',
    heroImage: 'https://images.unsplash.com/photo-1514996937319-344454492b37?auto=format&fit=crop&w=800&q=80',
    level: 2,
    tags: ['RL', 'RM'],
    children: [
      { id: 'needles-rl', name: 'Round Liner', level: 3 },
      { id: 'needles-rm', name: 'Magnum Curved', level: 3 },
    ],
  },
  {
    id: 'equipment',
    name: 'Equipment',
    description: '机器、颜料、电源模组等核心硬件。',
    heroImage: 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=800&q=80',
    level: 2,
    tags: ['Machines', 'Inks'],
  },
  {
    id: 'aftercare',
    name: 'Aftercare',
    description: '修复膏、敷料、贴膜一次备齐。',
    heroImage: 'https://images.unsplash.com/photo-1522335789203-aabd1fc54bc9?auto=format&fit=crop&w=800&q=80',
    level: 2,
  },
  {
    id: 'studio-hygiene',
    name: 'Studio Hygiene',
    description: '喷雾、一次性围裙、床单保持工作区洁净。',
    heroImage: 'https://images.unsplash.com/photo-1506126613408-eca07ce68773?auto=format&fit=crop&w=800&q=80',
    level: 2,
  },
  {
    id: 'power-light',
    name: 'Power & Lighting',
    description: '脚踏、电源盒、补光灯等稳定输出。',
    heroImage: 'https://images.unsplash.com/photo-1520607162513-77705c0f0d4a?auto=format&fit=crop&w=800&q=80',
    level: 2,
  },
  {
    id: 'workstations',
    name: 'Workstations',
    description: '推车、工具架、收纳托盘构建灵活工位。',
    heroImage: 'https://images.unsplash.com/photo-1481277542470-605612bd2d61?auto=format&fit=crop&w=800&q=80',
    level: 2,
  },
  {
    id: 'pigments',
    name: 'Pigments Lab',
    description: '通用色 + 限定色调色实验室。',
    heroImage: 'https://images.unsplash.com/photo-1503602642458-232111445657?auto=format&fit=crop&w=800&q=80',
    level: 2,
  },
  {
    id: 'stencils',
    name: 'Stencil & Sketch',
    description: '描图纸、Transfer、定制模具。',
    heroImage: 'https://images.unsplash.com/photo-1500530855697-b586d89ba3ee?auto=format&fit=crop&w=800&q=80',
    level: 2,
  },
  {
    id: 'packaging',
    name: 'Packaging',
    description: '邮袋、纸箱、感谢卡维持统一品牌体验。',
    heroImage: 'https://images.unsplash.com/photo-1524504388940-b1c1722653e1?auto=format&fit=crop&w=800&q=80',
    level: 2,
  },
  {
    id: 'education',
    name: 'Education',
    description: '课程、练习皮、打版工具支持新人上手。',
    heroImage: 'https://images.unsplash.com/photo-1503676260728-1c00da094a0b?auto=format&fit=crop&w=800&q=80',
    level: 2,
  },
  {
    id: 'limited',
    name: 'Limited Drops',
    description: '巡展限定、跨界联名实时更新。',
    heroImage: 'https://images.unsplash.com/photo-1498050108023-c5249f4df085?auto=format&fit=crop&w=800&q=80',
    level: 2,
  },
];
