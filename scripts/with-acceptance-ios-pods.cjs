const { withPodfileProperties } = require('expo/config-plugins');

// Match Codemagic's targeted modular headers without editing generated Ruby.
// This plugin is enabled only for the staging acceptance build.
module.exports = (config) => withPodfileProperties(config, (mod) => {
  const pods = JSON.parse(mod.modResults['apple.extraPods'] || '[]');
  for (const name of ['GoogleUtilities', 'RecaptchaInterop', 'AppCheckCore']) {
    const existing = pods.find((pod) => pod.name === name);
    if (existing) existing.modular_headers = true;
    else pods.push({ name, modular_headers: true });
  }
  mod.modResults['apple.extraPods'] = JSON.stringify(pods);
  return mod;
});
