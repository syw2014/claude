# EP001 空场景图 Prompt

## 说明

- 覆盖范围：EP001（1-1/1-2/1-3 三场、31 个镜头）的**全部空镜底板**，全部为**无人场景**，作为「人物运动、背景静止」的合成底板，用于钉死空间关系、色调与基础光影。
- **底板数按「需要钉死的独立静止背景机位」计，不按地点计**：EP001 只有 2 个地点（侧巷、车内），但对打两向背景不同、无法互相裁切复用，故共 **5 张**——侧巷正打 / 侧巷反打 / 侧巷收尾 / 车内后排 / 车内驾驶座。每张下方标注它作为合成底板服务的**分镜号**；无分镜出处的底板一律不生产（不做建境/转场/意淫图）。
- **光线判定（重要，留痕给制作方）**：剧本存在自相矛盾——场次头标注 [外][日]、多数分镜标「圣保罗侧巷日光」，但正文第 30 行「车灯照亮」、第 43 行「路灯照亮整张脸」、分镜30–31「天色渐暗/路灯暖光」为暗光线索。**定案以主标注 [日] ＋ 戏剧需要为准，锁「明亮日间・下午斜射日光」**，理由：① 这是三男当街抢夺的激烈戏，需要紧张/混乱/压抑，而非暮色的静谧神秘；② 漫剧需保证人物动作与表情合成清晰，光线不能压暗。上述三处暗光线索按**次要线索修订**处理，请制作方同步微调剧本：「车灯照亮」→「明亮街光/开阔亮处」；第43行与分镜30–31 的「路灯暖光」→「夕阳暖光」（重逢暖意改由低角度夕阳提供，非路灯）。
- **本地化硬性要求**：当代巴西圣保罗语境，写实电影风格；招牌/标识/屏幕等一切文字仅葡语（pt-BR），不出现中文、中式建筑或中式元素。
- 提示词结构（按用户模板）：**【空间类型】+【时代与风格】+【主要结构与物件】+【光线与时间】+【氛围与情绪】+【是否有角色】+【画面规格】**。
- 提供**中文版**（即梦 / SeeDream）与**英文版**（Nano Banana / GPT-Image）两版。
- **统一锁定**：① 全 5 张侧巷底板共用**同一根掩体柱、同一空间几何**；② 主光方向统一——下午低角度日光从**画面深处巷口方向**斜射入巷，投影方向固定；③ 正打(SCENE-1)与反打(SCENE-2)为 180° 对打两向，收尾(SCENE-3)为同空间稍晚的**夕阳暖光**（同一时段自然延续，仍明亮清晰）；④ 掩体柱为**一根较粗、至少 2 米高（明显高过成年人）的实心结构立柱／骑楼连廊廊柱（galeria 廊柱）**，独立立于人行道、四周留有走动空间，柱身足够粗可**遮挡一个下蹲的人**并供单手倚撑站立，**非矮桩、非细杆、非栏杆**；⑤ 动作区地面开阔、**沿巷不停车**，车辆只在反打向的巷口背景出现一辆。

## 时代背景与一致性红线（当代巴西圣保罗，约 2020s）

- 车辆：一律当代巴西市场常见车型；不出现老爷车/复古车/美式肌肉车/皮卡/超豪华欧系跑车。
- 车牌：所有可见车牌一律巴西 Mercosul 式（蓝色顶栏），不出现旧式灰牌或外国车牌。
- 商务车（LOC-VEHICLE-01）：全集同一辆当代中性商务轿车，内外一致；与外围人员的黑色轿车在车型/颜色上明显区分。
- 标识：地铁与街面招牌为当代巴西风格、pt-BR；不出现任何真实外国交通/品牌 Logo（如伦敦/纽约地铁标）。
- 风格：一律写实当代都市质感，排除赛博朋克/科幻/奇幻/蒸汽朋克/复古做旧。
- 货币：一律 R$（雷亚尔），格式如「R$ 10 milhões」。

---

## SCENE-1 侧巷 · 正打向 · 日间（P0）

> 机位看向「墙/掩体柱」一侧（海伦娜背靠掩体的方向）。**合成服务分镜：4、6、7、8、21、26、29。**

