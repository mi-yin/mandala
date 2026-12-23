# 平板与手机端 UI 适配方案

## 1. 目标与范围

- 覆盖原生端（iOS / Android）的手机与平板，平板支持横竖屏旋转与分屏宽度变化。
- 视觉体系统一到现有的 `mobileTokens` + `responsive` 设计体系，旧页面不再保留写死的大字号/固定尺寸。
- 布局策略：手机单列；平板自适应宽版（内容限宽居中、网格增加列数、宽屏关键页双栏）。
- 不改业务逻辑、存储结构、3D 绽放版本与 Web 端功能；Web 仅随共享样式做必要兼容。

## 2. 现状分析（已探索）

1. **响应式基础不完整**
   - `src/styles/responsive.ts:12` 在模块加载时执行一次 `Dimensions.get('window')`，旋转/分屏后 `widthScale/heightScale/SCREEN_WIDTH` 均不会更新。
   - 仅有 `isCompactPhone/isTallPhone`，没有平板/横屏断点、栅格列数、内容最大宽度等布局指标。
   - `src/styles/mobileTokens.ts:94` 的 `contentMaxWidth: s(430)` 是固定手机宽度。
2. **页面体系割裂**
   - 已迁移到新体系（`ScreenContainer` + `mobileTokens`）：`HomeScreen.native`、`MoodEntryScreen.native`、`PatternRecommendScreen.native`、`ProfileScreen.native`、Android/iOS 绘画页外壳。
   - 仍为旧体系（RN `SafeAreaView` + 写死尺寸）：`LoginScreen`、`SelectPatternScreen`、`GardenScreen` 及三个花园视图、`DeviceScreen`、`HistoryScreen`、`SettingsScreen`、`DataManagementScreen`、`ArtworkDetailScreen`、`FavoriteArtworksScreen`、`UploadPaperArtworkScreen`、`PaperPhotoCorrectionScreen`、`PostMoodScreen`、`TodayFlowerScreen`。
   - 旧页面字号与控件异常偏大（如登录 `brand: 70`、输入框 `height: 74`；选图 `title: 48`、`paddingHorizontal: 42`），在手机窄屏拥挤、在平板又各自 `maxWidth: 680~980` 拉伸，风格与已迁移页面不一致。
   - 所有旧页面使用 RN `SafeAreaView`，未处理横屏刘海/圆角的左右安全区。
3. **平板布局缺失**
   - 所有网格固定 2 列（`width: '47%'/'48%'`，如 `SelectPatternStyles.ts:63`、`HistoryScreen.tsx:254`、`PatternRecommendScreen.native.tsx:395`），平板横屏空间大量浪费。
   - `HomeScreen.native` 等虽有限宽，但 `ScreenContainer` 只有 430 宽度；旧页面则在 768~1024 宽度下铺满。
   - 绘画页 `canvasSize = min(screenWidth-16, screenHeight-450)`（`PencilKitDrawingScreen.ios.tsx:72`、`.android.tsx:105`），平板横屏下画布与工具栏上下堆叠，空间利用差，且未居中限宽。
4. **方向配置**
   - `app.json:6` 为 `"orientation": "portrait"`；`android/app/src/main/AndroidManifest.xml:25` 锁定 `screenOrientation="portrait"`。
   - `ios/mandala/Info.plist` 已为 iPad 开放四方向且 `UIRequiresFullScreen=false`，iPhone 仅竖屏。
5. **已知类型错误**（`docs/HANDOVER.md` 第 7 节）：`BottomTabBar.native.tsx:179`、`MandalaBloom3D.native.tsx:219`、`PencilKitDrawingScreen.android.tsx:374`，会阻塞 `tsc --noEmit` 验证。

## 3. 具体改动

### 3.1 响应式基础（新增/重构）

- **`src/styles/responsive.ts`**（保留现有 `s/vs/fs/ms/wp/hp/clamp/widthScale` 导出，避免大面积破坏调用）：
  - 新增纯函数 `getResponsiveLayout(width, height): ResponsiveLayout` 与 Hook `useResponsiveLayout(): ResponsiveLayout`（内部用 `useWindowDimensions()` + `useMemo`，旋转/分屏自动重渲染）。
  - 断点：`isTablet = Math.min(width, height) >= 600`；`isLandscape = width > height`；保留 `isCompactPhone`。
  - 指标字段（取值在 Hook 内计算，不写死在组件）：
    - `width/height/isTablet/isLandscape/isCompactPhone`
    - `contentMaxWidth`：手机 430；平板竖屏 `min(width-64, 720)`；平板横屏 `min(width-96, 960)`
    - `contentPadding`：手机 22；平板竖屏 32；平板横屏 40
    - `gridColumns`：手机 2；平板竖屏 3；平板横屏 4
    - `gridGap`：手机 12；平板 18
    - `tabBarHeight/buttonHeight/topBarHeight/sectionGap` 等布局令牌
    - `scale/fontScale`：手机沿用现有 0.88~1.08 限幅；平板在现有字号基础上小幅提升（标题/正文不随宽度无限放大）
  - `s/vs/fs/ms` 改为按当前窗口实时计算（不再依赖模块顶层常量），但组件中与布局强相关的数值（宽度、列数、画布尺寸、导航高度）统一走 `useResponsiveLayout()`。
