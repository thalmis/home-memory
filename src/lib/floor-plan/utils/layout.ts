import type { Layout, Placement, Room, RoomType } from '../types/layout'

export const catalog = {
  chair: { label: 'Chair', width: 0.55, depth: 0.55, height: 0.85 },
  table: { label: 'Table', width: 1.4, depth: 0.8, height: 0.75 },
  appliance: { label: 'Appliance', width: 0.65, depth: 0.65, height: 1.1 },
} as const

export const roomTypes = {
  living: { label: 'Living room', width: 4.5, depth: 3.5 },
  bedroom: { label: 'Bedroom', width: 4, depth: 3.5 },
  kitchen: { label: 'Kitchen', width: 3.5, depth: 3 },
  study: { label: 'Study', width: 3, depth: 3 },
} as const

export function floorBounds(rooms: Room[]) {
  return {
    left: Math.min(0, ...rooms.map(room => room.x)),
    top: Math.min(0, ...rooms.map(room => room.z)),
    right: Math.max(1, ...rooms.map(room => room.x + room.width)),
    bottom: Math.max(1, ...rooms.map(room => room.z + room.depth)),
  }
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

export function createRoom(type: RoomType, x = 0, z = 0): Room {
  const { label, ...shape } = roomTypes[type]
  return { id: crypto.randomUUID(), name: label, x, z, ...shape, height: 2.6, kind: type, items: [] }
}

export function createLayout(): Layout {
  const living = createRoom('living')
  const bedroom = createRoom('bedroom', living.width)
  const kitchen = createRoom('kitchen', 0, living.depth)
  const study = { ...createRoom('study', kitchen.width, living.depth), width: 5 }
  return {
    version: 1,
    id: crypto.randomUUID(),
    floors: [{ id: crypto.randomUUID(), name: 'Ground floor', rooms: [living, bedroom, kitchen, study] }],
  }
}

type LegacyRoom = Omit<Room, 'kind'> & { kind?: RoomType; color?: string }
type LegacyFloor = Omit<Layout['floors'][number], 'rooms'> & { rooms: LegacyRoom[] }

// These values identify room presets in layouts saved before themes.
const legacyRoomKinds: Record<string, RoomType> = {
  '#eee4d4': 'living',
  '#e4eadf': 'bedroom',
  '#dfe9e9': 'kitchen',
  '#efe2dc': 'study',
}

const storageKey = 'home-memory:layout:v1'

export function readLayout(): Layout {
  const value = localStorage.getItem(storageKey)
  if (!value) return createLayout()
  const layout = JSON.parse(value) as Omit<Layout, 'floors'> & { floors: LegacyFloor[] }
  if (layout.version !== 1 || !layout.floors[0]) {
    throw new Error('This saved layout could not be opened.')
  }
  return { ...layout, floors: layout.floors.map(floor => {
    let nextX = 0
    return { ...floor, rooms: floor.rooms.map(({ color, ...room }) => {
      const kind = room.kind ?? (color ? legacyRoomKinds[color] : undefined) ?? 'living'
      const migrated = { ...room, x: room.x ?? nextX, z: room.z ?? 0, kind }
      nextX = Math.max(nextX, migrated.x + migrated.width)
      return migrated
    }) }
  }) }
}

export function saveLayout(layout: Layout) {
  localStorage.setItem(storageKey, JSON.stringify(layout))
}
