import { Component, lazy, Suspense, useEffect, useState, type ReactNode } from 'react'
import { Button } from '@/lib/components/button'
import { ThemeSelect } from '@/lib/theme/components/ThemeSelect'
import { applyTheme, readThemePreference, saveThemePreference, watchSystemTheme } from '@/lib/theme/utils/theme'
import type { ThemePreference } from '@/lib/theme/types/theme'
import { readPlanColors } from '../utils/plan-colors'
import { FloorCanvas, furnitureDragType, roomDragType } from './RoomCanvas'
import { catalog, createRoom, extendsPastWall, floorBounds, roomTypes, saveLayout } from '../utils/layout'
import type { CatalogItem, Layout, Placement, Room, RoomType, Selection } from '../types/layout'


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

function Dimension({ label, value, set, min = 0.1 }: {
  label: string; value: number; set: (value: number) => void; min?: number
}) {
  return (
    <form className="grid grid-cols-[minmax(0,1fr)_auto] items-end gap-[5px] text-sm" onSubmit={event => {
      event.preventDefault()
      const field = event.currentTarget.elements.namedItem('dimension') as HTMLInputElement
      set(field.valueAsNumber)
    }}>
      <label className="grid min-w-0 gap-1">{label} (m)
        <input className="plan-field" key={value} name="dimension" type="number" min={min} max="100" step="any"
          required defaultValue={Number(value.toFixed(3))} />
      </label>
      <Button className="border border-input bg-background text-foreground hover:bg-accent" type="submit">Set</Button>
    </form>
  )
}

