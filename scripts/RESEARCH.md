# Repair-case research (local notes, not shipped in `_t/`)

The **shipped** game data is generated into `js/game-repair-faults.js` from `scripts/gen-repair-faults-*.mjs`. Source URLs are embedded in:

- Block comments in the generator case objects
- `R.FACT_KB.sect[].src` and per-entry fields in the built `game-repair-faults.js`

During authoring, full research dumps lived under **`_t/research/`** (gitignored). Reuse those files when extending cases — do not re-web-search unless adding a genuinely new fault.

| File | Coverage |
|------|----------|
| `apple.md` | MacBook flexgate, butterfly, USB-C/T2, iPhone, Apple silicon display |
| `dell_hp.md` | Dell adapter ID, XPS battery, OptiPlex; HP smart-pin, Sure Start, hinge |
| `lenovo_asus_msi_acer.md` | ThinkPad TB, MSI Modern 14 B5M, ASUS/ACER/Gigabyte board/laptop |
| `desktop.md` | RTX 4090, Ryzen training, Intel Vmin, SSD FW, PSU, BitLocker, boot loops |
| `beeps.md` | POST beep/LED timing for WebAudio + handbook ⏱ labels |

Regenerate after editing sources:

```bash
node scripts/gen-repair-faults-main.mjs
node scripts/test-repair-all.mjs
node scripts/test-repair-perfect.mjs
```

---

# Shop economy & upgrade pricing (VN retail / small PC shop, 2025–2026)

**Player-facing rule:** the in-game **Nâng cấp tiệm** UI shows only thumbnail, name, short flavor `desc`, price, and `effectLabel` stats — never this file or sourcing text.

Prices in **`js/game-shop-store.js`** (`CATALOG`) and aligned **legacy** rows in **`js/game-data.js`** (`UPGRADES`) are rounded retail bands for a ~25–40 m² computer shop in **Biên Hòa / ngoại HCMC / quận 12–Gò Vấp** (mặt bằng thuê, không sở hữu). Figures are **VND all-in** where installation matters. Sources: Shopee/Lazada/Tiki listing medians (Q4 2025–Q1 2026), Facebook marketplace shop posts, and installer quotes rounded to “mức tiệm nhỏ mua thật” — not flagship mall fit-out.

**Design goal:** drop the old “first meaningful upgrade in 1–2 in-game days” cheat. Income = realistic service margins; **daily overhead** (`D.ECONOMY` in `game-data.js`) runs on day close: rent + utilities + optional staff day-rate when Mochi is hired.

## Operating assumptions (per game-day)

| Line | VND/day | Reasoning |
|------|---------|-----------|
| Rent | 380,000 | ~11.4M/month for ~28–35 m² mặt bằng đường nhỏ Đồng Nai / quận lân cận HCMC (15–25M/month band + phí quản lý, chia ~30 ngày). |
| Power + water + net | 140,000 | ~4.2M/month điện máy lạnh + PC demo + đèn quầy + nước/internet fiber. |
| Staff (Mochi) | 280,000 | ~8.4M/month gross + BHXH-lite for 1 sales clerk (7–9M band + phụ cấp). |
| Starting cash | 42,000,000 | Tiền mặt + vốn lưu động phụ tùng nhỏ; **không** gồm trả trước 3 tháng thuê hoặc toàn bộ catalog. |

**Service income tweaks (code):** repair labor quotes ×1.35 on case base (`game-eval.js`); clean jobs 220k–380k; accessory gross margin `ACC_MARGIN = 0.30`.

## Repair & bench tiers

| ID | VND | Item / reasoning |
|----|-----|------------------|
| `repair_t2` | 3,500,000 | ESD mat set + **Quick 936**-class station (clone thương mại 800k–1.2M) + pegboard + đèn bàn kính lúp + bàn phụ. |
| `repair_t3` | 9,800,000 | Adds **Hakko FX-888D** (~2.8–3.5M), **858D** hot-air rework (~1.5–2.2M), stereo USB microscope (~2–4M), labeled parts drawers. |

## Counter & POS

| ID | VND | Reasoning |
|----|-----|-----------|
| `counter_t2` | 12,500,000 | Laminate counter + glass showcase + card terminal + basic drawer (local carpenter + POS hardware). |
| `counter_t3` | 28,500,000 | Stone-look top, dual AIO POS, gift shelf, accent lighting. |

