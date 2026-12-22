# Petrol diagnostics

## Scope and evidence

The read-only petrol path uses BMW ISTA ECU definitions inspected offline. No PRG files or diagnostic databases are shipped. No physical vehicle validation. The selected engine illustration never selects a diagnostic table.

The initial identification probe on the diesel path is physical UDS 22 F150 to engine address 0x12. It uses the first three data bytes after 62 F1 50, unsigned big-endian, offset 0, scale 1, no unit or bit field. The known petrol indexes in [engine-profile.js](apps/idrive7_dpf_app/engine-profile.js) come from [Hubert Rybak's SGBD list](https://github.com/Hubert-Rybak/bmw-apps/blob/main/apps/hr_diesel/dde.js). They switch to Petrol before the diesel polling round. Unknown indexes are not an engine identification. Select Petrol manually for unlisted DMEs. A failed identification probe defers the diesel round. This is not a VIN or exhaust topology lookup.

## Read-only live candidates

[Standard PID table](https://en.wikipedia.org/wiki/OBD-II_PIDs#Service_01) and [OBD data reference](https://obd-data.com/pids/). The [reader](apps/idrive7_dpf_app/petrol-data.js) uses service 01 on the kit engine channel 0x12. Applicability is conditional on a supported PID bitmap. No BMW software variant or TASU routing has been verified on hardware. All entries below are **standard definition / vehicle unverified**, offset 0 after 41 PID, unsigned big-endian. Length includes the two response header bytes. A is the first byte and U is the first two bytes as a word. No flags unless specified.

| Internal name | PID | Length | Conversion and unit | Meaning |
|---|---|---:|---|---|
| support | 00, 20, 40 | 6 | unsigned 32-bit mask | MSB = next PID, LSB enables next block |
| rpm | 0C | 4 | U / 4 rpm | Engine speed |
| engineLoad | 04 | 3 | A × 100 / 255 % | Calculated engine load |
| coolant | 05 | 3 | A − 40 °C | Engine coolant |
| timing | 0E | 3 | A / 2 − 64 °BTDC | Timing advance reference cylinder |
| pressure | 0B | 3 | A kPa | Intake manifold absolute pressure |
| intake | 0F | 3 | A − 40 °C | Intake air |
| air | 10 | 4 | U / 100 g/s | Mass air flow |
| throttle | 11 | 3 | A × 100 / 255 % | Throttle position |
| ambient | 33 | 3 | A kPa | Barometric absolute pressure |
| rail | 23 | 4 | U / 10 bar | Rail gauge pressure |
| lambda | 24 | 6 | U / 32768 | Sensor 1 wideband equivalence ratio, voltage ignored |
| lambda | 34 | 6 | U / 32768 | Sensor 1 wideband equivalence ratio when 24 is unsupported, current ignored |
| target | 44 | 4 | U / 32768 | Commanded equivalence ratio |
| oil | 5C | 3 | A − 40 °C | Engine oil |
| cat | 3C | 4 | U / 10 − 40 °C | Catalyst bank 1 sensor 1 |

The existing CDS engine coolant signal is used when fresh and no PID value is available. It uses statusEngineTemperature.temperatureEngineDrive minus 48 °C, no UDS frame. It is not an OPF measurement. Raw view shows the latest OBD attempts. Only selected views poll, with up to four rotating parameters plus RPM per round after discovery. A negative, missing or malformed response supplies no decoded value.

## BMW DME readings

The local ISTA Ecu/T_GRTB.prg table ZUORDNUNGSTABELLEUDS maps address 12 and F150 to the following families. Sources are the matching PRGs, SG_FUNKTIONEN and linked RES tables (DID_FUNKTIONEN for DME9X2). The original entries follow the offline definitions. Additional sources and exceptions are listed below. All rows remain vehicle unverified.

### 0.2.9 — controller-specific OPF checks

On F150 0F26B4 only, 54B6 and 54B7 returned repeated NRC 31 in field reports. Normal polling omits both. Live Data → OPF in raw mode offers a one-shot check, with 54B7 omitted for two filters. 579B remains preferred. Repeated 55C8 values are marked as possible placeholders. DME8FF_R names 55CE as the sensor after OPF bank 1 and 55D1 as bank 2. A positive reply confirms availability only. Verify outlet temperatures on the vehicle.

Offline ISTA SG_FUNKTIONEN and RES tables distinguish measured injection pulse duration (50CF on DME8FF_R, 50A9 on DME98_R) from the target (50D0 and 50B7 respectively). Both use signed four-byte big-endian milliseconds. A target is always labelled separately. 50A9 on DME8FF_R describes catalyst heating.

### Reading quality in 0.2.8

The first choice is internal temperature, followed by enabled modeled temperature, then upstream readings. Three successful 55C8 samples of 0A AB with a changing fresh internal or modeled reference trigger a review flag. This is a display heuristic, never a sensor fault determination. The original bytes remain in diagnostics. VANOS deviations are actual minus target only for matching °CA units and current replies.

Missing replies use retry delays of 2, 5, 10 and then 30 seconds. A previously valid sample keeps its original expiry. RPM and regeneration status are never held on a failed request. Three consecutive NRC 31 responses suspend that identifier until reader reset or DME change. Counters live in memory only.

### Follow-up audit

The public EdiabasX catalogs for [DME8FF_R](https://emdzej.github.io/ediabasx-docs-sgbd/sgbd/dme8ff_r/) and [DME_BX8](https://emdzej.github.io/ediabasx-docs-sgbd/sgbd/dme_bx8/) confirm 579B as internal filter temperature and 5889 as group 1 lambda. On DME8FF_R, 5448/5449 report adapted total mass in grams. Keep load percentage separate. 54B6 comes from the newer local definitions and is absent from the public revision. A zero inlet reading alone cannot identify a faulty sensor.

The bimmer-tool reference associates Lambda1 with 5889 on BX8, 8FF_R and 98_R and EF70 on 9FF_R (unsigned 16-bit, scale 1/4096). The local DME9X2 PRG also defines EF70. Prefer fresh BMW lambda over OBD. For 5444 the bimmer-tool constant suggests 0.1, conflicting with 0.01 g in both BMW definitions and EdiabasX. Keep 0.01 pending paired raw vehicle readings. BimmerLink's encrypted catalogs were excluded from numerical comparisons. No APK or catalog is packaged.

Offline ISTA table review covered all 26 address 12 entries for the five mapped families in T_GRTB and the linked SG_FUNKTIONEN / DID_FUNKTIONEN and result tables. 5444 uses 0.01 g. The same DID can have unrelated meanings across families. In particular, the injection pulse time uses 50CF on DME8FF_R and 50A9 on DME98_R. Neither is a per-cylinder timing trace. 54B7/54B8 are measured before/after temperatures without a bank index. They are excluded in dual mode. Raw replies retain the separate 55C8/55CE sensor readings. eVANOS targets are degrees as specified, without inferring a crank reference. EE2C is converted from signed metres to kilometres after a successful regeneration, with no active/passive classification. Negative distances and durations are discarded. E854 payload support bit 0x40 gates the unsigned mean interval at bytes 5–6 (km, big endian). This does not confirm an event.

Only service 0x22 at address 0x12. Require 62 plus the exact DID and exact total length below. Big-endian payload offset 0. Signed values use two's complement. Physical value = raw × scale + add. A blank multiplier/divisor in a typed numeric PRG field follows the Kit catalog identity convention. Specifically verify 57CC and 5586 on the vehicle. hPa equals mbar. EF41 converts mg to g. Raw °KW is displayed as crank degrees. No conversion to a mechanical cam zero or valve overlap.

Soot is filter soot mass in grams, ash is adapted ash mass, dp is differential pressure, inlet/outlet are temperature sensors, substrate is modeled filter temperature, filterTemp is the PRG's unqualified internal filter temperature. inActual/outActual and inTarget/outTarget are intake/exhaust cam centerline readings and targets. Lift is DME-calculated intake lift and liftTarget is the filtered target. E854 reports regeneration state. Never treat its normalized trigger as measured OPF loading.

### DME_BX8

F150 index 0F1D20, 0F1D22, 0F1D24, 0F1D26

| Signal | Bank | DID | Reply bytes | Encoding | Scale | Add | Unit |
|---|---|---|---:|---|---:|---:|---|
| lambda | - | 5889 | 5 | u16 | 0.000244140625 | 0 | λ |
| inActual | - | 452E | 5 | i16 | 0.1 | 0 | °CA |
| outActual | - | 452C | 5 | i16 | 0.1 | 0 | °CA |
| inTarget | - | 452B | 5 | i16 | 0.1 | 0 | °CA |
| outTarget | - | 452A | 5 | i16 | 0.1 | 0 | °CA |
| lift | - | 4602 | 5 | u16 | 0.001 | 0 | mm |
| liftTarget | - | 4603 | 5 | u16 | 0.001 | 0 | mm |
| dp | 1 | 57CC | 5 | i16 | 1 | 0 | mbar |
| soot | 1 | 5774 | 5 | i16 | 0.001 | 0 | g |
| filterTemp | 1 | 579B | 5 | i16 | 0.1 | -273.14 | °C |

### DME8FF_R

F150 index 0F2422, 0F2424, 0F2426, 0F2427, 0F2428, 0F2429, 0F242A, 0F242C, 0F242E, 0F2460, 0F25A0, 0F25A2, 0F26B4, 0F26B8, 0F26BC, 0F26E0, 0F26E4, 0F26E8, 0F2930

| Signal | Bank | DID | Reply bytes | Encoding | Scale | Add | Unit |
|---|---|---|---:|---|---:|---:|---|
| before | - | 54B7 | 5 | i16 | 0.1 | -273.14 | °C |
| after | - | 54B8 | 5 | i16 | 0.1 | -273.14 | °C |
| injection | - | 50CF | 7 | i32 | 1 | 0 | ms |
| injectionTarget | - | 50D0 | 7 | i32 | 1 | 0 | ms |
| lambda | - | 5889 | 5 | u16 | 0.000244140625 | 0 | λ |
| filterTemp | 1 | 579B | 5 | i16 | 0.1 | -273.14 | °C |
| total | 1 | 5448 | 5 | i16 | 0.0078125 | 0 | g |
| total | 2 | 5449 | 5 | i16 | 0.0078125 | 0 | g |
| inActual | - | 452E | 5 | i16 | 0.1 | 0 | °CA |
| outActual | - | 452C | 5 | i16 | 0.1 | 0 | °CA |
| inTarget | - | 452B | 5 | i16 | 0.1 | 0 | °CA |
| outTarget | - | 452A | 5 | i16 | 0.1 | 0 | °CA |
| lift | - | 4602 | 5 | u16 | 0.001 | 0 | mm |
| liftTarget | - | 4603 | 5 | u16 | 0.001 | 0 | mm |
| dp | 1 | 57CC | 5 | i16 | 1 | 0 | mbar |
| soot | 1 | 5444 | 5 | i16 | 0.01 | 0 | g |
| ash | 1 | 5446 | 5 | i16 | 0.0078125 | 0 | g |
| substrate | 1 | 54B6 | 5 | i16 | 0.1 | -273.14 | °C |
| inlet | 1 | 55C8 | 5 | i16 | 0.1 | -273.14 | °C |
| outlet | 1 | 55CE | 5 | i16 | 0.1 | -273.14 | °C |
| soot | 2 | 5445 | 5 | i16 | 0.01 | 0 | g |
| ash | 2 | 5447 | 5 | i16 | 0.0078125 | 0 | g |
| dp | 2 | 5586 | 5 | i16 | 1 | 0 | mbar |
| inlet | 2 | 55CB | 5 | i16 | 0.1 | -273.14 | °C |
| outlet | 2 | 55D1 | 5 | i16 | 0.1 | -273.14 | °C |
| filterTemp | 2 | 579E | 5 | i16 | 0.1 | -273.14 | °C |

### DME98_R

F150 index 0F2E00

| Signal | Bank | DID | Reply bytes | Encoding | Scale | Add | Unit |
|---|---|---|---:|---|---:|---:|---|
| before | - | 54B7 | 5 | i16 | 0.1 | -273.14 | °C |
| after | - | 54B8 | 5 | i16 | 0.1 | -273.14 | °C |
| injection | - | 50A9 | 7 | i32 | 1 | 0 | ms |
| injectionTarget | - | 50B7 | 7 | i32 | 1 | 0 | ms |
| total | 1 | EF3F | 5 | i16 | 0.0078125 | 0 | g |
| distance | - | EE2C | 7 | i32 | 0.001 | 0 | km |
| lambda | - | 5889 | 5 | u16 | 0.000244140625 | 0 | λ |
| soot | 1 | EF41 | 7 | u32 | 0.0000078125 | 0 | g |
| ash | 1 | EF40 | 5 | i16 | 0.0078125 | 0 | g |
| substrate | 1 | EE2D | 5 | i16 | 0.1 | 0 | °C |
| dp | 1 | 4D44 | 5 | i16 | 1 | 0 | mbar |
| inActual | - | 4F96 | 5 | u16 | 0.1 | 0 | °CA |
| outActual | - | 4F97 | 5 | u16 | 0.1 | 0 | °CA |
| lift | - | 4602 | 5 | u16 | 0.001 | 0 | mm |
| regen | - | E854 | 10 | flags | - | - | see below |
| inTarget | - | 452B | 5 | i16 | 0.1 | 0 | °CA |
| outTarget | - | 452A | 5 | i16 | 0.1 | 0 | °CA |
| liftTarget | - | 4603 | 5 | u16 | 0.001 | 0 | mm |
| inlet | 1 | 55C8 | 5 | i16 | 0.1 | -273.14 | °C |
| outlet | 1 | 55CE | 5 | i16 | 0.1 | -273.14 | °C |

### DME9FF_R

F150 index 0F28E0

| Signal | Bank | DID | Reply bytes | Encoding | Scale | Add | Unit |
|---|---|---|---:|---|---:|---:|---|
| total | 1 | EF3F | 5 | i16 | 0.0078125 | 0 | g |
| distance | - | EE2C | 7 | i32 | 0.001 | 0 | km |
| inTarget | - | EDC3 | 5 | u16 | 0.1 | 0 | ° |
| outTarget | - | EDC2 | 5 | u16 | 0.1 | 0 | ° |
| lambda | - | EF70 | 5 | u16 | 0.000244140625 | 0 | λ |
| soot | 1 | EF41 | 7 | u32 | 0.0000078125 | 0 | g |
| ash | 1 | EF40 | 5 | i16 | 0.0078125 | 0 | g |
| substrate | 1 | EE2D | 5 | i16 | 0.1 | 0 | °C |
| dp | 1 | 4D44 | 5 | i16 | 1 | 0 | mbar |
| inActual | - | 4F96 | 5 | u16 | 0.1 | 0 | °CA |
| outActual | - | 4F97 | 5 | u16 | 0.1 | 0 | °CA |
| lift | - | EF81 | 5 | u16 | 0.001 | 0 | mm |
| regen | - | E854 | 10 | flags | - | - | see below |

### DME9X2

F150 index 0F3690

| Signal | Bank | DID | Reply bytes | Encoding | Scale | Add | Unit |
|---|---|---|---:|---|---:|---:|---|
| total | 1 | EF3F | 5 | i16 | 0.0078125 | 0 | g |
| distance | - | EE2C | 7 | i32 | 0.001 | 0 | km |
| inTarget | - | EDC3 | 5 | u16 | 0.1 | 0 | ° |
| outTarget | - | EDC2 | 5 | u16 | 0.1 | 0 | ° |
| lambda | - | EF70 | 5 | u16 | 0.000244140625 | 0 | λ |
| soot | 1 | EF41 | 7 | u32 | 0.0000078125 | 0 | g |
| ash | 1 | EF40 | 5 | i16 | 0.0078125 | 0 | g |
| substrate | 1 | EE2D | 5 | i16 | 0.1 | 0 | °C |
| dp | 1 | 4D44 | 5 | i16 | 1 | 0 | mbar |
| inActual | - | 4F96 | 5 | u16 | 0.1 | 0 | °CA |
| outActual | - | 4F97 | 5 | u16 | 0.1 | 0 | °CA |
| lift | - | EF81 | 5 | u16 | 0.001 | 0 | mm |
| regen | - | E854 | 10 | flags | - | - | see below |

E854 payload bytes 0 and 1 are support and status. Both use 0x01 for regeneration and 0x02 for type. Only interpret bit 0 if supported. When running, require type support before distinguishing passive (0) and active (1). Remaining fields are the normalized trigger and mean time and distance. No completion or interruption is inferred. Only distinct fresh acquisitions may confirm a cluster alert.

Dual OPF on DME8FF_R requires explicit user confirmation of exhaust topology. The second bank uses independent readings, never a copy of bank 1. No secondary ECU requests. The BMW reader rotates up to four selected reads per poll. Unknown indexes fall back to standard supported PIDs. An unanswered DID is backed off for 30 s. Samples expire after 15 s.

Public cross-checks include [EdiabasX](https://emdzej.github.io/ediabasx-docs-sgbd/) and [Pelican BMW 3 Series](https://pelican.clutch.engineering/cars/bmw/3-series/parameters). Local BMW variant definitions take precedence.

## Remaining unmapped DME signals

For every entry below, ECU family = petrol DME, **unsupported** on all variants. Service, identifier, length, offset, endian, signedness, scale, flags and calibration are unknown. Units describe intended presentation only. No live request or derived diesel fallback. Synthetic fixtures exist only in explicit Demo mode.

| Fields | Meaning and presentation |
|---|---|
| calc, measured | Separate calculated and independently measured soot (g) |
| load, banks | Direct load (%) and confirmed physical filter topology |
| back, exhaust | Exhaust backpressure (mbar), manifold absolute pressure (kPa) |
| fuelSince | Fuel since last confirmed active regeneration (L). Demo only, no verified DME mapping. |
| flow | Exhaust mass flow (kg/h) |
| ACTIVE_REQUESTED, ACTIVE_COMPLETED, ACTIVE_INTERRUPTED, reason | Active service flags, completion and interruption reason |
| inhibited, HIGH_LOAD, fault, normal | Passive confirmation and controller status |
| cut, heating | Fuel cut-off and catalyst heating flags |
| cylinders[1…8].timing, knock, misfire, rough | Cylinder timing and knock correction (°), misfire count and native roughness units |
| dwell, railTarget | Coil charging duration (ms), target rail pressure (bar) |
| internal, residual | Internal EGR and residual gas (%) |
| boost, boostTarget, wastegate | Relative boost and target (kPa), wastegate position (%) |

No approved passive thresholds are bundled. Cut-off, temperature, timing and warm-up alone cannot confirm regeneration. Load is independent of grams. No active distance prediction. Demonstration history is volatile and bank-specific. No production OPF history is written without verified events and vehicle identity. Trend comparison in the demo uses a ±5% flow window, not a calibration.

## Illustrative motion

Firing sequence references for [B38](https://bmwtechinfo.bmwgroup.com/tech_training_manual/ST1405%20B38%20Top%20Engine.pdf#page=21), [B48](https://bimmerprofs.com/b48-everything-is-fine-is-it/), [B58](https://postimies.kapsi.fi/BMW/x3/pics/g01_x3_technical_training_documents/02_G01%20Powertrain.pdf#page=12), [S58](https://drivurs.com/academy/tuning/s58-tuning-guide/) and [N63/S63](https://static.nhtsa.gov/odi/tsbs/2018/MC-10149960-9999.pdf#page=17). Per-engine sequences are in engine-profile.js. Piston geometry and valve events illustrate the four strokes at reduced speed. They are not measured crank position, VANOS calibration, ignition power or a mechanical clearance calculation. Spark and flame are demo-only.


## OPF / VANOS preview

The Double VANOS cutaway is educational. Demo phase values are signed crank degrees relative to the zero-overlap preset. The intake opening and exhaust closing move as whole 200-degree events. Intake lift is a separate control. The graph shares the same cycle model. The pressure presets represent the exchange interval only. No BMW timing reference, valve lift curve, pressure trace, internal EGR percentage or residual gas mass is inferred from OBD. The static Live cutaway is a reference. OBD intake pressure in kPa is multiplied by ten for the absolute mbar display.

The underfloor and close-coupled exhaust layouts, thermal time constant, lean cut-off, and oxidation rates are educational presets. No topology is inferred from cylinder count. OPF alerts require a verified state and a strictly newer acquisition timestamp (opfTimestamp) after the debounce interval. Only the mapped E854 reader supplies a confirmed event type and acquisition timestamp. No passive event is sent to KOMBI. Use the local emulator for demonstration only.
