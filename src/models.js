import animatedUrl from '../haval-ii-big-dog-2024/car_anim.glb?url'
import staticUrl from '../haval-ii-big-dog-2024/car.glb?url'
import originalUrl from '../haval-big-dog-2024-oil/car.glb?url'

export const models = [
  {
    id: 'haval-ii-big-dog-2024',
    name: '哈弗二代大狗', english: 'HAVAL BIG DOG II',
    url: animatedUrl, animated: true, poster: 'big-dog-ii',
    files: [
      { url: animatedUrl, size: '19.4 MB', name: '动画版', suffix: '-anim' },
      { url: staticUrl, size: '17.9 MB', name: '静态版', suffix: '' },
    ],
    stats: { '三角面': '292,955', '网格': '120', '材质': '38', '动画': '50 段' },
  },
  {
    id: 'haval-big-dog-2024-oil',
    name: '哈弗大狗', english: 'HAVAL BIG DOG',
    url: originalUrl, animated: false, poster: 'big-dog',
    files: [{ url: originalUrl, size: '14.7 MB', name: '燃油版 · 静态模型', suffix: '' }],
    stats: { '三角面': '237,586', '网格': '102', '材质': '20', '动画': '无' },
  },
]

export const paints = [
  ['落日橙', '#ff6606', '#ff6419'],
  ['珠光白', '#ffffff', '#f3f3f0'],
  ['星云银', null, '#a0a5ac'],
  ['苔原绿', '#65725c', '#687562'],
  ['曜石黑', '#24252a', '#2d3036'],
]

export const views = [
  { label: '前侧视角', angle: .86, elevation: .15, distance: 10 },
  { label: '正面视角', angle: 0, elevation: .085, distance: 9.5 },
  { label: '侧面视角', angle: Math.PI / 2, elevation: .075, distance: 10.2 },
  { label: '后侧视角', angle: 2.3, elevation: .145, distance: 10 },
]

