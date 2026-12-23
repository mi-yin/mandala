# Mandala 项目交接说明

交接日期为 2026 年 12 月 2 日。基线取自 `D:\mandala` 根目录的当前工作区，应用配置版本为 `1.0.0`。本地 Git 的 `master` 尚无提交，且没有配置远程仓库，接手时请以这份源码快照开始。`1.0.0` 是应用配置中的版本号，无法据此确认发布历史。

## 1. 当前代码结构

| 路径 | 内容 |
| --- | --- |
| `index.ts`、`App.tsx` | Expo 入口、应用级状态、页面切换和作品保存流程。 |
| `src/screens/` | 游客入口、心情记录、图案推荐与选择、绘画、纸质作品拍照或相册导入与校正、作品详情、花园、个人中心及设置。绘画入口有 Android、iOS、Web 三套平台实现。 |
| `src/components/` | 公共组件、底部导航和 3D 花朵。`MandalaBloom3D/` 内有 Web、原生渲染实现，以及原生花瓣、叶片和作品轮廓处理。 |
| `src/storage/` | 登录会话、用户档案、草稿和作品的本地持久化。原生端使用设备文件，Web 端使用浏览器 `localStorage`。 |
| `src/data/`、`src/utils/`、`src/styles/`、`src/types/` | 图案目录、推荐及图片处理逻辑、作品预览和分享、样式与类型。 |
| `assets/` | 正在使用的应用图标、背景、花朵和曼陀罗图案。 |
| `modules/expo-pencilkit-ui/` | 由 `package.json` 的本地依赖引用的 iOS PencilKit 模块，包含 Swift 源码和 podspec。 |
| `android/`、`ios/` | 现有 Gradle 和 Xcode 工程、平台配置及资源。交接包保留工程文件，接手后可直接从这些工程构建。 |
| `app.json`、`eas.json`、`package*.json`、`babel.config.js`、`tsconfig.json` | Expo 配置、EAS 构建配置、依赖及锁文件、编译与类型配置。 |
| `README.md`、`AGENTS.md`、`CLAUDE.md`、`LICENSE`、`.gitignore` | 项目历史说明、工具约定、许可证和忽略规则。启动和交接以本说明为准，原 README 对部分功能的描述早于当前实现。 |

应用当前使用本地数据。交接包交付代码与素材，已有设备或浏览器上的作品、草稿和偏好数据需要单独处理。账号界面可见，应用当前通过游客入口进入主流程。

## 2. 工作区其他内容

| 路径 | 盘点结论 |
| --- | --- |
| `step11b5a1_backup_20260910_151540`、`step11b5a2_backup_20260910_152834` | 7 份和 6 份阶段文件，涉及推荐、选图、设置、档案及创作会话。 |
| `step11b5b1_backup_20260910_154952` | 6 份阶段文件，涉及设置、草稿和作品存储。 |
| `step11b5b2a_backup_20260910_160140`、`step11b5b2b_backup_20260910_161246`、`step11b6_backup_20260910_163440` | 4 份、3 份和 4 份阶段文件，涉及作品详情、数据管理及作品存储。 |
| `step11c1_backup_20260915_103245` | 5 份阶段文件，涉及首页、心情入口、推荐和个人中心。七组 `step11*` 共 35 份文件，逐一比对均与当前对应文件有差异。 |
| `backups/bloom_v54/` | Web 3D 花朵的历史源码和一次升级记录。快照与当前实现有差异。 |
| `backup/MandalaBloom3D.web.v6_12.tsx.bak` | 单文件备份，忽略换行格式后与当前 Web 3D 花朵源码一致。 |
| `assets/mandala_backup_before_transparency/` | 20 张透明化处理前的图案备份。应用图案目录使用 `assets/mandala/`。 |
| `scripts/` | `upgrade_v53_natural_petals.py` 是对旧版 Web 3D 源码做替换的历史脚本，依赖 `D:\mandala` 的固定路径。`__pycache__/` 是 Python 缓存。 |
| `.git/`、`.expo/`、`node_modules/` | 本地 Git 元数据、Expo 开发缓存和已安装依赖。 |
| `android/build/`、`android/app/build/`、`.gradle/`、`.kotlin/`、`.cxx/` | Android 本地构建缓存与产物，包括早期生成的 `app-debug.apk`。 |
| `android/local.properties`、`ios/.xcode.env.local` | 本机 SDK 或工具路径配置，由接手环境生成或设置。 |
| `docs/` | 盘点开始时为空，现包含这份交接说明。 |
| `1.zip`、`mandala_source_for_3d.zip` | 首轮盘点可读到目录清单。前者混有 Android 构建产物和缓存，后者只含 `App.tsx`、`package.json` 和部分 `src/`，共 66 个文件。复查时工作区中已无法读取这两个 ZIP，未完成与当前源码的逐字节比对。 |

