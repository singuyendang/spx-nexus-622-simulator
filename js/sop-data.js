// Structured Vietnamese technical guide & SOP data for in-app reference panel
// Grounded in SPX FLOW Project 5853-DK engineering package

export const EQUIPMENT_SPECS = {
  prep: {
    tag: 'G1.2020.A01 / A02 / A03',
    name: 'Cụm bồn trộn nhũ tương 2×50 L & Bơm cấp TopLobe',
    photoPos: 'Ngoài cùng bên phải ảnh thực tế',
    specs: [
      '2 bồn inox 316L (1.4404) dung tích 50 L/bồn, áo gia nhiệt nước nóng 3 barg (Wila W-005190)',
      'Bồn A01: Cánh khuấy khung (Frame Agitator) 0.37 kW, biến tần Danfoss FC302',
      'Bồn A02: Cánh khuấy tốc độ cao Inmix Rotofoil d80/8-2F/F (0.75 kW, biến tần FC302)',
      'Cụm gia nhiệt nước G1.2090.A10: Điện trở Jevi 6.0 kW, bơm Smedegaard Omega 3-80-2Z (0.25 kW)',
      'Bơm cấp A03: Bơm cánh khế SPX TopLobe (0.55 kW) duy trì áp hút 2–3 bar (PIC 400 Ceraphant T-PTP35)',
      'An toàn: Công tắc nắp lưới Schmersal BNS 260, báo mức thấp E+H Liquiphant FTL31',
    ],
  },
  hpp: {
    tag: 'G1.2050.A01',
    name: 'Bơm Piston Cao áp HPP P-3-10/35 & Châm khí N₂',
    photoPos: 'Phía trước bên phải (thân trắng, mô-tơ xanh)',
    specs: [
      'Model: Gerstenberg Schröder P-3-10/35 (S/N 5853-DK-01) — 3 piston Ø10 mm, hành trình 35 mm lệch pha 120°',
      'Lưu lượng: 25 – 260 L/h (danh định 130 L/h @ 50 Hz), mô-tơ Nord 1.5 kW (269 rpm, biến tần 10–100 Hz)',
      'Áp suất thiết kế: 120 bar | Nhiệt độ max: 80°C | Dầu cácte Castrol Alpha SP 320 (3.5 L)',
      'An toàn: Van an toàn cơ kẹp chì S001 (120 bar), cảm biến áp Tempress PI 400 (0–150 bar)',
      'Liên động SCADA: 85 bar (Cảnh báo) → 95 bar (Cắt lạnh CO₂) → 105 bar (Dừng bơm HPP)',
      'Bộ châm N₂ áp cao: Bronkhorst F-201CV-500-AGD-33-V (4.2 – 41.4 ln/h @ 35 bar), lọc 7 µm, van 1 chiều R050',
    ],
  },
  sshe1: {
    tag: 'G1.2050.A03',
    name: 'Ống làm lạnh bề mặt cạo SSHE 1 (Cooling 1)',
    photoPos: 'Xi-lanh số 1 từ phải sang trái trên bàn Nexus 622',
    specs: [
      'Ống lạnh thép Duplex SAF 2205 mạ crôm cứng: Ø60 × 180 mm, diện tích 0.034 m², thể tích 0.2 L',
      'Áp suất thiết kế: 120 bar (sản phẩm) / 90 bar (môi chất CO₂); công suất lạnh 5.5 kW @ -20°C',
      'Hệ dao cạo: Floating Scrapers Turbo (2 hàng dao, khe vành khuyên 2.5 mm), mô-tơ Nord 4.0 kW (150–1200 rpm)',
      'Gia nhiệt nội trục rotor: Nước ấm từ mạch thu hồi nhiệt G1.2090.A01 (Tm + 5°C, max 70°C) chống bám tảng mỡ',
      'Điều khiển lạnh CO₂: Van bước Danfoss CCM10 (H301) + Solenoid AKVH 10-5 + Van xả băng Hot Gas',
      'Phớt cơ khí vệ sinh Tungsten Carbide bán cân bằng — tuyệt đối không chạy khô!',
    ],
  },
  prm1: {
    tag: 'G1.2050.A04',
    name: 'Máy nhào trục ghim PRM 1 (Mixing 1)',
    photoPos: 'Xi-lanh số 2 từ phải sang trái trên bàn Nexus 622',
    specs: [
      'Thiết kế mô-đun 3 × 1 L = 3 L (có thể tháo lắp thành 1 L / 2 L / 3 L), 8/16/24 chốt quay + 4 chốt tĩnh/L',
      'Khe hở giữa chốt quay và chốt tĩnh: 5 mm; tốc độ 150 – 1150 rpm (danh định 597 rpm, mô-tơ Nord 2.2 kW)',
      'Áo nước gia nhiệt G1.2090.A02 (max 60°C, van 3 ngả Danfoss HRB3 + AMB162) ngăn mỡ dính thành',
      'Vai trò: Phá liên kết tinh thể cứng, thúc đẩy tinh thể β\' mịn mượt và tản ẩn nhiệt kết tinh',
      'Có cảm biến nhiệt đầu ra Negele TFP-162 (TI 500) và van lấy mẫu DN15 (V001)',
    ],
  },
  sshe2: {
    tag: 'G1.2050.A05',
    name: 'Ống làm lạnh bề mặt cạo SSHE 2 (Cooling 2)',
    photoPos: 'Xi-lanh số 3 từ phải sang trái trên bàn Nexus 622',
    specs: [
      'Cấu tạo tương đồng SSHE 1: Ống SAF 2205 mạ crôm Ø60 × 180 mm, 0.2 L, Floating Scrapers Turbo',
      'Mô-tơ Nord 4.0 kW (150–1200 rpm), mạch làm lạnh CO₂ độc lập (CCM10 + AKVH 10-5 + Hot Gas)',
      'Thực hiện giai đoạn siêu làm lạnh sâu thứ 2 để đạt hàm lượng chất béo rắn (SFC) mục tiêu',
      'Liên động dòng mô-tơ (Max Load ~8.48 A): Tự cắt lạnh về Hot Gas nếu mô-tơ quá tải do mỡ đóng cứng',
    ],
  },
  prm2: {
    tag: 'G1.2050.A06',
    name: 'Máy nhào trục ghim PRM 2 (Mixing 2)',
    photoPos: 'Xi-lanh số 4 ngoài cùng bên trái trên bàn Nexus 622 (dưới logo SPX)',
    specs: [
      'Cấu tạo tương đồng PRM 1: 3 × 1 L, mô-tơ Nord 2.2 kW (150–1150 rpm), áo gia nhiệt G1.2090.A02',
      'Vai trò quyết định cấu trúc cuối: Chạy chậm (200–350 rpm) giữ độ dẻo cho bơ khối/ngàn lớp; chạy nhanh (750–1050 rpm) làm mềm bơ hộp & bơ lỏng',
      'Cảm biến nhiệt đầu ra TI 500 & van lấy mẫu DN15 (V001)',
    ],
  },
  homog: {
    tag: 'G1.2050.A07',
    name: 'Cụm Van Đồng hóa 2 cấp (Homogenizing Arrangement)',
    photoPos: 'Đặt trên bàn inox nhỏ bên trái tủ Nexus',
    specs: [
      'S/N 5853-DK-04 — Gồm 2 van lò xo chỉnh tay nối tiếp (Valve No.1 & Valve No.2), kết nối DN15 PN120',
      'Áp suất làm việc tối đa: 60 bar | Đồng hồ áp suất cơ PI 400 (0–100 bar) | Nhiệt độ: -25 đến +40°C',
      'Chức năng: Phân tán siêu mịn bọt khí N₂ thành màu trắng tuyết không vệt (Doc 26.240GB) & tinh mịn giọt nước',
      'Quy trình chuẩn cho Shortening N₂: V2 → 12 bar, V1 → 14 bar; nếu còn vệt tăng V2 → 20 bar, V1 → 22 bar (tối đa ~35 bar)',
    ],
  },
  resting: {
    tag: 'G1.2050.A08',
    name: 'Ống nghỉ Resting Tube 8.5 L & Nhánh ống màu trắng',
    photoPos: 'Ngoài cùng bên trái (Ống inox ngang + Ống mềm cách nhiệt trắng xuống xô)',
    specs: [
      'Van chuyển hướng chữ L (V001, Kieselmann 4315 DN25): Chuyển dòng giữa Resting Tube và Ống màu trắng (Bypass)',
      'Resting Tube 8.5 L (S/N 5853-DK-03): Ø100 × 1290 mm (nón vào 0.75 L + thân 5 L + 2.5 L + đầu ra 0.6 L)',
      'Áo nước ấm 4.8 L (cấp bởi cụm G1.2090.A03 điện trở Jevi 3.0 kW, 0–40°C) giảm ma sát thành ống',
      'Bên trong có lưới lọc thô/tinh & nón cản tạo dòng nút đều; đầu đùn vuông 55×55 mm kèm dao cắt dây thủ công',
      'Giới hạn áp suất Resting Tube: Tối đa 15 bar (sản phẩm) / 2 bar (áo nước)',
    ],
  },
  co2: {
    tag: 'G1.2070.A01',
    name: 'Cụm máy nén lạnh CO₂ (R744) 12 kW & Thu hồi nhiệt thải',
    photoPos: 'Tích hợp bên dưới khung Nexus / Phòng máy phía sau',
    specs: [
      'Máy nén bán kín Bitzer 4MTC-7K-40S (công suất lạnh 12.1 kW @ 60 Hz, biến tần Danfoss FC302 30–60 Hz)',
      'Môi chất lạnh tự nhiên CO₂ (R744): ODP = 0, GWP = 1; bay hơi 0 đến -20°C; dầu ester BSE 85K (3.1 kg)',
      'Áp suất thiết kế: LP 90 bar / HP 120 bar | Van an toàn 90 / 120 / 148 bar | Bình chứa lỏng 12 L',
      'Bộ thu hồi nhiệt thải Alfa Laval AXP27 (W2, 4.5 kW): Tận dụng nhiệt khí nóng CO₂ đun nước 65–70°C cấp cho trục rotor SSHE & áo PRM!',
      'Khóa an toàn: Thời gian nghỉ tối thiểu 6 phút giữa hai lần tắt/bật máy nén; sấy nóng dầu +30 K trước khi khởi động',
    ],
  },
};

