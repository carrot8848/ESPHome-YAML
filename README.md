# ESPHome Reference Configurations

> Languages: **English** | [简体中文](README_zh.md)

This repository provides reference ESPHome YAML configurations for products such as the power & energy meter modules. The driver component itself (the BL0906/BL0910 external component) lives in a separate repository: [bl0906_carrot8848](https://github.com/carrot8848/bl0906_carrot8848) — see its README for component installation and configuration options.

<p align="center">
  <img src="docs/modules-overview.png" width="420" alt="Power & energy meter modules overview">
</p>

## Products & Configurations

| Product | Chip | Dimensions | Reference Config | Purchase |
|---------|------|------------|------------------|----------|
| 6-channel energy meter | BL0906 | 101×50×23 mm | [6-ch-monitor-3.0](6-ch-monitor-3.0/) | [Taobao](https://item.taobao.com/item.htm?id=793797215362) |
| 10-channel energy meter | BL0910 | 123×50×23 mm | [10-ch-monitor-3.0](10-ch-monitor-3.0/) | [Taobao](https://item.taobao.com/item.htm?id=999413514343) |
| 16-channel energy meter | BL0906 + BL0910 | 120×55×23 mm | [16-ch-monitor-3.0](16-ch-monitor-3.0/) | [Taobao](https://item.taobao.com/item.htm?id=999413514343) |
| 3×6-channel energy meter | BL0906 ×3 | 105×50×36 mm | [3x6ch-monitor-2.0](3x6ch-monitor-2.0/) | [Taobao](https://item.taobao.com/item.htm?id=971222114086) |

Dimensions above exclude protrusions.

### Power Supply

- Supply voltage: 85–305 V AC
- Mains frequency: 50–60 Hz

### Metering Accuracy

Each channel is calibrated with dedicated equipment to 0.1% error; overall error is within 1% including CT linearity.

### Measurement Range

With a 2000:1 CT, up to 125 A per channel. For larger currents, a higher-ratio CT is required.

## Web UI Preview

Web dashboard of the 6-channel module:

<p align="center">
  <img src="docs/6-ch-monitor/dashboard-6ch.webp" width="600" alt="6-channel module web dashboard preview">
</p>

## Usage

Use the YAML files in this repository as-is; modify parts of the configuration to suit your setup.

## User Guide

For detailed installation & wiring, CT selection, first-time provisioning, Home Assistant integration, and FAQ, see:

- English: [docs/product-guide.md](docs/product-guide.md)
- 中文版：[docs/产品使用指南.md](docs/产品使用指南.md)

## Installation Precautions

1. Power the module according to the line/neutral positions shown in the image; 0.5–1 mm² wire recommended. Mains voltage is sampled at this same connection.
2. CTs are marked with the current direction — if clipped backwards, power reads negative.
3. The standard CT measures up to 20 A; upgrade to a larger CT for higher currents. It fits up to 4 mm² common single-strand solid wire. If conductors are bundled under a breaker, the standard CT will not fit — upgrade to a larger CT.
4. Never open-circuit a CT! If current flows in the primary while the secondary is open, a dangerous high voltage appears across the open secondary terminals!
5. Split-core CTs are less accurate than through-core types and physically larger; choose carefully for small distribution boxes.
6. Installation involves live electrical work — make sure the operator holds the proper electrical work qualification and takes power-off and insulation precautions.

## Other Configurations

| Directory | Description |
|-----------|-------------|
| [ESP32-eth](ESP32-eth/) | ESP32 Ethernet |
| [PZEM_adapter](PZEM_adapter/) | PZEM energy meters |
| [Smart-Plug-01](Smart-Plug-01/) / [Smart-Plug-02](Smart-Plug-02/) | Smart plugs |
| [UPS-fan-controller](UPS-fan-controller/) | UPS fan control |

## License

The YAML configurations and documentation in this repository are released under the [PolyForm Noncommercial 1.0.0](LICENSE) license:

- **Allowed**: personal use, learning, research, and use in your own non-commercial ESPHome projects
- **Not allowed**: any commercial use, including integrating the configurations into products sold to others; for commercial licensing, contact the author
- The driver component (prebuilt library) is licensed separately — see the [bl0906_carrot8848](https://github.com/carrot8848/bl0906_carrot8848) repository

The above is a summary; the full terms are governed by the [LICENSE](LICENSE) file.

The firmware is built on [ESPHome](https://github.com/esphome/esphome), whose C++ runtime is released under GPLv3; source code is available from the official ESPHome repository.

Copyright (c) 2026 carrot8848. All rights reserved.
