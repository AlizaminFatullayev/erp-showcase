import type { ComponentType } from "react";
import type { ZoneId } from "../types";
import { AssemblyArea, PackagingDepartment, ProductionLineA, ProductionLineB } from "./production";
import { FinishedGoodsWarehouse, RawMaterialWarehouse, ReceivingArea } from "./storage";
import { AdministrativeOffice, ControlRoom, MaintenanceWorkshop, QualityLaboratory, ShippingDispatch } from "./support";

/** Which scene draws which zone. The same component serves the overview and the inspection view. */
export const zoneScenes: Record<ZoneId, ComponentType> = {
  "factory.raw_materials": RawMaterialWarehouse,
  "factory.receiving": ReceivingArea,
  "factory.production_line_a": ProductionLineA,
  "factory.production_line_b": ProductionLineB,
  "factory.assembly": AssemblyArea,
  "factory.quality_control": QualityLaboratory,
  "factory.finished_goods": FinishedGoodsWarehouse,
  "factory.packaging": PackagingDepartment,
  "factory.maintenance": MaintenanceWorkshop,
  "factory.shipping": ShippingDispatch,
  "factory.office": AdministrativeOffice,
  "factory.control_room": ControlRoom,
};
