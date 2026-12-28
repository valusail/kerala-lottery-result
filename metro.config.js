const path = require('node:path');
const { getDefaultConfig } = require('expo/metro-config');

const { withGatewayProxy } = require('./scripts/metro-gateway-proxy');

const config = getDefaultConfig(__dirname);
const enableVConsole = process.env.EXPO_PUBLIC_ENABLE_VCONSOLE === '1';
const stub = path.resolve(__dirname, 'src/components/VConsoleStub.tsx');

// 调试面板只打入本地 Android 测试包，原生自动链接由 react-native.config.js 同步控制。
config.resolver.resolveRequest = (context, moduleName, platform) => {
  if (moduleName === 'react-native-vconsole' && (!enableVConsole || platform !== 'android')) {
    return { type: 'sourceFile', filePath: stub };
  }
  return context.resolveRequest(context, moduleName, platform);
};

const enhanceMiddleware = config.server.enhanceMiddleware;
config.server.enhanceMiddleware = (middleware, server) =>
  withGatewayProxy(enhanceMiddleware?.(middleware, server) ?? middleware);

module.exports = config;
