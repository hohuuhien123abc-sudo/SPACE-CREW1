// Tiny i18n: Vietnamese + English. Use t('key') for UI strings and tn({vi,en}) for data objects.
const DICT = {
  vi: {
    'app.title': 'SPACE CREW', 'common.back': 'Quay lại', 'common.close': 'Đóng', 'common.ok': 'OK',
    'login.title': 'Đăng nhập để chơi cùng phi hành đoàn', 'login.user': 'Tên đăng nhập', 'login.pass': 'Mật khẩu (≥ 8 ký tự)', 'login.login': 'Đăng nhập', 'login.register': 'Đăng ký',
    'menu.title': 'Menu chính', 'menu.hello': 'Xin chào', 'menu.play': 'Chơi nhiều người', 'menu.profile': 'Hồ sơ & thành tích', 'menu.friends': 'Bạn bè', 'menu.settings': 'Cài đặt', 'menu.logout': 'Đăng xuất',
    'mp.title': 'Nhiều người chơi', 'mp.create': 'Tạo phòng', 'mp.quick': 'Vào nhanh', 'mp.codePh': 'Mã phòng (6 ký tự)', 'mp.join': 'Tham gia', 'mp.public': 'Phòng công khai', 'mp.refresh': 'Làm mới', 'mp.none': 'Chưa có phòng nào', 'mp.loading': 'Đang tải…',
    'create.title': 'Tạo phòng', 'create.name': 'Tên phòng', 'create.public': 'Công khai', 'create.mode': 'Chế độ', 'create.mission': 'Nhiệm vụ', 'create.go': 'Tạo',
    'mode.story': 'Story — cốt truyện chính', 'mode.free': 'Free Exploration — khám phá tự do', 'mode.survival': 'Survival — sinh tồn', 'mode.mission': 'Mission — một nhiệm vụ riêng', 'mode.challenge': 'Challenge — thử thách 25 phút', 'mode.endless': 'Endless Space — hành trình vô tận',
    'lobby.room': 'Mã phòng', 'lobby.mode': 'Chế độ', 'lobby.ready': 'Sẵn sàng', 'lobby.unready': 'Bỏ sẵn sàng', 'lobby.start': 'Bắt đầu', 'lobby.leave': 'Rời phòng', 'lobby.chatPh': 'Nhắn tin (Enter để gửi)', 'lobby.offline': 'mất kết nối', 'lobby.invite': 'Mời', 'lobby.readyTag': '✔ sẵn sàng', 'lobby.pick': 'Chọn nhân vật',
    'hud.health': 'Máu', 'hud.oxygen': 'Oxy', 'hud.energy': 'Năng lượng', 'hud.temp': 'Nhiệt độ', 'hud.ship': 'Tàu', 'hud.team': 'Đồng đội', 'hud.quest': 'Nhiệm vụ', 'hud.chatPh': 'Nhắn tin…', 'hud.skill': 'Kỹ năng', 'hud.noQuest': 'Không có nhiệm vụ đang mở',
    'inv.title': 'Kho đồ', 'inv.craft': 'Chế tạo (chỉ trên tàu)', 'inv.use': 'Dùng', 'inv.empty': 'Trống', 'inv.slots': 'ô',
    'quest.title': 'Nhật ký nhiệm vụ', 'quest.active': 'Đang làm', 'quest.done': 'Hoàn thành', 'quest.locked': 'Chưa mở khóa',
    'map.title': 'Bản đồ thiên hà', 'map.go': 'Hạ cánh', 'map.soon': 'Chưa có trong bản này', 'map.bootNeeded': 'Hãy khởi động tàu trước (nhiệm vụ đầu tiên)',
    'pause.title': 'Tạm dừng', 'pause.resume': 'Tiếp tục', 'pause.settings': 'Cài đặt', 'pause.quit': 'Rời trận (Host: kết thúc trận)',
    'set.title': 'Cài đặt', 'set.master': 'Âm lượng tổng', 'set.music': 'Nhạc nền', 'set.sfx': 'Hiệu ứng', 'set.lang': 'Ngôn ngữ', 'set.fullscreen': 'Toàn màn hình', 'set.keys': 'Phím điều khiển', 'set.reset': 'Khôi phục mặc định', 'set.pressKey': 'Nhấn phím mới…',
    'res.victory': 'Hoàn thành!', 'res.over': 'Thất bại', 'res.time': 'Thời gian', 'res.deaths': 'Số lần gục', 'res.exp': 'EXP', 'res.back': 'Về sảnh',
    'res.wait': 'Chờ Host đưa cả đội về sảnh', 'res.reason.overrun': 'Đội đã gục quá nhiều lần', 'res.reason.timeout': 'Hết giờ',
    'keypad.title': 'Bàn phím tín hiệu', 'keypad.send': 'Gửi', 'keypad.clear': 'Xóa', 'keypad.code': 'Mã bạn đã quét',
    'locker.title': 'Tủ kho dụng cụ', 'locker.take': 'Lấy', 'locker.left': 'còn',
    'profile.title': 'Hồ sơ', 'profile.level': 'Cấp', 'profile.outfit': 'Trang phục', 'profile.ach': 'Thành tích', 'profile.noAch': 'Chưa có thành tích', 'profile.locked': 'mở ở cấp',
    'friends.title': 'Bạn bè', 'friends.add': 'Kết bạn', 'friends.ph': 'Tên người chơi', 'friends.incoming': 'Lời mời đến', 'friends.accept': 'Chấp nhận', 'friends.decline': 'Từ chối', 'friends.remove': 'Xóa', 'friends.online': 'trực tuyến', 'friends.none': 'Chưa có bạn bè', 'friends.sent': 'Đã gửi lời mời', 'friends.invite': 'Mời vào phòng',
    'toast.achievement': 'Thành tích mới', 'toast.code': 'Đã quét mã', 'toast.sector': 'Hoàn thành khu vực', 'res.sectors': 'Khu vực đã vượt qua', 'cycle.sandstorm.soon': 'Bão cát sắp tới', 'cycle.sandstorm.now': 'BÃO CÁT! Vào nơi trú ẩn', 'cycle.blizzard.soon': 'Bão tuyết sắp tới', 'cycle.blizzard.now': 'BÃO TUYẾT! Vào hang ấm', 'cycle.tide.soon': 'Thủy triều sắp dâng', 'cycle.tide.now': 'TRIỀU DÂNG! Rời bãi triều', 'cycle.eruption.soon': 'Núi lửa sắp phun', 'cycle.eruption.now': 'PHUN TRÀO! Vào hốc đá mát', 'cycle.blackout.soon': 'Sắp mất điện', 'cycle.blackout.now': 'MẤT ĐIỆN! Vào trạm điện', 'cycle.pulse.soon': 'Xung dị thường sắp tới', 'cycle.pulse.now': 'XUNG DỊ THƯỜNG! Vào hầm trú', 'map.locked': 'Cần giải mã tín hiệu ở VERDANT trước', 'map.mechanic': 'Cơ chế', 'prof.locked': 'Chưa mở', 'quest.optional': 'tùy chọn', 'warn.storm': 'Bão cát đang hút oxy! Chạy vào nơi trú ẩn.', 'warn.cold': 'Lạnh quá! Năng lượng đang cạn — tìm nơi ấm.', 'warn.lava': 'Dung nham! Nhảy lên bệ đá.', 'warn.dark': 'Trời tối rút năng lượng — bật đèn pin (Q).', 'warn.blizzard': 'Bão tuyết! Vào hang ấm ngay.', 'warn.tide': 'Triều dâng! Oxy cạn rất nhanh.', 'warn.eruption': 'Núi lửa phun! Vào hốc đá mát.', 'warn.blackout': 'Mất điện! Năng lượng đang cạn.', 'warn.pulse': 'Xung dị thường! Vào hầm trú.', 'toast.level': 'Lên cấp', 'toast.questDone': 'Hoàn thành nhiệm vụ', 'toast.questNew': 'Nhiệm vụ mới', 'toast.puzzle': 'Câu đố đã giải!', 'toast.invite': 'mời bạn vào phòng',
    'warn.oxygen_low': 'Oxy thấp! Quay về tàu hoặc dùng bình oxy.', 'warn.oxygen_critical': 'OXY NGUY KỊCH!', 'warn.energy_low': 'Năng lượng thấp — dùng pin.', 'warn.health_low': 'Máu thấp!', 'warn.overheat': 'Quá nóng! Rời khỏi vùng hơi nước.',
    'loading': 'Đang tải…', 'conn.lost': 'Mất kết nối, đang thử lại…', 'conn.back': 'Đã kết nối lại',
    'prompt.pickup': 'Nhặt', 'prompt.use': 'Dùng', 'prompt.hold': 'Giữ',
  },
  en: {
    'app.title': 'SPACE CREW', 'common.back': 'Back', 'common.close': 'Close', 'common.ok': 'OK',
    'login.title': 'Log in to play with your crew', 'login.user': 'Username', 'login.pass': 'Password (8+ chars)', 'login.login': 'Log in', 'login.register': 'Register',
    'menu.title': 'Main Menu', 'menu.hello': 'Hello', 'menu.play': 'Play online', 'menu.profile': 'Profile & achievements', 'menu.friends': 'Friends', 'menu.settings': 'Settings', 'menu.logout': 'Log out',
    'mp.title': 'Multiplayer', 'mp.create': 'Create room', 'mp.quick': 'Quick join', 'mp.codePh': 'Room code (6 chars)', 'mp.join': 'Join', 'mp.public': 'Public rooms', 'mp.refresh': 'Refresh', 'mp.none': 'No rooms yet', 'mp.loading': 'Loading…',
    'create.title': 'Create room', 'create.name': 'Room name', 'create.public': 'Public', 'create.mode': 'Mode', 'create.mission': 'Mission', 'create.go': 'Create',
    'mode.story': 'Story — main campaign', 'mode.free': 'Free Exploration', 'mode.survival': 'Survival', 'mode.mission': 'Mission — a single quest', 'mode.challenge': 'Challenge — 25 minute run', 'mode.endless': 'Endless Space — endless journey',
    'lobby.room': 'Room code', 'lobby.mode': 'Mode', 'lobby.ready': 'Ready', 'lobby.unready': 'Not ready', 'lobby.start': 'Start', 'lobby.leave': 'Leave', 'lobby.chatPh': 'Chat (Enter to send)', 'lobby.offline': 'offline', 'lobby.invite': 'Invite', 'lobby.readyTag': '✔ ready', 'lobby.pick': 'Choose a character',
    'hud.health': 'Health', 'hud.oxygen': 'Oxygen', 'hud.energy': 'Energy', 'hud.temp': 'Temp', 'hud.ship': 'Ship', 'hud.team': 'Crew', 'hud.quest': 'Quests', 'hud.chatPh': 'Say something…', 'hud.skill': 'Skill', 'hud.noQuest': 'No active quests',
    'inv.title': 'Inventory', 'inv.craft': 'Crafting (ship only)', 'inv.use': 'Use', 'inv.empty': 'Empty', 'inv.slots': 'slots',
    'quest.title': 'Quest Log', 'quest.active': 'Active', 'quest.done': 'Completed', 'quest.locked': 'Locked',
    'map.title': 'Galaxy Map', 'map.go': 'Land', 'map.soon': 'Not in this build', 'map.bootNeeded': 'Boot the ship first (first quest)',
    'pause.title': 'Paused', 'pause.resume': 'Resume', 'pause.settings': 'Settings', 'pause.quit': 'Leave (Host: end the run)',
    'set.title': 'Settings', 'set.master': 'Master volume', 'set.music': 'Music', 'set.sfx': 'Effects', 'set.lang': 'Language', 'set.fullscreen': 'Fullscreen', 'set.keys': 'Key bindings', 'set.reset': 'Reset to defaults', 'set.pressKey': 'Press a new key…',
    'res.victory': 'Mission complete!', 'res.over': 'Run over', 'res.time': 'Time', 'res.deaths': 'Deaths', 'res.exp': 'EXP', 'res.back': 'Back to lobby',
    'res.wait': 'Waiting for the host to return to the lobby', 'res.reason.overrun': 'The crew fell too many times', 'res.reason.timeout': 'Time is up',
    'keypad.title': 'Signal keypad', 'keypad.send': 'Send', 'keypad.clear': 'Clear', 'keypad.code': 'Code you scanned',
    'locker.title': 'Tool locker', 'locker.take': 'Take', 'locker.left': 'left',
    'profile.title': 'Profile', 'profile.level': 'Level', 'profile.outfit': 'Outfit', 'profile.ach': 'Achievements', 'profile.noAch': 'No achievements yet', 'profile.locked': 'unlocks at level',
    'friends.title': 'Friends', 'friends.add': 'Add friend', 'friends.ph': 'Player name', 'friends.incoming': 'Incoming requests', 'friends.accept': 'Accept', 'friends.decline': 'Decline', 'friends.remove': 'Remove', 'friends.online': 'online', 'friends.none': 'No friends yet', 'friends.sent': 'Request sent', 'friends.invite': 'Invite to room',
    'toast.achievement': 'Achievement unlocked', 'toast.code': 'Code scanned', 'toast.sector': 'Sector cleared', 'res.sectors': 'Sectors cleared', 'cycle.sandstorm.soon': 'Sandstorm incoming', 'cycle.sandstorm.now': 'SANDSTORM! Get to the shelter', 'cycle.blizzard.soon': 'Blizzard incoming', 'cycle.blizzard.now': 'BLIZZARD! Get to a warm cave', 'cycle.tide.soon': 'High tide incoming', 'cycle.tide.now': 'HIGH TIDE! Leave the tidal flats', 'cycle.eruption.soon': 'Eruption incoming', 'cycle.eruption.now': 'ERUPTION! Get to a cool alcove', 'cycle.blackout.soon': 'Blackout incoming', 'cycle.blackout.now': 'BLACKOUT! Get to a power node', 'cycle.pulse.soon': 'Anomaly pulse incoming', 'cycle.pulse.now': 'ANOMALY PULSE! Get to a void shelter', 'map.locked': 'Decode the signal on VERDANT first', 'map.mechanic': 'Mechanic', 'prof.locked': 'Locked', 'quest.optional': 'optional', 'warn.storm': 'The storm is draining your oxygen! Reach the shelter.', 'warn.cold': 'Freezing! Energy is draining — find warmth.', 'warn.lava': 'Lava! Jump onto the ledges.', 'warn.dark': 'The dark drains energy — turn your flashlight on (Q).', 'warn.blizzard': 'Blizzard! Get to a warm cave now.', 'warn.tide': 'High tide! Oxygen drains fast.', 'warn.eruption': 'Eruption! Get to a cool alcove.', 'warn.blackout': 'Blackout! Energy is draining.', 'warn.pulse': 'Anomaly pulse! Get to a void shelter.', 'toast.level': 'Level up', 'toast.questDone': 'Quest completed', 'toast.questNew': 'New quest', 'toast.puzzle': 'Puzzle solved!', 'toast.invite': 'invited you to a room',
    'warn.oxygen_low': 'Low oxygen! Return to the ship or use a tank.', 'warn.oxygen_critical': 'OXYGEN CRITICAL!', 'warn.energy_low': 'Low energy — use a battery.', 'warn.health_low': 'Low health!', 'warn.overheat': 'Overheating! Leave the steam vents.',
    'loading': 'Loading…', 'conn.lost': 'Connection lost, retrying…', 'conn.back': 'Reconnected',
    'prompt.pickup': 'Pick up', 'prompt.use': 'Use', 'prompt.hold': 'Hold',
  },
};
const ERR_VI = { TOO_FAR: 'Quá xa', LOCKED: 'Đang bị khóa', ALREADY_TAKEN: 'Đã có người nhặt', INVENTORY_FULL: 'Túi đồ đã đầy', NEED_TOOL: 'Cần dụng cụ phù hợp', NEED_TEAMMATE: 'Cần đồng đội phối hợp', DOOR_CLOSED: 'Cửa đang đóng',
  COOLDOWN: 'Đang hồi chiêu', RATE_LIMITED: 'Thao tác quá nhanh', SHIP_NOT_BOOTED: 'Hãy khởi động tàu trước', SHIP_ONLY: 'Chỉ dùng được trên tàu', MISSING_INGREDIENTS: 'Thiếu nguyên liệu', OUT_OF_STOCK: 'Hết hàng', ALREADY_HAVE: 'Bạn đã có rồi',
  NO_ITEM: 'Bạn không có vật phẩm này', NOT_NEAR_ENGINE: 'Hãy đứng gần bảng động cơ', NO_ENERGY: 'Hết năng lượng', INVALID_USERNAME: 'Tên 3-20 ký tự: chữ, số, _', INVALID_PASSWORD: 'Mật khẩu 8-72 ký tự', USERNAME_TAKEN: 'Tên đã tồn tại',
  INVALID_CREDENTIALS: 'Sai tên hoặc mật khẩu', ROOM_FULL: 'Phòng đã đủ 4 người', ROOM_NOT_FOUND: 'Không tìm thấy phòng', INVALID_CODE: 'Mã phòng gồm 6 ký tự', NO_ROOM_AVAILABLE: 'Chưa có phòng công khai nào', ALREADY_STARTED: 'Phòng đã bắt đầu',
  CHARACTER_TAKEN: 'Nhân vật đã có người chọn', NOT_ALL_READY: 'Chưa đủ người sẵn sàng', NO_CHARACTER: 'Hãy chọn nhân vật trước', TIMEOUT: 'Máy chủ không phản hồi', NOT_HOST: 'Chỉ Host mới làm được', INVALID_MISSION: 'Hãy chọn nhiệm vụ', MODE_UNAVAILABLE: 'Chế độ chưa có',
  ALREADY_IN_ROOM: 'Bạn đang ở trong một phòng', NOT_FOUND: 'Không tìm thấy', SELF: 'Không thể tự kết bạn', ALREADY_FRIENDS: 'Đã là bạn bè', ALREADY_REQUESTED: 'Đã gửi lời mời rồi', FRIEND_OFFLINE: 'Bạn bè đang ngoại tuyến', FRIEND_BUSY: 'Bạn bè đang ở phòng khác', OUTFIT_LOCKED: 'Chưa đủ cấp để mở trang phục', PLANET_LOCKED: 'Hành tinh này chưa mở khóa', NEED_ITEM: 'Cần nhiên liệu' };
