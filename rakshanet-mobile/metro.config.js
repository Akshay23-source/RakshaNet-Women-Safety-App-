const { getDefaultConfig } = require('expo/metro-config');
const path = require('path');

const config = getDefaultConfig(__dirname);

// Polyfill Node built-ins for react-native-svg and similar packages
// that import 'buffer' directly in their source.
const bufferPath = path.resolve(__dirname, 'node_modules/buffer');

config.resolver.extraNodeModules = {
  ...config.resolver.extraNodeModules,
  buffer: bufferPath,
};

// Also handle via resolveRequest for packages that bypass extraNodeModules
const originalResolveRequest = config.resolver.resolveRequest;
config.resolver.resolveRequest = (context, moduleName, platform) => {
  if (moduleName === 'buffer') {
    return {
      filePath: path.join(bufferPath, 'index.js'),
      type: 'sourceFile',
    };
  }
  if (originalResolveRequest) {
    return originalResolveRequest(context, moduleName, platform);
  }
  return context.resolveRequest(context, moduleName, platform);
};

module.exports = config;
