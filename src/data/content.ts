import { assetUrl } from '../utils/assetUrl';
import type {
  CaseStudy,
  ChapterMeta,
  CraftCardItem,
  EcosystemRow,
  MediaCredit,
  StoryBeat,
} from '../types/portfolio';

export const CHAPTERS: ChapterMeta[] = [
  { id: 'yard', label: { en: 'Yard', vi: 'Bãi cảng' }, progress: 0.0 },
  { id: 'craft', label: { en: 'Tracks', vi: 'Năng lực' }, progress: 0.27 },
  { id: 'road', label: { en: 'Road', vi: 'Đường bộ' }, progress: 0.54 },
  { id: 'sea', label: { en: 'Sea', vi: 'Đường biển' }, progress: 0.755 },
  { id: 'horizon', label: { en: 'About', vi: 'Giới thiệu' }, progress: 0.99 },
  { id: 'cases', label: { en: 'Cases', vi: 'Dự án' }, progress: 1.0 },
];

export const UI_COPY = {
  nav: {
    langLabel: { en: 'Switch language', vi: 'Chuyển ngôn ngữ' },
    contact: { en: 'Contact', vi: 'Liên hệ' },
    progressLabel: { en: 'Journey progress', vi: 'Tiến độ hành trình' },
  },
  yard: {
    displayLine1: { en: 'FREIGHT, ERP,', vi: 'VẬN TẢI, ERP,' },
    displayLine2: { en: 'and agentic AI.', vi: 'và hệ AI đa tác tử.' },
    subtitle: {
      en: 'Huỳnh Thiện Nhân (Tian) · Product Owner & AI Systems Architect',
      vi: 'Huỳnh Thiện Nhân (Tian) · Product Owner & Kiến trúc sư Hệ thống AI',
    },
    lead: {
      en: 'Turning complex freight operations into dependable multi-tenant ERP platforms and governed AI agent systems.',
      vi: 'Biến quy trình giao nhận phức tạp thành nền tảng ERP đa doanh nghiệp tin cậy và hệ thống AI đa tác tử có kiểm soát.',
    },
    primaryCta: { en: 'Follow TIAN-2026', vi: 'Theo dấu TIAN-2026' },
    secondaryCta: { en: 'Five case studies', vi: 'Năm dự án trụ cột' },
    scrollCue: { en: 'Scroll to load container', vi: 'Cuộn để xếp container' },
  },
  craft: {
    watermark: { en: 'FIVE TRACKS', vi: 'NĂM MŨI NHỌN' },
    headingBold: { en: 'PICK HOW', vi: 'CHỌN CÁCH' },
    headingSerif: { en: 'it ships.', vi: 'vận hành.' },
    body: {
      en: 'One container carried across multi-tenant ERP, ecosystem integrations, governed AI copilot, and predictable release gates.',
      vi: 'Một container đi xuyên suốt qua lõi ERP đa doanh nghiệp, tích hợp hệ sinh thái, trợ lý AI có kiểm soát và nhịp phát hành ổn định.',
    },
    metrics: [
      { value: '300K+', label: { en: 'Annual shipments', vi: 'Lô hàng / năm' } },
      { value: '2M+', label: { en: 'Billing charges', vi: 'Dòng phí' } },
      { value: '880+', label: { en: 'Daily operators', vi: 'Người dùng / ngày' } },
      { value: '4', label: { en: 'Enterprise tenants', vi: 'Doanh nghiệp' } },
    ],
  },
  road: {
    headingBold: { en: 'TESTED ON', vi: 'ĐI QUA' },
    headingSerif: { en: 'real asphalt.', vi: 'thực địa thật.' },
    lead: {
      en: 'Good freight software reads like a clear lane marking: predictable handoffs, fewer manual reconciliations, and zero guesswork during peak cutoffs.',
      vi: 'Phần mềm giao nhận tốt rõ ràng như vạch kẻ đường: bàn giao mạch lạc, giảm đối soát thủ công và không còn đoán mò ở giờ cao điểm.',
    },
    openCase: { en: 'Read case study', vi: 'Xem chi tiết' },
  },
  sea: {
    headingBold: { en: 'SPOT', vi: 'GIỮ VỮNG' },
    headingSerif: { en: 'your box?', vi: 'một container?' },
    caption: {
      en: 'Row one, dead center. Carried intact from port quay into long-voyage governed AI systems.',
      vi: 'Hàng đầu, chính giữa boong. Đi nguyên vẹn từ cầu cảng ra hành trình dài hạn của AI có kiểm soát.',
    },
    ecosystemTitle: {
      en: 'Connected product ecosystem',
      vi: 'Hệ sinh thái sản phẩm kết nối',
    },
    openCase: { en: 'Read case study', vi: 'Xem chi tiết' },
  },
  horizon: {
    headingBold: { en: 'SYSTEMS WE', vi: 'HỆ THỐNG ĐƯỢC' },
    headingSerif: { en: 'ship by name.', vi: 'tin dùng dài lâu.' },
    aboutHeadingBold: { en: 'HUỲNH THIỆN NHÂN', vi: 'HUỲNH THIỆN NHÂN' },
    aboutHeadingSerif: { en: '(Tian).', vi: '(Tian).' },
    lead: {
      en: 'Product Owner and AI Systems Architect in Vietnam, working where freight operations, product strategy, and multi-agent engineering meet.',
      vi: 'Product Owner và Kiến trúc sư Hệ thống AI tại Việt Nam, làm việc tại giao điểm giữa vận hành giao nhận, chiến lược sản phẩm và kỹ thuật đa tác tử.',
    },
    bio: {
      en: 'Over multiple release seasons building enterprise freight and logistics platforms, I focus on systems teams still rely on a year after launch: clean multi-tenant ERP rules, API/EDI ecosystem connections, and governed AI workspaces backed by measurable outcomes.',
      vi: 'Qua nhiều chu kỳ phát hành các nền tảng giao nhận và logistics doanh nghiệp, tôi tập trung xây những hệ thống mà đội ngũ vẫn tin dùng bền bỉ sau nhiều năm: quy tắc ERP đa doanh nghiệp sạch, liên thông API/EDI trong hệ sinh thái logistics và không gian AI có kiểm soát dựa trên số liệu thực tế.',
    },
    casesHeadingBold: { en: 'SELECTED', vi: 'NĂM DỰ ÁN' },
    casesHeadingSerif: { en: 'case studies.', vi: 'trụ cột.' },
    casesHint: {
      en: 'Inspect context, architecture decisions, and public-safe outcomes for each platform.',
      vi: 'Chọn từng dự án để xem bối cảnh, hướng triển khai và kết quả công khai an toàn.',
    },
    openCta: { en: 'Inspect case study', vi: 'Mở hồ sơ dự án' },
    contactCta: { en: 'Start a conversation', vi: 'Trao đổi công việc' },
    replayCta: { en: 'Replay voyage', vi: 'Xem lại hành trình' },
    creditsCta: { en: 'Media credits & licenses', vi: 'Nguồn ảnh & giấy phép' },
    footerNote: {
      en: 'Public-safe edition: client and colleague identities omitted, operational metrics rounded. Product visuals supplied by Huỳnh Thiện Nhân (Tian).',
      vi: 'Bản công khai an toàn: đã ẩn tên khách hàng và đồng nghiệp, số liệu vận hành đã làm tròn. Hình ảnh sản phẩm do Huỳnh Thiện Nhân (Tian) cung cấp.',
    },
  },
  modal: {
    close: { en: 'Close', vi: 'Đóng' },
    roleLabel: { en: 'Role', vi: 'Vai trò' },
    scopeLabel: { en: 'Scope', vi: 'Phạm vi' },
    productsLabel: { en: 'Products', vi: 'Sản phẩm' },
    contextLabel: { en: 'Context', vi: 'Bối cảnh' },
    approachLabel: { en: 'What was built', vi: 'Giải pháp triển khai' },
    outcomeLabel: { en: 'Public-safe outcomes', vi: 'Kết quả công khai an toàn' },
  },
  credits: {
    title: { en: 'Media & asset attribution', vi: 'Nguồn ảnh & giấy phép' },
    intro: {
      en: 'Product visuals, portraits, agent avatars, and Tianlane favicon icons are supplied by Huỳnh Thiện Nhân (Tian). The reduced-motion fallback photo carries its direct Wikimedia Commons attribution below.',
      vi: 'Hình ảnh sản phẩm, ảnh chân dung, avatar tác tử và bộ favicon Tianlane do Huỳnh Thiện Nhân (Tian) cung cấp. Ảnh nền dự phòng cho chế độ giảm chuyển động kèm nguồn Wikimedia Commons trực tiếp bên dưới.',
    },
    photographerLabel: { en: 'Author', vi: 'Tác giả' },
    licenseLabel: { en: 'License', vi: 'Giấy phép' },
    sourceLabel: { en: 'Source page', vi: 'Trang nguồn' },
    usageLabel: { en: 'Used in', vi: 'Vị trí dùng' },
  },
  contact: {
    title: { en: 'Start a conversation', vi: 'Trao đổi công việc' },
    intro: {
      en: 'Open to Product Ownership, AI Systems Architecture, and logistics software advisory conversations.',
      vi: 'Sẵn sàng trao đổi về vai trò Product Owner, Kiến trúc sư Hệ thống AI và tư vấn phần mềm logistics.',
    },
    emailLabel: { en: 'Email', vi: 'Email' },
    phoneLabel: { en: 'Phone', vi: 'Điện thoại' },
    copy: { en: 'Copy', vi: 'Sao chép' },
    copied: { en: 'Copied', vi: 'Đã sao chép' },
    downloadCv: { en: 'Download CV (PDF)', vi: 'Tải CV (PDF)' },
    timezoneNote: {
      en: 'Based in Ho Chi Minh City (UTC+7). Usually replies within one business day.',
      vi: 'Làm việc tại TP. Hồ Chí Minh (UTC+7). Thường phản hồi trong một ngày làm việc.',
    },
  },
};

