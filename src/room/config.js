// ---------------------------------------------------------------------------
// room/config.js
// Toàn bộ thứ phụ thuộc vào MODEL 3D cụ thể được gom về đây. Khi bạn thay bằng
// phòng tự dựng (Blender) về sau, chỉ cần đổi đường dẫn .glb + chỉnh các map
// tên mesh dưới đây cho khớp naming trong file .glb mới, KHÔNG phải sửa logic
// trong roomExperience.js.
// ---------------------------------------------------------------------------

export const MODEL_PATH = "/models/Room_Portfolio.glb";
export const DRACO_PATH = "/draco/";

// Vị trí camera & target khởi tạo (desktop + mobile)
export const CAMERA = {
  desktop: {
    position: [17.49173098423395, 9.108969527553887, 17.850992894238058],
    target: [0.4624746759408973, 1.9719940043010387, -0.8300979125494505],
  },
  mobile: {
    position: [29.567116827654726, 14.018476147584705, 31.37040363900147],
    target: [-0.08206262548844094, 3.3119233527087255, -0.7433922282864018],
  },
};

// Ràng buộc OrbitControls
export const CONTROLS = {
  minDistance: 5,
  maxDistance: 45,
  minPolarAngle: 0,
  maxPolarAngle: Math.PI / 2,
  minAzimuthAngle: 0,
  maxAzimuthAngle: Math.PI / 2,
  dampingFactor: 0.05,
};

// Skybox (environment map cho vật liệu kính)
export const SKYBOX = {
  path: "/textures/skybox/",
  files: ["px.webp", "nx.webp", "py.webp", "ny.webp", "pz.webp", "nz.webp"],
};

// Video texture cho màn hình máy tính trong phòng
export const SCREEN_VIDEO = "/textures/video/Screen.mp4";

// Texture khói (perlin noise) cho hiệu ứng khói cà phê
export const PERLIN_TEXTURE = "/shaders/perlin.png";

// Các bộ texture bake sẵn day/night. Key ("First"..) cũng là chuỗi khớp trong
// tên mesh của model để gán đúng material cho từng cụm.
export const TEXTURE_MAP = {
  First: {
    day: "/textures/room/day/first_texture_set_day.webp",
    night: "/textures/room/night/first_texture_set_night.webp",
  },
  Second: {
    day: "/textures/room/day/second_texture_set_day.webp",
    night: "/textures/room/night/second_texture_set_night.webp",
  },
  Third: {
    day: "/textures/room/day/third_texture_set_day.webp",
    night: "/textures/room/night/third_texture_set_night.webp",
  },
  Fourth: {
    day: "/textures/room/day/fourth_texture_set_day.webp",
    night: "/textures/room/night/fourth_texture_set_night.webp",
  },
};

// Map tên phím piano (trong model) -> file âm thanh trong /audio/sfx/piano/
export const PIANO_KEY_MAP = {
  C1_Key: "Key_24",
  "C#1_Key": "Key_23",
  D1_Key: "Key_22",
  "D#1_Key": "Key_21",
  E1_Key: "Key_20",
  F1_Key: "Key_19",
  "F#1_Key": "Key_18",
  G1_Key: "Key_17",
  "G#1_Key": "Key_16",
  A1_Key: "Key_15",
  "A#1_Key": "Key_14",
  B1_Key: "Key_13",
  C2_Key: "Key_12",
  "C#2_Key": "Key_11",
  D2_Key: "Key_10",
  "D#2_Key": "Key_9",
  E2_Key: "Key_8",
  F2_Key: "Key_7",
  "F#2_Key": "Key_6",
  G2_Key: "Key_5",
  "G#2_Key": "Key_4",
  A2_Key: "Key_3",
  "A#2_Key": "Key_2",
  B2_Key: "Key_1",
};

// Thứ tự phím dùng cho intro animation (đã đổi '#' -> 's' để làm khóa an toàn)
export const PIANO_KEY_ORDER = [
  "C1_Key", "Cs1_Key", "D1_Key", "Ds1_Key", "E1_Key", "F1_Key", "Fs1_Key",
  "G1_Key", "Gs1_Key", "A1_Key", "As1_Key", "B1_Key", "C2_Key", "Cs2_Key",
  "D2_Key", "Ds2_Key", "E2_Key", "F2_Key", "Fs2_Key", "G2_Key", "Gs2_Key",
  "A2_Key", "As2_Key", "B2_Key",
];

// Link mạng xã hội gắn với các mesh 3D tương ứng (khớp bằng name.includes)
export const SOCIAL_LINKS = {
  GitHub: "https://github.com/andrewwoan/sooahkimsfolio",
  YouTube: "https://youtu.be/AB6sulUMRGE",
  Twitter: "https://www.twitter.com/",
};

// Map mesh nút bấm -> loại modal mở ra. React nhận key này qua onOpenModal.
export const BUTTON_MODAL_MAP = [
  { match: "Work_Button", modal: "work" },
  { match: "About_Button", modal: "about" },
  { match: "Contact_Button", modal: "contact" },
];

// Mesh dùng chính nó làm hitbox thay vì tạo box bao quanh
export const USE_ORIGINAL_MESH_OBJECTS = ["Bulb", "Cactus", "Kirby"];

// Danh sách mesh có intro animation (scale từ 0). Hitbox của chúng được tạo
// sau khi intro chạy xong.
export const OBJECTS_WITH_INTRO_ANIMATIONS = [
  "Hanging_Plank_1", "Hanging_Plank_2", "My_Work_Button", "About_Button",
  "Contact_Button", "Boba", "GitHub", "YouTube", "Twitter",
  "Name_Letter_1", "Name_Letter_2", "Name_Letter_3", "Name_Letter_4",
  "Name_Letter_5", "Name_Letter_6", "Name_Letter_7", "Name_Letter_8",
  "Flower_1", "Flower_2", "Flower_3", "Flower_4", "Flower_5",
  "Box_1", "Box_2", "Box_3", "Lamp", "Slipper_1", "Slipper_2", "Fish_Fourth",
  "Egg_1", "Egg_2", "Egg_3", "Frame_1", "Frame_2", "Frame_3",
  "C1_Key", "C#1_Key", "D1_Key", "D#1_Key", "E1_Key", "F1_Key", "F#1_Key",
  "G1_Key", "G#1_Key", "A1_Key", "A#1_Key", "B1_Key",
  "C2_Key", "C#2_Key", "D2_Key", "D#2_Key", "E2_Key", "F2_Key", "F#2_Key",
  "G2_Key", "G#2_Key", "A2_Key", "A#2_Key", "B2_Key",
];
