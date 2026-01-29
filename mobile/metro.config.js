const { getDefaultConfig } = require('expo/metro-config');
const path = require('path');

const config = getDefaultConfig(__dirname);

// Add the shared folder to watch
const sharedPath = path.resolve(__dirname, '../shared');
config.watchFolders = [sharedPath];

// Allow importing from shared folder
config.resolver.nodeModulesPaths = [
  path.resolve(__dirname, 'node_modules'),
  path.resolve(__dirname, '../shared'),
];

module.exports = config;
