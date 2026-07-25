# 三视图 Prompt 模板升级修改记录（2026-07-25）

## 一、 修改背景

为了在 AI 短剧角色一致性生成（Character Reference / IP-Adapter / `--cref`）中取得更好的锁脸与画质表现，针对原本的 3 栏标准三视图 Prompt 结构进行了迭代测试与升级。

经实际效果验证：**16:9 画幅下带左侧超高清面部特写的 4 栏结构（1 大特写 + 3 全身正/侧/背视角）** 能提供更高保真的面部五官像素参考，大幅提升后续镜头的锁脸准确率。

---

## 二、 修改范围与变更点

1. **更新文件**：
   - [角色三视图Prompt.md](file:///Users/jerryshi/Desktop/workspace/research/claude/ai-short-drama/%E5%A6%BB%E5%AD%90%E7%9A%84%E7%99%BD%E6%9C%88%E5%85%89%E5%9B%9E%E6%9D%A5%E4%BA%86-%E5%88%B6%E4%BD%9C%E4%BA%A7%E5%87%BA/%E8%A7%92%E8%89%B2%E4%B8%89%E8%A7%86%E5%9B%BE/%E8%A7%92%E8%89%B2%E4%B8%89%E8%A7%86%E5%9B%BEPrompt.md)

2. **覆盖角色（EP001–EP003 11 位角色）**：
   - CHR-HELENA-01 海伦娜 / Helena Duarte
   - CHR-RAFAEL-01 拉斐尔 / Rafael Azevedo
   - CHR-BRUNO-01 布鲁诺 / Bruno Martins
   - CHR-MAURO-01 毛罗 / Mauro Reis
   - CHR-EDUARDO-01 爱德华多 / Eduardo Nogueira
   - CHR-RENATA-01 雷娜塔 / Renata Alves
   - CHR-DIEGO-01 迭戈 / Diego Santos
   - CHR-JULIANA-01 朱莉安娜 / Juliana Costa
   - CHR-FUNC-CAPANGA-01/02/03 外围人员甲/乙/丙

3. **核心结构变更**：
   - **原结构**：`3等分横图（正/侧/背全身）`
   - **新结构**：`Masterpiece quality... with a facial close-up detail on the left... Style: ... Character appearance: ... Outfit details: ... Demeanor: ...`（4栏：左侧头部特写 + 正/侧/背全身）
   - 增加英文与中文双语 16:9 画幅适配说明。

---

## 三、 提交信息

- **Git Commit Message**: `feat(ai-short-drama): 升级EP1-EP3角色三视图Prompt为16:9四栏带特写结构`
