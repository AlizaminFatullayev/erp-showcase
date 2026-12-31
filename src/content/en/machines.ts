import type { MachineSlug } from "@/features/machines/types";
import type { ModuleSlug } from "@/features/factory/types";
import { cncMachines } from "./machines-cnc";

export interface MachineSystemText {
  name: string;
  /** What the subsystem does in the machine. */
  does: string;
  /** What the ERP system keeps about it. */
  erp: string;
  module: ModuleSlug;
}
/** Groups on the Tools page. */
export type MachineFamily = "milling" | "turning" | "grinding" | "erosion" | "sheet" | "handling";
export interface MachineText {
  slug: MachineSlug;
  family: MachineFamily;
  name: string;
  short: string;
  headline: string;
  summary: string;
  seoTitle: string;
  seoDescription: string;
  systems: Record<string, MachineSystemText>;
  steps: { title: string; text: string }[];
}

const onFloor: MachineText[] = [
  {
    slug: "cnc-machining-centre",
    family: "milling",
    name: "CNC machining centre",
    short: "Machining centre",
    headline: "Inside a CNC machining centre",
    summary: "A rotating tool, three linear axes and a magazine of cutters. Open the covers and follow one part from the first cut to the tool change.",
    seoTitle: "CNC machining centre in 3D: how it works inside",
    seoDescription: "Interactive 3D hologram of a concept CNC machining centre: spindle, ball screws, tool changer, workholding, coolant and control, with the records an ERP system keeps for each.",
    systems: {
      spindle: { name: "Spindle", does: "The motor turns a shaft that runs in preloaded bearings and grips the tool holder in a taper. Bearing condition decides both accuracy and surface finish.", erp: "Running hours per spindle, bearing service intervals and the cost of each repair.", module: "maintenance" },
      axes: { name: "Axes and ball screws", does: "Servo motors turn ball screws, and nuts on those screws push the saddle, table and head along hardened rails. Encoders report the position back to the control.", erp: "Lubrication plans, backlash checks and the machine calendar used for scheduling.", module: "maintenance" },
      toolchanger: { name: "Tool changer", does: "The magazine brings the next tool to the ready position. A double arm grips both tools, pulls them down, turns half a circle and seats the new one.", erp: "Tool lists per operation, tool life and replenishment of inserts and cutters.", module: "inventory" },
      workholding: { name: "Table and vise", does: "T-slots locate the fixture and the vise holds the blank. Every position in the program is measured from here.", erp: "Fixture assigned to the routing, setup time and first-part approval.", module: "manufacturing" },
      structure: { name: "Bed and column", does: "Heavy ribbed castings absorb vibration and carry the cutting forces, so the axes stay square under load.", erp: "The equipment record: location, documents, warranty and history.", module: "maintenance" },
      coolant: { name: "Coolant and chips", does: "Pumps send coolant to nozzles around the spindle. Chips fall into the trough, an auger moves them aside and a conveyor lifts them out.", erp: "Coolant consumption, and scrap metal weighed back into stock.", module: "inventory" },
      control: { name: "Control cabinet", does: "The control reads the program and tells the servo drives where to be, many times a second. The operator works from the panel at the front.", erp: "Work order, program revision, start, stop and piece count.", module: "manufacturing" },
      enclosure: { name: "Enclosure", does: "Panels and interlocked doors keep chips, coolant and hands on the correct side. The machine will not run a program with the door open.", erp: "Safety checks and inspection dates.", module: "maintenance" },
    },
    steps: [
      { title: "Milling", text: "The table traces the pocket under a fixed spindle while coolant clears the chips." },
      { title: "Tool change", text: "The head rises, the arm swaps the end mill for a drill." },
      { title: "Drilling", text: "The axes position each hole, the head feeds down and retracts." },
      { title: "Return", text: "The mill goes back into the spindle, ready for the next part." },
    ],
  },
  {
    slug: "cnc-turning-centre",
    family: "turning",
    name: "CNC turning centre",
    short: "Turning centre",
    headline: "Inside a CNC turning centre",
    summary: "Here the part rotates and the tool stands still. The slant bed carries a turret that brings the right tool to the shaft for every cut.",
    seoTitle: "CNC turning centre in 3D: how a CNC lathe works inside",
    seoDescription: "Interactive 3D hologram of a concept CNC lathe with slant bed: main spindle, chuck, turret, axes and tailstock, with the working cycle and related ERP records.",
    systems: {
      spindle: { name: "Main spindle", does: "A belt from the motor turns the hollow spindle in its headstock bearings. It drives the chuck and with it the part.", erp: "Running hours, vibration readings entered at inspection, and bearing replacements.", module: "maintenance" },
      chuck: { name: "Chuck and jaws", does: "A hydraulic cylinder behind the spindle pulls a drawbar, and three jaws close on the bar with equal force.", erp: "Jaw sets per part number, and changeover time in the routing.", module: "manufacturing" },
      turret: { name: "Tool turret", does: "Twelve stations hold turning tools and boring bars. The disc unlocks, indexes to the next station and locks again on a toothed coupling.", erp: "Insert consumption per batch and reorder points for cutting tools.", module: "inventory" },
      axes: { name: "Carriage and cross slide", does: "One screw moves the turret along the part, a second moves it towards the centre line. Together they draw the profile.", erp: "Planned and actual cycle time for each operation.", module: "manufacturing" },
      tailstock: { name: "Tailstock", does: "A live centre supports the free end of long shafts, so they do not bend away from the tool.", erp: "Setup instructions stored with the operation.", module: "manufacturing" },
      structure: { name: "Slant bed", does: "The inclined casting puts the guideways behind the cut. Chips drop straight into the conveyor and the operator reaches the chuck easily.", erp: "The equipment record with its documents and service history.", module: "maintenance" },
      coolant: { name: "Coolant and chips", does: "Coolant reaches the insert through the turret. The hinged conveyor carries long steel chips out of the machine.", erp: "Coolant use and recovered metal by weight.", module: "inventory" },
      control: { name: "Control", does: "The control keeps surface speed constant: as the diameter gets smaller, the spindle turns faster.", erp: "Work order, program revision, good parts and rejects.", module: "manufacturing" },
      enclosure: { name: "Sliding door", does: "The door closes on an interlock before the spindle may start, and opens for loading at the end of the cycle.", erp: "Safety checks and inspection dates.", module: "maintenance" },
    },
    steps: [
      { title: "Roughing", text: "Three passes take the bar down to size, leaving a small allowance." },
      { title: "Turret index", text: "The carriage backs off and the disc turns to the finishing tool." },
      { title: "Finishing", text: "One continuous pass follows the steps of the shaft." },
      { title: "Unloading", text: "Spindle stops, tailstock retreats, jaws open and the door slides aside." },
    ],
  },
  {
    slug: "hydraulic-press",
    family: "sheet",
    name: "Hydraulic press",
    short: "Hydraulic press",
    headline: "Inside a hydraulic press",
    summary: "A pump, a cylinder and four columns turn oil pressure into forming force. See where the force goes and what comes back.",
    seoTitle: "Hydraulic press in 3D: how it works inside",
    seoDescription: "Interactive 3D hologram of a concept four-column hydraulic press: main cylinder, power unit, slide, die set and light curtain, with the related ERP records.",
    systems: {
      cylinder: { name: "Main cylinder", does: "Oil above the piston pushes the slide down. Seals and guide rings keep the pressure where it works.", erp: "Seal kits as spare parts, and stroke counts that trigger service.", module: "maintenance" },
      hydraulics: { name: "Hydraulic power unit", does: "The pump fills the circuit, accumulators store oil for the fast approach, and valves decide speed and direction.", erp: "Oil analysis dates, filter changes and energy cost per machine.", module: "maintenance" },
      slide: { name: "Slide", does: "The slide carries the upper die and runs on bronze bushings along the four columns.", erp: "Strokes per shift against the plan.", module: "manufacturing" },
      tooling: { name: "Die set", does: "The upper and lower dies meet on guide pins and form the blank between them.", erp: "Die location, stroke life, repairs and which products it can make.", module: "manufacturing" },
      cushion: { name: "Die cushion", does: "Pins under the lower die hold the edge of the sheet during forming, then lift the finished part.", erp: "Pressure settings kept with the operation data.", module: "quality" },
      structure: { name: "Frame", does: "Crown, base and columns close the loop of force. The columns stretch slightly on every stroke.", erp: "The equipment record with load limits and inspection reports.", module: "maintenance" },
      guarding: { name: "Light curtain", does: "A row of light beams crosses the opening. Breaking one beam stops the slide.", erp: "Safety test results and their due dates.", module: "quality" },
      control: { name: "Press control", does: "The control follows position and pressure through the stroke and records both.", erp: "Good strokes, stops and the reason for each stop.", module: "manufacturing" },
    },
    steps: [
      { title: "Fast approach", text: "The slide drops quickly until the die is just above the sheet." },
      { title: "Pressing", text: "The pump builds pressure and the sheet takes the shape of the die." },
      { title: "Return", text: "Pressure is released in a controlled way and the slide goes up." },
      { title: "Part change", text: "The formed part leaves and the next blank goes in." },
    ],
  },
  {
    slug: "handling-robot",
    family: "handling",
    name: "Six-axis handling robot",
    short: "Handling robot",
    headline: "Inside a six-axis robot",
    summary: "Six motors and six reducers inside a hollow arm. The same robot feeds the press line, the assembly cell and the palletiser.",
    seoTitle: "Six-axis industrial robot in 3D: how it works inside",
    seoDescription: "Interactive 3D hologram of a concept six-axis handling robot: servo drives, cycloidal reducers, wrist, gripper and cabling, with the related ERP records.",
    systems: {
      drives: { name: "Servo drives", does: "Each joint has its own motor and brake. The shoulder motor is the largest because it lifts the whole arm.", erp: "Drive hours and spare motors kept in stock.", module: "maintenance" },
      gears: { name: "Cycloidal reducers", does: "Lobed discs roll inside a ring of pins and turn high motor speed into strong, almost backlash-free movement.", erp: "Grease intervals and replacement cost by joint.", module: "maintenance" },
      wrist: { name: "Wrist", does: "Shafts nested inside the forearm drive the last three axes, so the motors can stay near the elbow and keep the arm light.", erp: "Calibration dates and accuracy checks.", module: "quality" },
      gripper: { name: "Gripper", does: "Two parallel jaws close on the part. Other products only need other fingers.", erp: "Gripper variants per product and changeover time.", module: "manufacturing" },
      arm: { name: "Arm castings", does: "Thin cast shells carry the load and protect everything inside.", erp: "The equipment record and its documents.", module: "maintenance" },
      cables: { name: "Cables and hoses", does: "Power, signals and air run through the arm and bend with every movement. They wear before anything else.", erp: "A service part replaced by plan, not after a stop.", module: "maintenance" },
      base: { name: "Base", does: "The base is bolted to the floor and carries the first axis, which turns the whole robot.", erp: "Cell layout and location of the asset.", module: "maintenance" },
      control: { name: "Robot controller", does: "The controller calculates all six joints together so the gripper follows a smooth path.", erp: "Cycles per hour and availability of the cell in the capacity plan.", module: "manufacturing" },
    },
    steps: [
      { title: "Pick", text: "The jaws close on the part." },
      { title: "Transfer", text: "The base turns while shoulder and elbow keep the height." },
      { title: "Place", text: "The arm reaches out and sets the part down level." },
      { title: "Return", text: "Empty and faster, the arm goes back for the next one." },
    ],
  },
  {
    slug: "geared-motor",
    family: "handling",
    name: "Geared motor",
    short: "Geared motor",
    headline: "Inside a geared motor",
    summary: "The drive behind conveyors, mixers and pumps. Current becomes rotation, and two gear stages turn speed into torque.",
    seoTitle: "Geared motor in 3D: how it works inside",
    seoDescription: "Interactive 3D hologram of a concept geared motor: stator, rotor, two gear stages, bearings, cooling and lubrication, with the related ERP records.",
    systems: {
      stator: { name: "Stator", does: "Copper coils in a stack of steel sheets create a rotating magnetic field.", erp: "Winding tests and rewinding cost compared with a new motor.", module: "maintenance" },
      rotor: { name: "Rotor", does: "The field induces current in the bars of the rotor and pulls it round, slightly slower than the field itself.", erp: "Running hours taken from the machine it drives.", module: "maintenance" },
      gears: { name: "Gear train", does: "Two stages, each two to one: the output shaft turns at a quarter of the motor speed with about four times the torque.", erp: "Gear sets as stocked spare parts with supplier and lead time.", module: "procurement" },
      bearings: { name: "Bearings", does: "Rolling bearings carry each shaft. A worn one is heard and felt long before it fails.", erp: "Inspection rounds, readings and the replacement plan.", module: "maintenance" },
      cooling: { name: "Fan and cowl", does: "A fan on the rear of the shaft draws air through the grille and along the fins.", erp: "Cleaning tasks on the preventive plan.", module: "maintenance" },
      lubrication: { name: "Oil and seals", does: "The lower gears dip into the oil and carry it to the upper ones. A lip seal keeps it inside.", erp: "Oil grade, quantity and change interval.", module: "inventory" },
      housing: { name: "Housing", does: "Finned motor frame and split gear case hold every bearing in line.", erp: "The equipment record: where the drive is installed and what it replaced.", module: "maintenance" },
    },
    steps: [
      { title: "Current in", text: "Three phases feed the coils and the field starts to turn." },
      { title: "Rotation", text: "The rotor follows the field." },
      { title: "Reduction", text: "Each gear stage halves the speed and doubles the torque." },
      { title: "Heat out", text: "The fan carries the losses away along the fins." },
    ],
  },
];

