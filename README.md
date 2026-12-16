# DPF Monitor for BMW iDrive 7 and 8

![DPF Monitor](apps/idrive7_dpf_app/icon.png)

DPF Monitor displays diesel particulate filter data on BMW MGU. Monitoring was developed on a BMW X5 G05 25d with iDrive 7. The experimental driving regeneration request in 0.2.0 has only been tested with simulated responses.

**Compatibility** — Thanks to [Giuseppe Salatino's ID8 work](https://github.com/giuseppesalatino-boop/mgu-apps-id8), the same package is expected to work on ID7 and ID8. I have no access to an ID8 vehicle to test compatibility. The wide layout was checked in the emulator. Store installation and operation on ID8 hardware remain unverified.

## Features

- Overview with soot load and regeneration status.
- Live Data with recent trends and optional raw diagnostic replies.
- Regeneration history and demo mode.
- Automatically starts with MGU in background (can be disabled in settings).
- Optional KOMBI notifications via [Cluster Render](https://github.com/robertnisipeanu/idrive-apps/tree/main/native/cluster-render).
- GPU rendering through the iDrive 7 Kit.
- Optional experimental Regeneration page, disabled by default. See the diagnostic write warning below.

Choose **Settings → Distance unit** just above **Temperature unit**. Kilometres are the default. Switching to miles also converts past intervals and the estimated distance to the next regeneration.

## KOMBI notification setup

1. In full-screen mode open **Settings → Instrument cluster (requires Cluster Render) → Cluster Render**. Enabling notifications also checks availability.
2. If the service is missing and MGU Store offers the official tool from `robertnisipeanu/idrive-apps`, select **Install Cluster Render**. Check the version and choose **Confirm installation** or **Cancel**. The app asks [MGU Store](https://github.com/robertnisipeanu/mgu-store/blob/main/native/mgu-updater/README.md#the-socket) to install the tool once. It never reboots the unit.
3. Follow restart instructions in MGU Store if prompted. Select **Check again**. **Ready** means the service replied. Enable notifications and use **Show test notification (ON / OFF)** to check the instrument cluster.
4. If the option is missing, the installation fails or the service stays unavailable, check the package and connectivity directly in MGU Store. DPF monitoring works without this tool.

## 3D VIEW

**3D VIEW** is enabled by default. Toggle it under **Settings / Show 3D VIEW**. The cylinder layout remains in **Settings / Experimental**. Select DPF, Glow plugs or EGR using the buttons on the left. The DPF cutaway combines soot load and heat. **Glow plug layout** offers Auto, B37 (3), B47 (4) and B57 (6). A layout does not guarantee individual cylinder readings.

The EGR view uses pre-DPF temperature as a hot-side reference. On recognized D83BX7C0 variants it reads valve and bypass positions, outlet temperature and coolant temperature. Other variants may show partial data or dashes. The 100 °C cooling approximation applies only to simulation. Vehicle readings are never filled with simulated temperatures.

## Screenshots

### Overview during regeneration

The exhaust heats up, soot burns off and the distance counter resets when regeneration finishes.

![DPF Monitor showing a regeneration from the initial request through cooldown](screenshots/overview.gif)

### 3D VIEW — Glow plugs

The B47 view shows the four glow plugs heating up and cooling down as the applied power changes.

![Four glow plugs heating to red and cooling down in the B47 view](screenshots/glow-plugs.gif)

Both animations are accelerated recordings from the ID7 emulator using simulated data.

### Live Data
![Live Data](screenshots/live_data.png)

### Regeneration History
![History](screenshots/history.png)

### Notifications on Kombi
![KOMBI notification](screenshots/kombi.jpg)

## Installation

Requires the Idrive unit to be rooted and [mgu-store](https://github.com/robertnisipeanu/mgu-store) to be installed, then add this line as a repo

```text
sas46/idrive7_dpf_app
```

The repository includes `mgu-repo.json` for source builds. The BMW OAP SDK is not distributed here.

## Language and translations

Open **Settings → Language**, the first setting, and select **English**, **简体中文** (Simplified Chinese) or **Italiano** (Italian). English is the default. All languages ship in one package and the app saves your choice.

1. To review an existing translation, open the [Italian catalog](translations/languages/it.json) or the [Simplified Chinese catalog](translations/languages/CN.json). To add a language, copy the [translation template](translations/template.json) into [the language folder](translations/languages) under a new name such as **de.json**.
2. Set `name` to the native language name, such as `Italiano` or `Deutsch`. Inside `strings`, keep the English keys exactly as shown and translate the values on the right. Empty values use an available kit translation or fall back to English. Preserve units and identifiers. “Regeneration requested” means waiting for suitable conditions. “Regeneration running” means the cycle has started. “Regeneration starts at” refers to soot mass in grams.
3. Use the [phrase guide](#phrase-guide) to find each label. Save on a branch in your fork and open a pull request against main. Mention the language and screens covered. Include a screenshot if characters are missing or labels are clipped.

A minimal Italian file:

```json
{"name":"Italiano","strings":{"Language":"Lingua","Regeneration requested":"Rigenerazione richiesta"}}
```

Simplified Chinese translation and font contributions by JackieZ123430 ([original pull request](https://github.com/sas46/idrive7_dpf_app/pull/2)).

## Local development (Windows)

Requirements: Python 3, Node.js and the OAP SDK obtained from your own MGU. Place the SDK in `oap-sdk/` at the project root (including `index.js` and `package.json`). Never commit it.

```cmd
python kit\tools\build.py idrive7_dpf_app
node kit\tools\preview.js dist\idrive7_dpf_app preview BTN_LIVE BTN_HISTORY
node tests\readonly-diag.test.js
```

The preview uses simulated data. The release workflow checks read-only monitoring and exercises the separate request path with a mock diagnostic transport.

## Experimental driving regeneration request

Monitoring stays read-only by default. **Settings → Experimental → Enable regeneration page** adds the Regeneration tab. Demo mode only simulates confirmation. On a vehicle, **REQUEST REGEN → ARE YOU SURE?** authorizes one diagnostic write. Confirmation expires after 10 seconds or when leaving the page.

**Incorrect use may damage the DPF or engine.** This is a request for a cycle while driving. It cannot start a stationary service regeneration. The DDE decides whether and when to run the cycle. Do not interact with the display while driving.

The method follows [Hubert Rybak's Diesel documentation](https://github.com/Hubert-Rybak/bmw-apps/blob/main/apps/hr_diesel/README.md#request-regeneration). It writes a service record setting the calculated fuel consumption since regeneration (QFL) to 200 L. This changes a stored counter and can affect displayed fuel data. Acceptance only confirms the write. A timeout leaves the outcome unknown. There are no automatic retries and further attempts are blocked for ten minutes.

- The app identifies the DDE via F150 and supports selected DDE 7.x, 8.3 and 9.4 identifiers listed in [regeneration-status.js](apps/idrive7_dpf_app/regeneration-status.js). Matching an identifier does not establish hardware compatibility.
- The app checks identity, regeneration status and lock again before sending. A nonzero 44C2 shows **REGEN LOCKED** in red. Unknown lock, unknown DDE, missing request status, an existing request or active regeneration also prevent sending.
- **Too cold** marks coolant at or below 75 °C and upstream exhaust at or below 240 °C. White means above that reference. These indicators do not establish readiness.
- 44BB values 1 and 6 mean requested, 2 and 4 mean running. A request with fresh upstream exhaust above 470 °C still counts as running. Additional activity indicators are 467E bit 1 and, for DDE 8.3, 5372 bit 0. Each must first be observed low to contribute to monitoring. Raw readings are available in Live Data.

## Credits and licensing

See [third-party notices](THIRD_PARTY_NOTICES.md) and [changelog](CHANGELOG.md). The upstream Kit retains its MIT license and fonts retain their respective licenses. The DPF application is prepared for distribution under the [MIT license](LICENSE). Third-party components retain their respective licenses.

## Preview

Experimental page (development preview with simulated data; not an in-car screenshot):

![Experimental regeneration page](screenshots/regeneration-demo.png)

## Phrase guide

| English key | Screen or control |
| --- | --- |
| `A longer drive at a steady speed helps the filter to clean itself` | Overview |
| `Always` | Settings → Demo data |
| `Ash` | Overview → filter illustration |
| `At a steady speed` | Shared label or kit vocabulary; no dedicated menu item |
| `Auto` | Settings → Demo data |
| `Auto (learned)` | Settings → Regeneration starts at |
| `Average` | Overview, Live data, History |
| `Average interval` | Live data |
| `Average regeneration interval` | Live data → Raw replies |
| `Background` | Shared label or kit vocabulary; no dedicated menu item |
| `Background monitoring` | Settings → Monitor DPF in background |
| `Before DPF` | Live data, Overview → filter illustration |
| `Before oxidation catalyst` | Live data |
| `Blue` | Settings → Highlight colour |
| `COOL` | Shared label or kit vocabulary; no dedicated menu item |
| `Celsius` | Settings → Temperature unit |
| `Cluster Render status` | Shared label or kit vocabulary; no dedicated menu item |
| `Code` | Shared label or kit vocabulary; no dedicated menu item |
| `Command` | Shared label or kit vocabulary; no dedicated menu item |
| `Completed` | History, KOMBI / Cluster Render status |
| `Connecting` | Live data → Raw replies, KOMBI / Cluster Render status |
| `Connecting...` | Shared label or kit vocabulary; no dedicated menu item |
| `Current conditions / reference requirements` | Regeneration |
| `DEMO` | Overview → filter illustration |
| `DPF Monitor` | Shared label or kit vocabulary; no dedicated menu item |
| `DRIVE` | Shared label or kit vocabulary; no dedicated menu item |
| `Demo data` | Settings → Demo data |
| `Demo: nothing is saved` | History |
| `Diagnostic link down` | Shared label or kit vocabulary; no dedicated menu item |
| `Last` | History, most recent completed interval |
| `Distance unit` | Settings → Distance unit |
| `Kilometres (km)` | Settings → Distance unit |
| `Miles (mi)` | Settings → Distance unit |
| `Distance between regenerations (mi)` | History |
| `Distance between regenerations (km)` | History |
| `Distance since last regeneration` | Regeneration |
| `Distance since regeneration` | Live data → Raw replies |
| `Duration` | History, KOMBI / Cluster Render status |
| `EDRIVE` | Shared label or kit vocabulary; no dedicated menu item |
| `Enable cluster notifications (requires Cluster Render)` | Settings → Enable cluster notifications (requires Cluster Render) |
| `Enable regeneration page` | Settings → Enable regeneration page |
| `Ended, checking...` | History |
| `Engine coolant` | Regeneration |
| `Engine time since regeneration` | Live data, Live data → Raw replies |
| `Engine unit 0x` | Live data → Raw replies |
| `Engine unit memory` | History |
| `Exhaust before DPF` | Regeneration |
| `Exhaust temperature before DPF` | Overview, Live data → Raw replies |
| `Exhaust temperature before oxi cat` | Live data → Raw replies |
| `Experimental` | Settings → Enable regeneration page, Regeneration |
| `FORCING REGEN IS NOT RECOMMENDED` | Regeneration |
| `Fahrenheit` | Settings → Temperature unit |
| `Flow resistance` | Live data |
| `Flow resistance (filtered)` | Live data → Raw replies |
| `Fuel` | Overview, Live data |
| `Fuel since regeneration` | Live data, Live data → Raw replies |
| `Full screen` | Settings → Screen layout |
| `GPU 60 fps (default)` | Settings → Renderer |
| `Highlight colour` | Settings → Highlight colour |
| `History` | Live data, History, Navigation |
| `History  -  last 5 min` | Live data |
| `Idle (no active notification)` | KOMBI / Cluster Render status |
| `Inactive` | Live data |
| `Incorrect use may damage the DPF or engine.` | Regeneration |
| `Instrument cluster (requires Cluster Render)` | Settings → Enable cluster notifications (requires Cluster Render), Settings → Regeneration requested, Settings → Regeneration in progress, Settings → Regeneration completed, Settings → Notification display mode, Settings → Notification duration, Settings → Show test notification (ON / OFF) |
| `Interrupted` | History |
| `Interruption status` | Live data |
| `Interval` | Overview, Live data, History |
| `LEVEL` | Shared label or kit vocabulary; no dedicated menu item |
| `Language` | Settings → Language |
| `Length` | Shared label or kit vocabulary; no dedicated menu item |
| `Link down` | Live data → Raw replies |
| `Link up` | Live data → Raw replies |
| `Live data` | Live data, Navigation |
| `Live data: show raw replies` | Settings → Live data: show raw replies |
| `Lock status` | Live data |
| `MONITOR` | Shared label or kit vocabulary; no dedicated menu item |
| `Monitor DPF in background` | Settings → Monitor DPF in background |
| `Never` | Settings → Demo data |
| `Next regeneration in approximately` | Overview |
| `No` | Overview, Live data → Raw replies, History, Regeneration, KOMBI / Cluster Render status, Overview → filter illustration |
| `No answer` | Live data → Raw replies |
| `No data` | Overview |
| `No diagnostic link` | Shared label or kit vocabulary; no dedicated menu item |
| `No reading from the engine unit` | Shared label or kit vocabulary; no dedicated menu item |
| `No regeneration recorded yet` | History |
| `No reply - is the ignition on?` | Shared label or kit vocabulary; no dedicated menu item |
| `Not available on this vehicle` | Shared label or kit vocabulary; no dedicated menu item |
| `Notification display mode` | Settings → Notification display mode |
| `Notification duration` | Settings → Notification duration |
| `Now` | History, Overview → filter illustration |
| `OFFLINE` | Shared label or kit vocabulary; no dedicated menu item |
| `OXI CAT` | Shared label or kit vocabulary; no dedicated menu item |
| `Oil ash in the filter` | History |
| `Oil ash mass` | Live data, Live data → Raw replies |
| `Open this app while a regeneration is running to record it.` | History |
| `Orange` | Settings → Highlight colour |
| `Overview` | Overview, Overview → filter illustration, Navigation |
| `Particulate filter` | Overview |
| `Particulate filter OK` | Overview |
| `Peak` | History |
| `Persistent notification bar` | Settings → Notification display mode |
| `Pressure` | Live data, Overview → filter illustration |
| `Pressure difference` | Live data, Overview → filter illustration, Live data → Raw replies |
| `Process` | Shared label or kit vocabulary; no dedicated menu item |
| `REGENERATING` | Shared label or kit vocabulary; no dedicated menu item |
| `Rate` | Shared label or kit vocabulary; no dedicated menu item |
| `Read the engine unit every` | Settings → Read the engine unit every |
| `Reading from` | Shared label or kit vocabulary; no dedicated menu item |
| `Reading...` | History |
| `Red` | Settings → Highlight colour, Overview → filter illustration |
| `Red from` | Shared label or kit vocabulary; no dedicated menu item |
| `Regeneration` | Overview, Live data, History, Regeneration, KOMBI / Cluster Render status, Navigation |
| `Regeneration at approx.` | Overview |
| `Regeneration completed` | Settings → Regeneration completed, KOMBI / Cluster Render status |
| `Regeneration due` | Overview |
| `Regeneration from approx.` | Overview |
| `Regeneration in progress` | Settings → Regeneration in progress |
| `Regeneration interruption status` | Live data → Raw replies |
| `Regeneration lock status` | Live data → Raw replies |
| `Regeneration locked` | Regeneration |
| `Regeneration request` | Overview, KOMBI / Cluster Render status, Live data → Raw replies |
| `Regeneration requested` | Settings → Regeneration requested, Overview, KOMBI / Cluster Render status |
| `Regeneration running` | Overview, KOMBI / Cluster Render status |
| `Regeneration starts at` | Settings → Regeneration starts at |
| `Regeneration status` | Overview, Live data |
| `Regeneration status unknown` | Overview |
| `Regenerations` | History |
| `Renderer` | Settings → Renderer, KOMBI / Cluster Render status |
| `Renderer socket unavailable` | KOMBI / Cluster Render status |
| `Replies` | Live data → Raw replies |
| `Requested` | Live data |
| `Requests` | Live data → Raw replies |
| `Running` | Live data, History |
| `SCENE` | Shared label or kit vocabulary; no dedicated menu item |
| `SETTINGS` | Shared label or kit vocabulary; no dedicated menu item |
| `Samples` | Shared label or kit vocabulary; no dedicated menu item |
| `Screen layout` | Settings → Screen layout |
| `Seen afterwards (distance since regeneration went back to 0)` | History |
| `Settings` | Navigation |
| `Show test notification (ON / OFF)` | Settings → Show test notification (ON / OFF) |
| `Since regeneration` | Overview, Live data |
| `Software` | Settings → Renderer |
| `Soot` | Overview, Live data, History, Overview → filter illustration |
| `Soot load` | Overview, Live data |
| `Soot mass (calculated)` | Live data, Live data → Raw replies |
| `Soot mass (measured)` | Live data → Raw replies |
| `Start` | History |
| `State` | Overview, Live data, KOMBI / Cluster Render status |
| `Strict` | Shared label or kit vocabulary; no dedicated menu item |
| `TEMPERATURES` | Shared label or kit vocabulary; no dedicated menu item |
| `TEST` | KOMBI / Cluster Render status |
| `Temperature unit` | Settings → Temperature unit |
| `Temporary bar + persistent icon` | Settings → Notification display mode |
| `Temporary notification only` | Settings → Notification display mode |
| `Title` | Shared label or kit vocabulary; no dedicated menu item |
| `Unknown` | Live data |
| `Vehicle` | Shared label or kit vocabulary; no dedicated menu item |
| `WARM` | Shared label or kit vocabulary; no dedicated menu item |
| `WARM-UP` | Shared label or kit vocabulary; no dedicated menu item |
| `Waiting for regeneration conditions` | Overview |
| `Warm-up,` | Shared label or kit vocabulary; no dedicated menu item |
| `Watched` | Shared label or kit vocabulary; no dedicated menu item |
| `What changed` | Shared label or kit vocabulary; no dedicated menu item |
| `While the app was closed` | History |
| `Yes` | Regeneration, Overview → filter illustration |
| `alle` | Shared label or kit vocabulary; no dedicated menu item |
| `cell` | Overview → filter illustration |
| `float` | Shared label or kit vocabulary; no dedicated menu item |
| `iDrive (title and buttons by the HMI)` | Settings → Screen layout |
| `not asked yet` | Live data → Raw replies |
| `please keep the engine running` | Overview |
| `Glow plug layout` | Settings / Experimental |
| `Measured power` | 3D VIEW / Glow plugs |
| `Power draw` | 3D VIEW / Glow plugs |
| `Target temperature` | 3D VIEW / Glow plugs |
| `Shared temperature` | 3D VIEW / Glow plugs |
| `DDE state` | 3D VIEW / Glow plugs |
| `EGR valve` | 3D VIEW / EGR |
| `After EGR cooler` | 3D VIEW / EGR |
| `Bypass` | 3D VIEW / EGR |
| `Coolant` | 3D VIEW / EGR |
| `Glow plugs` | 3D VIEW / Glow plugs |
| `3D VIEW` | Navigation |
| `Show 3D VIEW` | Settings |
| `Cylinder` | 3D VIEW / Glow plugs |
| `Cluster Render` | Settings / Instrument cluster / Cluster Render |
| `Ready` | Settings / Instrument cluster / Cluster Render |
| `Installing` | Settings / Instrument cluster / Cluster Render |
| `Restart required` | Settings / Instrument cluster / Cluster Render |
| `Not installed` | Settings / Instrument cluster / Cluster Render |
| `Installation failed` | Settings / Instrument cluster / Cluster Render |
| `Service unavailable` | Settings / Instrument cluster / Cluster Render |
| `Check MGU Store` | Settings / Instrument cluster / Cluster Render |
| `Checking availability` | Settings / Instrument cluster / Cluster Render |
| `Install Cluster Render via MGU Store?` | Settings / Instrument cluster / Cluster Render |
| `Required only for KOMBI notifications.` | Settings / Instrument cluster / Cluster Render |
| `Use the test notification to verify the display.` | Settings / Instrument cluster / Cluster Render |
| `Follow the restart instructions in MGU Store.` | Settings / Instrument cluster / Cluster Render |
| `Please wait.` | Settings / Instrument cluster / Cluster Render |
| `Open MGU Store and check Cluster Render, then try again.` | Settings / Instrument cluster / Cluster Render |
| `Cancel` | Settings / Instrument cluster / Cluster Render |
| `Confirm installation` | Settings / Instrument cluster / Cluster Render |
| `Check again` | Settings / Instrument cluster / Cluster Render |
| `Install Cluster Render` | Settings / Instrument cluster / Cluster Render |
| `Close` | Settings / Cluster Render card |
| `Back` | Settings / submenus |
| `Done` | Settings / main list |
| `DDE variant` | Live Data / Raw replies |
| `Operating mode` | Live Data / Raw replies |
| `Aftertreatment status` | Live Data / Raw replies |
| `REGEN LOCKED` | Regeneration |
| `Lock status unavailable` | Regeneration |
| `Unsupported DDE` | Regeneration |
| `Checking DDE...` | Regeneration |
| `Vehicle request unavailable` | Regeneration |
| `Request cooldown` | Regeneration |
| `Request simulated. Nothing sent.` | Regeneration |
| `Request cancelled` | Regeneration |
| `DDE not verified` | Regeneration |
| `DDE accepted the request` | Regeneration |
| `DDE refused the request` | Regeneration |
| `No confirmation from DDE` | Regeneration |
| `Reference values only` | Regeneration |
| `Too cold` | Regeneration |
| `Driving regeneration only.` | Regeneration |
| `The vehicle must be moving for the cycle to run.` | Regeneration |
| `The DDE decides when regeneration starts.` | Regeneration |
| `ARE YOU SURE?` | Regeneration |
| `REQUEST REGEN` | Regeneration |
| `Press twice to confirm` | Regeneration |
| `Reference` | Regeneration |
| `Writes the DDE fuel counter (QFL) to 200 L.` | Regeneration / confirmation |
| `Keep this on to track regenerations while using other apps.` | Settings / Background monitoring |
| `If you turn it off, monitoring and KOMBI alerts pause when you leave DPF Monitor.` | Settings / Background monitoring |
| `Regeneration history may be incomplete.` | Settings / Background monitoring |
