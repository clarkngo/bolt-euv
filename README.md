# My Bolt EUV

My white 2023 Chevrolet Bolt EUV LT, drawn in code two ways.

**Live:** https://clarkngo.github.io/bolt-euv/

| Page | What it is |
|---|---|
| [3D machine and blueprint](https://clarkngo.github.io/bolt-euv/) | The whole car built from Three.js parts. Turn it, explode it, cut it open to watch power run in Drive, Regen and Charge, or flip it to a blueprint with callouts and dimensions. |
| [Power-flow mimic](https://clarkngo.github.io/bolt-euv/mimic/) | A live cutaway you can drive, brake, heat and plug in, with four scenarios: city blocks, winter highway, downhill on a full battery, and a cold fast charge. The driver's seat has hotkeys (shown on each control) and can sit beside the diagram: press V. |

Both pages have sound, on by default (most browsers hold it until your first click or key press): the steady spaceship-like hum the Bolt makes at low speed (rebuilt from notes measured in a clip of [@Nebula1701's](https://www.youtube.com/@Nebula1701) Bolt EUV video, about 588, 658 and 980 Hz), a soft rev as it pulls away, tires and wind, brakes, contactors, the plug-in horn chirp and a horn. There is a separate Music button with an original night-drive loop. It is all synthesized in [`sound.js`](sound.js) with Web Audio, not recorded from the car.

The styles come from [Seawater Pump P-101A](https://clarkngo.github.io/animation-styles/pump-blueprint/) and [OWS-1 oily water separator](https://clarkngo.github.io/animation-styles/bilge-separator/) in [animation-styles](https://github.com/clarkngo/animation-styles).

## What is real and what is estimated

- **Published figures:** 169.5 × 69.7 × 63.6 in, 105.3 in wheelbase, 65 kWh, 288 cells in 96 groups of three, 200 hp, 266 lb-ft, 247 miles EPA range, 11.5 kW AC and 55 kW DC charging. Sources: [Wikipedia](https://en.wikipedia.org/wiki/Chevrolet_Bolt), [Edmunds](https://edmunds.com/chevrolet/bolt-euv/2023/features-specs), [KBB](https://www.kbb.com/chevrolet/bolt-euv/2023/specs/).
- **From the Bolt EV, its sister car:** the 7.05:1 gear ratio, the pack weight, and the [three coolant loops](https://insideevs.com/news/341527/weberauto-examines-the-chevy-bolt-evs-battery-coolant-system/) and heater sizes.
- **Estimated:** the body shape (by eye, from photos), where parts sit under the hood, the battery module layout, and the mimic's drag, charging taper, regen limits and temperatures.

Not a service guide. Not affiliated with General Motors or Chevrolet.

## Run locally

No build step. Three.js and fonts load from a CDN.

```bash
python3 -m http.server 8000
```
