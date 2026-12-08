import { useEffect, useRef, useState } from 'react'
import type Konva from 'konva'
import { Layer, Rect, Stage, Transformer } from 'react-konva'
import { catalog, type CatalogItem, type Placement, type Room } from './layout'

type Props = {
  room: Room
  selected: string | null
  zoom: number
  select: (id: string | null) => void
  update: (id: string, change: Partial<Placement>) => void
  add: (id: CatalogItem, position: { x: number; z: number }) => void
}

export function RoomCanvas({ room, selected, zoom, select, update, add }: Props) {
  const container = useRef<HTMLDivElement>(null)
  const transformer = useRef<Konva.Transformer>(null)
  const layer = useRef<Konva.Layer>(null)
  const [width, setWidth] = useState(320)
  const height = width < 600 ? 360 : 480
  const scale = Math.min((width - 40) / room.width, (height - 40) / room.depth) * zoom
  const left = (width - room.width * scale) / 2
  const top = (height - room.depth * scale) / 2

  useEffect(() => {
    const element = container.current
    if (!element) return
    const observer = new ResizeObserver(([entry]) => setWidth(Math.max(80, entry.contentRect.width)))
    observer.observe(element)
    return () => observer.disconnect()
  }, [])

  useEffect(() => {
    const target = layer.current?.findOne((node: Konva.Node) => node.id() === selected)
    transformer.current?.nodes(target ? [target] : [])
  }, [selected, room.id])

  return (
    <div ref={container} className="overflow-hidden rounded-xl border border-stone-200 bg-[#e9e5dc] touch-none"
      onDragOver={event => {
        if (event.dataTransfer.types.includes('application/x-home-memory-item')) event.preventDefault()
      }}
      onDrop={event => {
        const id = event.dataTransfer.getData('application/x-home-memory-item') as CatalogItem
        if (!Object.hasOwn(catalog, id)) return
        event.preventDefault()
        const bounds = event.currentTarget.getBoundingClientRect()
        add(id, {
          x: (event.clientX - bounds.left - event.currentTarget.clientLeft - left) / scale,
          z: (event.clientY - bounds.top - event.currentTarget.clientTop - top) / scale,
        })
      }}>
      <Stage width={width} height={height} onPointerDown={event => {
        if (event.target === event.target.getStage()) select(null)
      }}>
        <Layer ref={layer}>
          <Rect x={left} y={top} width={room.width * scale} height={room.depth * scale}
            fill="#fffaf0" stroke="#6b6358" strokeWidth={3} listening={false} />
          {room.items.map(item => (
            <Rect key={item.id} id={item.id}
              x={left + item.x * scale} y={top + item.z * scale}
              width={item.width * scale} height={item.depth * scale}
              rotation={item.rotation} fill={catalog[item.catalogId].color} cornerRadius={3}
              draggable onPointerDown={() => select(item.id)}
              onDragEnd={event => update(item.id, {
                x: (event.target.x() - left) / scale,
                z: (event.target.y() - top) / scale,
              })}
              onTransformEnd={event => {
                const node = event.target
                const next = {
                  x: (node.x() - left) / scale,
                  z: (node.y() - top) / scale,
                  width: node.width() * node.scaleX() / scale,
                  depth: node.height() * node.scaleY() / scale,
                  rotation: node.rotation(),
                }
                node.scale({ x: 1, y: 1 })
                node.size({ width: next.width * scale, height: next.depth * scale })
                update(item.id, next)
              }} />
          ))}
          <Transformer ref={transformer} anchorSize={12} flipEnabled={false} keepRatio={false}
            enabledAnchors={['top-center', 'middle-left', 'middle-right', 'bottom-center']}
            boundBoxFunc={(previous, next) =>
              Math.abs(next.width) < 0.1 * scale || Math.abs(next.height) < 0.1 * scale ? previous : next
            } />
        </Layer>
      </Stage>
    </div>
  )
}
