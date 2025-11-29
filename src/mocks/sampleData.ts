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
    description: 'Hoodies, tour uniforms, and collab merch in one place.',
    heroImage: 'https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?auto=format&fit=crop&w=800&q=80',
    level: 2,
    tags: ['Merch', 'Uniform'],
  },
  {
    id: 'needles',
    name: 'Needles',
    description: 'Full Round Liner, Magnum, and Bugpin assortment.',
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
    description: 'Machines, pigments, and power modules.',
    heroImage: 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=800&q=80',
    level: 2,
    tags: ['Machines', 'Inks'],
  },
  {
    id: 'aftercare',
    name: 'Aftercare',
    description: 'Balms, dressings, and recovery films.',
    heroImage: 'https://images.unsplash.com/photo-1522335789203-aabd1fc54bc9?auto=format&fit=crop&w=800&q=80',
    level: 2,
  },
  {
    id: 'studio-hygiene',
    name: 'Studio Hygiene',
    description: 'Sprays, disposable aprons, and sheets to keep stations clean.',
    heroImage: 'https://images.unsplash.com/photo-1506126613408-eca07ce68773?auto=format&fit=crop&w=800&q=80',
    level: 2,
  },
  {
    id: 'power-light',
    name: 'Power & Lighting',
    description: 'Foot pedals, power supplies, and lighting kits.',
    heroImage: 'https://images.unsplash.com/photo-1520607162513-77705c0f0d4a?auto=format&fit=crop&w=800&q=80',
    level: 2,
  },
  {
    id: 'workstations',
    name: 'Workstations',
    description: 'Carts, tool stands, and trays for flexible stations.',
    heroImage: 'https://images.unsplash.com/photo-1481277542470-605612bd2d61?auto=format&fit=crop&w=800&q=80',
    level: 2,
  },
  {
    id: 'pigments',
    name: 'Pigments Lab',
    description: 'Core palette plus special drops.',
    heroImage: 'https://images.unsplash.com/photo-1503602642458-232111445657?auto=format&fit=crop&w=800&q=80',
    level: 2,
  },
  {
    id: 'stencils',
    name: 'Stencil & Sketch',
    description: 'Tracing paper, transfer sheets, and custom molds.',
    heroImage: 'https://images.unsplash.com/photo-1500530855697-b586d89ba3ee?auto=format&fit=crop&w=800&q=80',
    level: 2,
  },
  {
    id: 'packaging',
    name: 'Packaging',
    description: 'Mailers, boxes, and thank-you cards for a consistent experience.',
    heroImage: 'https://images.unsplash.com/photo-1524504388940-b1c1722653e1?auto=format&fit=crop&w=800&q=80',
    level: 2,
  },
  {
    id: 'education',
    name: 'Education',
    description: 'Courses, practice skins, and pattern tools for newcomers.',
    heroImage: 'https://images.unsplash.com/photo-1503676260728-1c00da094a0b?auto=format&fit=crop&w=800&q=80',
    level: 2,
  },
  {
    id: 'limited',
    name: 'Limited Drops',
    description: 'Limited tour exclusives and crossover collabs.',
    heroImage: 'https://images.unsplash.com/photo-1498050108023-c5249f4df085?auto=format&fit=crop&w=800&q=80',
    level: 2,
  },
];