**中文版**
```
空镜头，无人场景，环境概念设计图。
【空间类型】圣保罗一条商业街的狭窄侧巷（户外街道），镜头朝涂鸦墙与掩体柱一侧看。
【时代与风格】当代巴西都市，写实电影风格，实景摄影质感。
【主要结构与物件】葡式碎石人行道，地面开阔、沿巷不停车（留出动作走位）；一侧带涂鸦的水泥墙，涂鸦为抽象街头风格无可读文字；画面中景立一根较粗、至少 2 米高（明显高过成年人）的实心结构立柱／骑楼连廊廊柱（galeria 廊柱），独立立于人行道、四周留有走动空间，柱身足够粗可遮挡一个下蹲的人并供单手倚撑站立（非矮桩、非细杆、非栏杆）作为固定地标；巷道向画面深处巷口方向敞开；店面招牌与标识均为葡语(pt-BR)。
【光线与时间】明亮日间，下午晚些的斜射自然日光，低角度阳光沿巷斜射、投下长而硬的阴影；主光方向固定从画面深处巷口方向来；画面整体明亮、暗部清晰可辨，光比稍强，冷暖中性。
【氛围与情绪】狭窄侧巷加硬光长影带来的紧张、混乱、压抑，光天化日当街抢夺的逼迫与危险感；绝非静谧神秘；整体保持明亮以确保后续人物动作与表情清晰。
【是否有角色】完全无人，空镜。
【画面规格】电影级构图，写实质感，4K/8K高清，横构图，全图清晰对焦，无文字水印Logo。
```

**英文版**
```
Empty establishing shot, no people, environment concept design.
[Space] A narrow side alley off a commercial street in São Paulo (outdoor street), camera facing the graffiti-wall-and-pillar side.
[Era & style] Contemporary Brazilian city, photorealistic cinematic style, live-action photographic quality.
[Structures & objects] Portuguese cobblestone pavement, an open floor with no cars parked along the alley (leaving room for staging); a graffiti-covered concrete wall on one side, the graffiti abstract street-art with no readable text; a single thick, at-least-2-meter-tall (clearly taller than an adult) solid structural pillar / arcade colonnade column (galeria column) standing freestanding on the sidewalk with room to move around it, wide enough to shield a crouching person and to prop a hand on to stand (NOT a low bollard, NOT a thin pole, NOT a railing) as the fixed landmark; the alley opening toward its mouth deep in the frame; all storefront signage in Portuguese (pt-BR).
[Light & time] Bright daytime, late-afternoon angled sunlight, low-angle sun raking down the alley casting long hard shadows; main light direction fixed, coming from the alley mouth deep in frame; the image is bright overall with clearly readable shadow detail, slightly strong contrast, neutral warm-cool balance.
[Mood] The tension, chaos, and oppressive feeling of a cramped alley under hard raking light — the coercion and danger of a brazen daylight street robbery; NOT calm or mysterious; kept bright overall to ensure the clarity of later character actions and expressions.
[Characters] Completely empty, no people.
[Spec] Cinematic composition, photorealistic, 4K/8K, horizontal frame, sharp focus throughout, no text/watermark/logo.
```

---

## SCENE-2 侧巷 · 反打向 · 日间（P0）

> 机位看向「巷口/主街」一侧（拍三人、布鲁诺挡身、拉斐尔封路的反方向），巷口有一辆黑车。**合成服务分镜：2、5、9、15、16、17、18、19、22、23、25。**

**中文版**
```
空镜头，无人场景，环境概念设计图。
【空间类型】与正打向同一条圣保罗侧巷（户外街道），镜头掉转朝巷口/主街方向看，地标位置与几何不变。
【时代与风格】当代巴西都市，写实电影风格。
【主要结构与物件】同一葡式碎石开阔地面、同一涂鸦墙、同一根至少 2 米高的实心结构立柱／骑楼廊柱（此向位于画面另一侧）；巷道向巷口敞开，巷口边缘停一辆当代巴西车型的黑色轿车（挂 Mercosul 式蓝顶车牌，号码留白待锁定；车型/颜色与商务车明显区分）；巷口外是车流密集的主街；招牌标识葡语(pt-BR)。
【光线与时间】明亮日间，下午斜射日光；此向正对巷口，巷口方向为主要来光、更亮，逆光下巷内暗部仍清晰可辨；长而硬的投影方向与正打向一致，光比稍强，冷暖中性。
【氛围与情绪】三人围堵与逼近的紧张、混乱、压迫感，光天化日的危险张力；明亮清晰，非暮色。
【是否有角色】完全无人，空镜。
【画面规格】电影级构图，写实质感，4K/8K高清，横构图，全图清晰对焦，无文字水印Logo。
```

