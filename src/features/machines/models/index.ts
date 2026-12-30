import type { MachineModel, MachineSlug } from "../types";
import { gearedMotor } from "./geared-motor";
import { handlingRobot } from "./handling-robot";
import { hydraulicPress } from "./hydraulic-press";
import { machiningCentre } from "./machining-centre";
import { turningCentre } from "./turning-centre";

/** One definition per machine. The factory floor and the Tools pages both draw from it. */
export const models: Record<MachineSlug, MachineModel> = {
  "cnc-machining-centre": machiningCentre,
  "cnc-turning-centre": turningCentre,
  "hydraulic-press": hydraulicPress,
  "handling-robot": handlingRobot,
  "geared-motor": gearedMotor,
};
