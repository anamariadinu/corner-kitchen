// Piatra Nova: the stone supplier's own data and operations.
// The page and the bridge share this module, so a partner site reads the same facts the
// page shows.

export const MATERIALS = {
  quartz_calacatta: {
    name: "Quartz, Calacatta look",
    code: "PN-QZ-CAL",
    slabSize: "3.20 x 1.60 m",
    slabsInStock: 6,
    baseLeadDays: 3,
    pricePerSquareMetre: 1180,
  },
  quartz_bianco: {
    name: "Quartz, Bianco",
    code: "PN-QZ-BIA",
    slabSize: "3.20 x 1.60 m",
    slabsInStock: 0,
    baseLeadDays: 12,
    pricePerSquareMetre: 980,
  },
  granite_nero: {
    name: "Granite, Nero",
    code: "PN-GR-NER",
    slabSize: "3.00 x 1.50 m",
    slabsInStock: 2,
    baseLeadDays: 6,
    pricePerSquareMetre: 870,
  },
};

const SLAB_AREA = 3.2 * 1.6;
const WORKING_DAYS_FOR_CUTTING = 2;

export class StonePage {
  constructor() {
    this.version = 0;
  }

  catalogIds() {
    return { materials: Object.keys(MATERIALS) };
  }

  getState() {
    return {
      version: this.version,
      supplier: {
        name: "Piatra Nova",
        city: "Timisoara",
        address: "Calea Aradului 112, Timisoara",
        hours: "Monday to Friday 08:00 to 16:00",
        note: "A fictional stone supplier built for the Open Agentic Web Challenge. Every quantity, price and lead time here is invented.",
      },
      materials: Object.entries(MATERIALS).map(([id, m]) => ({
        id,
        name: m.name,
        code: m.code,
        slabSize: m.slabSize,
        slabsInStock: m.slabsInStock,
        leadWorkingDays: m.baseLeadDays,
        leiPerSquareMetre: m.pricePerSquareMetre,
      })),
      rules: {
        cutting: `Cutting takes ${WORKING_DAYS_FOR_CUTTING} working days after the slab is chosen.`,
        coverage: "One slab covers about 5.1 square metres; a job needs whole slabs.",
        delivery: "Delivery inside Timis county only, with the fabricator's own transport.",
        who: "We sell to kitchens and fabricators, not directly to the public.",
      },
    };
  }

  /**
   * Say whether a material is available for an area, and how long it takes.
   *
   * :param args: material id and area in square metres.
   * :return: {ok: true, ...} or {ok: false, reason, field}.
   */
  checkAvailability(args) {
    const id = String(args.material || "");
    if (!Object.hasOwn(MATERIALS, id)) {
      return { ok: false, reason: "Choose a material from the list.", field: "material" };
    }
    const area = Number(args.areaSquareMetres);
    if (!Number.isFinite(area) || area <= 0 || area > 60) {
      return { ok: false, reason: "Give the area in square metres, between 0.1 and 60.", field: "areaSquareMetres" };
    }
    const material = MATERIALS[id];
    const slabsNeeded = Math.ceil(area / SLAB_AREA);
    const inStock = material.slabsInStock >= slabsNeeded;
    const leadWorkingDays = material.baseLeadDays + WORKING_DAYS_FOR_CUTTING;
    return {
      ok: true,
      material: { id, name: material.name, code: material.code },
      areaSquareMetres: area,
      slabsNeeded,
      slabsInStock: material.slabsInStock,
      availableNow: inStock,
      leadWorkingDays,
      pricePerSquareMetre: material.pricePerSquareMetre,
      note: inStock
        ? `In stock: ${material.slabsInStock} slabs of ${material.slabSize}. Lead time ${leadWorkingDays} working days, cutting included.`
        : `Not in stock: ${material.slabsInStock} slabs now, ${slabsNeeded} needed. Lead time ${leadWorkingDays} working days from the next container.`,
    };
  }
}

export const App = { page: new StonePage() };

function wire() {
  const page = App.page;
  const $ = (id) => document.getElementById(id);
  const fill = (id, entries) => {
    const select = $(id);
    if (!select) return;
    for (const [value, label] of entries) {
      const option = document.createElement("option");
      option.value = value;
      option.textContent = label;
      select.append(option);
    }
  };
  fill("material", Object.entries(MATERIALS).map(([id, m]) => [id, `${m.name} (${m.slabsInStock} slabs)`]));

  const form = $("check-form");
  if (!form) return;
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const result = page.checkAvailability({
      material: $("material").value,
      areaSquareMetres: $("area").value,
    });
    const out = $("check-result");
    out.hidden = false;
    out.textContent = result.ok
      ? `${result.note} Price ${result.pricePerSquareMetre} lei per square metre, before cutting.`
      : result.reason;
  });
}

if (typeof document !== "undefined") {
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", wire);
  } else {
    wire();
  }
}
