// Corner Kitchen: the page's own data and operations.
// The page's buttons and forms call the same methods the agent's site actions call, so
// the assistant and a visitor using the page follow one set of rules. The pricing itself
// is in quote-engine.js, which this site publishes for anyone to reuse.
import { buildOffer as priceKitchen } from "./quote-engine.js";

export const PRICE_LIST = {
  id: "KC-PL-2026-12",
  validUntil: "2027-03-31",
  currency: "lei",
  vat: "Prices include 21% VAT.",
  geometry: {
    worktopDepthPerMetre: 0.65,
    doorWidth: 0.6,
    cornerDeduction: 0.6,
    minRun: 1.8,
    maxRun: 9,
  },
  cabinets: [
    { id: "linea_matt", code: "KC-CAB-LINEA", name: "Linea handleless, matt lacquer", perMetre: 2450, handleCode: null, handlePerDoor: 0 },
    { id: "oak_shaker", code: "KC-CAB-OAK", name: "Oak shaker, painted frame", perMetre: 2150, handleCode: "KC-HANDLE-OAK", handlePerDoor: 45 },
    { id: "compact_mel", code: "KC-CAB-COMP", name: "Compact melamine", perMetre: 1380, handleCode: "KC-HANDLE-COMP", handlePerDoor: 25 },
  ],
  worktops: [
    { id: "quartz_calacatta", code: "KC-TOP-QZ", name: "Quartz, Calacatta look", perSquareMetre: 1950, stone: true },
    { id: "granite_nero", code: "KC-TOP-GR", name: "Granite, Nero", perSquareMetre: 1450, stone: true },
    { id: "laminate_hpl", code: "KC-TOP-HPL", name: "Laminate HPL", perSquareMetre: 480, stone: false },
  ],
  appliances: [
    { id: "pkg_basic", code: "KC-APP-BASIC", name: "Oven, hob and hood", price: 4200 },
    { id: "pkg_pyro", code: "KC-APP-PYRO", name: "Pyrolytic oven, induction hob and hood", price: 6800 },
  ],
  fixed: {
    plinth: { code: "KC-PLINTH", perMetre: 85 },
    sink: { code: "KC-SINK-01", price: 780 },
    fitting: { code: "KC-FIT", perMetre: 320 },
    delivery: { code: "KC-DELIV", price: 450 },
  },
};

export const LAYOUTS = {
  straight: "One straight run",
  l_shape: "L shape, two runs meeting in a corner",
};

export const BOOKING_TIMES = ["10:00", "12:00", "16:00", "18:00"];

// Views the page and the actions use, derived from the price list.
export const FINISHES = Object.fromEntries(
  PRICE_LIST.cabinets.map((c) => [c.id, { name: c.name, cabinetCode: c.code, perMetre: c.perMetre }]),
);
export const WORKTOPS = Object.fromEntries(
  PRICE_LIST.worktops.map((w) => [w.id, { name: w.name, code: w.code, perSquareMetre: w.perSquareMetre, stone: w.stone }]),
);
export const APPLIANCE_PACKAGES = Object.fromEntries([
  ...PRICE_LIST.appliances.map((a) => [a.id, { name: a.name, code: a.code, price: a.price }]),
  ["pkg_none", { name: "No appliances", code: "KC-APP-NONE", price: 0 }],
]);

/**
 * The page's state and operations. One instance is shared by the page and the actions.
 */
export class CornerKitchenPage {
  constructor() {
    this.version = 0;
    this.offer = null;
    this.booking = null;
  }

  catalogIds() {
    return {
      finishes: PRICE_LIST.cabinets.map((c) => c.id),
      worktops: PRICE_LIST.worktops.map((w) => w.id),
      appliancePackages: Object.keys(APPLIANCE_PACKAGES),
      layouts: Object.keys(LAYOUTS),
      bookingTimes: BOOKING_TIMES.slice(),
    };
  }