export function FloorPlanEditor({ initial }: { initial: Layout }) {
  const [theme, setTheme] = useState(readThemePreference)
  const [colors, setColors] = useState(readPlanColors)

  useEffect(() => {
    if (theme !== 'system') return
    function refresh() {
      applyTheme('system')
      setColors(readPlanColors())
    }
    refresh()
    return watchSystemTheme(refresh)
  }, [theme])

  function changeTheme(preference: ThemePreference) {
    applyTheme(preference)
    setColors(readPlanColors())
    setTheme(preference)
    saveThemePreference(preference)
  }

  const [layout, setLayout] = useState(initial)
  const [saved, setSaved] = useState(initial)
  const [floorId, setFloorId] = useState(initial.floors[0].id)
  const [selection, select] = useState<Selection>(null)
  const [status, setStatus] = useState('')
  const [zoom, setZoom] = useState(1)
  const [fitKey, setFitKey] = useState(0)
  const [preview, setPreview] = useState(false)
  const floor = layout.floors.find(entry => entry.id === floorId)!
  const room = floor.rooms.find(entry => entry.id === selection?.roomId)
  const item = room?.items.find(entry => entry.id === selection?.itemId)
  const savedFloor = saved.floors.find(entry => entry.id === floorId)
  const furnitureCount = floor.rooms.reduce((count, entry) => count + entry.items.length, 0)
  const outside = floor.rooms.some(entry => entry.items.some(item => extendsPastWall(entry, item)))

  function editRooms(rooms: Room[]) {
    setLayout(current => ({
      ...current,
      floors: current.floors.map(entry => entry.id === floorId ? { ...entry, rooms } : entry),
    }))
    setStatus('Unsaved changes')
  }

  function editRoom(id: string, change: Partial<Room>) {
    editRooms(floor.rooms.map(entry => entry.id === id ? { ...entry, ...change } : entry))
  }

  function editItem(roomId: string, itemId: string, change: Partial<Placement>) {
    const entry = floor.rooms.find(entry => entry.id === roomId)!
    editRoom(roomId, { items: entry.items.map(item => item.id === itemId ? { ...item, ...change } : item) })
  }

  function addRoom(type: RoomType, point?: { x: number; z: number }) {
    const bounds = floorBounds(floor.rooms)
    const position = point ?? { x: floor.rooms.length ? bounds.right : 0, z: 0 }
    const next = createRoom(type, position.x, position.z)
    editRooms([...floor.rooms, next])
    select({ roomId: next.id })
    if (!point) fitPlan()
  }

  function addItem(roomId: string, type: CatalogItem, point?: { x: number; z: number }) {
    const entry = floor.rooms.find(entry => entry.id === roomId)!
    const { width, depth } = catalog[type]
    const { x, z } = point ?? { x: (entry.width - width) / 2, z: (entry.depth - depth) / 2 }
    const id = crypto.randomUUID()
    editRoom(roomId, { items: [...entry.items, { id, catalogId: type, assetVersion: 1, x, z, width, depth, rotation: 0 }] })
    select({ roomId, itemId: id })
  }

  function addFloor() {
    const id = crypto.randomUUID()
    setLayout(current => ({ ...current, floors: [...current.floors, { id, name: `Floor ${current.floors.length + 1}`, rooms: [] }] }))
    setFloorId(id)
    select(null)
    fitPlan()
    setStatus('Unsaved changes')
  }

  function fitPlan() {
    setZoom(1)
    setFitKey(value => value + 1)
  }

  function save() {
    try {
      saveLayout(layout)
      setSaved(layout)
      setStatus('Saved on this device')
    } catch {
      setStatus('Save failed. Your changes are still open.')
    }
  }

  return (
    <main className="mx-auto my-3 max-w-[1500px] overflow-hidden rounded-[18px] border border-border bg-background max-[1529px]:mx-3 max-[600px]:m-0 max-[600px]:rounded-none max-[600px]:border-0">
      <header className="flex min-h-[68px] items-center justify-between gap-3 border-b border-border bg-background px-6 py-[13px] max-[600px]:px-3">
        <h1 className="text-[1.35rem] font-bold tracking-tight text-primary"><span className="mr-1 inline-grid size-[34px] place-items-center rounded-[9px] bg-accent" aria-hidden="true">⌂</span> Home Memory</h1>
        <div className="flex items-center gap-2 max-[600px]:flex-wrap max-[600px]:justify-end">
          <ThemeSelect value={theme} onChange={changeTheme} />
          <span role="status" className="text-sm text-muted-foreground">{status}</span>
          <Button onClick={save} className="px-[17px]">Save plan</Button>
        </div>
      </header>
      <div className="grid grid-cols-[minmax(160px,205px)_minmax(0,1fr)_minmax(190px,245px)] max-[900px]:grid-cols-[155px_minmax(0,1fr)] max-[600px]:grid-cols-[minmax(0,1fr)]">
        <aside className="min-w-0 space-y-6 px-4 py-5 max-[600px]:flex max-[600px]:gap-3.5 max-[600px]:space-y-0 max-[600px]:overflow-x-auto max-[600px]:p-2.5" aria-label="Shape palette">
          <section>
            <h2 className="mb-3 text-[.94rem] font-bold max-[600px]:mb-1">Rooms</h2>
            <div className="grid gap-2 max-[600px]:flex">
              {(Object.keys(roomTypes) as RoomType[]).map(type => (
                <Button key={type} className="justify-start border border-input bg-muted text-left text-foreground hover:bg-accent [&[draggable=true]]:cursor-grab max-[600px]:h-auto max-[600px]:px-2 max-[600px]:py-1" draggable={!preview} disabled={preview}
                  onClick={() => addRoom(type)}
                  onDragStart={event => {
                    event.dataTransfer.setData(roomDragType, type)
                    event.dataTransfer.effectAllowed = 'copy'
                  }}>
                  <span className="h-[18px] w-[22px] shrink-0 rounded-sm border border-border" style={{ background: colors.rooms[type] }} aria-hidden="true" />
                  <span>{roomTypes[type].label}<small className="block text-xs font-normal text-muted-foreground max-[600px]:hidden">{roomTypes[type].width} × {roomTypes[type].depth} m</small></span>
                </Button>
              ))}
            </div>
          </section>
          <section>
            <h2 className="mb-3 text-[.94rem] font-bold max-[600px]:mb-1">Furniture</h2>
            <div className="grid gap-2 max-[600px]:flex">
              {(Object.keys(catalog) as CatalogItem[]).map(type => (
                <Button key={type} className="justify-start border border-input bg-muted text-left text-foreground hover:bg-accent data-[slot=button]:[&[draggable=true]]:cursor-grab max-[600px]:h-auto max-[600px]:px-2 max-[600px]:py-1" draggable={!preview} disabled={preview}
                  onClick={() => room ? addItem(room.id, type) : setStatus('Select a room or drag furniture onto it.')}
                  onDragStart={event => {
                    event.dataTransfer.setData(furnitureDragType, type)
                    event.dataTransfer.effectAllowed = 'copy'
                  }}>
                  <span className="h-3.5 w-[22px] shrink-0 rounded-sm" style={{ background: colors.items[type] }} aria-hidden="true" />
                  {catalog[type].label}
                </Button>
              ))}
            </div>
          </section>
        </aside>
        <section className="min-w-0 border-x border-border bg-muted p-3.5 max-[900px]:border-r-0 max-[600px]:border-0 max-[600px]:p-2.5" aria-label="Floor plan">
          <div className="mb-3 flex flex-wrap items-center gap-2 [&>:last-child]:ml-auto">
            <label className="flex items-center gap-2 text-sm"><span>Floor</span>
              <select className="plan-field" value={floorId} onChange={event => {
                setFloorId(event.target.value)
                select(null)
                fitPlan()
              }}>
                {layout.floors.map(entry => <option key={entry.id} value={entry.id}>{entry.name}</option>)}
              </select>
            </label>
            <Button className="border border-input bg-background text-foreground hover:bg-accent" onClick={addFloor} disabled={preview}>Add floor</Button>
            <Button className="border border-input bg-background text-foreground hover:bg-accent" onClick={() => setPreview(value => !value)} aria-pressed={preview}>
              {preview ? 'Edit plan' : '3D preview'}
            </Button>
          </div>
          {preview
            ? savedFloor?.rooms.length
              ? <PreviewBoundary key={floorId}>
                <Suspense fallback={<p>Loading 3D preview…</p>}><Preview colors={colors} floor={savedFloor} /></Suspense>
              </PreviewBoundary>
              : <p className="plan-canvas grid place-items-center p-4">Save a floor with rooms to view its 3D preview.</p>
            : <FloorCanvas colors={colors} key={floorId} rooms={floor.rooms} selection={selection} select={select} zoom={zoom} fitKey={fitKey}
              editRoom={editRoom} editItem={editItem} addRoom={addRoom} addItem={addItem}
              invalidDrop={() => setStatus('Drop furniture inside a room.')} />}
          <div className="mt-2.5 flex items-center justify-between gap-2 rounded-lg bg-background px-2.5 py-2 text-sm text-muted-foreground">
            <span>{floor.rooms.length} {floor.rooms.length === 1 ? 'room' : 'rooms'} · {furnitureCount} {furnitureCount === 1 ? 'item' : 'items'}</span>
            {!preview && <div className="flex items-center gap-2">
              <Button className="border border-input bg-background text-foreground hover:bg-accent" aria-label="Zoom out" disabled={zoom <= 0.5} onClick={() => setZoom(value => Math.max(0.5, value - 0.15))}>−</Button>
              <Button className="border border-input bg-background text-foreground hover:bg-accent" onClick={fitPlan}>Fit plan</Button>
              <Button className="border border-input bg-background text-foreground hover:bg-accent" aria-label="Zoom in" disabled={zoom >= 2} onClick={() => setZoom(value => Math.min(2, value + 0.15))}>+</Button>
            </div>}
          </div>
          {outside && !preview && <p className="mt-2 text-sm text-warning" role="status">Some furniture extends past its room walls.</p>}
        </section>
        <aside className="min-w-0 px-4 py-5 max-[900px]:col-span-full max-[900px]:border-t max-[900px]:border-border max-[600px]:p-2.5" aria-label="Properties">
          <h2 className="mb-3 text-[.94rem] font-bold max-[600px]:mb-1">{item ? 'Furniture properties' : room ? 'Room properties' : 'Plan properties'}</h2>
          {preview ? <p className="text-sm text-muted-foreground">Showing the last saved floor.</p> : <>
            <label className="grid min-w-0 gap-1 text-sm">Room
              <select className="plan-field" value={room?.id ?? ''} onChange={event => select(event.target.value ? { roomId: event.target.value } : null)}>
                <option value="">Select a room</option>
                {floor.rooms.map(entry => <option key={entry.id} value={entry.id}>{entry.name}</option>)}
              </select>
            </label>
            {room ? <div key={room.id + (item?.id ?? '')} className="mt-3.5 grid gap-2">
              {item ? <p className="text-sm font-semibold">{catalog[item.catalogId].label}</p> : <label className="grid min-w-0 gap-1 text-sm">Room name
                <input className="plan-field" value={room.name} maxLength={60} onChange={event => editRoom(room.id, { name: event.target.value })} />
              </label>}
              <Dimension label="Width" min={item ? 0.1 : 0.5} value={item?.width ?? room.width}
                set={width => item ? editItem(room.id, item.id, { width }) : editRoom(room.id, { width })} />
              <Dimension label="Depth" min={item ? 0.1 : 0.5} value={item?.depth ?? room.depth}
                set={depth => item ? editItem(room.id, item.id, { depth }) : editRoom(room.id, { depth })} />
              <Button className="mt-1 justify-self-start border border-input bg-background text-destructive hover:bg-accent" onClick={() => {
                if (item) {
                  editRoom(room.id, { items: room.items.filter(entry => entry.id !== item.id) })
                  select({ roomId: room.id })
                } else {
                  if (room.items.length && !window.confirm('Remove this room and the furniture inside it?')) return
                  editRooms(floor.rooms.filter(entry => entry.id !== room.id))
                  select(null)
                }
              }}>{item ? 'Remove furniture' : 'Remove room'}</Button>
            </div> : <p className="text-sm text-muted-foreground">Select a room or piece of furniture on the canvas to edit it.</p>}
          </>}
        </aside>
      </div>
    </main>
  )
}