export const CRAFT_CARDS: CraftCardItem[] = [
  {
    mode: { en: 'Integration', vi: 'Tích hợp hệ sinh thái' },
    title: { en: 'Logistics Ecosystem APIs', vi: 'Tích hợp Hệ sinh thái Logistics' },
    body: {
      en: 'Connecting eFMS, WMS, TMS, Customer Portal, and carrier EDI into one reliable supply-chain backbone.',
      vi: 'Kết nối eFMS, WMS, TMS, Customer Portal và EDI hãng tàu trên một trục liên thông dữ liệu thống nhất.',
    },
    image: assetUrl('/assets/projects/case-logistics-integrations.png'),
    imageFit: 'contain',
    imageAlt: {
      en: 'Connected freight and smart logistics ecosystem overview uniting eFMS, WMS, TMS, API, EDI, and Portal',
      vi: 'Tổng quan hệ sinh thái logistics thông minh kết nối eFMS, WMS, TMS, API, EDI và Portal',
    },
    cta: { en: 'Open integrations', vi: 'Xem tích hợp hệ sinh thái' },
    caseId: 'logistics-ecosystem',
  },
  {
    mode: { en: 'Core ERP', vi: 'ERP lõi' },
    title: { en: 'eFMS Freight ERP', vi: 'eFMS Freight ERP' },
    body: {
      en: 'One freight core serving 4 enterprise tenants, 300K+ shipments yearly, and 2M+ billing charges.',
      vi: 'Một lõi eFMS phục vụ 4 doanh nghiệp lớn, 300K+ lô hàng mỗi năm và 2M+ dòng phí xử lý.',
    },
    image: assetUrl('/assets/projects/case-efms-freight-erp.png'),
    imageFit: 'contain',
    imageAlt: {
      en: 'eFMS Freight Forwarder Management System poster covering sea, air, road, finance, and analytics',
      vi: 'Poster hệ thống quản lý vận tải và giao nhận eFMS đa phương thức và kế toán tài chính',
    },
    cta: { en: 'Open eFMS platform', vi: 'Xem hồ sơ eFMS' },
    caseId: 'efms-erp',
  },
  {
    mode: { en: 'AI Copilot', vi: 'Trợ lý AI' },
    title: { en: 'Wefy AI Assistant', vi: 'Trợ lý Wefy AI' },
    body: {
      en: 'Embedded freight copilot supporting document checks and traceable answers inside operator flow.',
      vi: 'Trợ lý AI tích hợp hỗ trợ kiểm tra chứng từ và giải đáp truy xuất được ngay trong luồng vận hành.',
    },
    image: assetUrl('/assets/projects/case-wefy-ai.png'),
    imageFit: 'contain',
    imageAlt: {
      en: 'Wefy AI Assistant overview supporting sea, air, road freight, and guided AI workflows',
      vi: 'Hình giới thiệu trợ lý Wefy AI hỗ trợ vận tải đường biển, hàng không, đường bộ và tư vấn nghiệp vụ',
    },
    cta: { en: 'Open Wefy AI', vi: 'Xem dự án Wefy AI' },
    caseId: 'wefy-ai',
  },
  {
    mode: { en: 'Delivery OS', vi: 'Điều hành dự án' },
    title: { en: 'Tianlane Delivery OS', vi: 'Điều hành Tianlane' },
    body: {
      en: 'Project, milestone, task, and release gate discipline across 14 sprints and 840+ shipped releases.',
      vi: 'Kỷ luật Dự án, Mốc, Công việc và cổng phát hành xuyên suốt 14 sprint và 840+ bản phát hành.',
    },
    image: assetUrl('/assets/projects/case-tianlane.png'),
    imageFit: 'cover',
    imagePosition: 'top center',
    imageAlt: {
      en: 'Tianlane platform phase timeline showing milestone tracking, baseline variance, and progress',
      vi: 'Giao diện dòng thời gian dự án trên nền tảng Tianlane theo dõi mốc, chênh lệch kế hoạch và tiến độ',
    },
    cta: { en: 'Open Tianlane OS', vi: 'Xem hồ sơ Tianlane' },
    caseId: 'tianlane-os',
  },
  {
    mode: { en: 'Harness²', vi: 'Hệ thống AI' },
    title: { en: 'AI-Center & Harness²', vi: 'AI-Center & Harness²' },
    body: {
      en: 'Two-tier skill library with 120+ active skills, 370+ archived skills, and 9 coordinated multi-agents.',
      vi: 'Kho kỹ năng hai tầng gồm 120+ kỹ năng đang chạy, 370+ kỹ năng lưu trữ và 9 tác tử chuyên biệt.',
    },
    image: assetUrl('/assets/projects/case-ai-center-harness.png'),
    imageFit: 'contain',
    imageAlt: {
      en: 'Harness Engineering diagram illustrating plan, act, verify, recover agent loop with context, tools, state, and policy',
      vi: 'Sơ đồ Harness Engineering minh họa vòng lặp plan, act, verify, recover cùng context, tools, state và policy',
    },
    cta: { en: 'Open Harness²', vi: 'Xem kiến trúc AI' },
    caseId: 'ai-center-harness',
  },
];

