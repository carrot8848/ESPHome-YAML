# Power & Energy Meter Module User Guide

> This guide is compiled from the product README and customer communication records. It covers safety precautions, installation & wiring, CT selection, first-time provisioning, and Home Assistant integration.
>
> 中文版（原始定稿）：[产品使用指南.md](产品使用指南.md)
>
> Repository: [github.com/carrot8848/ESPHome-YAML](https://github.com/carrot8848/ESPHome-YAML)

## 1. Product Overview

| Product | Metering Chip | Channels | Dimensions (excluding protrusions) | Reference Config | Purchase |
|---------|---------------|----------|-------------------------------------|------------------|----------|
| 6-channel energy meter | BL0906 | 6 | 101×50×23 mm | [6-ch-monitor-3.0](../6-ch-monitor-3.0/) | [Taobao](https://item.taobao.com/item.htm?id=793797215362) |
| 10-channel energy meter | BL0910 | 10 | 123×50×23 mm | [10-ch-monitor-3.0](../10-ch-monitor-3.0/) | [Taobao](https://item.taobao.com/item.htm?id=999413514343) |
| 16-channel energy meter | BL0906 + BL0910 | 16 | 120×55×23 mm | [16-ch-monitor-3.0](../16-ch-monitor-3.0/) | [Taobao](https://item.taobao.com/item.htm?id=999413514343) |
| 3×6-channel energy meter (three-phase) | BL0906 ×3 | 18 (3×6) | 105×50×36 mm | [3x6ch-monitor-2.0](../3x6ch-monitor-2.0/) | [Taobao](https://item.taobao.com/item.htm?id=971222114086) |

**Key Specifications**

- Power supply: AC 85–305 V, mains frequency 50–60 Hz
- Accuracy: each channel is calibrated with dedicated equipment to 0.1% error; overall error is within 1% including CT linearity
- Range: with a 2000:1 CT, up to about 125 A per channel; for larger currents a higher-ratio CT is required (see [CT Selection](#4-ct-selection))

![10-channel module PCB](product-guide/10-ch-board-render.jpg)

## 2. Safety Precautions (Read Before Installation)

1. **Mains wiring**: installation involves live mains wiring and must be performed by a qualified, licensed electrician with proper power-off, voltage-verification, and insulation protections.
2. **Never open-circuit a CT secondary**: while current flows in the primary (measured conductor), an open secondary will generate dangerous high voltage! Before wiring or unwiring a CT, make sure the power is off or the CT is reliably connected to the module.
3. **Do not miswire the voltage inputs**: on three-phase devices the voltage terminals are marked A, B, C, N (with the yellow "切勿装错 / Do not miswire" label). Wrong phase sequence can cause measurement errors or even damage the device.
4. **CT orientation**: the CT housing is marked with the current direction. The arrow must point along the measured circuit's current flow (source → load); if clipped backwards, power and energy readings will be negative.
5. **Wire gauge**: use 0.5–1 mm² wire for the power connection; mains voltage is sampled at this same connection.
6. **Through-hole limit of the standard CT**: the standard through-core CT fits up to 4 mm² single-strand solid wire. If there are multiple bundled conductors under the breaker, the standard CT will not fit — upgrade to a larger CT.
7. **Split-core CTs**: lower accuracy than through-core types and physically larger; choose carefully for small distribution boxes.

![Voltage input terminals (A/B/C/N — do not miswire)](product-guide/voltage-input-abcn.jpg)

## 3. Installation & Wiring

### 3.1 Power and Voltage Sampling

- Connect the supply to the L (line) / N (neutral) positions marked on the PCB; 0.5–1 mm² wire recommended. The module samples the mains voltage from this same connection.
- On three-phase (3×6) devices the voltage input is a 4-position green 5.08 mm terminal block: A, B, C, N. The voltage is sampled inside the module through a resistor divider.
- **For best accuracy, feed the voltage input directly from the incoming supply being measured.** If connecting to the main cable is impractical, a lightly loaded branch circuit works equally well (same voltage, no loss of accuracy).
- **Three-phase incoming supply requires a three-phase metering module** (e.g. 3×6). Measuring a three-phase supply with a single-phase module will show negative power with incorrect magnitude, even if all CTs are oriented correctly.
- **Using a three-phase device on a single-phase supply**: connect the single-phase line and neutral to all three voltage input terminals A, B, C simultaneously (N is common).

### 3.2 CT Wiring

- All CTs use **MX3.0 connectors**:
  - 10-channel module: one 2×5 (10-pin) MX3.0 socket.
  - 3×6 three-phase module: each metering chip has one 2×5 socket plus one 2×1 socket (2×5 = 2 rows × 5 columns). **Each 2×5 socket serves 6 CT channels**, three groups in total for phases A, B, C.
- CT harnesses are bundled by group at the factory. Plug them in one-to-one according to the socket silkscreen and channel markings (e.g. Phase A 1–6, Phase B 1–6).
- When clipping on a CT, follow the current-direction mark on its housing; reversed orientation results in negative power readings.

![3×6 module installation example (Phase A / Phase B CT harnesses)](product-guide/ct-install-example.jpg)

## 4. CT Selection

### 4.1 Available CTs

| CT | Aperture | Dimensions (mm) |
|----|----------|-----------------|
| Through-core 5 mm (standard) | Φ5 | Φ18 OD × 10 H |
| Through-core 8.2 mm | 8.2 | 23.5 H × 10 thick |
| Through-core 14.8 mm | 14.8 | Φ30 OD × 10 H |
| Split-core 10 mm | 10 | 24×26×41 |
| Split-core 16 mm | 16 | 30×32.5×50.5 |
| Split-core 24 mm | 24 | 44.5×34×65.5 |
| Split-core 36 mm | 36 | 58×42×87 |

| Through-core 5 mm | Through-core 8.2 mm | Through-core 14.8 mm |
|:---:|:---:|:---:|
| ![5 mm through-core CT (standard)](product-guide/CT/5mm.png) | ![8.2 mm through-core CT](product-guide/CT/8.2mm.jpg) | ![14.8 mm through-core CT](product-guide/CT/14.8mm.jpg) |

| Split-core 10 mm | Split-core 16 mm | Split-core 24 mm |
|:---:|:---:|:---:|
| ![10 mm split-core CT](product-guide/CT/10mm.jpg) | ![16 mm split-core CT](product-guide/CT/16mm.png) | ![24 mm split-core CT](product-guide/CT/24mm.png) |

| Split-core 36 mm |
|:---:|
| ![36 mm split-core CT](product-guide/CT/36mm.png) |

### 4.2 Selection Notes

- The through-core CT (Φ5 mm aperture) ships as the standard accessory; the measured conductor passes through its aperture. If multiple bundled conductors under a breaker cannot fit, upgrade to a larger-aperture CT.
- With a 2000:1 ratio CT, the maximum measurable current is about 120–125 A per channel. **For circuits above 120 A, use a 3000:1 or 4000:1 ratio CT.**
- The large-aperture 36 mm split-core suits bundled conductors and large cross-section cables.
- Accuracy is related to range: the module is calibrated to 0.1% error, split-core CT linearity is about 0.5%, and overall error is about 1%. At a 250 A full scale, 1% means roughly 2.5 A. Pick a CT whose range matches the actual current — an oversized CT makes relative error worse at small currents.

## 5. First Power-On & Provisioning

1. After wiring is verified, power up. The device (ESP32-C3 with external Wi-Fi antenna) tries to connect to the previously saved Wi-Fi.
2. **If it cannot connect within about 1 minute, the device automatically starts a provisioning hotspot** — the hotspot name is the device name (see the `name:` setting in each product's YAML) with a MAC suffix, e.g. `10-ch-monitor-v33-a1b2c3`, with no password.
3. Connect a phone/PC to the hotspot; the provisioning page opens automatically (if not, browse to `192.168.4.1`). Enter your Wi-Fi credentials to finish provisioning.
4. **If you cannot find the hotspot, the device is already connected to Wi-Fi** — check your router's client list for its IP.
5. Once provisioned, the device joins your router. Multiple units are distinguished by the MAC suffix in their names, so names never collide.
6. We recommend reserving a static IP for the device in your router; alternatively set `manual_ip` in the YAML yourself (see next section for the reason).

## 6. Connecting to Home Assistant

The firmware has the ESPHome Native API built in, and Home Assistant will **auto-discover** the device:

1. Make sure the HA host and the device are on the same LAN.
2. In HA, go to **Settings → Devices & Services**; the module appears in the Discovered list. Click **Configure** and confirm to add it.
3. If it is not discovered automatically: **Settings → Devices & Services → Add Integration → search ESPHome → enter the device IP address**.
   > ⚠️ When connecting manually by IP, if the router's DHCP assigns the device a different IP later, HA will show the module as *unavailable*. Always create a DHCP static lease for the device in the router (or fix the IP as in the previous section).
4. After adding, the device page shows all entities, grouped as:
   - Basic sensors (voltage, frequency, etc.)
   - Current (per channel)
   - Power (per-channel active power, etc.)
   - Energy (per-channel accumulated energy)
   - Channel sum (e.g. "10-channel total")
   - Today / Yesterday / This week / This month / This year energy
   - Miscellaneous and Diagnostics (IP, signal strength, uptime, etc.)
5. **Energy dashboard**: the today/this-month energy entities are `total_increasing` and can be added directly to the HA Energy panel for per-circuit consumption tracking.
6. **Web dashboard**: browse to `http://<device-IP>/` — the firmware ships with a built-in offline dashboard (no internet needed) showing all parameters, and supports OTA firmware upload.

## 7. Data Logging & Customization

- For long-term storage and analysis, collect data through Home Assistant and feed it into InfluxDB, Grafana, or similar tools.
- The firmware is built on [ESPHome](https://github.com/esphome/esphome). This repository provides reference YAML for each product — use them as-is or modify as needed (channel-name substitutions, update interval, static IP, etc.).
- The MCU is an ESP32-C3 with 4 MB flash (the current firmware uses about 56%), leaving headroom for custom features.
- The driver component (BL0906/BL0910 external component) lives in a separate repository: [bl0906_carrot8848](https://github.com/carrot8848/bl0906_carrot8848).

## 8. FAQ

| Issue | Cause & Fix |
|-------|-------------|
| A channel shows negative power | The CT is clipped backwards — re-install it following the current-direction mark on the housing |
| Device not found / cannot provision | The hotspot only starts after ~1 minute of failing to reach the previous Wi-Fi; **no hotspot visible = already connected** — check the router's client list for the IP; make sure the Wi-Fi is 2.4 GHz |
| Module shows *unavailable* in HA | Usually caused by a changed device IP (when added manually by IP) — create a DHCP static lease in the router or fix the IP in YAML |
| Large error at small currents | CT range too large — switch to a CT matching the actual current (accuracy is range-related) |
| Bundled conductors under a breaker won't fit through the CT | The standard CT aperture is limited — upgrade to a large-aperture split-core CT |
| Three-phase incoming supply — can I use a single-phase module? | **No.** A three-phase supply requires a three-phase metering module (e.g. 3×6). A single-phase module on three-phase power reads negative power with incorrect magnitude even with correct CT orientation |
| Can a three-phase device work on single-phase? | Yes — connect the single-phase L/N to all three voltage input terminals A, B, C |
| How to measure three-phase incoming current | The A/B/C/N inputs measure the three phase voltages only, not the incoming currents. Clip one CT on each incoming phase, occupying one channel per phase (e.g. A1/B1/C1); the remaining channels (A2–A6, B2–B6, C2–C6) monitor downstream branches. In this configuration **do not** use the chip's per-phase power/energy sum entities, or the incoming channels would be double-counted |
| Usage for Taiwan's 110 V / 220 V supply | Only measure the 110 V circuits (the module samples 110 V). For 220 V circuits the CT still measures current normally — just multiply the corresponding power/energy entities by 2 in HA |

> Note on three-phase sums: each metering chip can sum the power/energy of its own 6 channels. For incoming current, dedicate one channel (e.g. A1) per phase, and use the remaining 5 channels for branch loads.

---

*Chinese original (definitive version): [产品使用指南.md](产品使用指南.md).*
