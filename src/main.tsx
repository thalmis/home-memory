import { Component, lazy, Suspense, useState, type ComponentProps, type ReactNode } from 'react'
import { createRoot } from 'react-dom/client'
import { RoomCanvas } from './RoomCanvas'
import { catalog, createRoom, extendsPastWall, readLayout, saveLayout, type CatalogItem, type Layout, type Placement, type Room } from './layout'
import './style.css'

const Preview = lazy(() => import('./Preview'))

class PreviewBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  render() {
    return this.state.failed ? <p>3D preview is unavailable on this device.</p> : this.props.children
  }
}

function Button({ className = '', ...props }: ComponentProps<'button'>) {
  return <button className={`rounded-md border border-stone-300 bg-white px-3 py-2 text-sm font-medium hover:bg-stone-100 focus-visible:outline-2 focus-visible:outline-offset-2 ${className}`} {...props} />
}

function Dimension({ label, value, set }: { label: string; value: number; set: (value: number) => void }) {
  return (
    <form className="flex items-end gap-2" onSubmit={event => {
      event.preventDefault()
      const field = event.currentTarget.elements.namedItem('dimension') as HTMLInputElement
      set(field.valueAsNumber)
    }}>
      <label className="grid flex-1 gap-1 text-sm">
        {label} (m)
        <input key={value} name="dimension" type="number" min="0.1" max="100" step="any"
          required defaultValue={Number(value.toFixed(3))} />
      </label>
      <Button type="submit">Set</Button>
    </form>
  )
}

