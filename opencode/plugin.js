// opencode plugin for i-have-adhd.
//
// Uses the `config` hook to do three things, all sourced from the one canonical
// skills/i-have-adhd/SKILL.md so nothing drifts:
//
//   1. registers the packaged skills/ dir so opencode's native skill tool finds it
//   2. registers the /i-have-adhd command
//   3. if the user opted in with a flag file, appends SKILL.md to instructions
//
// Never throws: a broken read here would take the whole session down, so every
// step is guarded and failure just means one less feature.

import fs from "node:fs"
import os from "node:os"
import path from "node:path"
import { fileURLToPath } from "node:url"

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..")
const skillsDir = path.join(root, "skills")
const skillFile = path.join(skillsDir, "i-have-adhd", "SKILL.md")

const configDir =
  process.env.OPENCODE_CONFIG_DIR ||
  path.join(process.env.XDG_CONFIG_HOME || path.join(os.homedir(), ".config"), "opencode")
const alwaysOnFlag = path.join(configDir, ".i-have-adhd-always")

// SKILL.md minus its YAML frontmatter block.
function skillBody() {
  return fs.readFileSync(skillFile, "utf8").replace(/^---\r?\n[\s\S]*?\r?\n---\r?\n/, "")
}

export const IHaveADHD = async () => ({
  config: async (config) => {
    try {
      config.skills ??= {}
      config.skills.paths ??= []
      if (!config.skills.paths.includes(skillsDir)) config.skills.paths.push(skillsDir)

      config.command ??= {}
      config.command["i-have-adhd"] ??= {
        description: "ADHD-friendly output: action-first, numbered steps, no preamble or closers.",
        template: `${skillBody()}\n\n$ARGUMENTS`,
      }

      if (fs.existsSync(alwaysOnFlag)) {
        config.instructions ??= []
        if (!config.instructions.includes(skillFile)) config.instructions.push(skillFile)
      }
    } catch {
      // ponytail: silent, a plugin config error should never block startup
    }
  },
})

export default IHaveADHD