export const ROAD_BEATS: StoryBeat[] = [
  {
    title: {
      en: 'Unified freight ledger across 4 tenants',
      vi: 'Sổ cái giao nhận thống nhất cho 4 doanh nghiệp',
    },
    body: {
      en: 'Sea, air, customs, and domestic files share one operational backbone while keeping each tenant policy isolated.',
      vi: 'Hồ sơ biển, hàng không, hải quan và nội địa cùng chạy trên một trục nghiệp vụ nhưng vẫn tách bạch chính sách từng doanh nghiệp.',
    },
    metric: { value: '300K+', label: { en: 'Annual shipments', vi: 'Lô hàng mỗi năm' } },
    caseId: 'efms-erp',
  },
  {
    title: {
      en: 'API & EDI integration across ecosystem systems',
      vi: 'Liên thông API & EDI giữa các hệ thống logistics',
    },
    body: {
      en: 'Structured webhooks, EDI mappings, and shared identifiers connect eFMS with WMS, eTMS, SalesLink, Customer Portal, and carrier partners without double entry.',
      vi: 'Chuẩn hóa webhook, bản đồ EDI và mã định danh chung giúp kết nối eFMS với WMS, eTMS, SalesLink, Customer Portal và đối tác vận tải mà không nhập lặp.',
    },
    metric: { value: '4+', label: { en: 'Connected systems', vi: 'Hệ thống liên thông' } },
    caseId: 'logistics-ecosystem',
  },
  {
    title: {
      en: 'AR/AP automation and AutoRate queuing',
      vi: 'Tự động hóa công nợ và định giá AutoRate',
    },
    body: {
      en: 'Message-queued rating, auto debit generation, and receivable ledger checks cut reconciliation drift and lowered runtime noise.',
      vi: 'Hàng đợi định giá, tự động lập chứng từ công nợ và đối soát sổ cái giúp giảm lệch số và ổn định vận hành.',
    },
    metric: { value: '~90%', label: { en: 'Production error drop', vi: 'Giảm lỗi production' } },
    caseId: 'efms-erp',
  },
  {
    title: {
      en: 'Tianlane delivery rhythm',
      vi: 'Nhịp bàn giao chuẩn hóa với Tianlane',
    },
    body: {
      en: 'Project, milestone, task, and release gate tracking kept the PM and engineering team aligned across fourteen consecutive sprints.',
      vi: 'Quản trị Dự án, Mốc, Công việc và cổng phát hành giúp đội PM và kỹ thuật đồng bộ xuyên suốt mười bốn sprint liên tiếp.',
    },
    metric: { value: '840+', label: { en: 'Releases shipped', vi: 'Bản phát hành' } },
    caseId: 'tianlane-os',
  },
];

export const SEA_BEATS: StoryBeat[] = [
  {
    title: {
      en: 'Wefy AI embedded in operator flow',
      vi: 'Wefy AI đặt ngay trong luồng tác nghiệp',
    },
    body: {
      en: 'Structured intake, freight-aware checks, and human confirmation keep AI useful without bypassing financial or customs control.',
      vi: 'Tiếp nhận có cấu trúc, kiểm tra bám nghiệp vụ và bước người dùng xác nhận giúp AI hữu ích mà không vượt rào kiểm soát tài chính hay hải quan.',
    },
    metric: { value: '100+', label: { en: 'Release cycles', vi: 'Chu kỳ phát hành' } },
    caseId: 'wefy-ai',
  },
  {
    title: {
      en: 'AI-Center & Harness² skill architecture',
      vi: 'Kiến trúc kỹ năng AI-Center & Harness²',
    },
    body: {
      en: 'Two-tier library separating lean always-ready skills from an archived cold pool, protected by mechanical lint and evaluation checks.',
      vi: 'Thư viện hai tầng tách lõi kỹ năng đang chạy khỏi kho lưu trữ theo nhu cầu, bảo vệ bởi kiểm tra cấu trúc và bộ đánh giá tự động.',
    },
    metric: { value: '120+', label: { en: 'Active skills', vi: 'Kỹ năng đang chạy' } },
    caseId: 'ai-center-harness',
  },
  {
    title: {
      en: 'Tri-source truth: Vault, CodeGraph, MCP',
      vi: 'Đối chiếu ba nguồn: Vault, CodeGraph, MCP',
    },
    body: {
      en: 'Every spec and technical check cross-references curated business notes, live codebase structure, and read-only operational queries.',
      vi: 'Mỗi đặc tả đều kiểm chéo giữa tri thức nghiệp vụ, cấu trúc mã nguồn thực tế và truy vấn dữ liệu chỉ đọc.',
    },
    metric: { value: '370+', label: { en: 'Archived skills', vi: 'Kỹ năng lưu trữ' } },
    caseId: 'ai-center-harness',
  },
  {
    title: {
      en: 'Nine specialized multi-agents in concert',
      vi: 'Chín tác tử chuyên biệt phối hợp',
    },
    body: {
      en: 'Dedicated roles cover product specs, visual craft, architecture, QA sign-off, knowledge curation, and deep operational research.',
      vi: 'Từng vai trò chuyên trách đảm nhận viết yêu cầu PO, thiết kế giao diện, kỹ thuật, kiểm thử, quản trị tri thức và nghiên cứu.',
    },
    metric: { value: '9', label: { en: 'Multi-agents', vi: 'Tác tử chuyên biệt' } },
    caseId: 'ai-center-harness',
  },
];

export const ECOSYSTEM_ROWS: EcosystemRow[] = [
  {
    name: 'eTMS & WMS',
    description: {
      en: 'Warehouse execution, fleet dispatch, and proof of delivery synced via API',
      vi: 'Kho vận, điều phối xe và chứng từ giao hàng đồng bộ hai chiều qua API',
    },
  },
  {
    name: 'API & EDI Hub',
    description: {
      en: 'Standardized exchange connecting carrier schedules, manifests, and partner ERPs',
      vi: 'Cổng trao đổi dữ liệu kết nối lịch tàu, vận đơn và ERP đối tác theo chuẩn EDI/API',
    },
  },
  {
    name: 'Customer Portal',
    description: {
      en: 'Self-service tracking and billing visibility from domestic to international legs',
      vi: 'Tự tra cứu hành trình và công nợ xuyên suốt từ chặng nội địa đến quốc tế',
    },
  },
  {
    name: 'SalesLink',
    description: {
      en: 'Commercial accounts, quotes, and contract handoff straight into operations',
      vi: 'Dữ liệu khách hàng, báo giá và hợp đồng liên thông thẳng sang vận hành',
    },
  },
];

