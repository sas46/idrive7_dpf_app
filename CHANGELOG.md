## 0.2.10 — Central display alerts and BMW gong

- Added experimental Native Popup and Notification Center modes for iDrive 7. Automatic central alerts default to OFF with separate preferences for requested, running and completed stages.
- Added a six-second test for each mode, configurable popup duration and suppression of new central alerts when reverse is detected.
- Updated BMW gong requests to send named enum values while retaining numeric values for explicitly declared integer fields.
- Added notification error categories to diagnostic QR reports and updated Italian and Simplified Chinese translations.
- Added tests for popup layout, reverse detection, notification service responses and gong parameters. Kept the iDrive 8 screen layout unchanged.

## 0.2.9 — Audio alerts and OPF diagnostics

- Added optional BMW gong support with master and per-stage ON/OFF buttons. All four settings default to ON. Audio works independently of Cluster Render.
- Added two-second test sequences for audio, KOMBI and Assisted Driving View. Saved card zoom ranges from 60% to 140%. Reset restores X 1244, Y 100 and 100% zoom.
- Moved 54B6 and 54B7 to manual checks on F150 0F26B4. Added separate OPF outlet temperatures and injection duration targets for supported controllers.
- Expanded raw UDS coverage in diagnostic QR reports and clarified repeated NRC 31 responses and possible placeholder readings.
- Updated Italian and Simplified Chinese translations and the KOMBI screenshot.

## 0.2.8 — OPF readings and Assisted Driving View

- Added experimental iDrive 7 KOMBI routing for visible Assisted Driving View, a timed panel card, a live positioning test and saved X/Y coordinates.
- Adjusted petrol reading expiry to the polling interval and rotation. Added progressive retry delays for missing replies and session suspension after three consecutive NRC 31 replies.
- Unified OPF temperature selection per bank, flagged repeated 55C8 readings for review when the reference changes and hid unavailable filter labels.
- Added VANOS deviations for comparable angles. Removed valve overlap values, the timing diagram and its setting.
- Expanded petrol reports with response counters and selected last valid replies. Added numbered QR parts and an optional email draft for copying reports on compatible phones.
- Updated Italian and Simplified Chinese translations.

## 0.2.7 — QR diagnostic reports

- Added a QR button to Diagnostic readings for both diesel and petrol. Scan the large code to copy a plain-text report with the app version, engine profile, available ECU identification and every failed reading, including off-screen rows.
- Preserved the scroll position when returning from the QR screen. The separate QR log tool is unchanged.
- Updated Italian and Simplified Chinese translations and added report and navigation tests.

## 0.2.6 — Diagnostic readings and petrol monitoring

- Added **Issues?** to both Overview pages and **Diagnostic readings** above QR log in Settings. The scrollable report lists failed requests, UDS or OBD identifiers, available negative response codes and controller identification. Diesel coverage includes history, EGR and glow plugs.
- Expanded read-only petrol mappings across five DME families. Added controller-specific lambda, OPF temperature, adapted total mass, regeneration distance and interval, injection duration and eVANOS targets. Added OBD PID 34 as a fallback for sensor 1 where supported.
- Kept measured and modeled filter temperatures distinct. Aligned the OPF status and Issues? button with the footer while preserving the bank selector.
- Moved Ignition below VANOS. Ignition animation now defaults to off and shows instructions when disabled. Animation speed no longer scales with RPM.
- Updated Italian and Simplified Chinese translations and added tests for diagnostic reports, navigation, decoding and rendering.

## 0.2.5 — Home widgets and lower background activity

### iDrive 7 Home widgets

- Add DPF/OPF Monitor to Home in compact or large format. Both follow your engine profile, units and selected OPF bank.
- The large widget includes a high-resolution filter cutaway and differential pressure. Choose Small, Medium or Large to adjust the content within the tile.
- **Large widget: BMW text** now defaults to **Off**. Existing saved preferences are preserved.
- Updated the app icon and MGU Store description.

