import { parseEnv } from "node:util";

// Never forward filesystem or parser messages, which may include private data.
export function teacherBinding(read) {
  let source;
  try {
    source = read(new URL("../.dev.vars", import.meta.url), "utf8");
  } catch (err) {
    if (err.code === "ENOENT")
      return {
        error:
          "Missing .dev.vars next to package.json. In Explorer, show file name extensions and check for an extra .txt suffix.",
      };
    if (["EPERM", "EACCES", "ERR_ACCESS_DENIED"].includes(err.code))
      return {
        error:
          "Access denied to .dev.vars. Check read permissions for your Windows user.",
      };
    if (err.code === "EISDIR")
      return { error: ".dev.vars must be a file, not a folder." };
    return {
      error:
        "Unable to read .dev.vars. Make sure the file is available locally and unlocked.",
    };
  }
  try {
    if (source.includes("\0") || source.includes("\uFFFD")) throw Error();
    const key = parseEnv(source.replace(/^\uFEFF/, "")).OPENAI_API_KEY?.trim();
    return key
      ? { key }
      : {
          error:
            "No nonempty OPENAI_API_KEY entry in .dev.vars. Check the variable name and use one NAME=value per line.",
        };
  } catch {
    return {
      error:
        "Cannot parse .dev.vars. Save it as UTF-8 with one NAME=value per line.",
    };
  }
}
