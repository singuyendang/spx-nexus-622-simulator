// SPX FLOW Gerstenberg Schröder — Nexus Pilot Plant 622 (Project 5853-DK)
// Authentic operating recipes grounded in SPX engineering documentation

export const RECIPES = {
  tub_margarine: {
    id: 'tub_margarine',
    name: 'Tub Margarine (Bơ hộp mềm)',
    shortName: 'Bơ hộp mềm',
    category: 'Margarine',
    badge: 'Ống màu trắng',
    description:
      'Bơ thực vật mềm đóng hộp (dễ phết ngay khi lấy từ tủ lạnh). Bỏ qua Resting Tube, xả trực tiếp qua ống cách nhiệt màu trắng ở 8–12°C.',
    outletRoute: 'bypass', // 'bypass' (ống màu trắng) | 'resting' (Resting Tube 8.5L)
    params: {
      emulsionTemp: 43,       // °C (Tm ~38°C + 5°C)
      meltingPoint: 38,       // °C
      hppFlow: 110,           // L/h (80-160 kg/h)
      n2Percent: 0,           // % v/v
      co2SuctionTemp: -18,    // °C
      sshe1TempSP: -14,       // °C (evap temp, 2-10°C above suction)
      sshe1Rpm: 720,          // rpm
      prm1Rpm: 620,           // rpm
      sshe2TempSP: -16,       // °C
      sshe2Rpm: 720,          // rpm
      prm2Rpm: 780,           // rpm
      rotorWaterTemp: 44,     // °C (Tm + 5°C)
      prmWaterTemp: 30,       // °C
      rtWaterTemp: 25,        // °C
      homogV1Bar: 4,          // bar
      homogV2Bar: 4,          // bar
      cipMode: false,
    },
    target: {
      outletTempRange: [8, 12],
      sfcRange: [18, 28],
      texture: 'Mịn mượt, dễ phết (Spreadable)',
      colorHex: '#f5d76e',
    },
    sopTips: [
      'Cài nhiệt độ nhũ tương đầu vào 43°C (cao hơn điểm nóng chảy 5°C) để tránh kết tinh sớm trong HPP.',
      'Chạy PRM 1 & PRM 2 tốc độ khá cao (600–800 rpm) nhằm phá cầu nối tinh thể cứng, tạo cấu trúc β\' mềm mịn.',
      'Chỉnh van chuyển hướng Kieselmann V001 sang nhánh Ống màu trắng (Bypass) để rót trực tiếp vào hộp/xô.',
      'Áp đồng hóa nhẹ 6–10 bar giúp giọt nước mịn hơn và bề mặt bơ bóng đẹp.',
    ],
  },

  table_block: {
    id: 'table_block',
    name: 'Table Block Margarine (Bơ khối gói giấy)',
    shortName: 'Bơ khối',
    category: 'Margarine',
    badge: 'Resting Tube 8.5L',
    description:
      'Bơ bàn dạng khối vuông gói giấy. Sản phẩm đi qua Resting Tube 8.5L để kết tinh tĩnh hậu kỳ, tạo khối chắc đùn qua đầu vuông 55×55 mm.',
    outletRoute: 'resting',
    params: {
      emulsionTemp: 45,
      meltingPoint: 40,
      hppFlow: 100,           // L/h (80-120 kg/h)
      n2Percent: 0,
      co2SuctionTemp: -20,
      sshe1TempSP: -15,
      sshe1Rpm: 660,
      prm1Rpm: 450,
      sshe2TempSP: -17,
      sshe2Rpm: 640,
      prm2Rpm: 350,
      rotorWaterTemp: 46,
      prmWaterTemp: 32,
      rtWaterTemp: 28,        // Áo nước ấm giảm ma sát thành ống nghỉ
      homogV1Bar: 2,
      homogV2Bar: 2,
      cipMode: false,
    },
    target: {
      outletTempRange: [12, 16],
      sfcRange: [26, 38],
      texture: 'Khối chắc, giữ form vuông 55×55 mm',
      colorHex: '#f2c94c',
    },
    sopTips: [
      'Gạt van Kieselmann V001 hướng sản phẩm vào Resting Tube 8.5 L (Ø100 × 1290 mm).',
      'Bật bộ gia nhiệt nước áo Resting Tube G1.2090.A03 ở 26–30°C để tạo lớp trượt mỏng, giảm áp lực đùn (giới hạn max 15 bar).',
      'Giảm tốc độ PRM 2 xuống 300–400 rpm để sản phẩm còn năng lượng siêu lạnh cho quá trình kết tinh tĩnh trong ống nghỉ.',
      'Dùng dao cắt dây thủ công tại đầu đùn 55×55 mm để cắt mẫu khối.',
    ],
  },

  puff_pastry: {
    id: 'puff_pastry',
    name: 'Puff Pastry Margarine (Bơ ngàn lớp)',
    shortName: 'Bơ ngàn lớp',
    category: 'Bakery',
    badge: 'Resting Tube 8.5L',
    description:
      'Bơ chuyên dụng cán bột ngàn lớp (Croissant, Puff Pastry). Yêu cầu độ dẻo dai cực cao, không gãy vỡ khi cán mỏng; chạy lưu lượng thấp (40–80 kg/h) qua Resting Tube.',
    outletRoute: 'resting',
    params: {
      emulsionTemp: 50,
      meltingPoint: 45,
      hppFlow: 60,            // 40-80 kg/h theo spec 40 kg/h/tube
      n2Percent: 0,
      co2SuctionTemp: -20,
      sshe1TempSP: -18,
      sshe1Rpm: 600,
      prm1Rpm: 240,
      sshe2TempSP: -18,
      sshe2Rpm: 560,
      prm2Rpm: 200,
      rotorWaterTemp: 51,
      prmWaterTemp: 36,
      rtWaterTemp: 34,
      homogV1Bar: 0,
      homogV2Bar: 0,
      cipMode: false,
    },
    target: {
      outletTempRange: [16, 20],
      sfcRange: [34, 46],
      texture: 'Dẻo dai (Plastic), cán mỏng không gãy',
      colorHex: '#eab543',
    },
    sopTips: [
      'Giảm lưu lượng HPP xuống 40–80 kg/h (định mức 40 kg/h mỗi ống Nexus) để kéo dài thời gian lưu trong SSHE, PRM và Resting Tube (~8.5 phút).',
      'Mở hoàn toàn cả 2 van đồng hóa (0 bar) để tránh cắt nát cấu trúc mạng tinh thể dẻo.',
      'Chạy PRM 1 & PRM 2 tốc độ chậm (200–250 rpm) giữ độ dẻo dai; áo Resting Tube cài 32–35°C.',
      'Theo dõi sát áp suất HPP (PI 400) và dòng mô-tơ SSHE vì mỡ hard-stock có độ nhớt rất cao.',
    ],
  },

  aerated_shortening: {
    id: 'aerated_shortening',
    name: 'Aerated Shortening (Shortening đánh bông N₂)',
    shortName: 'Shortening N₂',
    category: 'Shortening',
    badge: 'N₂ + Đồng hóa 2 cấp',
    description:
      'Shortening làm bánh có sục khí Nitơ (10–15% v/v) và đi qua cụm Van Đồng hóa 2 cấp (No.1 & No.2) để phân tán siêu mịn bọt khí đạt màu trắng tuyết không vệt.',
    outletRoute: 'bypass',
    params: {
      emulsionTemp: 47,
      meltingPoint: 42,
      hppFlow: 200,           // 160-240 L/h
      n2Percent: 14,          // 10-15% N2
      co2SuctionTemp: -19,
      sshe1TempSP: -14,
      sshe1Rpm: 780,
      prm1Rpm: 680,
      sshe2TempSP: -16,
      sshe2Rpm: 780,
      prm2Rpm: 820,
      rotorWaterTemp: 48,
      prmWaterTemp: 32,
      rtWaterTemp: 25,
      homogV1Bar: 2,          // Tổng áp = V2 (20) + V1 (2) = 22 bar theo Doc 26.240GB
      homogV2Bar: 20,
      cipMode: false,
    },
    target: {
      outletTempRange: [18, 24],
      sfcRange: [15, 25],
      texture: 'Trắng tuyết, xốp mịn không vệt (Snow-white)',
      colorHex: '#f8fafc',
    },
    sopTips: [
      'Khởi động với cả 2 van đồng hóa nới lỏng (0–1 bar), bật châm khí N₂ Bronkhorst mức 10–15% (tối đa 20%).',
      'Khi sản phẩm đầu ra bị vệt/không đều màu: Siết Van No.2 lên 12 bar → siết Van No.1 tăng lên 14 bar (Doc 26.240GB).',
      'Nếu vẫn còn vệt: Siết tiếp Van No.2 lên 20 bar → siết Van No.1 tăng lên 22 bar (tối đa ~35 bar) đến khi trắng tuyết đồng nhất.',
      'Gạt van V001 xả trực tiếp qua ống mềm màu trắng ngắn nhất có thể (sụt áp sau Van No.2 gần bằng 0).',
    ],
  },

  liquid_margarine: {
    id: 'liquid_margarine',
    name: 'Liquid Margarine (Bơ lỏng chai rót)',
    shortName: 'Bơ lỏng',
    category: 'Liquid',
    badge: 'Ống màu trắng',
    description:
      'Bơ thực vật dạng lỏng dễ rót cho chiên xào. Làm lạnh nhẹ kết hợp tốc độ khuấy PRM rất cao (900–1050 rpm) để tạo huyền phù tinh thể nhỏ ổn định không tách lớp.',
    outletRoute: 'bypass',
    params: {
      emulsionTemp: 40,
      meltingPoint: 34,
      hppFlow: 160,
      n2Percent: 0,
      co2SuctionTemp: -12,
      sshe1TempSP: -7,
      sshe1Rpm: 850,
      prm1Rpm: 950,
      sshe2TempSP: -8,
      sshe2Rpm: 850,
      prm2Rpm: 1050,
      rotorWaterTemp: 41,
      prmWaterTemp: 28,
      rtWaterTemp: 25,
      homogV1Bar: 6,
      homogV2Bar: 6,
      cipMode: false,
    },
    target: {
      outletTempRange: [10, 14],
      sfcRange: [6, 14],
      texture: 'Lỏng sệt đồng nhất, rót được dễ dàng',
      colorHex: '#fde047',
    },
    sopTips: [
      'Dùng nhiệt độ bay hơi CO2 dịu hơn (-10 đến -12°C) để hạn chế quá kết tinh.',
      'Tăng tốc độ PRM 1 & PRM 2 lên 900–1050 rpm để cắt đứt hoàn toàn mạng liên kết tinh thể 3D, giữ sản phẩm chảy rót tự do.',
      'Chỉnh van đồng hóa 10–14 bar giúp huyền phù bền, không lắng tách dầu khi bảo quản.',
      'Xả trực tiếp qua nhánh Ống màu trắng vào can/chai.',
    ],
  },

  cip_cleaning: {
    id: 'cip_cleaning',
    name: 'CIP Cleaning (Vệ sinh tại chỗ TI-1056-02)',
    shortName: 'Rửa CIP',
    category: 'Maintenance',
    badge: 'Max 90°C • Jog',
    description:
      'Chế độ tuần hoàn dung dịch tẩy kiềm chuyên dụng (Ecolab P3-mip CIP / Diversey Total VC2) ở 65–75°C, vận tốc ≥ 2 m/s, tắt lạnh CO2 và nhấp (Jog) rotor 10s mỗi 3 phút.',
    outletRoute: 'bypass',
    params: {
      emulsionTemp: 68,       // 60-80°C, TUYỆT ĐỐI ≤ 90°C
      meltingPoint: 0,
      hppFlow: 240,           // Tốc độ cao đạt ≥ 2 m/s
      n2Percent: 0,
      co2SuctionTemp: 5,
      sshe1TempSP: 10,
      sshe1Rpm: 200,          // Chỉ chạy Jog!
      prm1Rpm: 200,
      sshe2TempSP: 10,
      sshe2Rpm: 200,
      prm2Rpm: 200,
      rotorWaterTemp: 65,
      prmWaterTemp: 60,
      rtWaterTemp: 60,
      homogV1Bar: 0,
      homogV2Bar: 0,
      cipMode: true,
    },
    target: {
      outletTempRange: [60, 80],
      sfcRange: [0, 0],
      texture: 'Dung dịch CIP kiềm 1% (Cl⁻ ≤ 250 mg/L)',
      colorHex: '#e879f9',
    },
    sopTips: [
      'TUYỆT ĐỐI không vượt quá 90°C (giới hạn chịu nhiệt của phớt O-ring làm kín môi chất CO2).',
      'KHÔNG chạy rotor SSHE liên tục khi CIP (làm mòn dao cạo & lớp mạ crôm) — chế độ tự động Jog 10 giây mỗi 3 phút.',
      'Nới lỏng hoàn toàn van đồng hóa (0 bar), dừng máy nén CO2 (chế độ Pump Down), mở van thoát khí sau khi rửa để tái tạo lớp oxit crôm.',
      'Cấm dùng xút nguyên chất (NaOH), chất chứa Clo hoạt tính, hoặc axit HNO₃/H₃PO₄ không chất ức chế ăn mòn.',
    ],
  },
};

export const RECIPE_ORDER = [
  'tub_margarine',
  'table_block',
  'puff_pastry',
  'aerated_shortening',
  'liquid_margarine',
  'cip_cleaning',
];
