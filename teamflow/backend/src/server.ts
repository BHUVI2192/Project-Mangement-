import { getEnvConfig, validateEnvOnStartup } from './config/env.js';
import { createApp } from './app.js';

const env = getEnvConfig();
validateEnvOnStartup();

const app = createApp();

app.listen(env.port, () => {
  console.log(`[TeamFlow API] Listening on http://localhost:${env.port} (${env.nodeEnv})`);
});
