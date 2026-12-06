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