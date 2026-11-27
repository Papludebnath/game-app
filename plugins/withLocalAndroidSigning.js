const fs = require('fs');
const path = require('path');
const { withAppBuildGradle } = require('expo/config-plugins');

function replaceOnce(contents, search, replacement, description) {
  if (!contents.includes(search)) {
    throw new Error(`Could not configure local Android signing: missing ${description}.`);
  }
  return contents.replace(search, replacement);
}

module.exports = function withLocalAndroidSigning(config) {
  return withAppBuildGradle(config, (modConfig) => {
    const projectRoot = modConfig.modRequest.projectRoot;
    const credentialsFile = path.join(projectRoot, 'credentials.json');
    if (!fs.existsSync(credentialsFile)) {
      return modConfig;
    }

    const credentials = JSON.parse(fs.readFileSync(credentialsFile, 'utf8'));
    const keystore = credentials.android?.keystore;
    if (
      !keystore?.keystorePath ||
      !keystore.keystorePassword ||
      !keystore.keyAlias ||
      !keystore.keyPassword
    ) {
      throw new Error('Local Android signing credentials are incomplete.');
    }

    const keystorePath = path.resolve(projectRoot, keystore.keystorePath);
    if (!fs.existsSync(keystorePath)) {
      throw new Error('The local Android signing keystore file was not found.');
    }

    let contents = modConfig.modResults.contents;
    if (contents.includes('def localAndroidKeystore = credentialsFile.exists()')) {
      return modConfig;
    }

    contents = replaceOnce(
      contents,
      'def projectRoot = rootDir.getAbsoluteFile().getParentFile().getAbsolutePath()',
      [
        'def projectRoot = rootDir.getAbsoluteFile().getParentFile().getAbsolutePath()',
        'def credentialsFile = new File(projectRoot, "credentials.json")',
        'def localAndroidKeystore = credentialsFile.exists()',
        '    ? new groovy.json.JsonSlurper().parse(credentialsFile)?.android?.keystore',
        '    : null',
      ].join('\n'),
      'the project root declaration',
    );

    contents = replaceOnce(
      contents,
      '    }\n    buildTypes {\n        debug {',
      [
        '        easRelease {',
        '            if (localAndroidKeystore != null) {',
        '                storeFile new File(projectRoot, localAndroidKeystore.keystorePath)',
        '                storePassword localAndroidKeystore.keystorePassword',
        '                keyAlias localAndroidKeystore.keyAlias',
        '                keyPassword localAndroidKeystore.keyPassword',
        '            }',
        '        }',
        '    }',
        '    buildTypes {',
        '        debug {',
      ].join('\n'),
      'the signing config block',
    );

    const releaseBlockStart = contents.indexOf('        release {');
    if (releaseBlockStart < 0) {
      throw new Error('Could not configure local Android signing: missing release build type.');
    }
    const debugSigning = 'signingConfig signingConfigs.debug';
    const releaseSigningIndex = contents.indexOf(debugSigning, releaseBlockStart);
    if (releaseSigningIndex < 0) {
      throw new Error('Could not configure local Android signing: missing release signing config.');
    }
    contents =
      contents.slice(0, releaseSigningIndex) +
      [
        'signingConfig(',
        '                localAndroidKeystore != null',
        '                    ? signingConfigs.easRelease',
        '                    : signingConfigs.debug,',
        '            )',
      ].join('\n') +
      contents.slice(releaseSigningIndex + debugSigning.length);

    modConfig.modResults.contents = contents;
    return modConfig;
  });
};