### Background monitoring

- When the app is hidden, diesel monitoring focuses on regeneration status, pre-DPF exhaust temperature and supported DDE status flags. A fresh distance reading helps confirm the outcome after a cycle.
- Petrol monitoring uses the OPF regeneration status where supported. Visible widgets add only the readings needed for their layout.
- Hidden views stop rendering and collecting graph samples. Full live readings resume when you return.

**Compatibility:** Home widgets are for iDrive 7. The main app still supports iDrive 8, unverified on hardware.

## 0.2.4 — Large Home widget

- The large iDrive 7 Home widget now uses a transparent 768 × 512 image with native BMW text by default. Switch to drawn labels if your firmware hides the text.
- Choose Large, Medium or Small to adjust the content within the large slot. The compact widget is unchanged.
- Rounded the icon corners and updated the Store description in English, Italian and Simplified Chinese.

## 0.2.3 — Home widgets

### iDrive 7 Home widgets

- Add DPF/OPF Monitor to Home in a compact text layout or a large illustrated layout.
- Both sizes follow the active engine profile, units and selected OPF bank. The large view also shows differential pressure.
- Choose measured or calculated soot for diesel, or soot mass or reported load for petrol. Auto is the default.
- Visible widgets reuse the app's read-only data and refresh about every two seconds. Hidden widgets stop drawing.

Tested in the PC emulator only. Native placement, cropping and touch behavior still need confirmation on an iDrive 7 head unit. The app retains iDrive 8 support without an ID8 Home widget.

## 0.2.2 — DPF/OPF Monitor

DPF Monitor is now **DPF/OPF Monitor**. The new icon shows both filters. The package ID is unchanged, so existing installations can update in place.

### What's new

- **Raw Live Data** — Use the top-left button to cycle through DPF, EGR and Glow plugs on diesel, or OPF, Combustion, VANOS, Air / Turbo and Ignition on petrol.
- **EGR** — The coolant reading now shows engine coolant from CDS. The separate EGR cooler signal (49A3) returned implausible values on a cold engine. It is now requested and displayed as raw bytes only in the EGR diagnostic table.
- **Glow plugs** — The cylinder head stays visible during temporary signal loss. Missing readings appear as dashes.
- **Ignition and VANOS** — Reduced animation memory use and frame rate. The app releases cached graphics when you leave the view.
- **Languages and documentation** — Updated Italian and Simplified Chinese translations. The README now includes animated previews of OPF Overview, Ignition and VANOS.

### Compatibility

Tested in the emulator. On-vehicle validation of these changes is pending, including stability on MGU hardware. The author has no access to an iDrive 8 vehicle for testing.

Petrol monitoring is read-only and depends on the DME variant. The experimental diesel feature requests regeneration while driving. The DDE decides when the cycle starts. Stationary regeneration is unavailable.

## 0.2.1 — Diesel Live Data and petrol preview

- Added an OPF temperature gauge and a summary of distance, fuel used and average regeneration interval. Unavailable readings show as `--`.
- Added DPF, EGR and Glow plugs groups to diesel Live Data. Each group keeps the four charts and five-minute trends.
- Improved recovery after diagnostic timeouts. Once a vehicle responds, Auto keeps live mode during signal loss.
- Reduced rendering work on inactive screens and limited extra EGR and glow plug polling to the selected view.
- Added a read-only petrol preview with OPF, Ignition and VANOS views, grouped Live Data and support for selected DME variants.
- Reorganized Settings, updated Italian and Simplified Chinese and moved the phrase guide to a separate file.

**Testing** — The new features were tested with simulated responses. Vehicle validation is pending, including Start/Stop recovery and iDrive 8 compatibility. Unsupported petrol readings appear as `--`. The experimental driving regeneration request is diesel-only.

## 0.2.0

