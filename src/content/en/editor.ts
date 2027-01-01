/** Words of the facility editor. */
export const editor = {
  title: "Facility editor",
  description: "Arrange a facility, its zones, views and presentations.",
  back: "Back to the facility",
  mode: "Editor",
  tabs: { scene: "Scene", zones: "Zones", spots: "Hotspots", views: "Views", shows: "Shows", file: "File" },
  panels: { scene: "Scene", zones: "Zones", spots: "Hotspots", views: "Camera views", shows: "Presentations", file: "Save and restore" },
  filter: "Filter objects",
  none: "Nothing matches.",
  pick: "Choose something in the list or in the scene. Drag a chosen object to move it across the floor.",
  object: {
    name: "Name", zone: "Zone", position: "Position in metres", x: "East", y: "Up", z: "South", turn: "Turn in degrees", scale: "Scale",
    hidden: "Hidden", look: "Look at it", restore: "Restore this object", changed: "Changed", place: "Place",
  },
  machine: {
    title: "Equipment data", manufacturer: "Manufacturer", model: "Model", description: "Description", capacity: "Capacity", status: "Status",
    specs: "Specifications", label: "Property", value: "Value", add: "Add a line", remove: "Remove",
  },
  docs: { title: "Documents", name: "Title", href: "Address", add: "Add a document", bad: "Addresses start with https:// or with / for a file on this site." },
  zone: { name: "Name", summary: "Summary", detail: "Description", hidden: "Hidden from visitors", restore: "Restore this zone" },
  spots: { text: "A hotspot is a marked point that opens a short note.", add: "Place a hotspot", placing: "Click the spot in the scene.", cancel: "Cancel", title: "Title", note: "Text", remove: "Remove this hotspot", fresh: "New hotspot" },
  views: { text: "Move the camera, then save what you see. The section view is saved with it.", add: "Save the current view", update: "Use the current camera", remove: "Remove", name: "Name", fresh: "New view", used: "Used in a presentation" },
  shows: {
    add: "New presentation", fresh: "New presentation", name: "Name", steps: "Steps", step: "Step", addStep: "Add a step", play: "Try it", copy: "Duplicate", remove: "Remove presentation",
    title: "Title", text: "Text", view: "Camera view", zone: "Highlighted zone", noZone: "None", figures: "Figures shown", seconds: "Seconds", transition: "Transition", glide: "Camera travels", cut: "Fade", orbit: "Turn slowly around the target", stage: "Production run", noStage: "Not shown",
    up: "Move up", down: "Move down", removeStep: "Remove step", see: "Show this step",
  },
  file: {
    saved: "Every change is saved in this browser.", notSaved: "This browser does not keep data. Export before you close the page.",
    changes: "changes", noChanges: "No changes yet.", export: "Export changes", import: "Import changes", reset: "Restore the original", resetNote: "Undo brings your changes back.",
    bad: "This file is not a facility change file.", other: "This file belongs to another facility.", read: "Changes imported.",
    access: "The editor works on this device only. Publishing changes for everyone needs accounts on a server, or a developer who adds the exported file to the facility.",
  },
  undo: "Undo",
};