export const CASE_STUDIES: CaseStudy[] = [
  {
    id: 'efms-erp',
    code: 'CASE-ERP',
    image: assetUrl('/assets/projects/case-efms-freight-erp.png'),
    imageFit: 'contain',
    imageAlt: {
      en: 'eFMS Freight Forwarder Management System poster covering sea, air, road, finance, and analytics',
      vi: 'Poster hệ thống quản lý vận tải và giao nhận eFMS đa phương thức và kế toán tài chính',
    },
    title: { en: 'eFMS Freight ERP', vi: 'Hệ thống ERP giao nhận eFMS' },
    summary: {
      en: 'Multi-tenant freight core keeping sea, air, customs, and billing synchronized.',
      vi: 'Lõi ERP đa doanh nghiệp đồng bộ đường biển, hàng không, hải quan và cước phí.',
    },
    role: { en: 'Product Owner', vi: 'Product Owner' },
    scope: {
      en: 'Multi-tenant sea, air, customs, Internal VAS, and billing ledger',
      vi: 'Đa doanh nghiệp: đường biển, hàng không, hải quan, Internal VAS và sổ cái cước phí',
    },
    products: ['eFMS'],
    context: {
      en: 'Enterprise tenants needed one freight ERP capable of handling high-volume bookings, customs filings, and multi-currency billing without fracturing into separate codebases. Small ledger mismatches near cutoff could stall daily closing.',
      vi: 'Các doanh nghiệp vận hành cần một hệ thống ERP duy nhất xử lý lượng booking lớn, tờ khai hải quan và cước phí đa tiền tệ mà không phân mảnh mã nguồn. Sai lệch nhỏ trên dòng phí sát giờ chốt sổ có thể làm chậm cả ngày vận hành.',
    },
    approach: {
      en: 'Standardized rules across shipment creation, Internal VAS collaboration on one order, AR/AP automation, AutoRate queuing, and approval locks while keeping tenant policies isolated. Translated field feedback into clear acceptance criteria in pure logistics language.',
      vi: 'Chuẩn hóa quy tắc từ tạo lô hàng, phối hợp nhiều đội trên cùng một đơn hàng qua Internal VAS, tự động hóa AR/AP, hàng đợi AutoRate đến khóa duyệt nhưng vẫn tách bạch chính sách từng doanh nghiệp. Chuyển hóa phản hồi hiện trường thành tiêu chí nghiệm thu thuần ngôn ngữ nghiệp vụ.',
    },
    metrics: [
      { value: '300K+', label: { en: 'Annual shipments', vi: 'Lô hàng mỗi năm' } },
      { value: '2M+', label: { en: 'Billing charges', vi: 'Dòng phí xử lý' } },
      { value: '880+', label: { en: 'Daily operators', vi: 'Người dùng mỗi ngày' } },
      { value: '4', label: { en: 'Enterprise tenants', vi: 'Doanh nghiệp vận hành' } },
    ],
    highlights: [
      {
        en: 'Cut daily reconciliation friction with structured receivable ledger views and automated debit checks.',
        vi: 'Giảm áp lực đối soát hằng ngày nhờ sổ công nợ trực quan và kiểm tra chứng từ tự động.',
      },
      {
        en: 'Kept high-volume customs and multi-team workflows inside one consistent shipment record.',
        vi: 'Giữ trọn quy trình hải quan và phối hợp nhiều đội ngũ trên cùng một hồ sơ lô hàng.',
      },
    ],
  },
  {
    id: 'wefy-ai',
    code: 'CASE-WEFY',
    image: assetUrl('/assets/projects/case-wefy-ai.png'),
    imageFit: 'contain',
    imageAlt: {
      en: 'Wefy AI Assistant overview supporting sea, air, road freight, and guided AI workflows',
      vi: 'Hình giới thiệu trợ lý Wefy AI hỗ trợ vận tải đường biển, hàng không, đường bộ và tư vấn nghiệp vụ',
    },
    title: { en: 'Wefy AI Assistant', vi: 'Trợ lý nghiệp vụ Wefy AI' },
    summary: {
      en: 'Embedded freight copilot supporting document checks and operator questions.',
      vi: 'Trợ lý AI tích hợp hỗ trợ kiểm tra chứng từ và giải đáp nghiệp vụ ngay trên eFMS.',
    },
    role: { en: 'Product Lead & AI Architect', vi: 'Product Lead & Kiến trúc sư AI' },
    scope: {
      en: 'Operational AI copilot with human-in-the-loop controls',
      vi: 'Trợ lý AI vận hành với cơ chế người dùng kiểm duyệt cuối',
    },
    products: ['Wefy AI', 'eFMS'],
    context: {
      en: 'Freight coordinators cross-check shipping documents, charge rules, and shipment locks across scattered tabs and emails. Generic chat tools lacked domain rules and returned answers operators could not verify.',
      vi: 'Điều phối viên phải đối chiếu chứng từ vận tải, quy tắc phí và trạng thái khóa lô hàng giữa nhiều tab và email. Công cụ chat phổ thông thiếu ngữ cảnh nghiệp vụ và trả lời khó kiểm chứng.',
    },
    approach: {
      en: 'Shaped Wefy AI around real operational workflows: structured intake, domain-grounded troubleshooting, traceable references, and explicit operator approval before changing live records.',
      vi: 'Định hình Wefy AI bám sát công việc thực tế: tiếp nhận chứng từ có cấu trúc, giải thích nguyên nhân khóa/lỗi dựa trên dữ liệu gốc, dẫn chiếu rõ và yêu cầu xác nhận trước khi tác động bản ghi thật.',
    },
    metrics: [
      { value: '100+', label: { en: 'Release cycles', vi: 'Chu kỳ phát hành' } },
      { value: '4', label: { en: 'Tenant-ready scope', vi: 'Phạm vi đa doanh nghiệp' } },
    ],
    highlights: [
      {
        en: 'Grounds answers in freight rules and traceable records before operator review.',
        vi: 'Bám chặt quy tắc giao nhận và dữ liệu gốc để đội ngũ kiểm chứng nhanh.',
      },
      {
        en: 'Preserves financial and customs accountability inside existing approval flows.',
        vi: 'Giữ nguyên trách nhiệm tài chính và hải quan trong luồng duyệt hiện hữu.',
      },
    ],
  },
  {
    id: 'ai-center-harness',
    code: 'CASE-HARNESS',
    image: assetUrl('/assets/projects/case-ai-center-harness.png'),
    imageFit: 'contain',
    imageAlt: {
      en: 'Harness Engineering diagram illustrating plan, act, verify, recover agent loop with context, tools, state, and policy',
      vi: 'Sơ đồ Harness Engineering minh họa vòng lặp plan, act, verify, recover cùng context, tools, state và policy',
    },
    title: { en: 'AI-Center & Harness²', vi: 'AI-Center & Harness²' },
    summary: {
      en: 'Governed multi-agent workspace with two-tier skill library and quality checks.',
      vi: 'Không gian đa tác tử có kiểm soát với kho kỹ năng hai tầng và cổng đánh giá chất lượng.',
    },
    role: { en: 'AI Systems Architect', vi: 'Kiến trúc sư Hệ thống AI' },
    scope: {
      en: 'Rules, skill catalog, routing, eval benchmarks, and mechanical guards',
      vi: 'Bộ quy tắc, thư viện kỹ năng, điều phối, bộ đánh giá và kiểm soát cơ học',
    },
    products: ['AI-Center', 'Harness²'],
    context: {
      en: 'Ad-hoc prompts and isolated AI tools drift quickly once product, design, engineering, and QA collaborate. Duplicate instructions and bloated context erode output accuracy.',
      vi: 'Các prompt rời rạc và công cụ AI đơn lẻ nhanh chóng lệch chuẩn khi đội sản phẩm, thiết kế, kỹ thuật và kiểm thử cùng làm việc. Trùng lặp hướng dẫn và phình ngữ cảnh làm giảm độ chính xác.',
    },
    approach: {
      en: 'Built a single-source two-tier catalog separating active core skills from an archived cold library, backed by centralized rulebooks, automated harness lint, blind A/B checks, and routing across nine specialized multi-agents.',
      vi: 'Xây dựng kho kỹ năng nguồn duy nhất hai tầng tách lõi đang dùng khỏi kho lưu trữ, kết hợp bộ quy tắc tập trung, kiểm tra cấu trúc tự động, đối chiếu A/B độc lập và điều phối chín tác tử chuyên biệt.',
    },
    metrics: [
      { value: '120+', label: { en: 'Active skills', vi: 'Kỹ năng đang chạy' } },
      { value: '370+', label: { en: 'Archived skills', vi: 'Kỹ năng lưu trữ' } },
      { value: '9', label: { en: 'Multi-agents', vi: 'Tác tử chuyên biệt' } },
    ],
    highlights: [
      {
        en: 'Cross-checks curated Obsidian knowledge, CodeGraph symbols, and read-only DB queries.',
        vi: 'Đối chiếu chéo giữa tri thức Obsidian, đồ thị mã nguồn CodeGraph và truy vấn dữ liệu chỉ đọc.',
      },
      {
        en: 'Keeps human approval gates mandatory before promoting rule or skill changes.',
        vi: 'Giữ bắt buộc cổng người duyệt trước khi áp dụng thay đổi quy tắc hoặc kỹ năng.',
      },
    ],
  },
  {
    id: 'tianlane-os',
    code: 'CASE-OS',
    image: assetUrl('/assets/projects/case-tianlane.png'),
    imageFit: 'cover',
    imagePosition: 'top center',
    imageAlt: {
      en: 'Tianlane platform phase timeline showing milestone tracking, baseline variance, and progress',
      vi: 'Giao diện dòng thời gian dự án trên nền tảng Tianlane theo dõi mốc, chênh lệch kế hoạch và tiến độ',
    },
    title: { en: 'Tianlane Delivery OS', vi: 'Hệ điều hành dự án Tianlane' },
    summary: {
      en: 'Single source of truth from roadmap milestone to verified release gate.',
      vi: 'Nguồn sự thật duy nhất từ mốc lộ trình đến cổng kiểm soát phát hành.',
    },
    role: { en: 'Product Owner & System Designer', vi: 'Product Owner & Thiết kế hệ thống' },
    scope: {
      en: 'Project > Milestone > Task governance and release telemetry',
      vi: 'Quản trị Dự án > Mốc > Công việc và theo dõi phát hành',
    },
    products: ['Tianlane'],
    context: {
      en: 'Parallel tracks across enterprise tenants fragmented status between task boards, meetings, and release notes. The PM and engineering team needed clear ownership and phase gates.',
      vi: 'Nhiều hạng mục chạy song song khiến trạng thái bị phân tán giữa bảng việc, cuộc họp và release note. Đội PM và kỹ thuật cần đầu mối sở hữu và cổng kiểm soát giai đoạn rõ ràng.',
    },
    approach: {
      en: 'Structured Tianlane around Project, Milestone, and Task hierarchies with pinned timelines, crisp acceptance templates, and disciplined handoffs across product, engineering, and QA.',
      vi: 'Tổ chức Tianlane theo cấu trúc Dự án, Mốc và Công việc kèm lịch trình ghim mốc, mẫu tiêu chí nghiệm thu gọn gàng và kỷ luật bàn giao chặt giữa sản phẩm, kỹ thuật và kiểm thử.',
    },
    metrics: [
      { value: '840+', label: { en: 'Releases shipped', vi: 'Bản phát hành' } },
      { value: '100+', label: { en: 'Release cycles', vi: 'Chu kỳ phát hành' } },
      { value: '~90%', label: { en: 'Production error drop', vi: 'Giảm lỗi production' } },
      { value: '14', label: { en: 'Agile sprints', vi: 'Sprint liên tiếp' } },
    ],
    highlights: [
      {
        en: 'Reduced last-minute release surprises through consistent acceptance checklists.',
        vi: 'Giảm sự cố phát hành giờ chót nhờ danh sách kiểm tra nghiệm thu đồng nhất.',
      },
      {
        en: 'Maintained steady shipping cadence across concurrent operational tracks.',
        vi: 'Duy trì nhịp giao hàng ổn định trên nhiều nhánh nghiệp vụ song song.',
      },
    ],
  },
  {
    id: 'logistics-ecosystem',
    code: 'CASE-ECO',
    image: assetUrl('/assets/projects/case-logistics-integrations.png'),
    imageFit: 'contain',
    imageAlt: {
      en: 'Connected freight and smart logistics ecosystem overview uniting eFMS, WMS, TMS, API, EDI, and Portal',
      vi: 'Tổng quan hệ sinh thái logistics thông minh kết nối eFMS, WMS, TMS, API, EDI và Portal',
    },
    title: {
      en: 'Logistics Ecosystem Integration',
      vi: 'Tích hợp Hệ sinh thái Logistics',
    },
    summary: {
      en: 'API and EDI connectivity linking eFMS with WMS, eTMS, Portal, SalesLink, and external logistics partners.',
      vi: 'Liên thông API và EDI kết nối eFMS cùng WMS, eTMS, Customer Portal, SalesLink và đối tác logistics.',
    },
    role: { en: 'Product Owner & Integration Architect', vi: 'Product Owner & Kiến trúc sư tích hợp' },
    scope: {
      en: 'Cross-system APIs, EDI messaging, master-data sync, and status visibility',
      vi: 'API liên hệ thống, chuẩn EDI, đồng bộ danh mục dùng chung và theo dõi trạng thái',
    },
    products: ['eFMS', 'WMS', 'eTMS', 'API & EDI', 'Customer Portal', 'SalesLink'],
    context: {
      en: 'Core freight forwarding software handles only one slice of the supply chain. Operators needed warehouse events, trucking dispatch, customer self-service, and external carrier data flowing into one ledger without re-typing job records.',
      vi: 'Phần mềm giao nhận lõi chỉ bao phủ một mắt xích của chuỗi cung ứng. Đội vận hành cần dữ liệu kho vận, điều phối xe tải, cổng tự tra cứu và kết nối hãng vận chuyển đồng bộ về một sổ cái duy nhất mà không nhập lặp.',
    },
    approach: {
      en: 'Defined contract-first integration flows across internal products (eFMS, WMS, eTMS, SalesLink, Customer Portal) and external API/EDI partners. Standardized idempotent sync keys, exception retry alerts, and clear handoff states across every booking leg.',
      vi: 'Thiết kế luồng tích hợp chuẩn hóa hợp đồng dữ liệu giữa các sản phẩm nội bộ (eFMS, WMS, eTMS, SalesLink, Customer Portal) và đối tác API/EDI bên ngoài. Chuẩn hóa khóa đồng bộ chống trùng, cảnh báo lỗi đối chiếu và trạng thái bàn giao rõ ràng ở từng chặng.',
    },
    metrics: [
      { value: '4+', label: { en: 'Connected platforms', vi: 'Nền tảng liên thông' } },
      { value: 'API/EDI', label: { en: 'Integration layer', vi: 'Tầng trao đổi dữ liệu' } },
    ],
    highlights: [
      {
        en: 'Eliminated duplicate manual data entry between commercial quotes, warehouse events, and freight billing.',
        vi: 'Loại bỏ thao tác nhập lặp giữa báo giá thương mại, kho vận và hạch toán cước phí.',
      },
      {
        en: 'Delivered unified tracking and billing status from domestic trucking to international ocean and air legs.',
        vi: 'Hiển thị trạng thái hành trình và công nợ xuyên suốt từ vận tải nội địa đến đường biển và hàng không quốc tế.',
      },
    ],
  },
];