交接包包含当前工程、运行素材、依赖配置和说明。历史快照、历史脚本、旧压缩包、缓存、已安装依赖、旧 APK 和本机路径配置均排除。包内的 Android `debug.keystore` 已核对，与 Expo SDK 54 模板自带文件逐字节相同。当前 Gradle 的 release 配置仍指向调试签名，发布前需要配置正式签名。若沿用现有 EAS 项目，需要确认接手方对 `app.json` 中绑定项目的访问权限。根 `.gitignore` 默认忽略 `android/`、`ios/`，若新仓库要管理交接包内的原生工程，首次入库前需要调整这些规则。

## 3. 开发环境与安装

依赖锁定为 Expo SDK 54.0.37、React Native 0.81.5、React 19.1.0。React Native 的包声明要求 Node.js 至少为 20.19.4。本次打包验证使用 Node.js 24.19.0 和 npm 11.17.0。项目的 [Expo SDK 54 文档](https://docs.expo.dev/versions/v54.0.0/) 与 `AGENTS.md` 指定的版本一致。

### Windows 上准备 Android 与 Web

安装兼容的 Node.js 和 npm。调试 Android 还需要 JDK 17、Android Studio 和 Android SDK，并准备已启动的模拟器或开启 USB 调试的真机。调试 Web 需要浏览器。

解压后进入包含 `package.json` 的目录，用 `npm ci` 按 `package-lock.json` 安装。以下 PowerShell 命令以源码位于 `D:\mandala` 为例，解压到其他位置时替换路径。

```powershell
Set-Location -LiteralPath 'D:\mandala'
npm ci
```

如果 `npm ci` 报错，先保存完整日志，检查 Node.js 版本、`package-lock.json` 及 `modules/expo-pencilkit-ui/` 是否齐全。排查时保留现有锁文件。

### macOS 上准备 iOS

在 Mac 上解压同一份源码并运行 `npm ci`。原生编译需要 Xcode、CocoaPods，以及模拟器或已授权的 iPhone。按 `ios/Podfile` 和 Expo 输出提示安装或更新 Pods。PencilKit 通过随包提供的自定义 Expo 原生模块加载，需要构建项目自己的客户端。Windows 无法在本机完成 iOS 原生编译。

## 4. 启动与调试

以下命令均在项目根目录运行，已与当前 `package.json` 的 `scripts` 对照。

| 目标 | 命令 | 说明 |
| --- | --- | --- |
| Android 原生调试 | `npx expo run:android`（或 `npm run android`） | 首次编译可能较久，保持模拟器或真机在线。 |
| Web 调试 | `npx expo start --web`（或 `npm run web`） | 在浏览器核对页面流程，原生绘画和设备权限需在手机端验证。 |
| iOS 原生调试 | `npx expo run:ios`（或 `npm run ios`） | 在配置完成的 Mac 上执行。 |

启动失败时，从终端最早出现的错误查起，再检查 Node.js、SDK 或 Xcode 的版本、`npm ci` 是否完成、`modules/` 是否完整，以及设备或模拟器是否连接。记录完整日志和设备型号。

## 5. 产品主流程与验证

首次打开时，在登录页点「游客模式」进入首页。主流程为首页 → 创作前心情 → 图案推荐或自选 → 绘画 → 创作后心情 → 今日花 → 作品详情 → 时间、情绪或色彩花园。纸质作品上传从首页单独进入，需要单独回归。

### 网页版

1. 在项目目录运行 `npm run web`，用浏览器打开终端显示的本地地址。进入首页后点「开始创作」。
2. 在心情页输入文字或点选提示语，点「继续」查看推荐。也可以从底部点「选择图案」，直接进入图库。选中图案后点「进入绘画」。
3. 网页绘画页用于预览流程。点「模拟完成创作」后，可以选择创作后的感受并点「完成记录」，也可以点「暂时跳过」。随后进入「今日花」页面，可点「查看作品详情」。模拟作品会保存在当前浏览器中，分享时没有成品图片可导出。
4. 要保存真实纸质作品，从首页点「上传作品」→「从相册选择」，在浏览器文件选择器里选一张 JPG 或 PNG。进入图片调整页后点「保存到花园」。

### 手机版（iOS 和 Android）

1. 在安装好的应用里，从首页点「开始创作」。心情可手动输入。设备支持语音识别时，可以点「开始识别」，按系统提示授权，再检查转写内容。点「继续」查看推荐，或点底部「选择图案」直接选图。
2. 选中图案后点「进入绘画」。iOS 可用手指或 Apple Pencil 上色，点「画笔与粗细」打开 PencilKit 工具。iOS 会自动保存草稿，可从心情页或选图页底部的「历史」进入。Android 可在画布上用手指绘画，并在画布下方选择颜色和笔触粗细。
3. 画完点右上角「完成」保存作品。随后可点「完成记录」保存创作后的感受，或点「暂时跳过」直接查看「今日花」。
4. 要保存纸质作品，从首页点「上传作品」→「拍照上传」或「从相册选择」，按系统提示授权。可以旋转图片或拖动四角定位，再点「保存到花园」。当前四角定位仅用于标记纸张边界，保存时仍使用当前矩形图像。

两端都可以从底部「花园」按「时间」「情绪」「色彩」浏览作品，点作品进入详情并收藏。作品和草稿存在本机或当前浏览器中，网页版与手机版之间没有跨端同步。

### 回归验收步骤

1. 在手机上选一个图案，用两种明显不同的颜色画笔迹并完成。确认作品出现在「今日花」，并与已确认的 3D 绽放版本核对。
2. 填写创作后心情并进入详情，核对作品名称、时间、创作前后记录、所用颜色及颜色数量。检查缺失数据时的提示是否符合当前平台。
3. 在时间花园核对新作品、日期、名称和缩略图，在色彩花园核对对应分类。检查列表加载期间是否正确显示加载状态。
4. 再做一件作品，跳过创作后心情。确认结果页没有重复的「未记录」提示，并且在缺少记录时省略情绪变化推断。
5. 在 Android 打开修改前保存且含彩色笔迹的旧作品，核对是否能补出颜色信息。在 iOS 单独完成一次新建作品主流程。
6. 从「上传作品」走一遍纸质作品流程，核对图片调整、保存结果及花园内的实际作品图片。

颜色统计和页面展示是此前补丁的验收目标。请在 Android 和 iOS 实际验证后，将结果填入第 7 节。

## 6. 代码维护时注意

- iOS 和 Android 绘画分别由 `PencilKitDrawingScreen.ios.tsx` 和 `PencilKitDrawingScreen.android.tsx` 实现。结果页、原生作品存储和花园有共享代码。修改保存字段时，两端都要验证新旧作品的读取与展示。
- `src/utils/androidStrokeColors.ts` 已随包交付。Android 绘画页在保存时引用 `analyzeAndroidStrokeColors`，原生作品存储引用 `analyzeLegacyAndroidDrawing` 读取旧作品的颜色信息。实际补色效果按第 5 节验收。
- 3D 绽放保留当前版本。修改页面、报告或存储时，避免附带替换动画文件。如需调整动画，先记录基线视频和对应代码版本。
- 作品数据保存在设备或浏览器中。源码 ZIP 只交付工程文件。若需要迁移作品，另行设计导出、导入和隐私处理。

## 7. 验证记录

使用现有锁定依赖运行 `npx expo export --platform all`，Web、Android 和 iOS 的 JS 打包均成功。尚未验证从空目录全量联网安装依赖，也未验证 Android 或 iOS 的原生编译、设备安装与交互。

`npx tsc --noEmit` 报告以下三处问题，交接包保留原始代码。

| 位置 | 类型错误 |
| --- | --- |
| `src/components/home/BottomTabBar.native.tsx:179` | 调用传入 1 个参数，目标类型声明要求 0 个。 |
| `src/components/MandalaBloom3D/MandalaBloom3D.native.tsx:219` | 注册后的绝对定位样式与目标 `ViewStyle` 类型不兼容。 |
| `src/screens/PencilKitDrawingScreen.android.tsx:374` | React Native 的 `ImageProps` 未声明当前使用的 `pointerEvents` 属性。 |
