import type { ZoneId } from '../lib/store';

/**
 * Схема кампуса для карты инцидентов.
 * Координаты заданы в viewBox 720x460, это условная, а не географическая
 * расстановка корпусов: на демо важнее читаемость зон, чем план БТИ.
 */

export type ZoneShape = {
  id: ZoneId;
  label: string;
  short: string;
  kind: 'building' | 'outdoor' | 'road';
  x: number;
  y: number;
  w: number;
  h: number;
};

export const ZONES: ZoneShape[] = [
  { id: 'gate', label: 'Главный вход', short: 'Вход', kind: 'outdoor', x: 40, y: 340, w: 130, h: 80 },
  { id: 'main', label: 'Главный корпус', short: 'Главкорпус', kind: 'building', x: 60, y: 120, w: 250, h: 180 },
  { id: 'lab', label: 'Лабораторный корпус', short: 'Лабы', kind: 'building', x: 340, y: 60, w: 200, h: 140 },
  { id: 'canteen', label: 'Столовая', short: 'Столовая', kind: 'building', x: 340, y: 230, w: 130, h: 90 },
  { id: 'sport', label: 'Спортзал', short: 'Спорт', kind: 'building', x: 560, y: 60, w: 120, h: 120 },
  { id: 'dorm', label: 'Общежитие', short: 'Общага', kind: 'building', x: 490, y: 230, w: 190, h: 120 },
  { id: 'parking', label: 'Парковка', short: 'Парковка', kind: 'outdoor', x: 220, y: 340, w: 240, h: 80 },
  { id: 'park', label: 'Парк за кампусом', short: 'Парк', kind: 'road', x: 40, y: 440, w: 640, h: 0 },
];

export const PARK_NOTE = 'Парк и остановка за периметром: там камеры не смотрят на кампус, и это отдельная зона риска вечером.';

export function zoneById(id: ZoneId): ZoneShape {
  return ZONES.find((z) => z.id === id) ?? ZONES[1];
}

/**
 * Точка внутри зоны. Инциденты в одной зоне раскладываются сеткой 3x3,
 * иначе две соседние заявки сливаются в одно пятно и на защите выглядит
 * будто данных меньше, чем есть.
 */
export function dotFor(zone: ZoneId, index: number): { cx: number; cy: number } {
  const z = zoneById(zone);
  const col = index % 3;
  const row = Math.floor(index / 3) % 3;
  if (z.h === 0) return { cx: z.x + 40 + col * 190 + row * 8, cy: 452 };
  const stepX = Math.max(24, Math.floor((z.w - 40) / 3));
  const stepY = Math.max(24, Math.floor((z.h - 46) / 3));
  return { cx: z.x + 26 + col * stepX, cy: z.y + 40 + row * stepY };
}