export const MEDIA_CREDITS: MediaCredit[] = [
  {
    file: 'case-efms-freight-erp.png',
    title: 'eFMS Freight ERP Product Poster',
    author: 'Huỳnh Thiện Nhân (Tian)',
    license: 'Owner-supplied',
    licenseUrl: '#cases',
    sourceUrl: '#cases',
    usage: { en: 'Track card & Case Study: eFMS Freight ERP', vi: 'Thẻ năng lực & Dự án: eFMS Freight ERP' },
    modified: { en: 'Unmodified', vi: 'Nguyên bản' },
  },
  {
    file: 'case-wefy-ai.png',
    title: 'Wefy AI Assistant Product Poster',
    author: 'Huỳnh Thiện Nhân (Tian)',
    license: 'Owner-supplied',
    licenseUrl: '#cases',
    sourceUrl: '#cases',
    usage: { en: 'Track card & Case Study: Wefy AI Assistant', vi: 'Thẻ năng lực & Dự án: Wefy AI Assistant' },
    modified: { en: 'Unmodified', vi: 'Nguyên bản' },
  },
  {
    file: 'case-tianlane.png',
    title: 'Tianlane Phase Timeline Screenshot',
    author: 'Huỳnh Thiện Nhân (Tian)',
    license: 'Owner-supplied',
    licenseUrl: '#cases',
    sourceUrl: '#cases',
    usage: { en: 'Track card & Case Study: Tianlane Delivery OS', vi: 'Thẻ năng lực & Dự án: Tianlane Delivery OS' },
    modified: { en: 'Sanitized demo labels for public portfolio', vi: 'Chuẩn hóa nhãn minh họa cho bản công khai' },
  },
  {
    file: 'case-ai-center-harness.png',
    title: 'AI-Center & Harness² Architecture Diagram',
    author: 'Huỳnh Thiện Nhân (Tian)',
    license: 'Original diagram (Owner)',
    licenseUrl: '#cases',
    sourceUrl: '#cases',
    usage: { en: 'Track card & Case Study: AI-Center & Harness²', vi: 'Thẻ năng lực & Dự án: AI-Center & Harness²' },
    modified: { en: 'Original diagram created for portfolio', vi: 'Sơ đồ gốc tạo riêng cho portfolio' },
  },
  {
    file: 'case-logistics-integrations.png',
    title: 'Connected Smart Logistics Ecosystem Visual',
    author: 'Huỳnh Thiện Nhân (Tian)',
    license: 'Owner-supplied',
    licenseUrl: '#cases',
    sourceUrl: '#cases',
    usage: { en: 'Track card & Case Study: Logistics Ecosystem Integration', vi: 'Thẻ năng lực & Dự án: Tích hợp Hệ sinh thái Logistics' },
    modified: { en: 'Sanitized for public portfolio', vi: 'Chỉnh sửa sạch cho bản công khai' },
  },
  {
    file: 'gantry-sunset.jpg',
    title: 'File:Container cranes at the MPET- MSC PSA European Terminal in Port of Antwerp (DSCF3919).jpg',
    author: 'Trougnouf (Benoit Brummer)',
    license: 'CC BY-SA 4.0',
    licenseUrl: 'https://creativecommons.org/licenses/by-sa/4.0/',
    sourceUrl:
      'https://commons.wikimedia.org/wiki/File:Container_cranes_at_the_MPET-_MSC_PSA_European_Terminal_in_Port_of_Antwerp_(Kieldrecht,_Belgium)_during_the_sunset_civil_twilight_(DSCF3919).jpg',
    usage: { en: 'Static reduced-motion fallback', vi: 'Nền tĩnh chế độ giảm chuyển động' },
    modified: { en: 'Unmodified', vi: 'Nguyên bản' },
  },
  {
    file: 'tian-chibi-panda.png',
    title: 'Tian Chibi Panda Identity Avatar',
    author: 'Huỳnh Thiện Nhân (Tian)',
    license: 'Owner-supplied',
    licenseUrl: '#cases',
    sourceUrl: '#cases',
    usage: { en: 'About — Wefy AI Workflow identity badge & footer mark', vi: 'Giới thiệu — Huy hiệu nhận diện Wefy AI Workflow & chân trang' },
    modified: { en: 'Unmodified', vi: 'Nguyên bản' },
  },
  {
    file: 'public/assets/images/agents/avatar-*.png',
    title: 'Wefy Workflow Agent Avatars (avatar-wefy.png, avatar-codex.png, avatar-claude.png, avatar-grok.png, avatar-antigravity.png)',
    author: 'Huỳnh Thiện Nhân (Tian)',
    license: 'Owner-supplied / illustrative',
    licenseUrl: '#cases',
    sourceUrl: '#cases',
    usage: { en: 'About — Wefy AI Workflow diagram & role table', vi: 'Giới thiệu — Sơ đồ & bảng vai trò Wefy AI Workflow' },
    modified: { en: 'Sanitized for public portfolio', vi: 'Chỉnh sửa sạch cho bản công khai' },
  },
  {
    file: 'public/assets/models/*.glb',
    title: 'Procedural Logistics 3D Models (Truck, Container, Reach-Stacker, Ship Hull, Cargo Jet)',
    author: 'Huỳnh Thiện Nhân (Tian)',
    license: 'ISC',
    licenseUrl: '#cases',
    sourceUrl: '#cases',
    usage: { en: 'WebGL 3D Voyage Stage (optimized binary GLB from src/3d-item/models/*.js)', vi: 'Sân khấu WebGL 3D (xuất GLB tối ưu từ src/3d-item/models/*.js)' },
    modified: { en: 'PBR-bucketed & pivot-normalized for web draw-call budget', vi: 'Gộp vật liệu PBR & chuẩn hóa tâm xoay cho ngân sách draw call web' },
  },
];

