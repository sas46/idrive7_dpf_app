# DPF/OPF Monitor for BMW iDrive 7 and 8

![DPF/OPF Monitor](apps/idrive7_dpf_app/icon.png)

Track soot, exhaust temperatures, differential pressure and regeneration on your BMW’s central display. **DPF/OPF Monitor** supports diesel particulate filters (DPF) and offers a read-only preview for petrol particulate filters (OPF) on selected BMW engine controllers.

- **Live monitoring** combines five-minute graphs, grouped diagnostic replies, regeneration history, background tracking and optional [KOMBI notifications](https://github.com/robertnisipeanu/idrive-apps/tree/main/native/cluster-render).
- **Realistic 3D cutaways** modeled after original BMW components show the filter cores, glow plugs, EGR cooler, ignition and Double VANOS in motion. Demo mode lets you explore them without a vehicle.
- **Forced regeneration request (diesel only)** is an experimental, opt-in feature. After two confirmations, the app requests a driving regeneration. The DDE decides when conditions allow it. Stationary regeneration is unavailable. [Read the warning before use](#experimental-driving-regeneration-request).

Monitoring was developed on a BMW X5 G05 25d with iDrive 7. The regeneration request has only been tested with simulated responses.

**Compatibility** — Thanks to [Giuseppe Salatino's ID8 work](https://github.com/giuseppesalatino-boop/mgu-apps-id8), the same package is expected to work on ID7 and ID8. I have no access to an ID8 vehicle to test compatibility. The wide layout was checked in the emulator. Store installation and operation on ID8 hardware remain unverified.

**New in v0.2.10** — [Central display alerts for iDrive 7](#central-display-notification-settings), revised [BMW gong requests](#audio-notification-settings) and notification errors in diagnostic QR reports. [Release notes](RELEASE_NOTES.md)

## Screenshots

### Diesel · DPF, glow plugs and EGR

![DPF/OPF Monitor showing a regeneration](screenshots/overview.gif)

![Four glow plugs heating to red and cooling down](screenshots/glow-plugs.gif)

![EGR](screenshots/egr.gif)

### Petrol preview (simulated)

![OPF Overview during a simulated active regeneration](screenshots/opf.gif)

![3D VIEW showing ignition and combustion](screenshots/ignition.gif)

![3D VIEW showing Double VANOS and gas flow](screenshots/vanos.gif)

### Live Data

On diesel, choose **DPF**, **EGR** or **Glow plugs** above the readings. Disable **Live data: show raw replies** to see the charts. In raw mode, press the group button at the top left to cycle through the tables. EGR shows exhaust gas temperature after the high-pressure cooler (484D) and **engine coolant** from CDS. The separate EGR coolant signal (49A3) produced implausible readings on a cold engine. Only the raw table requests it and shows the bytes without a temperature. After the first vehicle reading, Auto stays in live mode during signal loss.

![Live Data](screenshots/live_data.png)

### Regeneration History
![History](screenshots/history.png)

### Notifications on Kombi
![KOMBI notification on the map and in Assisted Driving View](screenshots/kombi.jpg)

## Reporting missing readings

You can share a diagnostic report as plain text using a QR code. Long reports are split into numbered parts.

1. Open the page with the missing value and let it run for a few polling cycles. The app requests different signals on different pages.
2. In full-screen mode, choose **Overview → Issues?** or **Settings → Diagnostic readings**. Both diesel and petrol profiles use the same report.
3. When parked, select the QR icon above the list. Scan the large code with your phone and copy the plain text into a private message or GitHub issue. Mention the page where the problem appeared.

The QR includes the app version, engine profile, controller identification and all entries, including rows below the screen. Reports include positive raw UDS replies for the monitored measurements, including OPF outlet temperatures and injection readings when available. These replies are diagnostic samples and can predate the current display. The report contains no VIN or full log. Petrol reports include per-ID counts of successful readings, missing replies, NRC 31 and other errors. If your scanner searches for plain text, choose **Copy via email draft** and scan again. With a compatible scanner and mail app, select all and copy the body of the blank-recipient draft. Discard it without sending. Mail apps may sync drafts. Use the plain text option to avoid the mail app. Nothing is sent automatically. **Back** returns to the same scroll position. The separate **QR log** tool uses a different format.

The header shows the engine profile, any manually selected layout, and the controller family and F150 index when known. The layout is a user preference. Each failed reading shows its UDS identifier or OBD PID and the reason, including the negative response code (NRC) when available.

Opening the report takes a snapshot without starting a scan. A successful report covers only readings attempted so far. A field without a supported mapping may still show `--` on screen.

## Petrol preview

The Overview gauge uses modeled substrate temperature when enabled and available, then OPF temperature or inlet temperature. The red section starts at 750 °C (1,382 °F) as a visual reference only. It does not determine regeneration or indicate a fault. Fuel used since the last active regeneration and mean distance between active regenerations are simulated in Demo. Live shows `--` for unsupported data.

Open **Settings → Various settings → Engine profile → Petrol**. Choose **Ignition layout** to match the engine. Auto uses B48 only in Demo. Live with an unknown layout leaves the cylinder diagram empty. Only the known petrol SGBD indexes in the mapping trigger automatic selection. For other engines select the profile manually.

Choose **Demo data → Always** for simulated OPF readings. Return to **Never** for vehicle readings. On petrol, Auto never substitutes demo values. The PC emulator adds separate diesel and petrol controls. The number of exhaust filters is independent of the number of cylinder banks.

**New in v0.2.6** — Depending on the controller, Overview can show adapted total OPF mass in grams, distance since the last successful regeneration and the mean regeneration interval. Total mass includes ash and differs from soot mass. The app only shows a load percentage if one is available. Overview and 3D View use the first available temperature for each filter in this order — internal, modeled (if enabled), then upstream. A timeout may leave a previous value visible until its original expiry. Repeated NRC 31 pauses that ID for the reader session. A repeated 55C8 response of 0A AB while the reference temperature changes is flagged for review. Missing readings disappear from the filter drawing. The diagnostic list retains failed requests.

In Live Data, press the group heading above the right column to cycle through OPF, Combustion, VANOS, Air / Turbo and Ignition. The cylinder table appears only with per-cylinder data. **Various settings → Live data: show raw replies** displays the latest OBD and UDS responses. Press the top-left group button to switch tables.

On F150 0F26B4, use **Live Data → OPF → Read once** with raw replies enabled to check 54B6 and 54B7 manually. Automatic polling skips these two identifiers on this variant. The outlet temperature appears separately on the filter. Injection duration targets are identified separately from measurements. A possible placeholder is a reason to compare readings, not a sensor diagnosis.

**Live petrol diagnostics** use F150 to select a read-only OPF and VANOS map on supported DMEs. Confirm two physical filters before enabling **Two OPFs installed (DME8FF_R)**. The engine layout alone does not determine the exhaust layout. E854 can report active or passive regeneration on supported variants. VANOS deviations are actual minus target when both readings are available in crank degrees. No inferred percentage, service regeneration or completion. Unsupported readings stay unavailable. Tested with simulated replies only. [Diagnostic coverage and evidence](PETROL_DME_MAPPING.md).

## iDrive 7 Home widgets

Edit a Home page and look for **DPF/OPF Monitor** in the widget list. The Home slot determines the size. The compact view shows soot or load, temperature, regeneration status and distance since regeneration. The large view adds a filter cutaway and differential pressure. Tap to open the app.

In **Settings → Various settings**, only the widget option for the current engine profile appears.

- **Home widget · DPF** selects measured or calculated soot. Auto prefers measured soot. A tilde marks calculated values. The bar uses the app's diesel regeneration threshold.
- **Home widget · OPF** selects soot mass or reported load. Auto prefers grams. The bar requires an OPF load reading. B1/B2 identifies the selected bank on dual-filter vehicles. Temperature follows Overview, preferring substrate, then filter, then inlet.

For the large widget, **Widget size** adjusts the artwork inside the Home slot. Start with Medium. **Large widget: BMW text** is off by default. The app draws the labels in the 768 × 512 image. Enable the option to try native BMW labels. Updating preserves saved preferences. Neither setting changes the compact widget.

Keep background monitoring enabled for live readings on Home. Missing values appear as `--`. DEMO identifies simulated data. Native compact text uses ASCII and falls back to English for unsupported characters.

Both widget sizes have been tested on an iDrive 7 G05. ID8 retains the full app without a Home widget.

## Background monitoring

With the app off screen, diesel polling is limited to regeneration status, pre-DPF exhaust temperature and the active flags supported by the identified DDE. A fresh distance reading after a cycle helps distinguish completion from interruption. Petrol monitoring checks the dedicated OPF status where available. Engine identification is refreshed periodically.

A visible Home widget adds the readings it displays. Only the large widget needs differential pressure. Hidden widgets stop drawing. Full polling and graph sampling resume when you return to the app. A cycle observed entirely in the background may have missing soot values in History. Turn off background monitoring to pause diagnostic polling and KOMBI monitoring when you leave the app.

## Central Display Notification Settings

**Experimental on iDrive 7.** Open **Settings → Central Display Notification Settings**. Automatic central alerts default to **OFF**. Select a mode and choose whether to display regeneration requests, starts and completions. Audio and KOMBI have separate controls.

| Mode | What to expect | Timing |
| --- | --- | --- |
| Native Popup | A dialog with an OK button | Choose 3, 5 or 10 seconds |
| Notification Center | A request for a BMW banner and a notification list entry | The head unit controls the banner |

While parked, use the two buttons under **TEST** to check each mode separately. Each six-second sequence shows all three stages, two seconds apart, even with automatic alerts off. Press the active test button again or leave the menu to stop. New central alerts are suppressed when the app detects reverse.

The popup needs the app's native screens to be available. The banner needs access to BMW's notification service. **Notification created** means the service returned an ID. Check whether the banner actually appeared. Both modes still need in-car verification, especially when another app is open. The iDrive 8 screen layout is unchanged.

## Audio Notification Settings

Open **Settings → Instrument cluster notification settings → Audio Notification Settings**. Use the master ON/OFF button and choose which stages to hear with the three individual ON/OFF buttons. Sound defaults to ON and works independently of Cluster Render. Use **TEST** while parked. The audio, general cluster and ADV tests cycle through all stages every two seconds, even if an individual stage is muted. Audio tests stop on exit or a second press. ADV tests last at least six seconds to show one cycle. “Gong requested” confirms the request. Verify the sound on your own unit.

The app requests a BMW gong once on entering each detected stage (requested, running, completed). Diesel completion requires a fresh post-cycle distance reading. Interrupted cycles and automatic demo events stay silent. Petrol notifications require explicit DME states. E854 currently reports active running only among these three stages. DME8FF_R 0F26B4 has no verified active regeneration signal.

The gong request uses the named values `SINGLE` and `SAMPLE_GONG` by default. It uses numbers for fields explicitly declared as integers. See [MGU Speedcam](https://github.com/tensai011/mgu-speedcam/blob/main/apps/sheyar_speedcam/main.js) and [Cluster Redline](https://github.com/jaimeen77-cmyk/apps/blob/main/apps/cluster_redline/gong.js) for the interface and parameter handling.

If a test fails, open **Settings → Diagnostic readings** and scan the QR code. The report includes the latest available error category for each notification service. Please include your iDrive version, the test you ran and what you saw or heard. A silent gong or hidden banner can still have a successful service reply.

## KOMBI notification setup

1. In full-screen mode open **Settings → Instrument cluster notification settings → Cluster Render**. Enabling notifications also checks availability.
2. If the service is missing and MGU Store offers the official tool from `robertnisipeanu/idrive-apps`, select **Install Cluster Render**. Check the version and choose **Confirm installation** or **Cancel**. The app asks [MGU Store](https://github.com/robertnisipeanu/mgu-store/blob/main/native/mgu-updater/README.md#the-socket) to install the tool once. It never reboots the unit.
3. Follow restart instructions in MGU Store if prompted. Select **Check again**. **Ready** means the service replied. Enable notifications and use **Show test notification (ON / OFF)** to check the instrument cluster.
4. If the option is missing, the installation fails or the service stays unavailable, check the package and connectivity directly in MGU Store. DPF monitoring works without this tool.

### Assisted Driving View on iDrive 7

While an alert is active, the app reads [Cluster Render status](https://github.com/robertnisipeanu/idrive-apps/blob/main/native/cluster-render/PROTOCOL.md) every 750 ms. It uses the 1920 × 720 panel (0x203) only while enabled slot 0x111 reports the visible BMW Assisted Driving View scene 0x01000360. An absent, parked or unconfirmed scene leaves alerts on the map (0x100). When ADV ends, any ongoing map notification resumes its usual mode. The full panel card times out after **Notification duration** even in persistent modes. The panel can temporarily hide the BC widget.

While parked, open **Settings → Instrument cluster notification settings → Position with Assisted Driving View**. With notifications enabled and ADV visible, select **Test ON/OFF** to preview a timed card. Use the arrows or tilt the controller, switch between 10 px and 1 px steps, and record the displayed X/Y coordinates of the top-left corner. Changes are saved locally. Use **Zoom − / +** below the joystick to adjust size from 60% to 140% in 10% steps. Reset restores X 1244, Y 100 and 100% (352 × 400). Closing this menu stops the preview. Initial coordinates and automatic switching still need vehicle validation.

## 3D VIEW

On petrol, the selector lists **OPF**, **VANOS** and **Ignition** in that order. Ignition remains accessible with the animation off. Enable **Settings → Various settings → Ignition Animation** to play it. This option defaults to **Off** on installation and when upgrading from 0.2.5 because the animation can use substantial graphics resources.

Ignition and the VANOS demo use a fixed playback speed at each speed setting. The RPM display still follows the engine or demo data. The live VANOS cutaway remains a static reference.

**3D VIEW** is enabled by default. Toggle it under **Settings / Various settings / Show 3D VIEW**. The cylinder layout remains in **Settings / Various settings**. Select DPF, Glow plugs or EGR using the buttons on the left. The DPF cutaway combines soot load and heat. **Glow plug layout** offers Auto, B37 (3), B47 (4) and B57 (6). A layout does not guarantee individual cylinder readings.

The EGR view uses pre-DPF temperature as a hot-side reference. On recognized D83BX7C0 variants it reads valve and bypass positions, and outlet gas temperature. Other variants may show partial data or dashes. The 100 °C cooling approximation applies only to simulation. Vehicle readings are never filled with simulated temperatures.

Choose **Settings → Units** to switch between kilometres and miles or Celsius and Fahrenheit.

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
3. Use the [phrase guide](translations/PHRASE_GUIDE.md) to find each label. Save on a branch in your fork and open a pull request against main. Mention the language and screens covered. Include a screenshot if characters are missing or labels are clipped.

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

Monitoring stays read-only by default. **Settings → Various settings → Enable regeneration page** adds the Regeneration tab. Demo mode only simulates confirmation. On a vehicle, **REQUEST REGEN → ARE YOU SURE?** authorizes one diagnostic write. Confirmation expires after 10 seconds or when leaving the page.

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