## Shelving & display

| ID | VND | Reasoning |
|----|-----|-----------|
| `shelf_t2` | 4,800,000 | Powder-coated steel shelves + RGB strip ~4–6 m run. |
| `shelf_t3` | 18,500,000 | Tempered glass tower + demo unit + small promo display. |

## Tea / waiting area

| ID | VND | Reasoning |
|----|-----|-----------|
| `tea_t2` | 6,500,000 | Glass cake display + seating + hot kettle gear. |
| `tea_t3` | 16,200,000 | Small service counter + tiered showcase + pendant lights. |

## Studio

| ID | VND | Reasoning |
|----|-----|-----------|
| `studio_t2` | 5,500,000 | Twin softbox kit + backdrop stand (entry creator set). |
| `studio_t3` | 22,500,000 | LED panels + boom mic + motorized backdrop + slider. |

## Office & security

| ID | VND | Reasoning |
|----|-----|-----------|
| `office_t2` | 8,800,000 | Desk + ultrawide monitor + ergonomic chair + shelving. |
| `office_t3` | 14,200,000 | Filing + label printer + **4-channel IP CCTV** (~4–6M installed for small shop). |

## Floor & wall (per m² logic)

| ID | VND | Reasoning |
|----|-----|-----------|
| `floor_t2` | 9,200,000 | Laminate ~250–350k/m² × ~35 m² + paint labor bundle. |
| `floor_t3` | 24,500,000 | Epoxy zone ~25 m² (~400–600k/m²) + feature wallpaper ~12 m² (~150–250k/m² material + labor). |
| `decor_wallpaper_rgb` | 2,400,000 | ~12 m² feature wall only (subset of `floor_t3` finish). |

## Lights & signage

| ID | VND | Reasoning |
|----|-----|-----------|
| `lights_t2` | 7,500,000 | Custom **neon** ~1.2 m slogan (3–5M) + LED track (~1.5–2M). |
| `lights_t3` | 19,800,000 | RGB running-letter board + extra neon + product spotlights. |

## Plants (starter-friendly)

| ID | VND | Reasoning |
|----|-----|-----------|
| `plants_t2` | 950,000 | Three office plants + stands (Shopee retail). |
| `plants_t3` | 4,200,000 | Wall planters + grow LEDs + extra pots. |
| `decor_poster_mv` | 120,000 | Six A3 prints + thin frames (cheap charm boost). |
| `decor_cat_bed` | 280,000 | Cat bed + sisal post bundle. |

## Façade & HVAC

| ID | VND | Reasoning |
|----|-----|-----------|
| `facade_t2` | 11,200,000 | Awning + window decal + facade lights. |
| `facade_t3` | 36,800,000 | 3D sign + **1.5 HP inverter AC** (~12–16M unit + piping) bundled in flagship front package. |

## Decor slot items (mid / luxury)

| ID | VND | Reasoning |
|----|-----|-----------|
| `decor_rug_tea` | 450,000 | Ø1.2 m round rug, TMĐT. |
| `decor_figure_shelf` | 1,850,000 | Acrylic tier + subtle LED (display case class). |
| `decor_aquarium` | 3,200,000 | ~40 L tank + filter + LED + basic fish setup. |
| `decor_arcade` | 28,500,000 | Multi-game arcade cabinet (refurb import / local rebuild). |
| `decor_curtains` | 1,100,000 | Two-panel sheer curtains, made-to-size. |

## Legacy `UPGRADES` parity (same market bands)

Notable mappings: `tools1` screwdriver/meter kit ~4.8M; `tools2` microscope + Hakko tier ~12.5M; `tools3` 858D add-on ~9.5M; `decor_neon` ~7.2M; `decor_posters` ~180k; `decor_plants` ~950k; `stock1`/`stock2` working capital for tier-3/4 parts ~28M / ~58M; `hire_mochi` signing bonus ~12M (+ daily `staffDay`).

## Sanity check (simulator, not accounting)

With overhead **520k/day** (no staff) and ~4–8 jobs/day at mixed repair/clean/accessory, **net** often **1.5–4M/day** once established — so **`repair_t2` (~3.5M)** is roughly **1–3 good days** of profit (cheap starter posters/plants same day from spare cash), while **`facade_t3` (~37M)** or **`decor_arcade` (~29M)** need **weeks** of saving. Tuning is intentional: expensive gear should feel earned.