// Quote engine: turn a published price list and a room into an itemised offer.
//
// MIT licensed. No dependencies, no DOM, no network. It runs the same in a page, in a
// browser runtime, and in Node tests. A model may talk to the visitor; only this code
// decides what a line costs, so an offer can be reproduced from the same inputs.
//
// Price list shape (all money in one currency, VAT treatment stated in `vat`):
// {
//   "id": "KC-PL-2026-12", "validUntil": "2027-03-31", "currency": "lei",
//   "vat": "Prices include 21% VAT.",
//   "geometry": { "worktopDepthPerMetre": 0.65, "doorWidth": 0.6,
//                 "cornerDeduction": 0.6, "minRun": 1.8, "maxRun": 9 },
//   "cabinets": [{ "id", "code", "name", "perMetre", "handleCode", "handlePerDoor" }],
//   "worktops": [{ "id", "code", "name", "perSquareMetre", "stone" }],
//   "appliances": [{ "id", "code", "name", "price" }],
//   "fixed": { "plinth": {"code","perMetre"}, "sink": {"code","price"},
//              "fitting": {"code","perMetre"}, "delivery": {"code","price"} }
// }

const DEFAULTS = {
  worktopDepthPerMetre: 0.65,
  doorWidth: 0.6,
  cornerDeduction: 0.6,
  minRun: 1.8,
  maxRun: 9,
};

function round(value, places) {
  const factor = 10 ** places;
  return Math.round(value * factor) / factor;
}

function findById(list, id) {
  return (list || []).find((item) => item.id === id) || null;
}

/**
 * Check the inputs against the price list before pricing anything.
 *
 * :param priceList: The published price list.
 * :param inputs: lengthMetres, widthMetres, layout, cabinet, worktop, appliances, budget, pickup.
 * :return: {ok: true} or {ok: false, reason, field}.
 */
export function validateOfferInputs(priceList, inputs) {
  const geometry = { ...DEFAULTS, ...(priceList.geometry || {}) };
  const length = Number(inputs.lengthMetres);
  const width = Number(inputs.widthMetres);
  if (!Number.isFinite(length) || length < 1.2 || length > 8) {
    return { ok: false, reason: "The long side must be between 1.2 and 8.0 metres.", field: "lengthMetres" };
  }
  if (!Number.isFinite(width) || width < 1.2 || width > 8) {
    return { ok: false, reason: "The short side must be between 1.2 and 8.0 metres.", field: "widthMetres" };
  }
  if (!["straight", "l_shape"].includes(inputs.layout)) {
    return { ok: false, reason: "Choose a layout: straight or l_shape.", field: "layout" };
  }
  if (!findById(priceList.cabinets, inputs.cabinet)) {
    return { ok: false, reason: "Choose a cabinet finish from the price list.", field: "cabinet" };
  }
  if (!findById(priceList.worktops, inputs.worktop)) {
    return { ok: false, reason: "Choose a worktop from the price list.", field: "worktop" };
  }
  const appliances = inputs.appliances || "none";
  if (appliances !== "none" && !findById(priceList.appliances, appliances)) {
    return { ok: false, reason: "Choose an appliance package from the price list, or none.", field: "appliances" };
  }
  if (inputs.budget !== undefined && inputs.budget !== null && inputs.budget !== "") {
    const budget = Number(inputs.budget);
    if (!Number.isFinite(budget) || budget < 3000 || budget > 200000) {
      return { ok: false, reason: "A budget, when given, must be between 3,000 and 200,000.", field: "budget" };
    }
  }
  const run = inputs.layout === "l_shape"
    ? round(length + width - geometry.cornerDeduction, 1)
    : round(length, 1);
  if (run < geometry.minRun || run > geometry.maxRun) {
    return {
      ok: false,
      reason: `That gives ${run} metres of cabinet run. This price list covers runs between ${geometry.minRun} and ${geometry.maxRun} metres.`,
      field: "layout",
    };
  }
  return { ok: true };
}