**英文版**
```
Empty establishing shot, no people, environment concept design.
[Space] The same São Paulo side alley as the front-facing plate (outdoor street), camera turned to face the alley mouth / main street; landmark positions and geometry unchanged.
[Era & style] Contemporary Brazilian city, photorealistic cinematic style.
[Structures & objects] The same Portuguese cobblestone open floor, the same graffiti wall, the same at-least-2-meter-tall solid structural pillar / arcade column (on the other side of frame from this angle); the alley opening to its mouth, where a contemporary Brazilian-model black sedan is parked at the edge (blue-topped Mercosul plate, number left blank to be locked; clearly distinct in model/color from the executive car); beyond the mouth a busy main street; signage in Portuguese (pt-BR).
[Light & time] Bright daytime, late-afternoon angled sunlight; facing the mouth, the mouth direction is the brighter key light, with the alley's backlit shadows still clearly readable; long hard shadow direction consistent with the front-facing plate, slightly strong contrast, neutral warm-cool.
[Mood] The tension, chaos, and pressure of three men cornering and closing in — the danger of a brazen daylight scene; bright and clear, not dusk.
[Characters] Completely empty, no people.
[Spec] Cinematic composition, photorealistic, 4K/8K, horizontal frame, sharp focus throughout, no text/watermark/logo.
```

---

## SCENE-3 侧巷 · 收尾/重逢机位 · 夕阳暖光（P0）

> 与 SCENE-1/2 同一空间、同一掩体柱、同一几何，为遭遇战尾声的机位：下午稍晚的低角度夕阳暖光，仍明亮清晰。**合成服务分镜：30、31（31 为大特写、背景极虚，复用本张）。**

**中文版**
```
空镜头，无人场景，环境概念设计图。
【空间类型】与正/反打向完全相同的圣保罗侧巷（户外街道），地标位置不变，为遭遇战尾声的机位。
【时代与风格】当代巴西都市，写实电影风格。
【主要结构与物件】同一碎石开阔地面、同一涂鸦墙、同一根至少 2 米高的实心结构立柱／骑楼廊柱；巷口方向敞向主街；招牌标识葡语(pt-BR)。
【光线与时间】明亮日间稍晚，低角度夕阳暖光从巷口方向斜射入巷（暖金色侧逆光），画面仍明亮清晰、暗部可辨；重逢的暖意来自夕阳，而非路灯；与正/反打向为同一时段的自然延续，非另一天、非暮色昏暗。
【氛围与情绪】由激烈冲突转入夕照下的情绪定格，暖光让空间从「街头意外」升格为「命运重逢」，但保持明亮可辨，不压暗。
【是否有角色】完全无人，空镜。
【画面规格】电影级构图，浅景深可虚化远景，写实质感，4K/8K高清，横构图，无文字水印Logo。
```

**英文版**
```
Empty establishing shot, no people, environment concept design.
[Space] The exact same São Paulo side alley as the front/reverse plates (outdoor street), landmark positions unchanged, the framing for the end of the encounter.
[Era & style] Contemporary Brazilian city, photorealistic cinematic style.
[Structures & objects] The same cobblestone open floor, the same graffiti wall, the same at-least-2-meter-tall solid structural pillar / arcade column; the mouth opening to the main street; signage in Portuguese (pt-BR).
[Light & time] Bright daytime, later in the afternoon, low-angle warm golden sunlight raking in from the alley mouth (warm side-back light), the image still bright and clear with readable shadows; the reunion's warmth comes from the setting sun, NOT a street lamp; a natural continuation of the same time block as the front/reverse plates, not another day and not a dim dusk.
[Mood] Shifting from fierce conflict to an emotional beat under golden light; the warm light elevates the space from "a street incident" to "destined reunion," while staying bright and readable, not darkened.
[Characters] Completely empty, no people.
[Spec] Cinematic composition, shallow depth of field allowed to blur the far background, photorealistic, 4K/8K, horizontal frame, no text/watermark/logo.
```

