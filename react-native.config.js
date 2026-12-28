const isVConsoleEnabled = process.env.EXPO_PUBLIC_ENABLE_VCONSOLE === '1';

module.exports = {
  dependencies: {
    'react-native-vconsole': {
      platforms: {
        ...(isVConsoleEnabled ? {} : { android: null }),
        ios: null,
      },
    },
  },
};
