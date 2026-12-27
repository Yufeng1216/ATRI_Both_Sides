<div align="center">

<img src="docs/assets/hero.webp" alt="ATRI: Both Sides" width="100%" />

# ATRI: Both Sides

**表 里**

表，是你的桌面，她在这里陪你。<br/>
里，是七颗小星球，她在那里生活。

[English](README.md) · **简体中文**

![Python](https://img.shields.io/badge/Python-3.9-3776AB?style=flat-square&logo=python&logoColor=white)
![Ollama](https://img.shields.io/badge/Ollama-or_cloud_API-111111?style=flat-square&logo=ollama&logoColor=white)
![Live2D](https://img.shields.io/badge/Live2D-avatar-00A4EF?style=flat-square)
![Windows](https://img.shields.io/badge/Windows-0078D4?style=flat-square&logo=windows&logoColor=white)

</div>

## 表 · 桌面

ATRI 就站在你的桌面上。你可以打字，也可以直接跟她说话，她会用自己的声音回答你，开心和害羞都写在脸上。

想查天气、搜东西、打开程序，叫她一声就好。出门在外，也能给她打个电话，或者拍张照片给她看。

你说过的事，她会记得，断网或突然关机也不会丢。你太久没说话，她也会先来找你。

不过她不是什么都要说上两句。你睡着了，她就安静待着；有时候一个点头就够了。

## 里 · Home

<img src="docs/assets/home.webp" alt="坐大肥鱼巴士离开萝卜星，走过比奇堡，在东京开车，乘新干线，到下雪的京都" width="100%" />

ATRI 也有自己的家，在一颗叫萝卜星的小星球上。没事的时候，她会回去弹弹琴、浇浇花、喂喂兔子。你随时可以进去找她。

你们可以一起坐大肥鱼巴士去别的星球，在东京吃碗拉面，等天黑了看花火；也可以开车兜风，或者坐新干线去京都看红叶。

东京的街上总有车来车往。路人会给你让路，下雨会撑伞快走，晚上也会停下来看烟花。

日子到了，街上也会跟着变样：盂兰盆节、圣诞节这样的日子，整个东京从店门口到花坛都会换上装饰；每个月还有一晚，烟花铺满全城的天空。平常的晚上，就去上野高架桥下的小酒馆坐坐，或者到京都带顶棚的老商店街买个刚炸好的可乐饼。

路上还会遇到六位居民。一开始谁也不认识谁，多聊几次，慢慢就熟了。他们的眼神和小动作会跟着心情、累不累、和你熟不熟而变。台场塔楼的公寓里有一台能用的电脑，屏幕上就是你自己的桌面。有头显和手柄的话，进门时选 VR，就能自己站到这个世界里。

## 快速开始

```powershell
git clone https://github.com/Yufeng1216/ATRI_Both_Sides.git
cd ATRI_Both_Sides
./setup.bat                                   # 创建 venv、装依赖、下载语音数据（约 1 GB）、生成 config.yaml
ollama create ATRI -f ollama/ATRI.Modelfile   # 或者用 API key，见安装说明
./gui.bat
```

[需要准备什么、详细步骤](docs/SETUP.zh-CN.md) · [隐私](docs/SETUP.zh-CN.md#隐私) · [代码结构](docs/ARCHITECTURE.zh-CN.md)

## 许可

代码以 [MIT](LICENSE) 许可开放。角色、立绘、模型、声音、音乐和字体不在其中，各有归属，见 [ASSETS](ASSETS.md)。

非官方的实验性同人作品，与《ATRI -My Dear Moments-》的权利方无关。