- **`src/styles/mobileTokens.ts`**：保留颜色与排版令牌；补充平板可用的语义令牌（如 `touchTarget`、`compactIconButton`），去除对固定 `contentMaxWidth` 的唯一依赖。
- **`src/components/layout/ScreenContainer.tsx`**：
  - 接入 `useResponsiveLayout()` 计算 `maxWidth` 与水平内边距；默认安全区 edges 扩为 `['top','bottom','left','right']`，兼容横屏刘海。
  - 新增可选属性 `wide?: boolean`（使用更宽的内容上限，用于详情/设置等）与 `fullWidth?: boolean`（背景/画布类页面铺满），默认行为保持不变。
- **`src/components/home/BottomTabBar.native.tsx`**：
  - 宽度/内边距/图标尺寸跟随布局 Hook；平板下限制在内容最大宽度内居中；顺带修复第 179 行 `tab.icon` 参数类型错误。
- **`src/screens/PatternRecommendScreen.native.tsx`、`MoodEntryScreen.native.tsx`、`ProfileScreen.native.tsx`、`HomeScreen.native.tsx`**：
  - 网格卡片宽度改由 `(contentWidth - gap*(columns-1)) / columns` 计算，平板显示 3/4 列；
  - 卡片、按钮固定 `maxWidth: s(...)` 在平板改为内容区自适应（按钮保留合理上限）；
  - `HomeScreen.native` 平板下内容宽度跟随 `ScreenContainer` 新上限，背景图保持铺满。

### 3.2 旧页面统一迁移（逐页）

统一做法：去掉 RN `SafeAreaView`，改用 `ScreenContainer` + `ScrollView`；把写死的字号/间距/圆角/控件高度替换为 `mobileTypography/mobileSpacing/mobileRadius/mobileLayout` + `useResponsiveLayout()`；模块级 `StyleSheet.create` 中依赖屏幕宽度的样式改为 `useMemo(() => createStyles(layout), [layout])` 或在 JSX 内联动态值，确保旋转后即时重排。可复用的共享样式文件（`loginStyles.ts`、`SelectPatternStyles.ts` 等）改为导出工厂函数 `createXxxStyles(layout)`，组件内调用。

| 页面/文件 | 迁移与平板适配要点 |
| --- | --- |
| `src/screens/LoginScreen.tsx` + `src/styles/loginStyles.ts` | 表单在平板居中限宽 460；`brand` 字号从 70 收到令牌范围；输入框/按钮高度改 `mobileLayout`；支持横屏滚动与左右安全区。 |
| `src/screens/SelectPatternScreen.tsx` + `src/styles/SelectPatternStyles.ts` | 标题 48→`pageTitle`；内容宽度由布局决定；网格 2/3/4 列；底部三项导航全宽但内部与内容对齐并加底部安全区；卡片徽标/间距令牌化。 |
| `src/screens/Garden/GardenScreen.tsx` + `TimeGardenView.tsx`、`EmotionGardenView.tsx`、`ColorGardenView.tsx` | 顶栏、底部三 Tab 高度/宽度令牌化并处理底部/左右安全区；时间线内容限宽居中，缩略图尺寸令牌化；情绪 2×2 网格在横屏平板限制高度并居中；色彩网格按宽度换行/列数适配，避免窄屏文字溢出。 |
| `src/screens/DeviceScreen.tsx` | 根容器改 `ScreenContainer`；内容吸附 `contentMaxWidth`；设备示意图中的固定宽度（230/150/126）改为按容器宽度比例/上限；快捷卡片与连接按钮令牌化。 |
| `src/screens/HistoryScreen.tsx` | 草稿网格 2/3/4 列；`previewBox` 固定 `height: 270` 改 `aspectRatio`；底部导航令牌化 + 安全区；空态字号令牌化。 |
| `src/screens/SettingsScreen.tsx` | 根容器与内容宽度改响应式（上限约 720~760）；行高、图标、按钮、弹层令牌化；平板保持单列居中，横屏可滚动。 |
| `src/screens/DataManagementScreen.tsx` | 同上，复用响应式内容宽度与令牌；列表行/统计卡片按宽度自适应。 |
| `src/screens/ArtworkDetailScreen.tsx` | 根容器改响应式；手机单列；平板横屏（宽 ≥ 900）使用双栏：左侧作品主图/3D 花（上限约 420），右侧信息卡片与操作区；竖屏平板单列但内容上限放宽；标签/操作按钮换行不溢出。 |
| `src/screens/FavoriteArtworksScreen.tsx` | 收藏网格 2/3/4 列；卡片 `aspectRatio` 自适应；空态按钮限宽；内容限宽。 |
| `src/screens/UploadPaperArtworkScreen.tsx` | 内容限宽约 640 居中；按钮/说明令牌化；安全区。 |
| `src/screens/PaperPhotoCorrectionScreen.tsx` | 内容限宽约 720；舞台保持 `aspectRatio` + `onLayout` 记录尺寸（旋转后自动重算四角坐标基准）；四角控制点与底部操作按钮令牌化，窄屏允许换行；保持拖拽坐标换算使用容器内坐标。 |
| `src/screens/PostMoodScreen.tsx` | 内容限宽约 560；情绪选项网格按列数计算宽度（手机 3 列、平板 4~5 列），不再依赖 `minWidth: 145` 硬撑；令牌化。 |
| `src/screens/TodayFlowerScreen.tsx` | 内容限宽约 720；3D 花容器尺寸由布局计算（手机约 0.8 宽，平板上限约 460）并居中；按钮/信息区令牌化。 |
| `src/screens/PencilKitDrawingScreen.ios.tsx`、`.android.tsx` | 根容器改 `ScreenContainer`（含左右安全区）；画布尺寸由可用区域计算并居中：手机保持当前上下布局；平板竖屏放大画布上限；平板横屏采用「画布左侧 + 工具面板/撤销重做右侧」横向布局（面板固定约 280~300 宽）。Android 拖拽仍基于 `locationX/pageX` 画布内坐标，保持正确；iOS 仅调整容器尺寸与布局，不改 PencilKit 调用。顺带修复 `.android.tsx:374` 的 `pointerEvents` 类型问题。 |
| `src/components/PatternDraftColorPicker.tsx`、`src/components/BloomMandalaAnimation.tsx`、`src/components/MandalaBloom3D/MandalaBloom3D.native.tsx` | 检查并替换固定像素尺寸为响应式/容器自适应；色板换行不溢出；修复 `MandalaBloom3D.native.tsx:219` 样式类型错误。 |