function Editor({ initial }: { initial: Layout }) {
  const [layout, setLayout] = useState(initial)
  const [floorId, setFloorId] = useState(initial.floors[0].id)
  const [roomId, setRoomId] = useState(initial.floors[0].rooms[0].id)
  const [selected, select] = useState<string | null>(null)
  const [status, setStatus] = useState('')
  const [zoom, setZoom] = useState(1)
  const [preview, setPreview] = useState(false)
  const [saved, setSaved] = useState(initial)
  const floor = layout.floors.find(floor => floor.id === floorId)!
  const room = floor.rooms.find(room => room.id === roomId)!
  const item = room.items.find(item => item.id === selected)
  const outsideRoom = room.items.filter(item => extendsPastWall(room, item)).length
  const savedRoom = saved.floors.find(floor => floor.id === floorId)?.rooms.find(room => room.id === roomId)

  function edit(next: Layout) {
    setLayout(next)
    setStatus('Unsaved changes')
  }

  function editRoom(change: Partial<Room>) {
    edit({ ...layout, floors: layout.floors.map(entry => entry.id === floorId
      ? { ...entry, rooms: entry.rooms.map(current => current.id === roomId ? { ...current, ...change } : current) }
      : entry) })
  }

  function editItem(id: string, change: Partial<Placement>) {
    editRoom({ items: room.items.map(item => item.id === id ? { ...item, ...change } : item) })
  }

  function addItem(catalogId: CatalogItem, position?: { x: number; z: number }) {
    const { width, depth } = catalog[catalogId]
    const id = crypto.randomUUID()
    const { x, z } = position ?? { x: (room.width - width) / 2, z: (room.depth - depth) / 2 }
    editRoom({ items: [...room.items, { id, catalogId, assetVersion: 1, x, z, width, depth, rotation: 0 }] })
    select(id)
  }

  function addFloor() {
    const id = crypto.randomUUID()
    const room = createRoom('Room 1')
    edit({ ...layout, floors: [...layout.floors, { id, name: `Floor ${layout.floors.length + 1}`, rooms: [room] }] })
    setFloorId(id)
    setRoomId(room.id)
    select(null)
  }

  function addRoom() {
    const room = createRoom(`Room ${floor.rooms.length + 1}`)
    edit({ ...layout, floors: layout.floors.map(entry => entry.id === floorId
      ? { ...entry, rooms: [...entry.rooms, room] } : entry) })
    setRoomId(room.id)
    select(null)
  }

  function save() {
    try {
      saveLayout(layout)
      setSaved(layout)
      setStatus('Saved on this device')
    } catch {
      setStatus('Save failed. Your changes are still open. Try again.')
    }
  }

  return (
    <main className="mx-auto max-w-6xl p-4 md:p-8">
      <header className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <h1 className="font-serif text-4xl tracking-tight">Home Memory</h1>
        <div className="flex flex-wrap items-center gap-3">
          <span role="status" className="text-sm">{status}</span>
          <Button onClick={save} className="border-emerald-900! bg-emerald-900! text-white">Save layout</Button>
        </div>
      </header>
      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_16rem]">
        <section className="min-w-0 space-y-3" aria-label="Room design">
          <div className="flex flex-wrap items-end gap-2">
            <label className="grid gap-1 text-sm">Floor
              <select value={floorId} onChange={event => {
                const next = layout.floors.find(entry => entry.id === event.target.value)!
                setFloorId(next.id)
                setRoomId(next.rooms[0].id)
                select(null)
              }}>
                {layout.floors.map(floor => <option key={floor.id} value={floor.id}>{floor.name}</option>)}
              </select>
            </label>
            <label className="grid gap-1 text-sm">Room
              <select value={roomId} onChange={event => { setRoomId(event.target.value); select(null) }}>
                {floor.rooms.map(room => <option key={room.id} value={room.id}>{room.name}</option>)}
              </select>
            </label>
            <Button onClick={addFloor}>Add floor</Button>
            <Button onClick={addRoom}>Add room</Button>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <Button aria-pressed={preview} onClick={() => setPreview(value => !value)}>
              {preview ? 'Back to editor' : 'Preview saved layout in 3D'}
            </Button>
            {!preview && <label className="flex items-center gap-2 text-sm">Zoom
              <input type="range" min="0.5" max="1.5" step="0.1" value={zoom}
                onChange={event => setZoom(event.target.valueAsNumber)} />
            </label>}
          </div>
          {preview
            ? savedRoom
              ? <PreviewBoundary key={savedRoom.id}>
                <Suspense fallback={<p>Loading 3D preview…</p>}><Preview room={savedRoom} /></Suspense>
              </PreviewBoundary>
              : <p>Save this room to open its 3D preview.</p>
            : <RoomCanvas room={room} selected={selected} zoom={zoom} select={select} update={editItem} add={addItem} />}
          {!preview && outsideRoom > 0 && <p role="status" className="text-sm text-amber-900">
            {outsideRoom === 1 ? 'One item extends' : `${outsideRoom} items extend`} past a wall.
          </p>}
        </section>
        <aside className="space-y-5 rounded-xl border border-stone-200 bg-white p-4">
          <section className="space-y-2">
            <h2 className="font-semibold">Room dimensions</h2>
            <Dimension key={room.id + ':width'} label="Width" value={room.width} set={width => editRoom({ width })} />
            <Dimension key={room.id + ':depth'} label="Depth" value={room.depth} set={depth => editRoom({ depth })} />
          </section>
          <section className="space-y-2">
            <h2 className="font-semibold">Add furniture</h2>
            <div className="flex flex-wrap gap-2">
              {(Object.keys(catalog) as CatalogItem[]).map(id =>
                <Button key={id} draggable onDragStart={event => {
                  event.dataTransfer.setData('application/x-home-memory-item', id)
                  event.dataTransfer.effectAllowed = 'copy'
                }} onClick={() => addItem(id)}>{catalog[id].label}</Button>)}
            </div>
          </section>
          <section className="space-y-2">
            <label className="grid gap-1 font-semibold">Furniture
              <select className="font-normal" value={item?.id ?? ''} onChange={event => select(event.target.value || null)}>
                <option value="">Select an item</option>
                {room.items.map((item, index) =>
                  <option key={item.id} value={item.id}>{catalog[item.catalogId].label} {index + 1}</option>)}
              </select>
            </label>
            {item && <>
              <Dimension key={item.id + ':width'} label="Width" value={item.width} set={width => editItem(item.id, { width })} />
              <Dimension key={item.id + ':depth'} label="Depth" value={item.depth} set={depth => editItem(item.id, { depth })} />
              <Button onClick={() => {
                editRoom({ items: room.items.filter(candidate => candidate.id !== item.id) })
                select(null)
              }}>Remove item</Button>
            </>}
          </section>
        </aside>
      </div>
    </main>
  )
}

const root = createRoot(document.getElementById('root')!)
try {
  root.render(<Editor initial={readLayout()} />)
} catch {
  root.render(<main className="p-6"><h1>Home Memory</h1><p>The saved layout could not be opened.</p></main>)
}
