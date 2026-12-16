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
