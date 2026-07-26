# EP001 空场景图片生成合理性分析与 AI Prompt 方案

## 一、 空场景图片生成的合理性分析（从 AI 短剧制作角度）

在 AI 短剧制作中，**提前生成独立且干净的“空场景底图（Empty Environment Maps）”是绝对合理且不可或缺的基础环节**。但在具体落地时，必须厘清其**价值边界**与**使用误区**：

### 1. 为什么“生成空场景底图”是合理的？（核心价值）

* **锁定全局空间与环境一致性（Consistency Layer）**：
  AI 视频/图像生成模型（如 Midjourney、Kling、Runway、ComfyUI）最容易发散的就是建筑细节。提前生成标准空场景作为 `--sref`（风格参考）或 IP-Adapter 图像输入，能保证第 1 镜到第 39 镜的涂鸦墙纹理、葡式碎石路样式、街灯造型和光影基调 100% 统一，避免“前一秒是红砖墙，后一秒变成灰色水泥墙”。
* **解决“提示词污染（Prompt Interference）”**：
  如果每次生成都试图在一句 Prompt 里既写复杂的人物五官服装、又写复杂的“圣保罗商业街涂鸦墙葡式碎石路”，模型极其容易把人物和背景混淆（例如把涂鸦纹路涂在人物衣服上）。把环境解耦成底图后，人物生成提示词可以极其精简专注。
* **为分层合成与 Inpainting（局部重绘）提供洁净底版**：
  在需要精确控制多肢体动作或添加特定道具时，有洁净的无人物底图，才能在 PS 或 ComfyUI 中做精准的图层遮罩与蒙版处理。

### 2. 什么情况下“空场景”会变得不合理？（避坑指南）

* **避免“一图到底”的死板硬套（正如前面发现的站位拥挤问题）**：
  一个场景（如 `LOC-SAOPAULO-STREET-01`）不能只生成一张固定角度的空场景。**多人全景需要宽敞空场，单人避险需要狭窄隔离柱角，感情戏需要黄昏车灯氛围**。必须按景别和调度准备 3~5 张不同角度/宽窄的空场景图矩阵。
* **大特写镜头无需高精度空场景**：
  对于手机 UI 特写（分镜 3）、眼睛大特写（分镜 39）这类背景天然高度虚化的镜头，无需硬套空场景底图，直接生成带 Depth of field (浅景深) 的人物/道具特写即可，避免无谓的算力开销。

---

## 二、 基于 EP001 剧本与分镜的全套空场景 Prompt (Midjourney / Stable Diffusion 通用)

根据 `EP001_中文.txt` 和 `EP001_分镜_表格版.md` 的场景锚点与本地化规范（pt-BR），为你精准设计以下 **5 套核心空场景 Prompt**：

---

### 1. `LOC-SAOPAULO-STREET-01-BG01-Wide`
* **定位**: 圣保罗侧巷·多人对峙宽场空景（用于 6 人同框全景/布鲁诺挡人/打手逃跑）
* **应用镜头**: 分镜 1、20、21、29、30
* ** Prompt (英文)**:
  > Wide shot, cinematic empty street side-alley in São Paulo, Brazil. Wide sidewalk with classic Portuguese mosaic pavement (calçada portuguesa), colorful urban street graffiti artwork on the brick wall to the left. Wide open space at the intersection connecting to a busy commercial street in the background. Bright daylight, realistic shadow, parked cars neatly along the street on the far right leaving a spacious 4-meter wide walking path. High-end cinematography, 8k resolution, photorealistic, cinematic lighting, no people, empty scene. --ar 16:9 --style raw

---

### 2. `LOC-SAOPAULO-STREET-01-BG02-Close`
* **定位**: 圣保罗侧巷·隔离柱逼仄近景空景（用于海伦娜依靠隔离柱防守、膝盖擦伤特写）
* **应用镜头**: 分镜 7、9、10、34
* ** Prompt (英文)**:
  > Medium close-up shot, empty narrow sidewalk in a São Paulo alley, Brazil. A single dark metal street bollard in the foreground, detailed Portuguese mosaic stone pavement with grit and texture. Gritty urban graffiti brick wall on one side, tight spatial angle creating atmospheric tension. Bright afternoon sunlight casting harsh realistic shadows, film grain, shallow depth of field, photorealistic, 8k resolution, no people, empty background. --ar 16:9 --style raw

---

### 3. `LOC-SAOPAULO-STREET-01-BG03-Sunset`
* **定位**: 圣保罗侧巷·黄昏车灯与路灯交界空景（用于海伦娜夺回案卷退至车灯区、结尾回眸与认出）
* **应用镜头**: 分镜 27、38、39
* ** Prompt (英文)**:
  > Cinematic eye-level empty street scene in São Paulo at dusk. Warm yellow streetlights turning on, headlight beam from a parked car casting warm glow on the Portuguese cobblestone ground. Sunset sky with blue and orange gradient in the distant background, Portuguese storefront signs with "pt-BR" text subtly blurred in the distance. Romantic yet tense atmosphere, soft bokeh, shallow depth of field, 8k resolution, photorealistic, no people. --ar 16:9 --style raw

---

### 4. `LOC-VEHICLE-01-BG01`
* **定位**: 商务车内·后排看车窗视角空景（用于拉斐尔/布鲁诺在车内观察巷内）
* **应用镜头**: 分镜 13、14、15、18
* ** Prompt (英文)**:
  > Interior view of a luxury dark executive van looking out the side window towards a sunny São Paulo street alley. Clear dark leather interior framing, tinted side window glass, realistic sunlight coming through the window, blurred street graffiti and cobblestone sidewalk visible outside. High-end car interior details, 8k resolution, cinematic over-the-shoulder perspective framing, no people, empty seats. --ar 16:9 --style raw

---

### 5. `LOC-VEHICLE-01-BG02`
* **定位**: 商务车内·前排中控与后视镜视角空景（用于毛罗手调行车记录仪、后视镜锁定车牌）
* **应用镜头**: 分镜 16、17、32
* ** Prompt (英文)**:
  > Driver's seat perspective of a dark van in São Paulo. Dashboard and steering wheel in dark tones, a small dashcam mounted on the windshield glass. Prominent central rearview mirror reflection showing the empty street alley behind the car. Clear sunlight through front windshield, photorealistic, 8k resolution, crisp detail, no driver, empty car interior. --ar 16:9 --style raw
