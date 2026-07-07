import path from "node:path";
import { fileURLToPath } from "node:url";

import { config } from "dotenv";

import { createApp } from "./app.js";
import { createAssistantService } from "./assistant.js";
import { loadConfig } from "./config.js";

config({ quiet: true });

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const projectRoot = path.resolve(__dirname, "..");

const appConfig = loadConfig(process.env, projectRoot);
const assistant = createAssistantService(appConfig.openai);
const app = createApp({ config: appConfig, assistant });

app.listen(appConfig.port, () => {
  console.log(`Voice Chat Widget listening on http://localhost:${appConfig.port}`);
});