---

## SCENE-4 商务车内 · 后排前视（P0）

> **合成服务分镜：10、11、12、14。**

**中文版**
```
空镜头，无人场景，环境概念设计图。
【空间类型】一辆中性商务车的车厢内景，后排向前看的视角。
【时代与风格】当代巴西，写实电影风格，实景车拍质感。
【主要结构与物件】皮质后排座椅、前排头枕与椅背、中控台、方向盘（无人握持）、仪表台上一台行车记录仪、侧车窗与车门；透过前挡与侧窗可见虚化的明亮日间侧巷街景（下午日光）。座椅与车窗方向按场次锁定，全程一致。
【光线与时间】明亮日间，下午自然日光透过车窗洒入，车厢内明亮、明暗过渡柔和，暗部清晰可辨，冷暖中性。
【氛围与情绪】平实、克制、蓄势待发的车内空间感，中性。
【是否有角色】完全无人，空镜。
【画面规格】电影级构图，写实质感，4K高清，横构图，无文字水印Logo。
```

**英文版**
```
Empty establishing shot, no people, environment concept design.
[Space] Interior of a neutral executive car, viewed from the rear seat looking forward.
[Era & style] Contemporary Brazil, photorealistic cinematic style, live-action in-car quality.
[Structures & objects] Leather rear seats, front headrests and seatbacks, center console, a steering wheel (no hands), a dashcam on the dashboard, side windows and doors; a blurred bright daytime side-alley street visible through the windshield and side glass (afternoon sunlight). Seat and window orientation locked and consistent throughout.
[Light & time] Bright daytime, afternoon sunlight falling through the windows, the cabin bright with soft light transitions and readable shadows, neutral warm-cool.
[Mood] A plain, restrained, coiled-and-ready cabin space; neutral.
[Characters] Completely empty, no people.
[Spec] Cinematic composition, photorealistic, 4K, horizontal frame, no text/watermark/logo.
```

---

## SCENE-5 商务车内 · 驾驶座后视（P0）

> 驾驶座视角，前挡朝巷口、后视镜映侧巷。**合成服务分镜：13、24（毛罗记巷口黑车牌）。**

**中文版**
```
空镜头，无人场景，环境概念设计图。
【空间类型】同一辆商务车车厢内景，驾驶座向前及后视镜方向的视角。
【时代与风格】当代巴西，写实电影风格。
【主要结构与物件】方向盘（无人握持）、仪表盘、中控与行车记录仪、车内后视镜（镜中映出虚化的明亮日间侧巷与街景）、前挡玻璃；透过前挡可见巷口方向及巷口停靠的黑色轿车（虚化，车型/颜色与本商务车区分）。与后排版为同一辆车、同一内饰、方向一致。
【光线与时间】明亮日间，下午日光透过前挡照入，前挡方向更亮、仪表台有反光，车厢内明亮清晰，冷暖中性。
【氛围与情绪】冷静、观察、暗流涌动的驾驶位空间，中性。
【是否有角色】完全无人，空镜。
【画面规格】电影级构图，写实质感，4K高清，横构图，无文字水印Logo。
```

**英文版**
```
Empty establishing shot, no people, environment concept design.
[Space] Interior of the same executive car, viewed from the driver's seat toward the windshield and rear-view mirror.
[Era & style] Contemporary Brazil, photorealistic cinematic style.
[Structures & objects] Steering wheel (no hands), instrument cluster, center console and dashcam, interior rear-view mirror (reflecting a blurred bright daytime side alley and street), windshield; through the windshield, the alley mouth and a black sedan parked at it (blurred, distinct in model/color from this executive car). Same car, same interior, same orientation as the rear-seat plate.
[Light & time] Bright daytime, afternoon sunlight through the windshield, the windshield direction brighter with reflections on the dashboard, the cabin bright and clear, neutral warm-cool.
[Mood] A calm, observant driver's-seat space with an undercurrent of tension; neutral.
[Characters] Completely empty, no people.
[Spec] Cinematic composition, photorealistic, 4K, horizontal frame, no text/watermark/logo.
```
