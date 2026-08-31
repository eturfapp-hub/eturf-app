const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);

// Exclude native Android Gradle build directories in node_modules
// that get cleaned/rebuilt to prevent Metro watcher from throwing ENOENT.
config.resolver.blockList = [
  ...config.resolver.blockList,
  /node_modules[/\\]expo-modules-autolinking[/\\]android[/\\]/,
  /node_modules[/\\]expo-modules-core[/\\]expo-module-gradle-plugin[/\\]/,
];

module.exports = config;