/**
 * Price one kitchen. Every number in the result comes from the price list and the inputs.
 *
 * :param priceList: The published price list.
 * :param inputs: lengthMetres, widthMetres, layout, cabinet, worktop, appliances, budget, pickup.
 * :return: {ok: true, offer} or {ok: false, reason, field}.
 */
export function buildOffer(priceList, inputs) {
  const check = validateOfferInputs(priceList, inputs);
  if (!check.ok) {
    return check;
  }
  const geometry = { ...DEFAULTS, ...(priceList.geometry || {}) };
  const length = Number(inputs.lengthMetres);
  const width = Number(inputs.widthMetres);
  const cabinet = findById(priceList.cabinets, inputs.cabinet);
  const worktop = findById(priceList.worktops, inputs.worktop);
  const appliances = findById(priceList.appliances, inputs.appliances) || null;
  const fixed = priceList.fixed || {};

  const run = inputs.layout === "l_shape"
    ? round(length + width - geometry.cornerDeduction, 1)
    : round(length, 1);
  const worktopArea = round(run * geometry.worktopDepthPerMetre, 1);
  const doors = Math.ceil(round(run / geometry.doorWidth, 2));

  const lines = [];
  const add = (code, description, quantity, unit, unitPrice) => {
    lines.push({ code, description, quantity, unit, unitPrice, total: round(quantity * unitPrice, 0) });
  };

  add(cabinet.code, `Cabinets, ${cabinet.name}`, run, "m", cabinet.perMetre);
  if (cabinet.handleCode && cabinet.handlePerDoor) {
    add(cabinet.handleCode, `Handles for ${cabinet.name}`, doors, "door", cabinet.handlePerDoor);
  }
  add(worktop.code, `Worktop, ${worktop.name}`, worktopArea, "m2", worktop.perSquareMetre);
  if (fixed.plinth) {
    add(fixed.plinth.code, "Plinth, matched to the cabinets", run, "m", fixed.plinth.perMetre);
  }
  if (fixed.sink) {
    add(fixed.sink.code, "Sink and tap", 1, "set", fixed.sink.price);
  }
  if (appliances) {
    add(appliances.code, `Appliances, ${appliances.name}`, 1, "set", appliances.price);
  }
  if (fixed.fitting) {
    add(fixed.fitting.code, "Fitting by our own team", run, "m", fixed.fitting.perMetre);
  }
  if (fixed.delivery) {
    const pickup = Boolean(inputs.pickup);
    add(fixed.delivery.code, pickup ? "Pickup from the showroom" : "Delivery", 1, "trip", pickup ? 0 : fixed.delivery.price);
  }

  const total = lines.reduce((sum, line) => sum + line.total, 0);
  const budget = inputs.budget === undefined || inputs.budget === null || inputs.budget === "" ? null : round(Number(inputs.budget), 0);

  return {
    ok: true,
    offer: {
      priceListId: priceList.id,
      currency: priceList.currency,
      inputs: {
        lengthMetres: length,
        widthMetres: width,
        layout: inputs.layout,
        cabinet: cabinet.id,
        worktop: worktop.id,
        appliances: appliances ? appliances.id : "none",
        pickup: Boolean(inputs.pickup),
      },
      cabinetRunMetres: run,
      worktopSquareMetres: worktopArea,
      doors,
      lines,
      total: round(total, 0),
      budget,
      overBudget: budget === null ? null : round(total - budget, 0) > 0,
      stoneMaterial: worktop.stone ? worktop.id : null,
      assumptions: [
        "Sizes are the visitor's own, not measured.",
        `Price list ${priceList.id}, valid until ${priceList.validUntil}.`,
        "Worktop cut-outs for the sink and hob are included.",
        "The offer becomes final after a measuring visit.",
      ],
    },
  };
}
