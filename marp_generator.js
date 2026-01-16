import * as path from "path";

import { marpCli } from "@marp-team/marp-cli";
import { readdir, lstat, unlink, cp } from "fs/promises";

const DEFAULT_OPTIONS = {
  inputDirectory: null,
  outputDirectory: null,
  generatePDFs: false,
};

async function getFiles(inputDirectory) {
  const fileMap = {};
  const files = await readdir(inputDirectory);
  const markdownFiles = files.filter((file) => file.endsWith(".md"));
  markdownFiles.forEach((file) => {
    fileMap[file.slice(0, -3)] = path.join(inputDirectory, file);
  });
  return fileMap;
}

async function clearFiles(directory) {
  try {
    const files = await readdir(directory);
    for (const file of files) {
      const filePath = path.join(directory, file);
      const stat = await lstat(filePath);
      if (stat.isFile()) {
        await unlink(filePath);
      }
    }
  } catch (err) {
    console.error("Error clearing files:", err);
  }
}

async function copyDir(src, dest) {
  try {
    await cp(src, dest, { recursive: true });
    console.log("Directory copied successfully!");
  } catch (err) {
    console.error("Error copying directory:", err);
  }
}

const marpGenerator = async (optionsIn = {}) => {
  const options = { ...DEFAULT_OPTIONS, ...optionsIn };
  if (!options.inputDirectory || !options.outputDirectory) {
    throw new Error("inputDirectory and outputDirectory are required options.");
  }

  const files = await getFiles(options.inputDirectory);
  await clearFiles(options.outputDirectory);
  for (const [name, filePath] of Object.entries(files)) {
    if (name[0] === "_") {
      continue;
    }

    const getMarpArgs = (fileType) => [
      filePath,
      `--${fileType}`,
      "--allow-local-files",
      "-o",
      path.join(options.outputDirectory, `${name}.${fileType}`),
    ];

    // export as PDF
    if (options.generatePDFs) {
      await marpCli(getMarpArgs("pdf"));
    }

    // export as HTML
    await marpCli(getMarpArgs("html"));

    // copy asset directory
    await copyDir(
      path.join(options.inputDirectory, "assets"),
      path.join(options.outputDirectory, "assets")
    );
  }
};

export default marpGenerator;