export const SOP_SECTIONS = [
  {
    id: 'core',
    title: 'Công nghệ cốt lõi',
    items: [
      {
        heading: '1. Chuỗi kết tinh mô-đun Cooling → Mixing → Cooling → Mixing (Nexus 622)',
        body: 'Hệ gồm 2 ống cạo lạnh SSHE (A03, A05) xen kẽ 2 máy nhào trục ghim PRM (A04, A06). Ống thép Duplex SAF 2205 mạ crôm cứng chịu áp 120 bar với dao cạo Floating Scrapers Turbo (khe 2.5 mm) liên tục cạo lớp mỡ siêu lạnh tạo nhân tinh thể mịn; ngay sau đó PRM (3×1 L) phá liên kết tinh thể cứng, thúc đẩy kết tinh dạng β\' mượt và giải phóng ẩn nhiệt.',
      },
      {
        heading: '2. Gia nhiệt nội trục Rotor & Thu hồi nhiệt thải CO₂ (R744)',
        body: 'Máy nén CO₂ tự nhiên Bitzer 4MTC-7K (GWP = 1) không chỉ làm lạnh sâu đến -20°C (5.5 kW/ống) mà còn tích hợp bộ thu hồi nhiệt thải Alfa Laval AXP27 (4.5 kW) đun nước lên 65–70°C để gia nhiệt bên trong lòng trục rotor SSHE (Tm + 5°C) và áo nước PRM — ngăn mỡ đóng tảng trên trục mà không tốn thêm nhiệt ngoài.',
      },
      {
        heading: '3. Đồng hóa 2 cấp áp suất & Linh hoạt đầu ra (Resting Tube / Ống màu trắng)',
        body: 'Bơm cao áp 3 piston HPP P-3-10/35 (25–260 L/h, 120 bar) kèm bộ châm khí N₂ Bronkhorst (4.2–41.4 ln/h) cấp áp cho cụm van đồng hóa 2 cấp (No.1 & No.2) giúp xé siêu mịn bọt N₂ tạo shortening trắng tuyết. Van chữ L Kieselmann V001 chuyển linh hoạt giữa Resting Tube 8.5 L (đùn khối vuông 55×55 mm) hoặc nhánh Ống mềm cách nhiệt màu trắng (rót bơ mềm/shortening/bơ lỏng).',
      },
      {
        heading: '4. Điều khiển tầng Cascade PID & Liên động bảo vệ đa lớp',
        body: 'SCADA FactoryTalk View SE điều khiển tầng (Nhiệt độ sản phẩm → Áp suất bay hơi CO₂ qua van bước CCM10, có timer khởi động 180s chống dao động). Các ngưỡng bảo vệ cứng: Áp HPP 85 bar (Cảnh báo) / 95 bar (Cắt lạnh sang Hot Gas) / 105 bar (Dừng HPP) / 120 bar (Van cơ S001); Quá tải mô-tơ SSHE tự động ngắt lạnh.',
      },
    ],
  },
  {
    id: 'startup',
    title: 'Quy trình Khởi động & Dừng',
    items: [
      {
        heading: 'Bước 1 — Chuẩn bị & Gia nhiệt trước (15 phút)',
        body: 'Kiểm tra dầu cácte HPP (1/2–3/4 mắt kính), dầu máy nén CO₂ đã sấy nóng (+30 K), nước giải nhiệt bình ngưng (+5 đến +15°C). Nới lỏng cả 2 van đồng hóa về 0–1 bar. Bật bơm nước nóng tuần hoàn trục rotor (Tm + 5°C), áo PRM và áo Resting Tube trong ít nhất 15 phút.',
      },
      {
        heading: 'Bước 2 — Khởi động CO₂ & Đuổi khí bằng dầu ấm',
        body: 'Đặt nhiệt hút CO₂ khuyến nghị -10°C (hoặc sâu hơn tùy công thức) và khởi động máy nén. Chạy bơm TopLobe (áp hút 2–3 bar) và bơm HPP đẩy dầu sạch ấm qua toàn tuyến. Tuyệt đối KHÔNG chạy khô HPP hoặc chạy rotor SSHE khi chưa có dầu/nhũ tương ấm bôi trơn phớt Tungsten Carbide.',
      },
      {
        heading: 'Bước 3 — Chạy Rotor, Bật lạnh & Chuyển nhũ tương',
        body: 'Khi dầu trong chảy đều ở đầu ra, khởi động rotor SSHE 1–2 và PRM 1–2. Bật Cooling 1–2 (cài nhiệt bay hơi cao hơn nhiệt hút máy nén 2–10°C). Khi nhiệt ổn định, chuyển sang nhũ tương (đầu vào Tm + 5°C), hồi lưu đến khi kết tinh 100%, chỉnh N₂/Van đồng hóa và chuyển van V001 lấy thành phẩm.',
      },
      {
        heading: 'Bước 4 — Quy trình Dừng máy (Tạm thời / Qua đêm / Dài hạn)',
        body: '• Tạm thời: Đưa về hồi lưu → Chọn Hot Gas ngắt lạnh → Giữ rotor quay → Giảm tốc/dừng HPP.\n• Qua đêm (ngắn hạn): TUYỆT ĐỐI không để nhũ tương (chứa muối NaCl gây rỗ mạ crôm) trong ống! Chuyển Hot Gas → Đẩy sạch bằng dầu thực vật ấm → Dừng HPP → Dừng Rotor → Dừng bơm nước → Chọn "Pump Down" dừng máy nén CO₂.\n• Dài hạn: Chạy CIP đầy đủ → Tháo nắp trước SSHE/PRM để thông thoáng khô tự nhiên, tái tạo lớp oxit crôm bảo vệ.',
      },
    ],
  },
  {
    id: 'cip',
    title: 'Quy trình Vệ sinh CIP',
    items: [
      {
        heading: 'Quy tắc sống còn khi CIP (Theo chuẩn TI-1056-02-GB)',
        body: '• Nhiệt độ dung dịch CIP TUYỆT ĐỐI ≤ 90°C (giới hạn phớt O-ring môi chất CO₂).\n• Vận tốc dòng CIP ≥ 2 m/s; nước pha hóa chất có ion Cl⁻ ≤ 250 mg/L.\n• KHÔNG chạy rotor SSHE liên tục khi CIP — phải dùng chế độ nhấp (Jog) 10 giây mỗi 3 phút để tạo dòng rối mà không làm mòn dao cạo & lớp mạ crôm.\n• CẤM dùng xút nguyên chất (Caustic soda), chất tẩy chứa Clo hoạt tính, hoặc axit HNO₃/H₃PO₄ không phụ gia bảo vệ trên ống mạ crôm.',
      },
      {
        heading: 'Chu trình CIP 8 bước tiêu chuẩn (Ống mạ crôm)',
        body: '1. Đẩy sản phẩm bằng nước thường (5 phút) → 2. Tráng ấm 50–60°C (10 phút) → 3. Rửa kiềm chuyên dụng Ecolab P3-mip CIP 0.7–1.5% hoặc Diversey Total VC2 0.7–1% ở 60–70/80°C (30 phút) → 4. Tráng trung gian 60–80°C (5 phút) → 5. Rửa axit có chất ức chế 50–60°C (10–15 phút — CHỈ dùng ngoại lệ khi có cặn canxi) → 6. Tráng nước thường (5 phút) → 7. Khử trùng lạnh P3-oxonia active 0.3–0.5% (10 phút, KHÔNG ngâm qua đêm) → 8. Tráng cuối nước sạch (10–15 phút, kiểm tra pH).',
      },
    ],
  },
];
