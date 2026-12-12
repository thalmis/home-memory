import type { catalog, roomTypes } from '../utils/layout'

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
  x: number
  z: number
  kind: RoomType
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

export type RoomType = keyof typeof roomTypes
export type Floor = Layout['floors'][number]

export type Selection = { roomId: string; itemId?: string } | null