/** In the order of the Tools page: by family, the best known machine of each first. */
const families: MachineFamily[] = ["milling", "turning", "grinding", "erosion", "sheet", "handling"];
const all = [...onFloor.slice(0, 2), ...cncMachines, ...onFloor.slice(2)];
export const machines: MachineText[] = families.flatMap((f) => all.filter((m) => m.family === f));

export const tools = {
  seo: {
    title: "Tools: see inside CNC machines in 3D",
    description: "Open fourteen CNC machines, a press, a robot and a geared motor in 3D, from five-axis milling to wire EDM. Watch them work and see what an ERP system records.",
  },
  title: "See what happens inside the machine",
  text: "Fourteen CNC machines and three of their companions on the shop floor. Turn them, open them, take them apart and follow the working cycle.",
  families: {
    milling: { name: "Milling", text: "A turning cutter shapes a clamped part." },
    turning: { name: "Turning", text: "The part turns and the tool follows its profile." },
    grinding: { name: "Grinding and gears", text: "Hard shafts to size, and teeth that mesh." },
    erosion: { name: "Spark erosion", text: "Shapes in hardened steel that no cutter can reach." },
    sheet: { name: "Sheet metal", text: "Cut, bent and pressed from flat stock." },
    handling: { name: "Handling and drives", text: "What moves parts and machines between the cuts." },
  } satisfies Record<MachineFamily, { name: string; text: string }>,
  concept: "Concept models, drawn to explain how each type of machine works. They do not show a specific manufacturer’s product.",
  home: {
    title: "Look inside a CNC machine while it works",
    text: "Seventeen machines open up in 3D, from five-axis milling to wire erosion. Drag the line across the machine to move between the closed cover and what is behind it.",
    cta: "Open the machining centre",
    all: "All machines",
    compare: "Position between closed machine and hologram",
    solidAlt: "Concept CNC machining centre with closed covers",
    holoAlt: "The same machine with covers shown as a hologram and spindle, tool changer, axes and table visible",
  },
  viewer: {
    canvas: "Interactive 3D model. Every subsystem is also available as a button.",
    machines: "Machines in this group",
    all: "All machines",
    view: "View",
    solid: "Closed",
    xray: "Inside",
    hologram: "Hologram",
    scan: "Scan line",
    explode: "Take apart",
    assemble: "Put together",
    play: "Play",
    pause: "Pause",
    cycle: "Working cycle",
    systems: "Main parts",
    choose: "Select a part in the model or in the list.",
    erp: "In the ERP system",
    back: "All parts",
    loading: "Preparing the 3D model",
    fallback: "3D is not available in this browser. You are seeing a still view; all parts are described below.",
    hint: "Drag to turn",
  },
  page: {
    systems: "What is inside",
    does: "What it does",
    erp: "What the ERP system keeps",
    cycle: "One working cycle",
    factory: "See it on the factory floor",
    factoryText: "The same machine works in our factory model, with the orders, stock and maintenance around it.",
    others: "More machines",
    allText: "This machine is one of seventeen you can open here.",
    ctaTitle: "Which machine sets the pace in your plant?",
    ctaText: "Tell us about it. We will look at its orders, tools, stops and service together and show where the data belongs.",
  },
};
