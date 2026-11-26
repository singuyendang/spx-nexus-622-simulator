# SPX GS Nexus Pilot Plant 622 — Mô phỏng 2D SCADA & 3D Digital Twin

Web mô phỏng hệ thống kết tinh margarine / shortening quy mô pilot **SPX FLOW Gerstenberg Schröder — GS Nexus Pilot Plant Type 622** (Dự án `5853-DK`, Cai Lan Oils & Fats — Line I).

Dòng sản phẩm đi **từ phải sang trái** đúng như phòng pilot thực tế:

```
Bồn trộn 2×50 L → TopLobe → HPP P-3-10/35 (+N₂) → SSHE 1 (Cooling) → PRM 1 (Mixing)
→ SSHE 2 (Cooling) → PRM 2 (Mixing) → Van đồng hóa 2 cấp → V001 → Resting Tube 8.5 L | Ống mềm trắng
```

## Tính năng

- **3 chế độ xem:** 2D + 3D song song, 2D SCADA P&ID, 3D Digital Twin (Three.js) với X-Ray cutaway và 5 góc camera.
- **Động cơ vật lý** nhiệt – kết tinh (NTU cho SSHE, ẩn nhiệt ở PRM, kết tinh hậu kỳ trong Resting Tube), hệ lạnh CO₂ R744 + thu hồi nhiệt.
- **Khóa liên động SCADA thật:** áp HPP 85 / 95 / 105 / 120 bar, quá tải mô-tơ SSHE, chạy khô, CIP > 90°C, E-Stop.
- **6 công thức:** Bơ hộp mềm, Bơ khối, Bơ ngàn lớp, Shortening sục N₂, Bơ lỏng, CIP.
- Tài liệu SOP & thông số thiết bị tích hợp.

## Deep-link

```
/?recipe=table_block&view=3d&cam=outlet
/?recipe=aerated_shortening&view=3d&cam=nexus&xray=1
/?view=2d&recipe=puff_pastry
/?sop=1
```

`recipe`: `tub_margarine | table_block | puff_pastry | aerated_shortening | liquid_margarine | cip_cleaning`
`view`: `split | 2d | 3d` • `cam`: `overview | prep | nexus | outlet | co2`

## Chạy trên máy

Không cần cài đặt gì (Three.js đã kèm trong `vendor/`):

```bash
node server.js        # http://127.0.0.1:8622
```

Hoặc trên Windows: nhấp đúp `run_simulator.bat`.

## Triển khai

Site tĩnh thuần — deploy trực tiếp lên Vercel / GitHub Pages / Netlify, không cần build.

---
Three.js © mrdoob và cộng sự (MIT) — xem `vendor/three/LICENSE`. Tên thương hiệu SPX FLOW, Gerstenberg Schröder, Bitzer, Bronkhorst… thuộc về chủ sở hữu tương ứng; dự án này chỉ dùng cho mục đích đào tạo.
