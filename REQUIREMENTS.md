# Home Memory product requirements

**Status** — Draft for product review  
**Working name** — Home Memory

## Product intent

Help people revisit meaningful places and remember what happened there. A user builds a recognizable 3D representation of a home, hostel, workplace, or other personal space, arranges familiar objects, and records memories where they happened. The space can change over time while earlier memories keep their original context.

The core journey is to create a space, furnish a room, save a memory, return to it, and still recognize where it happened after the room changes.

## Target users

| Priority | Segment | Need |
| --- | --- | --- |
| Primary | People preserving a current or former home, especially around a move or renovation | Revisit familiar rooms and recall everyday moments connected to them. |
| Secondary | Students and former residents of hostels, dorms, or shared housing | Keep a record of a temporary place and the experiences associated with it. |
| Secondary | People documenting a meaningful workplace, studio, or other personal space | Preserve a recognizable record of the setting and the milestones that happened there. |

The proposed MVP focuses on an individual maintaining a private archive. A home is the initial design case. The same room and memory tools should work for hostels and workplaces.

## Proposed MVP scope

- Manual room creation using editable dimensions and basic finishes. Start with a simple 2D canvas-based application and gradually evolve it into an interactive, semi-realistic 3D digital home without rewriting the core application. A catalog of furniture and appliances. Users can start with one room and add others later.
- Private spaces, text and photo memories, and a browseable memory timeline.
- Automatic capture of the last saved room arrangement when a room- or object-linked memory is saved. Users can reopen that arrangement from the memory.
- Proposed later scope includes photo-to-3D scanning, custom 3D imports, collaborative editing, sharing, audio and video memories, and AR or VR.

“Realistic” means recognizable room proportions and plausible object scale and appearance for the MVP. The visual fidelity target still needs review against a sample room.

## Functional requirements and acceptance criteria

| ID | Requirement | Acceptance criteria |
| --- | --- | --- |
| FR-01 | Manage private spaces. | A signed-in user can create, rename, reopen, and delete multiple spaces. Each space has a name and may have a type such as home, hostel, workplace, or other. Creating or editing one space leaves the others intact. |
| FR-02 | Build and explore rooms in 3D. | Starting with an empty space, the user can add a room, enter its dimensions, choose basic wall and floor finishes, and view it in 3D. The user can move the camera, reset the view, and reopen the room with the last confirmed dimensions and finishes. The editor shows the unit of measurement and explains invalid dimensions. |
| FR-03 | Furnish and rearrange a room. | The user can place a chair, table, or appliance from the catalog, then move, rotate, or remove it. After saving and reopening, the same objects appear in their saved positions and orientations. A new item can be added to an existing furnished room. |
| FR-04 | Record and manage memories. | The user can add a memory with a title and either a written entry, at least one photo, or both. The memory can belong to the whole space, a room, or an object. An optional event date can be left unknown. The owner can reopen, edit, and delete the memory. |
| FR-05 | Find and revisit memories. | Each space has a timeline with room filtering and newest/oldest ordering by event date. Undated memories appear in a separate group. Selecting a memory opens its content and, when available, its linked location. Timeline browsing works without entering the 3D view. |
| FR-06 | Preserve the setting of a memory. | Saving a new room- or object-linked memory associates it with the current saved room arrangement. When a chair is moved or removed and the layout is saved, the current room reflects the change and the earlier memory can still open the captured arrangement. Editing the memory text preserves that arrangement. The historical view opens read-only. |
| FR-07 | Make deletion consequences clear. | Removing an object or room from the current layout keeps its linked memories accessible from the timeline. Deleting a memory or deleting an entire space requires confirmation. The space confirmation explains that its rooms, saved arrangements, and memories will be removed. Canceling preserves them. |

## Non-functional requirements and acceptance criteria

Performance and capacity figures below are proposed review targets. Confirm the supported devices and network profile before using them as release gates.

