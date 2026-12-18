# Crown Shyness · 树冠羞避

[Explore the interactive study](https://pigeon6941.github.io/crown-shyness/) · [中文展示](https://pigeon6941.github.io/crown-shyness/?lang=zh#chemistry)

A bilingual student field study at Shanghai Binjiang Forest Park. Compare two canopy photographs, explore how moving branches change a gap, and examine reported chemical differences across the forest floor.

## Reading the evidence

- **Image Lab** · Threshold 128 gives a larger fraction of bright pixels in B. Keeping only the connected opening reverses the ranking. Both measures depend on framing and threshold.
- **Physics** · Only two photographed pairs are shown. Photographs lack IDs, so matching the three distance labels to P1 and P2 is tentative. None measures the width of a canopy gap.
- **Chemistry** · Section 4 of the team report dated 16 December 2026 gives means and standard deviations for five plots per zone, plus a phenolics to tannins ratio. The CSV contains summaries only. Individual readings were unavailable, and some reported test statistics did not reproduce. The differences cannot establish which way causation runs.
- **Field records** · The wind and colour temperature screenshots are unassigned. Colour temperature in K cannot be used as illuminance.

化学组的 A、B、C 分别表示树冠间隙下、树冠密接处和林缘草地，与仰拍照片 A、B 及树对 P1、P2 独立。请选择指标查看三区读数，或下载汇总表。网页保留了组员的学科分工，使用编号署名。

## Local use

Open `docs/index.html` or run `node pack.mjs` to generate a self-contained HTML copy. Use `python verify.py 128` with Pillow to check the image counts. GitHub Pages serves `docs/` on main. Local fonts include their licences under `docs/assets/`.
