<div align="center">

<img src="docs/assets/hero.webp" alt="ATRI: Both Sides" width="100%" />

# ATRI: Both Sides

**表 里**

表，是你的桌面，她在这里陪你。<br/>
里，是七颗小星球，她在那里生活。<br/>
两边是同一个她。

[English](README.md) · **简体中文**

![Python](https://img.shields.io/badge/Python-3.9-3776AB?style=flat-square&logo=python&logoColor=white)
![Ollama](https://img.shields.io/badge/Ollama-or_cloud_API-111111?style=flat-square&logo=ollama&logoColor=white)
![Live2D](https://img.shields.io/badge/Live2D-avatar-00A4EF?style=flat-square)
![Windows](https://img.shields.io/badge/Windows-0078D4?style=flat-square&logo=windows&logoColor=white)

</div>

## 表 · 桌面

- **说话**：打字，或者开口。她用自己的声音回答，带着表情和动作。
- **电话**：人在外面，也能打给她，拍张照片给她看。
- **帮忙**：上网、查天气、看屏幕和摄像头、打开程序，闲下来陪你玩个小游戏。
- **记得**：你的心事，一起经历的事，她都放在心上；有时会先开口找你。

## 里 · Home

星球之间彼此看不见，要坐大肥鱼巴士，穿过一段星空才到。那里的钟和你的一样快，天黑了，东京就放花火。

东京和京都住着六位居民，各有各的家和过往，相信这就是真实的世界。他们还不认识你，得像现实里那样，一点点熟起来。ATRI 知道真相，只是从不说破。

你关掉程序的日子，那里无事发生。

## 快速开始

```powershell
git clone https://github.com/Yufeng1216/ATRI_Both_Sides.git
cd ATRI_Both_Sides
./setup.bat                                   # 创建 venv、装依赖、下载语音数据（约 1 GB）、生成 config.yaml
ollama create ATRI -f ollama/ATRI.Modelfile   # 或者在 config.yaml 填 cloud_api_key
./gui.bat
```

[需要准备什么、详细步骤](docs/SETUP.zh-CN.md) · [隐私](docs/SETUP.zh-CN.md#隐私) · [代码结构](docs/ARCHITECTURE.zh-CN.md)

## 许可

代码以 [MIT](LICENSE) 许可开放。角色、立绘、模型、声音、音乐和字体不在其中，各有归属，见 [ASSETS](ASSETS.md)。

非官方的实验性同人作品，与《ATRI -My Dear Moments-》的权利方无关。