- Added an experimental driving regeneration request. Enable it under **Settings → Experimental → Enable regeneration page**. It is off by default.
- Added two-step confirmation, a **REGEN LOCKED** warning and a ten-minute cooldown. A locked DDE or an unknown lock status prevents sending.
- Added blue **Too cold** indicators for coolant and exhaust temperatures.
- Improved regeneration detection with DIDs 467E and 5372 alongside 44BB.
- Added an ID8 wide layout and listed the same package for ID7 and ID8 in MGU Store.
- Updated the background monitoring explanation, glow plug colors, Italian and Simplified Chinese translations, and Store description.

**Vehicle testing** — The new request and ID8 compatibility have only been tested in simulation. On a vehicle, confirming the request writes the DDE fuel counter since the last regeneration (QFL) to 200 L. The DDE decides whether and when to start a driving cycle. Stationary regeneration is not supported. Incorrect use may damage the DPF or engine.

Thanks to Giuseppe Salatino for the ID8 work and Hubert Rybak for documenting the request method.

## 0.1.21

- 3D VIEW is now enabled by default, including on the first launch after upgrading. You can turn it off under **Settings → Show 3D VIEW**, just below Language. The app remembers your choice.
- Updated the tab label and the Italian and Simplified Chinese translations.
- The central display stops rendering when the app is in the background. Background monitoring and KOMBI notifications continue according to your settings.
- Only the visible model is drawn. Opening Settings pauses the model underneath.
- The refresh rate now adapts to the visible animation, reducing unnecessary work on static screens.

## 0.1.20

- **KOMBI setup** — Open **Settings → Instrument cluster → Cluster Render** to check the service. When the official package is available, select **Install Cluster Render** and confirm. MGU Store handles installation. Follow any restart instructions and use the test notification to verify the display.
- **Overview** — A sharper turbo and DPF cutaway shows soot buildup and ceramic heating independently. The top bar keeps the same layout when the Regeneration tab is hidden.
- **3D View** — Enable **Settings → Experimental → Show 3D View** to switch between DPF, Glow plugs and EGR. Choose Auto or a three-, four- or six-cylinder glow plug layout.
- **Languages** — Updated Italian and Simplified Chinese translations.

## 0.1.19
- Choose kilometres or miles in Settings → Distance unit, just above Temperature unit. Kilometres are the default.
- The selected unit applies to Overview, Live Data, History and the Regeneration page, including the estimated distance to the next regeneration.
- Updated Italian and Simplified Chinese translations and fixed Italian accented letters appearing as question marks.

## 0.1.18
- Added Italian (Italiano) to Settings → Language. English remains the default.
- Fixed regeneration monitoring when the DDE continues to report Requested. A fresh pre-DPF exhaust temperature above 470 °C now changes the displayed state to Running. Overview, history and cluster notifications use the same state.

## 0.1.14
- KOMBI map overlay explicitly contends for scene ownership independent of Waze.
- Lower overlay placement and improved two-line test layout.
- No modifications to Waze on Cluster or Cluster Render.

# Changelog
## 0.1.7
- Optional cluster notifications (enabled by default), persistent bar or compact icon, 70% black background. Requires Cluster Render 0.6.9. In-car validation pending.


## 0.1.6
- Added SDK-free TGZ packaging for MGU Deploy local SDK linking.
- Added automated GitHub Release packaging.
- No changes to diagnostics or UI.

## 0.1.5
- Fixed the default screen layout on fresh installations: Full screen instead of iDrive.
- Existing saved layout preferences are preserved.

## 0.1.4
- Replaced the application icon with the selected DPF/HUD artwork.

## 0.1.3
- Added an optional experimental Regeneration information page and disabled action placeholder.
- Added coolant temperature and reference conditions.
- Updated application icon.

## 0.1.2
- Removed duplicated bottom navigation in GPU mode.

## 0.1.1
- Updated graphics runtime to address automatic refresh.
- Distinguished observed regeneration request (44BB = 6) from running (44BB = 4).

## 0.1.0
- Initial standalone read-only DPF monitor, live data, history and demo mode.
