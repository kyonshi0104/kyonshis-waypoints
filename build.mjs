import * as esbuild from "esbuild";
import { spawn } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const packName = "kyonshis_waypoints";
const noDeploy = process.argv.includes("--no-deploy");
const shouldLaunch = process.argv.includes("--launch");
let launched = false;

const comMojangDir = process.env.APPDATA
  ? path.join(
      process.env.APPDATA,
      "Minecraft Bedrock",
      "users",
      "shared",
      "games",
      "com.mojang"
    )
  : undefined;

const bpDestDir = comMojangDir
  ? path.join(comMojangDir, "development_behavior_packs", packName)
  : undefined;
const rpDestDir = comMojangDir
  ? path.join(comMojangDir, "development_resource_packs", packName)
  : undefined;

function launchMinecraft() {
  spawn("cmd", ["/c", "start", "", "minecraft://"], {
    stdio: "ignore",
    detached: true,
  }).unref();
}

const deployPlugin = {
  name: "deploy-to-minecraft",
  setup(build) {
    build.onEnd((result) => {
      if (result.errors.length > 0 || noDeploy || !bpDestDir || !rpDestDir) return;

      fs.rmSync(bpDestDir, { recursive: true, force: true });
      fs.cpSync("behavior_pack", bpDestDir, { recursive: true });
      console.log(`[Deployed BP] -> ${bpDestDir}`);

      if (fs.existsSync("resource_pack")) {
        fs.rmSync(rpDestDir, { recursive: true, force: true });
        fs.cpSync("resource_pack", rpDestDir, { recursive: true });
        console.log(`[Deployed RP] -> ${rpDestDir}`);
      }

      if (shouldLaunch && !launched) {
        launched = true;
        console.log("[Launch] Starting Minecraft Bedrock Edition...");
        launchMinecraft();
      }
    });
  },
};

const ctx = await esbuild.context({
  entryPoints: ["src/main.ts"],
  outfile: "behavior_pack/scripts/main.js",
  bundle: true,
  format: "esm",
  target: "es2022",
  external: ["@minecraft/server", "@minecraft/server-ui"],
  plugins: [deployPlugin],
});

if (process.argv.includes("--watch")) {
  await ctx.watch();
  console.log("Watching for changes...");
} else {
  await ctx.rebuild();
  await ctx.dispose();
}
