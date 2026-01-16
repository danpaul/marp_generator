import * as path from "path";
import { fileURLToPath } from "url";
import { access, readdir, stat, mkdir } from "fs/promises";
import { constants } from "fs";
import { strict as assert } from "assert";
import marpGenerator from "../src/marpGenerator.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const TEST_INPUT_DIR = path.join(__dirname, "presentations");
const TEST_OUTPUT_DIR = path.join(__dirname, "output");

// Helper function to check if file exists
async function fileExists(filePath) {
  try {
    await access(filePath, constants.F_OK);
    return true;
  } catch {
    return false;
  }
}

// Helper function to check if file is not empty
async function isFileNotEmpty(filePath) {
  try {
    const stats = await stat(filePath);
    return stats.size > 0;
  } catch {
    return false;
  }
}

async function runTests() {
  console.log("Starting marpGenerator tests...\n");

  // Ensure output directory exists
  await mkdir(TEST_OUTPUT_DIR, { recursive: true });

  try {
    // Test 1: HTML generation
    console.log("Test 1: Testing HTML generation...");
    await marpGenerator({
      inputDirectory: TEST_INPUT_DIR,
      outputDirectory: TEST_OUTPUT_DIR,
      generatePDFs: false,
    });

    // Verify HTML files were created
    const htmlFiles = await readdir(TEST_OUTPUT_DIR);
    const htmlFileNames = htmlFiles.filter((file) => file.endsWith(".html"));
    
    assert.ok(htmlFileNames.length > 0, "No HTML files were generated");
    console.log(`✓ Generated ${htmlFileNames.length} HTML file(s)`);

    // Verify each HTML file exists and is not empty
    for (const htmlFile of htmlFileNames) {
      const htmlPath = path.join(TEST_OUTPUT_DIR, htmlFile);
      const exists = await fileExists(htmlPath);
      assert.ok(exists, `HTML file ${htmlFile} should exist`);
      
      const notEmpty = await isFileNotEmpty(htmlPath);
      assert.ok(notEmpty, `HTML file ${htmlFile} should not be empty`);
      
      console.log(`  ✓ ${htmlFile} exists and is not empty`);
    }

    // Verify assets directory was copied
    const assetsPath = path.join(TEST_OUTPUT_DIR, "assets");
    const assetsExist = await fileExists(assetsPath);
    assert.ok(assetsExist, "Assets directory should be copied");
    console.log("  ✓ Assets directory was copied");

    // Test 2: PDF generation
    console.log("\nTest 2: Testing PDF generation...");
    await marpGenerator({
      inputDirectory: TEST_INPUT_DIR,
      outputDirectory: TEST_OUTPUT_DIR,
      generatePDFs: true,
    });

    // Verify PDF files were created
    const pdfFiles = await readdir(TEST_OUTPUT_DIR);
    const pdfFileNames = pdfFiles.filter((file) => file.endsWith(".pdf"));
    
    assert.ok(pdfFileNames.length > 0, "No PDF files were generated");
    console.log(`✓ Generated ${pdfFileNames.length} PDF file(s)`);

    // Verify each PDF file exists and is not empty
    for (const pdfFile of pdfFileNames) {
      const pdfPath = path.join(TEST_OUTPUT_DIR, pdfFile);
      const exists = await fileExists(pdfPath);
      assert.ok(exists, `PDF file ${pdfFile} should exist`);
      
      const notEmpty = await isFileNotEmpty(pdfPath);
      assert.ok(notEmpty, `PDF file ${pdfFile} should not be empty`);
      
      console.log(`  ✓ ${pdfFile} exists and is not empty`);
    }

    // Verify HTML files still exist after PDF generation
    const allFiles = await readdir(TEST_OUTPUT_DIR);
    const htmlFilesAfterPdf = allFiles.filter((file) => file.endsWith(".html"));
    assert.ok(htmlFilesAfterPdf.length > 0, "HTML files should still exist after PDF generation");
    console.log("  ✓ HTML files still exist after PDF generation");

    // Test 3: Verify file count matches input files (excluding files starting with _)
    console.log("\nTest 3: Verifying file count...");
    const inputFiles = await readdir(TEST_INPUT_DIR);
    const markdownFiles = inputFiles.filter(
      (file) => file.endsWith(".md") && !file.startsWith("_")
    );
    
    const outputHtmlFiles = allFiles.filter((file) => file.endsWith(".html"));
    assert.strictEqual(
      outputHtmlFiles.length,
      markdownFiles.length,
      `Number of HTML files (${outputHtmlFiles.length}) should match number of markdown files (${markdownFiles.length})`
    );
    console.log(`✓ File count matches: ${markdownFiles.length} markdown files → ${outputHtmlFiles.length} HTML files`);

    if (pdfFileNames.length > 0) {
      assert.strictEqual(
        pdfFileNames.length,
        markdownFiles.length,
        `Number of PDF files (${pdfFileNames.length}) should match number of markdown files (${markdownFiles.length})`
      );
      console.log(`✓ File count matches: ${markdownFiles.length} markdown files → ${pdfFileNames.length} PDF files`);
    }

    console.log("\n✅ All tests passed!");

  } catch (error) {
    console.error("\n❌ Test failed:", error.message);
    console.error(error.stack);
    process.exit(1);
  }
}

// Run the tests
runTests();