| ID | Requirement | Acceptance criteria |
| --- | --- | --- |
| NFR-01 | Privacy and access control. | A signed-out visitor and a second account cannot retrieve the owner’s spaces, memories, photos, or saved arrangements, including through direct links. Stored user content and network traffic are encrypted. |
| NFR-02 | Save reliability. | The interface confirms a save only after it succeeds. An interrupted save leaves the last confirmed version readable and offers a retry. Retrying an operation whose success response was lost creates one record. |
| NFR-03 | Responsive 3D and memory browsing. | With a fixture containing 5 rooms, 30 objects per room, and 100 memories, the timeline becomes usable within 2 seconds and a room becomes interactive within 5 seconds at the 95th percentile on the agreed reference setup. Normal navigation in the furnished room sustains at least 30 frames per second on the reference device. |
| NFR-04 | Access to core memory tasks. | Keyboard-only users can create, browse, open, edit, and delete a space-level memory. Forms have accessible labels and visible focus, and errors are conveyed in text. If the 3D view cannot load, the timeline and memory details remain usable. |
| NFR-05 | Recoverability. | A restore exercise recovers a sample space with its rooms, memories, photos, and historical links intact. Proposed targets are up to 24 hours of data loss and restoration within 24 hours of a recoverable service failure. |

## Edge cases

| Scenario | Expected behavior |
| --- | --- |
| The user remembers a childhood home without measurements. | They can start with editable default dimensions and save an approximate model. |
| A furniture item overlaps another item or extends past a wall. | Overlap is allowed for arrangements such as chairs tucked under tables. An item extending beyond the room boundary receives a visible warning before save. |
| The user adds a room-linked memory while room edits are unsaved. | The user can save the room edits first or explicitly use the last saved arrangement. The chosen version is the one the memory opens later. |
| A room or catalog item is renamed or removed after a memory is saved. | The timeline entry remains accessible with its original room or object context. Any assets needed to reopen the captured arrangement remain available while that memory exists. |
| The event date is unknown or multiple memories share a date. | Undated entries remain visible. Same-date entries use a stable secondary order by creation time. |
| A photo is unsupported, exceeds the upload limit, or fails mid-upload. | The app identifies the affected photo, preserves the other edits, and lets the user remove or retry that photo. |
| The same room is edited on two devices before either session refreshes. | A stale save prompts the user to review the newer version and retains the pending edit until the conflict is resolved. |
| The browser or device cannot display the 3D scene. | The app explains that the 3D view is unavailable and lets the user open, browse, and add space-level memories. |

## Product validation

- In a moderated MVP trial, ask participants to build a recognizable room, arrange furniture, add a memory, change the layout, and revisit the memory in its earlier setting. Observe where they need help and ask whether the room helped them recall the experience.
- Track activation as the share of users who create a space, place an object, and save a memory. Track revisiting as the share of activated users who reopen a saved memory within 30 days. Establish baselines in the pilot before setting success thresholds.

## Decisions for review

- Which audience should the first release serve, and should room building launch on desktop, mobile, or both?
Should support both, but the room building should be primarily through desktop. 
- Is manual, approximate reconstruction sufficient? Review a sample room to agree on realism, catalog coverage, and whether irregular floor plans or multiple floors are needed.
Yes, manual approaximation should be provided for better UX. Howevr, the user should also be abel to build with exact dimentions.
Multiple floors are needed. 
- Should the memory date support approximate dates, and should the first release include media beyond text and photos?
Question is unclear. Lets put it for discussion later. 
- Should users be able to browse past layouts on their own, or is reopening an arrangement from a memory sufficient?
They should be able to browse through past layouts, but not every minute change. Only milestones or layouts associated with a change or an incident should be discoverabel to the user.
- What photo limits, storage limits, export options, and backup retention should be part of the first release?
size per photo 1.5mb, storage limit 1 GB. Other limits we will put for later discussion. Choose whats apt for an MVP now.  
