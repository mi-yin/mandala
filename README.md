## 已完成功能

- 游客模式进入应用
- 首页功能入口和底部导航
- 语音识别与文字心情记录
- 曼陀罗图案推荐和手动选择
- 底稿线条颜色选择
- iOS PencilKit 绘画画布
- 草稿自动保存、历史草稿恢复和删除
- 作品本地保存
- 时间花园、情绪花园、色彩花园
- 作品详情页和个人中心

## 技术栈

- Expo 54
- React Native
- TypeScript
- expo-file-system
- expo-speech-recognition
- iOS PencilKit 自定义原生模块

## 安装依赖

```bash
npm install
```

## 启动 iOS 应用

```bash
npx expo run:ios
```

## 停止模拟器

```bash
killall Simulator
```

## 项目说明

主要面向 iOS 端运行，作品和草稿目前保存在本地文件中，没有接入后端服务。

部分入口仍是演示功能，例如登录注册、上传作品、分享、设置和换一批图案等，后续可以继续完善。