> 共享页面（同时供 Web 使用）通过响应式工具统一适配：Web 宽屏仍得到较宽内容（沿用 `contentMaxWidth` 上限），不删除现有 Web 逻辑。

### 3.3 方向与配置

- `app.json`：`"orientation": "portrait"` 改为 `"default"`，允许原生端旋转。
- `android/app/src/main/AndroidManifest.xml`：移除 `MainActivity` 的 `android:screenOrientation="portrait"`（`configChanges` 已包含 orientation/screenSize）。
- `ios/mandala/Info.plist`：保持现状（iPad 四方向、`UIRequiresFullScreen=false`、iPhone 竖屏）。
- 所有页面补充横屏时的左右安全区与底部安全区处理（由 `ScreenContainer`/底部栏统一承担）。

## 4. 假设与决策

- 不引入新依赖，仅使用 `react-native` 自带 `useWindowDimensions`、`StyleSheet` 与已安装的 `react-native-safe-area-context`。
- 平板判定采用 `min(width, height) >= 600dp`（覆盖 Android sw600dp 与 iPad）。
- 保留现有视觉语言（主色 `#18B7AA`、浅色背景、Noto Serif SC 字体、圆角卡片）；改造以统一尺寸体系与布局为主，不重做视觉稿。
- Web 端不做独立重设计，仅共享响应式基础与样式兼容。
- Windows 环境无法本地编译 iOS 原生代码，iOS 以代码审查 + 类型检查为主，Android/Web 做运行冒烟。

## 5. 实施顺序

1. 响应式基础：`responsive.ts` 指标与 Hook、`mobileTokens.ts`、`ScreenContainer`、`BottomTabBar`。
2. 已迁移的 4 个 `.native` 页面接入平板列数与宽度。
3. 旧页面按「登录/选图/历史/推荐周边 → 花园 → 设置/数据管理/收藏/详情 → 上传/校正/后心情/今日花 → 绘画页」分批迁移。
4. 方向配置与类型错误修复。
5. 按验证清单回归。

## 6. 验证

1. **类型检查**：`npx tsc --noEmit` 无错误（含修复 3 个既有类型错误）。
2. **导出验证**：`npx expo export --platform all` 打包通过。
3. **运行冒烟**：`npm run web` 检查共享页面流程；如有 Android 模拟器/真机，`npm run android` 验证目标尺寸。
4. **设备矩阵**（原生）：
   - 手机竖屏：360×740、390×844、430×932——无横向溢出、文字不截断、底部栏不被手势条遮挡。
   - 手机横屏（Android 旋转后）：登录、选图、花园、详情、绘画页安全区正确。
   - 平板竖屏：768×1024、800×1280——网格 3 列、内容居中不过窄、字号与控件不过大。
   - 平板横屏：1024×768、1280×800——网格 4 列、作品详情双栏、绘画页左右布局，旋转后布局即时重排。
5. **交互专项**：
   - Android 绘画页旋转后笔迹坐标正确、撤销/重做/保存正常。
   - 纸质照片校正页旋转后四角位置与拖拽坐标正确。
   - 各页面从顶部到底部完整滚动，弹窗/底部栏不遮挡操作按钮。
