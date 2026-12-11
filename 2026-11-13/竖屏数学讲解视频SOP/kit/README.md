# kit 快速开始

这是《竖屏数学讲解视频 SOP》的可执行模板，基准题型为“鸡兔同笼·假设法”。

## 1. 安装依赖

Ubuntu / Debian：

```bash
sudo apt-get update
sudo apt-get install -y ffmpeg python3-cairo python3-numpy fonts-noto-cjk
pip install edge-tts --break-system-packages
```

macOS：

```bash
brew install ffmpeg cairo
pip install pycairo numpy edge-tts
```

自检：

```bash
ffmpeg -version | head -1
python3 -c "import cairo, numpy; print('cairo ok')"
fc-list :lang=zh | grep "Noto Sans CJK SC" | head -1
```

## 2. 生成一条视频

```bash
cp config.example.json my.json
# 编辑 my.json：heads / feet / challenge / output
python3 make_episode.py --config my.json
```

输出：`out/{output}`。

首次运行会调用 edge-tts 生成 7 段旁白（需要网络），之后按文本哈希缓存。

## 3. 只出检查帧

```bash
python3 make_episode.py --config my.json --stills
```

检查帧在 `work/stills/`，建议逐张确认后再正式渲染。

## 4. 常用参数

| 参数 | 说明 |
|---|---|
| `--config` | 配置文件路径；默认 `config.example.json` |
| `--workdir` | 工作目录（配音、混音、检查帧）；默认 `./work` |
| `--outdir` | 成片目录；默认 `./out` |
| `--stills` | 只生成检查帧，不渲染视频 |
| `--revoice` | 忽略缓存，强制重新生成旁白 |

## 5. 配置说明

```json
{
  "brand": "思维小课堂",
  "title": "鸡兔同笼",
  "problem": { "heads": 35, "feet": 94 },
  "challenge": { "heads": 20, "feet": 56 },
  "voice": { "name": "zh-CN-XiaoxiaoNeural", "rate": "-4%" },
  "output": "鸡兔同笼-35个头-94只脚.mp4"
}
```

必须满足：`2 × heads < feet < 4 × heads`，且 `feet − 2 × heads` 为偶数；挑战题同理。模板会自动计算鸡兔数量、公式、旁白与动画节奏。

## 6. 常见问题

- 中文变方框：安装 `fonts-noto-cjk`，或用 `fc-list` 确认字体名与脚本 `FONT` 常量一致。
- TTS 报错：确认网络与 `python3 -m edge_tts --list-voices | grep zh-CN`。
- 画面有三角形/色块：检查自定义绘图是否在 `ellipse_path` 前清空路径（本模板已处理）。
- 成片时长异常：时间轴由音频时长自动计算，不要手改 `dur`。

更完整的规范、验收清单与扩展方法见上级目录 `SOP.md`。
