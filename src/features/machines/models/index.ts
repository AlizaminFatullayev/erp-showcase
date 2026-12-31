import type { MachineModel, MachineSlug } from "../types";
import { cncPressBrake } from "./cnc-press-brake";
import { cylindricalGrinder } from "./cylindrical-grinder";
import { dieSinkingEdm } from "./die-sinking-edm";
import { fibreLaserCutter } from "./fibre-laser-cutter";
import { fiveAxisMachiningCentre } from "./five-axis-machining-centre";
import { gantryMillingMachine } from "./gantry-milling-machine";
import { gearHobbingMachine } from "./gear-hobbing-machine";
import { gearedMotor } from "./geared-motor";
import { handlingRobot } from "./handling-robot";
import { horizontalMachiningCentre } from "./horizontal-machining-centre";
import { hydraulicPress } from "./hydraulic-press";
import { machiningCentre } from "./machining-centre";
import { millTurnCentre } from "./mill-turn-centre";
import { swissTypeLathe } from "./swiss-type-lathe";
import { turningCentre } from "./turning-centre";
import { verticalTurningLathe } from "./vertical-turning-lathe";
import { wireEdmMachine } from "./wire-edm-machine";

/** One definition per machine. The factory floor and the Tools pages both draw from it. */
export const models: Record<MachineSlug, MachineModel> = {
  "cnc-machining-centre": machiningCentre,
  "cnc-turning-centre": turningCentre,
  "horizontal-machining-centre": horizontalMachiningCentre,
  "five-axis-machining-centre": fiveAxisMachiningCentre,
  "gantry-milling-machine": gantryMillingMachine,
  "vertical-turning-lathe": verticalTurningLathe,
  "swiss-type-lathe": swissTypeLathe,
  "mill-turn-centre": millTurnCentre,
  "cylindrical-grinder": cylindricalGrinder,
  "gear-hobbing-machine": gearHobbingMachine,
  "wire-edm-machine": wireEdmMachine,
  "die-sinking-edm": dieSinkingEdm,
  "fibre-laser-cutter": fibreLaserCutter,
  "cnc-press-brake": cncPressBrake,
  "hydraulic-press": hydraulicPress,
  "handling-robot": handlingRobot,
  "geared-motor": gearedMotor,
};
