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
