export const catalog = {
  chair: { label: 'Chair', width: 0.55, depth: 0.55, height: 0.85, color: '#bd7656' },
  table: { label: 'Table', width: 1.4, depth: 0.8, height: 0.75, color: '#a58055' },
  appliance: { label: 'Appliance', width: 0.65, depth: 0.65, height: 1.1, color: '#698b88' },
} as const

export type CatalogItem = keyof typeof catalog
export type Placement = {
  id: string
  catalogId: CatalogItem
  assetVersion: 1
  x: number
  z: number
  width: number
  depth: number
  rotation: number
}
export type Room = {
  id: string
  name: string
  width: number
  depth: number
  height: number
  items: Placement[]
}
export type Layout = {
  version: 1
  id: string
  floors: { id: string; name: string; rooms: Room[] }[]
}

export function extendsPastWall(room: Room, item: Placement) {
  const radians = item.rotation * Math.PI / 180
  const cosine = Math.cos(radians)
  const sine = Math.sin(radians)
  const tolerance = 0.0001
  return [[0, 0], [item.width, 0], [0, item.depth], [item.width, item.depth]].some(([x, z]) => {
    const roomX = item.x + x * cosine - z * sine
    const roomZ = item.z + x * sine + z * cosine
    return roomX < -tolerance || roomZ < -tolerance || roomX > room.width + tolerance || roomZ > room.depth + tolerance
  })
}

export function createRoom(name: string): Room {
  return { id: crypto.randomUUID(), name, width: 5, depth: 4, height: 2.6, items: [] }
}

export function createLayout(): Layout {
  return {
    version: 1,
    id: crypto.randomUUID(),
    floors: [{ id: crypto.randomUUID(), name: 'Ground floor', rooms: [createRoom('Living room')] }],
  }
}

const storageKey = 'home-memory:layout:v1'

export function readLayout(): Layout {
  const value = localStorage.getItem(storageKey)
  if (!value) return createLayout()
  const layout: Layout = JSON.parse(value)
  if (layout.version !== 1 || !layout.floors[0]?.rooms[0]) {
    throw new Error('This saved layout could not be opened.')
  }
  return layout
}

export function saveLayout(layout: Layout) {
  localStorage.setItem(storageKey, JSON.stringify(layout))
}