  getState() {
    return {
      version: this.version,
      priceList: {
        id: PRICE_LIST.id,
        validUntil: PRICE_LIST.validUntil,
        currency: PRICE_LIST.currency,
        vat: PRICE_LIST.vat,
      },
      showroom: {
        name: "Corner Kitchen",
        city: "Timisoara",
        address: "Str. Fabricii 14, Timisoara",
        hours: "Monday to Friday 10:00 to 18:00, Saturday 10:00 to 14:00",
        note: "A fictional showroom built for the Open Agentic Web Challenge. Every price here is invented.",
        partners: [
          {
            name: "Piatra Nova",
            what: "Stone supplier for quartz and granite worktops",
            url: "https://piatra-nova.pages.dev/",
          },
        ],
      },
      finishes: PRICE_LIST.cabinets.map((c) => ({ id: c.id, name: c.name, code: c.code, leiPerMetre: c.perMetre })),
      worktops: PRICE_LIST.worktops.map((w) => ({ id: w.id, name: w.name, code: w.code, leiPerSquareMetre: w.perSquareMetre, stone: w.stone })),
      appliancePackages: Object.entries(APPLIANCE_PACKAGES).map(([id, a]) => ({ id, name: a.name, code: a.code, lei: a.price })),
      layouts: Object.entries(LAYOUTS).map(([id, name]) => ({ id, name })),
      fixedLines: {
        plinth: { code: PRICE_LIST.fixed.plinth.code, leiPerMetre: PRICE_LIST.fixed.plinth.perMetre },
        sinkAndTap: { code: PRICE_LIST.fixed.sink.code, lei: PRICE_LIST.fixed.sink.price },
        fitting: { code: PRICE_LIST.fixed.fitting.code, leiPerMetre: PRICE_LIST.fixed.fitting.perMetre },
        delivery: { code: PRICE_LIST.fixed.delivery.code, lei: PRICE_LIST.fixed.delivery.price },
      },
      rules: {
        roomSides: "Each side between 1.2 and 8.0 metres.",
        cabinetRun: "Between 1.8 and 9.0 metres of cabinet run.",
        worktopDepth: "Worktop is priced at 0.65 square metres per metre of run.",
        doors: "One door per 0.6 metres of run, rounded up.",
        delivery: "Delivery is inside Timis county. Pickup from the showroom is free.",
        booking: "Measuring visits run Monday to Friday, from tomorrow to 60 days ahead, at 10:00, 12:00, 16:00 or 18:00.",
        final: "The offer is an estimate from the sizes the visitor gives. It becomes final after the free measuring visit.",
      },
      offer: this.offer,
      booking: this.booking,
    };
  }

  /**
   * Price a kitchen from the published price list, through the shared quote engine.
   *
   * :param args: lengthMetres, widthMetres, layout, finish, worktop, appliances, budget, pickup.
   * :return: The offer, or {ok: false, reason, field}.
   */
  buildOffer(args) {
    const result = priceKitchen(PRICE_LIST, {
      lengthMetres: args.lengthMetres,
      widthMetres: args.widthMetres,
      layout: String(args.layout || ""),
      cabinet: String(args.finish || ""),
      worktop: String(args.worktop || ""),
      appliances: String(args.appliances || "none"),
      budget: args.budget,
      pickup: Boolean(args.pickup),
    });
    if (!result.ok) {
      return result;
    }
    this.version += 1;
    this.offer = { ...result.offer, version: this.version };
    return { ok: true, offer: this.offer, version: this.version };
  }

  checkVisit(args) {
    const date = String(args.date || "");
    const time = String(args.time || "");
    const name = String(args.name || "").trim();

    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      return { ok: false, reason: "Give the visit date as YYYY-MM-DD.", field: "date" };
    }
    const day = new Date(`${date}T12:00:00Z`);
    if (Number.isNaN(day.getTime())) {
      return { ok: false, reason: "That date is not a real date.", field: "date" };
    }
    const weekday = day.getUTCDay();
    if (weekday === 0 || weekday === 6) {
      return { ok: false, reason: "Measuring visits are Monday to Friday only.", field: "date" };
    }
    const today = new Date();
    const start = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate()));
    const days = Math.round((day.getTime() - start.getTime()) / 86400000);
    if (days < 1 || days > 60) {
      return { ok: false, reason: "Book from tomorrow up to 60 days ahead.", field: "date" };
    }
    if (!BOOKING_TIMES.includes(time)) {
      return { ok: false, reason: `Choose a time: ${BOOKING_TIMES.join(", ")}.`, field: "time" };
    }
    if (!name || name.length > 80) {
      return { ok: false, reason: "Give the name for the visit, up to 80 characters.", field: "name" };
    }
    if (this.booking && this.booking.date === date && this.booking.time === time) {
      return { ok: false, reason: "This page already has a visit at that day and time.", field: "time" };
    }
    return { ok: true, slot: { date, time, name } };
  }

  bookVisit(args) {
    if (Number(args.expectedVersion) !== this.version) {
      return {
        ok: false,
        reason: `The page changed since that read. Read it again: the current version is ${this.version}.`,
        field: "expectedVersion",
      };
    }
    const check = this.checkVisit(args);
    if (!check.ok) {
      return check;
    }
    const { date, time, name } = check.slot;
    const note = String(args.note || "").slice(0, 200);
    const seed = `${date}|${time}|${name}`;
    let hash = 0;
    for (let i = 0; i < seed.length; i += 1) {
      hash = (hash * 31 + seed.charCodeAt(i)) % 2176782336;
    }
    const code = `KC-${hash.toString(36).toUpperCase().padStart(6, "0")}`;
    this.version += 1;
    this.booking = {
      code,
      date,
      time,
      name,
      note,
      where: "Corner Kitchen, Str. Fabricii 14, Timisoara",
      withWhat: this.offer
        ? {
            priceListId: this.offer.priceListId,
            cabinetRunMetres: this.offer.cabinetRunMetres,
            worktop: WORKTOPS[this.offer.inputs.worktop].name,
            total: this.offer.total,
          }
        : null,
      bookedAtVersion: this.version,
    };
    return { ok: true, booking: this.booking, version: this.version };
  }
}

