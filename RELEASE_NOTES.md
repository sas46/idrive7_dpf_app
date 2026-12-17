# DPF Monitor v0.2.1 — Diesel Live Data and petrol preview

- Added an OPF temperature gauge and a summary of distance, fuel used and average regeneration interval. Unavailable readings show as `--`.
- Added DPF, EGR and Glow plugs groups to diesel Live Data. Each group keeps the four charts and five-minute trends.
- Improved recovery after diagnostic timeouts. Once a vehicle responds, Auto keeps live mode during signal loss.
- Reduced rendering work on inactive screens and limited extra EGR and glow plug polling to the selected view.
- Added a read-only petrol preview with OPF, Ignition and VANOS views, grouped Live Data and support for selected DME variants.
- Reorganized Settings, updated Italian and Simplified Chinese and moved the phrase guide to a separate file.

**Testing** — The new features were tested with simulated responses. Vehicle validation is pending, including Start/Stop recovery and iDrive 8 compatibility. Unsupported petrol readings appear as `--`. The experimental driving regeneration request is diesel-only.