const ERR_EN = { TOO_FAR: 'Too far away', LOCKED: 'Locked', ALREADY_TAKEN: 'Already taken', INVENTORY_FULL: 'Inventory full', NEED_TOOL: 'You need the right tool', NEED_TEAMMATE: 'A teammate must help', DOOR_CLOSED: 'The door is closed',
  COOLDOWN: 'On cooldown', RATE_LIMITED: 'Too fast', SHIP_NOT_BOOTED: 'Boot the ship first', SHIP_ONLY: 'Ship only', MISSING_INGREDIENTS: 'Missing ingredients', OUT_OF_STOCK: 'Out of stock', ALREADY_HAVE: 'You already have one',
  NO_ITEM: 'You do not have that item', NOT_NEAR_ENGINE: 'Stand next to the engine panel', NO_ENERGY: 'Out of energy', INVALID_USERNAME: 'Name: 3-20 chars, letters, digits, _', INVALID_PASSWORD: 'Password: 8-72 chars', USERNAME_TAKEN: 'Name already taken',
  INVALID_CREDENTIALS: 'Wrong name or password', ROOM_FULL: 'Room is full (4 players)', ROOM_NOT_FOUND: 'Room not found', INVALID_CODE: 'Room codes have 6 characters', NO_ROOM_AVAILABLE: 'No public room available', ALREADY_STARTED: 'Game already started',
  CHARACTER_TAKEN: 'Character already taken', NOT_ALL_READY: 'Not everyone is ready', NO_CHARACTER: 'Pick a character first', TIMEOUT: 'Server did not respond', NOT_HOST: 'Only the host can do that', INVALID_MISSION: 'Pick a mission', MODE_UNAVAILABLE: 'Mode not available',
  ALREADY_IN_ROOM: 'You are already in a room', NOT_FOUND: 'Not found', SELF: 'You cannot add yourself', ALREADY_FRIENDS: 'Already friends', ALREADY_REQUESTED: 'Request already sent', FRIEND_OFFLINE: 'Friend is offline', FRIEND_BUSY: 'Friend is in another room', OUTFIT_LOCKED: 'Level too low for this outfit', PLANET_LOCKED: 'This planet is still locked', NEED_ITEM: 'You need fuel' };

let lang = 'vi';
const listeners = new Set();
export const getLang = () => lang;
export function setLang(l) { if (DICT[l] && l !== lang) { lang = l; listeners.forEach((f) => f(l)); } }
export const onLang = (f) => { listeners.add(f); return () => listeners.delete(f); };
export const t = (key) => DICT[lang][key] ?? DICT.vi[key] ?? key;
export const tn = (obj) => (obj ? obj[lang] ?? obj.vi ?? '' : '');
export const errText = (code) => (lang === 'vi' ? ERR_VI : ERR_EN)[code] ?? `${lang === 'vi' ? 'Lỗi' : 'Error'}: ${code}`;
export const DICT_KEYS = { vi: Object.keys(DICT.vi), en: Object.keys(DICT.en) };
export const ERROR_CODES = { vi: Object.keys(ERR_VI), en: Object.keys(ERR_EN) };