export const App = { page: new CornerKitchenPage() };

// ---------------------------------------------------------------------------
// The page's own interface. It calls the same methods the site actions call.
// ---------------------------------------------------------------------------

function wire() {
  const page = App.page;
  const $ = (id) => document.getElementById(id);

  const offerForm = $("offer-form");
  const offerBody = $("offer-body");
  const offerSummary = $("offer-summary");
  const offerNote = $("offer-note");
  const offerEmpty = $("offer-empty");

  const renderOffer = () => {
    const offer = page.offer;
    if (!offer) return;
    offerBody.textContent = "";
    for (const line of offer.lines) {
      const tr = document.createElement("tr");
      for (const value of [
        line.code,
        line.description,
        `${line.quantity} ${line.unit}`,
        line.total.toLocaleString("en-GB"),
      ]) {
        const td = document.createElement("td");
        td.textContent = value;
        tr.append(td);
      }
      offerBody.append(tr);
    }
    offerSummary.textContent = `${offer.total.toLocaleString("en-GB")} ${offer.currency}`;
    offerNote.textContent = offer.budget === null
      ? `Price list ${offer.priceListId}. Estimate only, final after the measuring visit.`
      : offer.overBudget
        ? `Over the ${offer.budget.toLocaleString("en-GB")} lei budget by ${(offer.total - offer.budget).toLocaleString("en-GB")} lei. Ask the assistant for a cheaper variant.`
        : `Inside the ${offer.budget.toLocaleString("en-GB")} lei budget, by ${(offer.budget - offer.total).toLocaleString("en-GB")} lei. Price list ${offer.priceListId}.`;
    offerEmpty.hidden = true;
    $("offer-table-wrap").hidden = false;
    $("booking-panel").hidden = false;
  };

  if (offerForm) {
    offerForm.addEventListener("submit", (event) => {
      event.preventDefault();
      const result = page.buildOffer({
        lengthMetres: $("length").value,
        widthMetres: $("width").value,
        layout: $("layout").value,
        finish: $("finish").value,
        worktop: $("worktop").value,
        appliances: $("appliances").value,
        pickup: $("pickup").checked,
        budget: $("budget").value,
      });
      if (!result.ok) {
        offerNote.textContent = result.reason;
        return;
      }
      renderOffer();
    });
  }

  const bookingForm = $("booking-form");
  if (bookingForm) {
    bookingForm.addEventListener("submit", (event) => {
      event.preventDefault();
      const check = page.checkVisit({
        date: $("visit-date").value,
        time: $("visit-time").value,
        name: $("visit-name").value,
      });
      if (!check.ok) {
        $("booking-status").textContent = check.reason;
        return;
      }
      const ok = window.confirm(`Book a measuring visit on ${check.slot.date} at ${check.slot.time}?`);
      if (!ok) {
        $("booking-status").textContent = "Nothing was booked.";
        return;
      }
      const result = page.bookVisit({
        date: check.slot.date,
        time: check.slot.time,
        name: check.slot.name,
        note: $("visit-note").value,
        expectedVersion: page.version,
      });
      if (!result.ok) {
        $("booking-status").textContent = result.reason;
        return;
      }
      $("booking-status").textContent = `Booked. Your reference is ${result.booking.code}.`;
      $("booking-receipt").textContent = `Visit ${result.booking.date} at ${result.booking.time}, ${result.booking.where}. Reference ${result.booking.code}.`;
      $("booking-receipt").hidden = false;
    });
  }

  const fillSelect = (id, entries) => {
    const select = $(id);
    if (!select) return;
    for (const [value, label] of entries) {
      const option = document.createElement("option");
      option.value = value;
      option.textContent = label;
      select.append(option);
    }
  };
  fillSelect("finish", Object.entries(FINISHES).map(([id, f]) => [id, `${f.name} (${f.perMetre} lei/m)`]));
  fillSelect("worktop", Object.entries(WORKTOPS).map(([id, w]) => [id, `${w.name} (${w.perSquareMetre} lei/m2)`]));
  fillSelect("appliances", Object.entries(APPLIANCE_PACKAGES).map(([id, a]) => [id, `${a.name} (${a.price} lei)`]));
  fillSelect("layout", Object.entries(LAYOUTS));
  fillSelect("visit-time", BOOKING_TIMES.map((t) => [t, t]));
}

if (typeof document !== "undefined") {
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", wire);
  } else {
    wire();
  }
}
