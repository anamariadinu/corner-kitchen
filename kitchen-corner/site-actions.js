// Registers Corner Kitchen's operations with the agent runtime.
// agent-manifest.json loads this module through "actions.module". Only the names in
// "actions.agentTools" become model tools, called website_<name>.
import { App, FINISHES, WORKTOPS, APPLIANCE_PACKAGES, LAYOUTS, BOOKING_TIMES } from "./script.js";

class SiteActions {
  static registerActions(actions) {
    actions.register(SiteActions.readStateAction());
    actions.register(SiteActions.buildOfferAction());
    actions.register(SiteActions.bookVisitAction());
  }

  static readStateAction() {
    return {
      name: "get_showroom_state",
      description:
        "Read this showroom's price list, finishes, worktops, appliance packages, the rules for sizes and visits, and the offer or booking already on the page, with its version. Call it before answering about prices, sizes or a booking, and again in any turn that needs the page's current version.",
      effect: "read",
      inputSchema: { type: "object", properties: {}, additionalProperties: false },
      execute: SiteActions.readState,
    };
  }

  static readState() {
    return App.page.getState();
  }

  static buildOfferAction() {
    return {
      name: "build_offer",
      description:
        "Price a kitchen from this showroom's published price list and show it in the page's offer table. Use the visitor's sizes in metres, and ids from website_get_showroom_state. It returns every line with its code, quantity, unit price and total, plus the total, the cabinet run, the worktop area, whether it is over the visitor's budget, and the assumptions. Call it again with other ids to price a cheaper or dearer variant. It changes nothing that cannot be undone; it does not book anything.",
      effect: "write",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["lengthMetres", "widthMetres", "layout", "finish", "worktop"],
        properties: {
          lengthMetres: {
            type: "number",
            minimum: 1.2,
            maximum: 8,
            description: "The long side of the room, in metres.",
          },
          widthMetres: {
            type: "number",
            minimum: 1.2,
            maximum: 8,
            description: "The short side of the room, in metres.",
          },
          layout: {
            type: "string",
            enum: Object.keys(LAYOUTS),
            description: "straight for one run, l_shape for two runs meeting in a corner.",
          },
          finish: {
            type: "string",
            enum: Object.keys(FINISHES),
            description: "Finish id from website_get_showroom_state.",
          },
          worktop: {
            type: "string",
            enum: Object.keys(WORKTOPS),
            description: "Worktop id from website_get_showroom_state.",
          },
          appliances: {
            type: "string",
            enum: Object.keys(APPLIANCE_PACKAGES),
            description: "Appliance package id. Use pkg_none when the visitor has their own.",
          },
          budget: {
            type: "number",
            minimum: 3000,
            maximum: 200000,
            description: "The visitor's budget in lei, when they gave one. Leave it out otherwise.",
          },
          pickup: {
            type: "boolean",
            description: "True when the visitor collects from the showroom instead of delivery.",
          },
        },
      },
      execute: SiteActions.buildOffer,
    };
  }

  static buildOffer(args) {
    return App.page.buildOffer(args);
  }

  static bookVisitAction() {
    return {
      name: "book_visit",
      description:
        "Book the free measuring visit at the showroom for a day, a time and a name. Collect the day, the time and the name first. In the turn you call it, first call website_get_showroom_state and wait for its result: it needs the current version, and results from earlier turns are not kept. The browser asks the visitor to confirm before anything is booked. Returns the booking with its reference, or ok false with the site's reason.",
      effect: "irreversible",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["date", "time", "name", "expectedVersion"],
        properties: {
          date: {
            type: "string",
            format: "date",
            description: "The day of the visit, YYYY-MM-DD. Monday to Friday, from tomorrow to 60 days ahead.",
          },
          time: {
            type: "string",
            enum: BOOKING_TIMES,
            description: "The hour of the visit.",
          },
          name: {
            type: "string",
            minLength: 1,
            maxLength: 80,
            description: "The name the visitor gave for the visit.",
          },
          note: {
            type: "string",
            maxLength: 200,
            description: "Anything the visitor wants us to know before the visit, such as a stairwell with no lift.",
          },
          expectedVersion: {
            type: "integer",
            minimum: 0,
            description: "The version from the latest website_get_showroom_state in this turn.",
          },
        },
      },
      execute: SiteActions.bookVisit,
    };
  }

  static bookVisit(args) {
    return App.page.bookVisit(args);
  }
}

export const registerActions = SiteActions.registerActions;
