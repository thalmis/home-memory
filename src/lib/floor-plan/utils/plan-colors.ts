export function readPlanColors() {
  const styles = getComputedStyle(document.documentElement)
  const read = (role: string) => styles.getPropertyValue(`--${role}`).trim()

  return {
    wall: read('canvas-wall'),
    label: read('canvas-label'),
    itemOutline: read('canvas-item-outline'),
    selection: read('canvas-selection'),
    handle: read('canvas-handle'),
    rooms: {
      living: read('room-living'),
      bedroom: read('room-bedroom'),
      kitchen: read('room-kitchen'),
      study: read('room-study'),
    },
    items: {
      chair: read('item-chair'),
      table: read('item-table'),
      appliance: read('item-appliance'),
    },
  }
}