export const WEFY_WORKFLOW = {
  eyebrow: {
    en: 'Wefy · Setup specification',
    vi: 'Wefy · Đặc tả vận hành',
  },
  headingBold: {
    en: 'HOW TIAN',
    vi: 'CÁCH TIAN',
  },
  headingSerif: {
    en: 'actually uses AI.',
    vi: 'ứng dụng AI thực tế.',
  },
  subtitle: {
    en: 'Boost daily productivity by managing an AI agent team and delivering modern software solutions.',
    vi: 'Nâng cao năng suất công việc hằng ngày bằng cách điều phối đội ngũ tác tử AI và xây dựng giải pháp phần mềm hiện đại.',
  },
  identityName: 'Huỳnh Thiện Nhân (Tian)',
  identityRole: {
    en: 'Product Owner · Founder of Wefy · @tian',
    vi: 'Product Owner · Founder of Wefy · @tian',
  },
  avatar: assetUrl('/assets/images/tian-chibi-panda.png'),
  avatarAlt: {
    en: 'Chibi illustration of Tian wearing glasses and holding a small panda',
    vi: 'Hình chibi minh họa Tian đeo kính ôm gấu trúc nhỏ',
  },
  highlights: [
    {
      value: '+350%',
      badge: { en: 'Self-estimated by Tian', vi: 'Tian tự ước tính' },
      label: {
        en: 'Personal workflow estimate (not independently verified)',
        vi: 'Ước tính năng suất cá nhân (chưa có đối chứng độc lập)',
      },
    },
    {
      value: 'Wefy Core',
      label: { en: 'Centralized orchestration', vi: 'Điều phối tập trung' },
    },
    {
      value: '24/7 setup',
      badge: { en: 'Non-SLA', vi: 'Không SLA' },
      label: {
        en: 'Auto alerts (personal 24/7 trigger setup, non-SLA)',
        vi: 'Cảnh báo tự động (thiết lập 24/7 cá nhân, không phải SLA)',
      },
    },
    {
      value: '4 Agents',
      label: { en: 'Specialized team roles', vi: 'Tác tử chuyên trách' },
    },
    {
      value: 'Modern Tech',
      label: { en: 'Clean software delivery', vi: 'Giải pháp phần mềm mới' },
    },
  ],
  disclaimer: {
    en: 'Note: +350% is self-estimated by Tian (not independently verified), and 24/7 describes a personal automated trigger setup with no SLA commitment.',
    vi: 'Lưu ý: +350% do Tian tự ước tính (chưa có đối chứng độc lập); 24/7 là thiết lập theo dõi & cảnh báo tự động cá nhân, không phải cam kết SLA.',
  },
  overviewLabel: { en: 'Overview', vi: 'Tổng quan' },
  overview: {
    en: 'Instead of prompting tools one by one manually, Tian coordinates a structured agent team with Wefy (Core) as the central hub. Wefy verifies requests, delegates work, monitors execution, and sends status updates across four specialized agents.',
    vi: 'Thay vì hỏi đáp thủ công từng công cụ rời rạc, Tian vận hành đội ngũ tác tử theo cấu trúc với Wefy (Core) làm trung tâm điều phối. Wefy xác minh yêu cầu, phân công công việc, theo dõi thực thi và gửi cảnh báo trạng thái qua bốn tác tử chuyên trách.',
  },
  comparisonTitle: {
    en: "Manual Workflow vs. Tian's Wefy Workflow",
    vi: 'Quy trình thủ công vs. Wefy Workflow của Tian',
  },
  comparisonHeaders: {
    task: { en: 'Area', vi: 'Hạng mục' },
    manual: { en: 'Manual workflow', vi: 'Quy trình thủ công' },
    wefy: { en: "Tian's Wefy workflow", vi: 'Wefy Workflow của Tian' },
  },
  comparisonRows: [
    {
      task: { en: 'Team management', vi: 'Quản lý đội ngũ' },
      manual: { en: 'Prompt each agent manually', vi: 'Ra lệnh thủ công từng tác tử' },
      wefy: { en: 'Wefy coordinates 4 specialists', vi: 'Wefy điều phối 4 tác tử chuyên trách' },
    },
    {
      task: { en: 'Daily work', vi: 'Công việc hằng ngày' },
      manual: { en: 'Repetitive typing and tasks', vi: 'Thao tác gõ và xử lý lặp lại' },
      wefy: { en: 'Automated execution and reporting', vi: 'Thực thi và báo cáo tự động' },
    },
    {
      task: { en: 'Software development', vi: 'Phát triển phần mềm' },
      manual: { en: 'Time-consuming coding and debugging', vi: 'Tốn thời gian viết code và sửa lỗi' },
      wefy: { en: 'Dot (Codex) & Claude collaborate', vi: 'Dot (Codex) & Claude phối hợp xử lý' },
    },
    {
      task: { en: 'Updates & alerts', vi: 'Cập nhật & cảnh báo' },
      manual: { en: 'Constant manual checks', vi: 'Kiểm tra trạng thái thủ công liên tục' },
      wefy: {
        en: 'Auto alerts (personal 24/7 setup, non-SLA)',
        vi: 'Cảnh báo tự động (thiết lập 24/7 cá nhân, không phải SLA)',
      },
    },
    {
      task: { en: 'Solutions', vi: 'Giải pháp' },
      manual: { en: 'Fragmented, patched solutions', vi: 'Giải pháp rời rạc, chắp vá' },
      wefy: { en: 'Modern, optimized software', vi: 'Phần mềm tối ưu, hiện đại và đồng bộ' },
    },
  ],
  diagramTitle: {
    en: 'Wefy Core: Coordinating 4 Specialist Agents',
    vi: 'Wefy Core: Điều phối 4 tác tử chuyên trách',
  },
  diagramDesc: {
    en: 'Wefy orchestrates the workflow, routing each request to the right specialist agent and tracking handoffs.',
    vi: 'Wefy điều phối toàn bộ luồng việc, chuyển đúng yêu cầu cho từng tác tử chuyên trách và theo dõi bàn giao.',
  },
  diagramCaption: {
    en: 'Fig. 1 — Wefy coordinates Dot (Codex), Claude, Grok, and Antigravity Bot.',
    vi: 'Hình 1 — Wefy điều phối Dot (Codex), Claude, Grok và Antigravity Bot.',
  },
  flowTitle: {
    en: 'Execution Flow & Status Alerts',
    vi: 'Luồng thực thi & cảnh báo trạng thái',
  },
  flowDesc: {
    en: 'Wefy receives requests, breaks down goals, dispatches agents, and posts completion alerts.',
    vi: 'Wefy tiếp nhận yêu cầu, tách nhỏ mục tiêu, kích hoạt tác tử và báo trạng thái khi hoàn tất.',
  },
  flowSteps: [
    {
      step: '01',
      actor: { en: 'Request · Tian', vi: 'Yêu cầu · Tian' },
      message: {
        en: 'Implement a new feature and check the system.',
        vi: 'Triển khai tính năng mới và kiểm tra hệ thống.',
      },
      tone: 'neutral' as const,
    },
    {
      step: '02',
      actor: { en: 'Coordinate · Wefy', vi: 'Điều phối · Wefy' },
      message: {
        en: 'Verify request, assign Dot to code, then Claude to test and fix bugs.',
        vi: 'Xác minh yêu cầu, giao Dot viết code, sau đó Claude kiểm thử và sửa lỗi.',
      },
      tone: 'accent' as const,
    },
    {
      step: '03',
      actor: {
        en: 'Auto alert · 24/7 setup (non-SLA)',
        vi: 'Cảnh báo tự động · thiết lập 24/7 (không SLA)',
      },
      message: {
        en: 'Deployment verified via personal automated alert trigger.',
        vi: 'Triển khai hoàn tất qua thiết lập cảnh báo tự động cá nhân.',
      },
      tone: 'status' as const,
    },
  ],
  flowCaption: {
    en: 'Fig. 2 — Request, coordination, and completion alert loop.',
    vi: 'Hình 2 — Vòng lặp yêu cầu, điều phối và cảnh báo hoàn tất.',
  },
  rolesTitle: {
    en: 'Agent role & scope',
    vi: 'Vai trò & phạm vi từng tác tử',
  },
  rolesHeaders: {
    agent: { en: 'Agent', vi: 'Tác tử' },
    domain: { en: 'Focus', vi: 'Trọng tâm' },
    scope: { en: 'Scope', vi: 'Phạm vi công việc' },
  },
  agents: [
    {
      id: 'wefy' as const,
      name: 'Wefy (Core)',
      domain: { en: 'Central Hub', vi: 'Trung tâm điều phối' },
      scope: {
        en: 'Orchestrate, manage, review & automated alerts (personal 24/7 setup, non-SLA)',
        vi: 'Điều phối, quản lý, rà soát & cảnh báo tự động (thiết lập 24/7 cá nhân, không SLA)',
      },
    },
    {
      id: 'dot' as const,
      name: 'Dot (Codex)',
      domain: { en: 'Code & Logic', vi: 'Lập trình & Logic' },
      scope: {
        en: 'Coding, software development & modern architecture',
        vi: 'Viết mã, phát triển phần mềm và kiến trúc hiện đại',
      },
    },
    {
      id: 'claude' as const,
      name: 'Claude',
      domain: { en: 'Debugging & Bug Fixes', vi: 'Gỡ lỗi & Sửa lỗi' },
      scope: {
        en: 'Debugging, code optimization & exception review',
        vi: 'Gỡ lỗi, tối ưu mã nguồn và rà soát ngoại lệ',
      },
    },
    {
      id: 'grok' as const,
      name: 'Grok',
      domain: { en: 'Data & Intelligence', vi: 'Dữ liệu & Tra cứu' },
      scope: {
        en: 'Tech updates, data lookup & solution research',
        vi: 'Cập nhật công nghệ, tra cứu dữ liệu và nghiên cứu giải pháp',
      },
    },
    {
      id: 'antigravity' as const,
      name: 'Antigravity Bot',
      domain: { en: 'Automated Ops', vi: 'Vận hành tự động' },
      scope: {
        en: 'Automate operations, maintain systems & background jobs',
        vi: 'Tự động hóa vận hành, duy trì hệ thống và tác vụ nền',
      },
    },
  ],
};

