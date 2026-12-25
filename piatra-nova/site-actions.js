// Registers Piatra Nova's operations with the agent runtime.
import { App, MATERIALS } from "./script.js";

class SiteActions {
  static registerActions(actions) {
    actions.register(SiteActions.readStateAction());
    actions.register(SiteActions.checkAvailabilityAction());
  }

  static readStateAction() {
    return {
      name: "get_stone_state",
      description:
        "Read this stone supplier's materials, how many slabs of each are in stock, their slab size, price per square metre and lead time, and the rules for cutting, delivery and who it sells to. Call it before answering about a material.",
      effect: "read",
      inputSchema: { type: "object", properties: {}, additionalProperties: false },
      execute: SiteActions.readState,
    };
  }

  static readState() {
    return App.page.getState();
  }

  static checkAvailabilityAction() {
    return {
      name: "check_availability",
      description:
        "Say whether one material is available now for an area in square metres, how many slabs that needs, the lead time in working days including cutting, and the price per square metre. Use a material id from website_get_stone_state. Changes nothing.",
      effect: "read",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["material", "areaSquareMetres"],
        properties: {
          material: {
            type: "string",
            enum: Object.keys(MATERIALS),
            description: "Material id from website_get_stone_state.",
          },
          areaSquareMetres: {
            type: "number",
            minimum: 0.1,
            maximum: 60,
            description: "The area the kitchen needs, in square metres.",
          },
        },
      },
      execute: SiteActions.checkAvailability,
    };
  }

  static checkAvailability(args) {
    return App.page.checkAvailability(args);
  }
}

export const registerActions = SiteActions.registerActions;
