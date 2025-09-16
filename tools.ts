import { generateText } from "ai";
import { google } from "@ai-sdk/google";
import { execSync } from "node:child_process";

/**
 * Generates a commit message based on a code diff or description.
 */
export async function generateCommitMessage(diff: string): Promise<string> {
  const { text } = await generateText({
    model: google("models/gemini-2.5-flash"),
    prompt: `You are an expert software engineer. Write a clear, concise, and conventional commit message for the following code changes:\n\n${diff}\n\nCommit message:`,
  });
  return text.trim();
}

/**
 * Generates a markdown file (e.g., summary, changelog, or documentation) based on input.
 */
export async function generateMarkdownFile(content: string, type: string = "summary"): Promise<string> {
  const { text } = await generateText({
    model: google("models/gemini-2.5-flash"),
    prompt: `You are an AI agent that generates well-formatted markdown files. Create a ${type} in markdown format for the following content:\n\n${content}\n\nMarkdown:`,
  });
  return text.trim();
}

/**
 * Gets the unstaged git diff (what will be committed).
 */
function getGitDiff(): string {
  try {
    // Get unstaged and staged changes
    return execSync("git diff HEAD", { encoding: "utf8" });
  } catch (e) {
    return "No git diff available.";
  }
}

/**
 * Runs a shell command and returns stdout.
 */
function run(cmd: string): string {
  try {
    return execSync(cmd, { encoding: "utf8", stdio: "pipe" });
  } catch (e: any) {
    console.error(`Error running "${cmd}":`, e.message);
    return "";
  }
}

async function main() {
  // 1. Add all changes
  run("git add .");

  // 2. Get the diff to generate commit message
  const diff = getGitDiff();

  if (!diff.trim()) {
    console.log("No changes found to commit.");
    return;
  }

  // 3. Generate commit message and changelog
  const commitMsg = await generateCommitMessage(diff);
  console.log("Commit Message:", commitMsg);

  const markdown = await generateMarkdownFile(diff, "changelog");
  console.log("Markdown File:\n", markdown);

  // 4. Commit
  run(`git commit -m "${commitMsg.replace(/"/g, '\\"')}"`);

  // 5. Push to current branch
  const branch = run("git rev-parse --abbrev-ref HEAD").trim();
  if (branch) {
    run(`git push origin ${branch}`);
    console.log(`Pushed to origin/${branch}`);
  } else {
    console.log("Could not determine current branch. Push skipped.");
  }
}

main();