export const REDUCED_PHASES: Array<{
  code: string;
  anchorId?: 'craft' | 'road' | 'sea' | 'horizon';
  title: { en: string; vi: string };
  summary: { en: string; vi: string };
  caseId: 'efms-erp' | 'logistics-ecosystem' | 'wefy-ai' | 'tianlane-os' | 'ai-center-harness';
}> = [
  {
    code: 'T1 · Yard',
    title: { en: 'Reach-Stacker loads TIAN-2026', vi: 'Xe nâng xếp container TIAN-2026' },
    summary: {
      en: 'Container TIAN-2026 lifts off the yard stack, turns broadside, lowers onto the trailer bed, and releases cleanly.',
      vi: 'Container TIAN-2026 rời chồng bãi, xoay ngang, hạ đúng rơ-moóc và mở ngàm nhả.',
    },
    caseId: 'efms-erp',
  },
  {
    code: 'T2 · Tracks',
    anchorId: 'craft',
    title: { en: 'Semi-truck rises with five product tracks', vi: 'Đầu kéo nâng mượt cùng 5 mũi nhọn sản phẩm' },
    summary: {
      en: 'The rolling rig stays aligned above the dark Tracks shelf while presenting five core logistics and AI systems.',
      vi: 'Đầu kéo giữ khoảng hở phía trên dải Tracks tối và lần lượt giới thiệu năm nền tảng cốt lõi.',
    },
    caseId: 'logistics-ecosystem',
  },
  {
    code: 'T3 · Road',
    anchorId: 'road',
    title: { en: 'Articulated 90° turn to port corridor', vi: 'Vào cua 90° ra tuyến đường cảng' },
    summary: {
      en: 'Camera pitches top-down as cab and trailer round the right-angle junction along one continuous freight lane.',
      vi: 'Góc nhìn chuyển từ trên xuống khi cabin và rơ-moóc bẻ cua 90° nhịp nhàng về hướng cầu cảng.',
    },
    caseId: 'logistics-ecosystem',
  },
  {
    code: 'T4 · Quay',
    title: { en: 'STS gantry loads vessel Row 1 center', vi: 'Cẩu bờ đặt vào hàng đầu giữa boong tàu' },
    summary: {
      en: 'Under the blue port gantry, TIAN-2026 hoists off the chassis, crosses the quay edge, and seats cleanly aboard.',
      vi: 'Dưới giàn cẩu bờ, container được nhấc qua mép cảng và đặt đúng ô trung tâm hàng đầu trên boong.',
    },
    caseId: 'tianlane-os',
  },
  {
    code: 'T5 · Sea',
    anchorId: 'sea',
    title: { en: 'Long-voyage ocean sailing', vi: 'Hải trình ra khơi' },
    summary: {
      en: 'The vessel departs with a bright V-wake across sapphire waves, carrying the intact box into governed AI workflows.',
      vi: 'Con tàu rời bến với vệt sóng chữ V trên biển xanh, mang nguyên vẹn container vào hệ AI có kiểm soát.',
    },
    caseId: 'wefy-ai',
  },
  {
    code: 'T6 · Horizon',
    anchorId: 'horizon',
    title: { en: 'Clouds & cargo jet open About & Cases', vi: 'Mây tích và máy bay mở phần Giới thiệu' },
    summary: {
      en: 'Layered cumulus clouds sweep in before a cargo jet glides across to unveil profile, case studies, and contact.',
      vi: 'Tầng mây khép lại rồi máy bay chở hàng lướt ngang mở ra hồ sơ cá nhân, dự án và liên hệ.',
    },
    caseId: 'ai-center-harness',
  },
];
