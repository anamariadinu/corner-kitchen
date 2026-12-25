# Corner Kitchen: an open agentic web demo

A fictional kitchen showroom in Timisoara publishes its price list, its actions and its agent
network as an open agentic website, so a customer's own AI agent can price a kitchen line by
line, ask a second site about stone stock, and book a free measuring visit.

Built for the [Open Agentic Web Challenge](https://cognizant-agenticweb.devpost.com/)
(Cognizant), January 2027.

- Showroom: https://kitchen-corner-106.pages.dev/
- Stone supplier: https://piatra-nova.pages.dev/
- Demo video (1:23, screen recording, the entrant's own voice): https://youtu.be/zfyEGCEyBsA

## The problem it answers

A kitchen quote normally takes days: a visit, measurements, a phone call, a PDF. This demo shows
the same transaction as a page that a customer's agent can read and act on, with no platform in
the middle. The price list is public, the total is computed by the site's own code, and anything
that cannot be undone waits for the visitor's confirmation.

## What is in this repo

| path | what it is |
| --- | --- |
| `kitchen-corner/` | the showroom site |
| `kitchen-corner/kitchen_corner.network.json` | the agent network: three agents (`kitchen_consultant`, `offer_checker`, `worktop_scout`) and the three site tools |
| `kitchen-corner/agent-manifest.json` | what an agent may call, which peer sites it may reach, and the router |
| `kitchen-corner/site-actions.js` | the page's own functions, exposed to the agents as `website_*` tools |
| `kitchen-corner/quote-engine.js` | the deterministic pricing engine |
| `kitchen-corner/tools/` | the quote engine on its own page, for other developers (MIT) |
| `piatra-nova/` | the second site, a stone supplier with its own network (`slab_desk`) and two tools |
| `runtime/` | the browser runtime (Apache 2.0, from `cognizant-ai-lab/nsdeploy` at commit `53a787c`, with the edits described in `kitchen-corner/runtime/README.md`) |
| `screenshots/` | the six submission screenshots |

## How the price is computed

`quote-engine.js` turns a price list plus a kitchen description into lines: code, description,
quantity, unit price, total. The model chooses which lines apply and asks for the measurements it
is missing. It never does the arithmetic and cannot invent a price. The same input always gives the
same total: an L-shaped kitchen of 3.4 by 2.6 metres, Compact fronts, quartz Calacatta worktop and
the pyrolytic appliance package comes to 24,719 lei, in eight lines, on a 5.4 m cabinet run and
3.5 m2 of worktop.

## Two sites, one consent card

`links.json` points the showroom at the supplier. When the visitor asks about stock, the showroom's
network calls Piatra Nova's network in the same browser, on the visitor's own key, and only after
the visitor agrees in a confirmation card. The supplier site calls no other site. Its own actions
are reachable by another agentic site through `bridge/action-bridge.html`.

## Running it locally

Static files, no build step:

```
python3 -m http.server 8080 --directory kitchen-corner
```

then open http://localhost:8080/. The visitor supplies the model: an API key pasted in the page's
settings, or a sign-in with Otari. Nothing runs on a server of ours, and the site holds no keys.

## Spec conformance

- a publicly accessible `.json` that describes the agent network and its capabilities:
  `kitchen_corner.network.json`, served at the site root
- a runtime that runs the network in the browser: `runtime/`
- an interface for people and agents to work with the network: `index.html`
- an optional interface to configure the LLM and the key: the settings panel on the same page
- the network acts on the website through `website_get_showroom_state`, `website_build_offer` and
  `website_book_visit`, and can be called by another agentic website through the action bridge
- a second agentic website that the first one calls, with the visitor's consent

## License

Our code is MIT, see `LICENSE`. The browser runtime in `kitchen-corner/runtime/` and
`piatra-nova/runtime/` is Apache 2.0 from nsdeploy, with its license in `runtime/LICENSE.txt`.

## Notes

Both businesses are fictional and every price is invented. Nothing is paid, ordered or delivered.
The site uses no third-party trademarks and no music.
