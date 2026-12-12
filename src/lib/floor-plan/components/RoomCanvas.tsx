import { useEffect, useMemo, useRef, useState } from 'react'
import type Konva from 'konva'
import { Group, Layer, Rect, Stage, Text, Transformer } from 'react-konva'
import { catalog, floorBounds, roomTypes } from '../utils/layout'
import type { CatalogItem, Placement, Room, RoomType, Selection } from '../types/layout'
import type { readPlanColors } from '../utils/plan-colors'

export const roomDragType = 'application/x-home-memory-room'
export const furnitureDragType = 'application/x-home-memory-item'

type Point = { x: number; z: number }

type Props = {
  colors: ReturnType<typeof readPlanColors>
  rooms: Room[]
  selection: Selection
  select: (selection: Selection) => void
  zoom: number
  fitKey: number
  editRoom: (id: string, change: Partial<Room>) => void
  editItem: (roomId: string, itemId: string, change: Partial<Placement>) => void
  addRoom: (type: RoomType, point: Point) => void
  addItem: (roomId: string, type: CatalogItem, point: Point) => void
  invalidDrop: () => void
}

const snap = (value: number) => Math.round(value * 4) / 4

export function FloorCanvas({ colors, rooms, selection, select, zoom, fitKey, editRoom, editItem, addRoom, addItem, invalidDrop }: Props) {
  const container = useRef<HTMLDivElement>(null)
  const layer = useRef<Konva.Layer>(null)
  const transformer = useRef<Konva.Transformer>(null)
  const [size, setSize] = useState({ width: 500, height: 560 })
  // Fit only on entry or when requested so editing never shifts the working coordinates.
  const [fit, setFit] = useState(() => floorBounds(rooms))
  const roomCountOnFit = useRef(rooms.length)
  const lastFit = useRef(fitKey)
  useEffect(() => {
    if (lastFit.current !== fitKey || (!roomCountOnFit.current && rooms.length)) {
      setFit(floorBounds(rooms))
      lastFit.current = fitKey
      roomCountOnFit.current = rooms.length
    }
  }, [rooms, fitKey])
  const spanX = Math.max(fit.right - fit.left, 8)
  const spanZ = Math.max(fit.bottom - fit.top, 6)
  const scale = Math.min((size.width - 40) / spanX, (size.height - 48) / spanZ) * zoom
  const left = size.width / 2 - (fit.left + fit.right) * scale / 2
  const top = size.height / 2 - (fit.top + fit.bottom) * scale / 2
  const selectedId = selection?.itemId ?? selection?.roomId
  const anchors = useMemo(() => ['top-center', 'middle-left', 'middle-right', 'bottom-center'], [])

  useEffect(() => {
    const element = container.current
    if (!element) return
    const observer = new ResizeObserver(([entry]) => {
      setSize({ width: Math.max(80, entry.contentRect.width), height: Math.max(100, entry.contentRect.height) })
    })
    observer.observe(element)
    return () => observer.disconnect()
  }, [])

  useEffect(() => {
    const target = layer.current?.findOne((node: Konva.Node) => node.id() === selectedId)
    transformer.current?.nodes(target ? [target] : [])
  }, [selectedId])

  function drop(event: React.DragEvent<HTMLDivElement>) {
    const type = event.dataTransfer.getData(roomDragType) as RoomType
    const furniture = event.dataTransfer.getData(furnitureDragType) as CatalogItem
    const bounds = event.currentTarget.getBoundingClientRect()
    const x = (event.clientX - bounds.left - event.currentTarget.clientLeft - left) / scale
    const z = (event.clientY - bounds.top - event.currentTarget.clientTop - top) / scale
    if (Object.hasOwn(roomTypes, type)) {
      event.preventDefault()
      addRoom(type, { x: snap(x - roomTypes[type].width / 2), z: snap(z - roomTypes[type].depth / 2) })
    } else if (Object.hasOwn(catalog, furniture)) {
      event.preventDefault()
      const room = [...rooms].reverse().find(room => x >= room.x && x <= room.x + room.width && z >= room.z && z <= room.z + room.depth)
      if (!room) return invalidDrop()
      addItem(room.id, furniture, { x: x - room.x - catalog[furniture].width / 2, z: z - room.z - catalog[furniture].depth / 2 })
    }
  }

  return (
    <div className="plan-canvas" ref={container}
      onDragOver={event => {
        if (event.dataTransfer.types.some(type => type === roomDragType || type === furnitureDragType)) event.preventDefault()
      }} onDrop={drop}>
      {!rooms.length && <p className="pointer-events-none absolute inset-0 grid place-items-center p-4 text-center">Add a room from the palette to start this floor.</p>}
      <Stage {...size} onPointerDown={event => {
        if (event.target === event.target.getStage()) select(null)
      }}>
        <Layer ref={layer}>
          {rooms.map(room => {
            const x = left + room.x * scale
            const y = top + room.z * scale
            const contentsId = 'contents-' + room.id
            const contents = () => layer.current?.findOne((node: Konva.Node) => node.id() === contentsId)
            return (
              <Group key={room.id}>
                <Rect id={room.id} x={x} y={y} width={room.width * scale} height={room.depth * scale}
                  fill={colors.rooms[room.kind]} stroke={colors.wall} strokeWidth={3}
                  draggable onPointerDown={() => select({ roomId: room.id })}
                  dragBoundFunc={position => ({
                    x: left + snap((position.x - left) / scale) * scale,
                    y: top + snap((position.y - top) / scale) * scale,
                  })}
                  onDragMove={event => contents()?.position(event.target.position())}
                  onDragEnd={event => {
                    contents()?.position(event.target.position())
                    editRoom(room.id, { x: snap((event.target.x() - left) / scale), z: snap((event.target.y() - top) / scale) })
                  }}
                  onTransformEnd={event => {
                    const node = event.target
                    const width = node.width() * node.scaleX()
                    const depth = node.height() * node.scaleY()
                    node.scale({ x: 1, y: 1 })
                    node.size({ width, height: depth })
                    editRoom(room.id, { x: (node.x() - left) / scale, z: (node.y() - top) / scale, width: width / scale, depth: depth / scale })
                  }} />
                <Group id={contentsId} x={x} y={y}>
                  <Text x={6} y={Math.max(4, room.depth * scale - 26)} width={Math.max(0, room.width * scale - 12)}
                    text={room.name} align="center" fontSize={13} fill={colors.label} listening={false} />
                  {room.items.map(item => (
                    <Rect key={item.id} id={item.id} x={item.x * scale} y={item.z * scale}
                      width={item.width * scale} height={item.depth * scale} rotation={item.rotation}
                      fill={colors.items[item.catalogId]} stroke={colors.itemOutline} strokeWidth={1} cornerRadius={3}
                      draggable onPointerDown={() => select({ roomId: room.id, itemId: item.id })}
                      onDragEnd={event => editItem(room.id, item.id, { x: event.target.x() / scale, z: event.target.y() / scale })}
                      onTransformEnd={event => {
                        const node = event.target
                        const width = node.width() * node.scaleX()
                        const depth = node.height() * node.scaleY()
                        node.scale({ x: 1, y: 1 })
                        node.size({ width, height: depth })
                        editItem(room.id, item.id, { x: node.x() / scale, z: node.y() / scale,
                          width: width / scale, depth: depth / scale, rotation: node.rotation() })
                      }} />
                  ))}
                </Group>
              </Group>
            )
          })}
          <Transformer ref={transformer} anchorSize={12} anchorCornerRadius={3} anchorStroke={colors.selection} anchorFill={colors.handle}
            borderStroke={colors.selection} borderDash={[4, 3]} flipEnabled={false} keepRatio={false}
            rotateEnabled={Boolean(selection?.itemId)} enabledAnchors={anchors}
            boundBoxFunc={(previous, next) => {
              const minimum = selection?.itemId ? 0.1 : 0.5
              return Math.abs(next.width) < minimum * scale || Math.abs(next.height) < minimum * scale ? previous : next
            }} />
        </Layer>
      </Stage>
    </div>
  )
}
