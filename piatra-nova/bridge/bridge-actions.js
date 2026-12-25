// The actions Piatra Nova shares with other agent sites, through its action bridge.
// Both reads return only facts the public page already shows, so every site may use them.
import { App, MATERIALS } from "../script.js";

class BridgeActions {
  static CALLERS = [];

  static EVERY_SITE = ["*"];

  static registerActions(actions) {
    actions.register(BridgeActions.readStateAction());
    actions.register(BridgeActions.checkAvailabilityAction());
  }

  static readStateAction() {
    return {
      name: "get_stone_state",
      description:
        "Read this stone supplier's materials, how many slabs of each are in stock, their slab size, price per square metre and lead time, and the rules for cutting and delivery. Changes nothing. Call it before asking about a material.",
      effect: "read",
      availability: "bridge",
      callerOrigins: BridgeActions.EVERY_SITE,
      inputSchema: { type: "object", properties: {}, additionalProperties: false },
      execute: () => App.page.getState(),
    };
  }

  static checkAvailabilityAction() {
    return {
      name: "check_availability",
      description:
        "Say whether one material is available now for an area in square metres, how many slabs that needs, the lead time in working days including cutting, and the price per square metre. Use a material id from get_stone_state. Changes nothing.",
      effect: "read",
      availability: "bridge",
      callerOrigins: BridgeActions.EVERY_SITE,
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["material", "areaSquareMetres"],
        properties: {
          material: { type: "string", enum: Object.keys(MATERIALS), description: "Material id from get_stone_state." },
          areaSquareMetres: { type: "number", minimum: 0.1, maximum: 60, description: "The area the kitchen needs, in square metres." },
        },
      },
      execute: (args) => App.page.checkAvailability(args),
    };
  }
}

export const registerActions = BridgeActions.registerActions;
