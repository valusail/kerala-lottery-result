# Kerala Results

Expo SDK 58、React Native 0.88、React 19.3 和 TypeScript 脚手架。保留四个 Tab 和独立详情页。页面只显示 `test-页面名`，启动时不发送业务请求。

## 本地启动

使用 Node 24 和 pnpm 12.18.0。已有 pnpm 安装目录时不要混用 npm 或 Yarn。

```bash
pnpm install --frozen-lockfile
pnpm exec expo start --web --port 8082
```

在浏览器打开 [http://localhost:8082/](http://localhost:8082/)。切换环境或更新 Metro 配置后重启服务，需要重建缓存时在启动命令末尾添加 `--clear`。常用命令为 `pnpm start`、`pnpm web`、`pnpm android`、`pnpm ios`。

| 路由           | 页面正文           | 操作             |
| -------------- | ------------------ | ---------------- |
| `/`            | `test-index`       | 点击文字进入详情 |
| `/history`     | `test-history`     | History 标签     |
| `/check`       | `test-check`       | Check 标签       |
| `/settings`    | `test-settings`    | Settings 标签    |
| `/draw-detail` | `test-draw-detail` | 点击文字回到首页 |

## 环境与网络

| 环境        | 默认网关                         | 配置来源                                               |
| ----------- | -------------------------------- | ------------------------------------------------------ |
| development | `https://test-lt-gw.dream22.dev` | `.env.development`，可在 `.env.development.local` 覆盖 |
| test        | `https://test-lt-gw.dream22.dev` | `eas.json` 的 `build.test.env`                         |
| pre         | 未配置                           | `eas.json` 的 `build.pre.env`                          |
| prod        | 未配置                           | `eas.json` 的 `build.prod.env`                         |

网关变量是 `EXPO_PUBLIC_API_BASE_URL`。测试 Web 和本地测试 APK 可通过同名终端环境变量覆盖地址。生产 Web 只读取生产配置。开发和 test 暂借测试网关，接入独立服务时分别替换。`EXPO_PUBLIC_*` 的内容会出现在客户端，不得放入密钥。

端点函数通过 `src/api/client.ts` 导出的 `request<T>` 发请求，DTO 放在 `src/api/ts/`。传入相对路径、方法、查询参数、请求体或取消信号，返回 `ApiResult<T>`。Apifox 业务成功码是字符串 `'0000'`，业务失败和传输失败会分别抛出可识别的 `RequestError`。未配置网关时只在发起请求时报告配置错误。

本机 HTTP Web 开发走 Metro 的 `/_kerala_gateway` 同源代理，原生客户端和静态 Web 直接访问配置的地址。正式 Web 服务需允许对应浏览器来源。

## 构建

| 环境 | Android                   | iOS                   | Web                   |
| ---- | ------------------------- | --------------------- | --------------------- |
| test | `pnpm build:test:android` | `pnpm build:test:ios` | `pnpm build:test:web` |
| pre  | `pnpm build:pre:android`  | `pnpm build:pre:ios`  | —                     |
| prod | `pnpm build:prod:android` | `pnpm build:prod:ios` | `pnpm build:prod:web` |

- **本地 Android 测试包**运行 `pnpm build:test:local:android`。需要配置 JDK 和 Android SDK。输出 `dist/keralaLotteryTest.apk`，使用开发签名，仅此命令启用 vConsole。
- **云端原生构建**使用上表的 Android 和 iOS 命令，交互选择 patch、minor、major 或手动版本。脚本同步修改 `app.json` 和 `package.json` 后调用 EAS。首次使用前需关联独立 EAS 项目并配置签名。当前包标识 `com.example.keralalotteryapp` 供开发验证。
- **静态 Web** 输出到 `dist/web/test` 或 `dist/web/prod`。默认部署路径与输出目录相同。部署到站点根目录时运行 `EXPO_WEB_BASE_URL=/ pnpm build:test:web`，生产环境对应改用 `build:prod:web`。
- **测试站点发布**需显式设置 `KERALA_PAGES_PROJECT` 和 `KERALA_PAGES_BRANCH`，再运行 `pnpm pages:deploy:test`。命令会重新构建并实际发布至指定 Cloudflare Pages 项目。

## 开发检查

```bash
pnpm typecheck
pnpm lint
pnpm format:check
pnpm exec expo export --platform android --output-dir dist/android
pnpm exec expo export --platform ios --output-dir dist/ios
```

工程规范见 [AGENT.md](AGENT.md)，修改边界和验证记录见[维护文档](docs/maintenance/README.md)。
