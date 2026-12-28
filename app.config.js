/** 动态 Web 部署前缀；移动端和本地 Web 开发沿用 app.json。 */
module.exports = ({ config }) => {
  const configuredBaseUrl = process.env.EXPO_WEB_BASE_URL?.trim();
  const baseUrl = configuredBaseUrl ? `/${configuredBaseUrl.replace(/^\/+|\/+$/g, '')}` : undefined;

  return {
    ...config,
    experiments: {
      ...config.experiments,
      ...(baseUrl ? { baseUrl } : {}),
    },
  };
};
