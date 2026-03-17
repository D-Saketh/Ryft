const GROQ_API_KEY = process.env.GROQ_API_KEY;
const GROQ_MODEL = process.env.GROQ_MODEL || "llama-3.1-8b-instant";

const FILE_REVIEW_PROMPT = `You are an expert code reviewer. Review the following file diff from a GitHub pull request.

**File:** {filename}

**Diff:**
\`\`\`
{patch}
\`\`\`

Provide inline review comments for specific lines. Focus on:
- Bugs, logic errors, and potential runtime issues
- Security vulnerabilities
- Performance problems
- Code style and best practices
- Good patterns worth praising

Respond with ONLY a JSON array (no markdown fences, no extra text). Each element:
{
  "line": <line number in the NEW file>,
  "comment": "<review feedback>",
  "severity": "critical" | "warning" | "suggestion" | "praise",
  "category": "understanding" | "quality" | "correctness" | "best_practices"
}

Category guide:
- "understanding": Problem understanding & approach — solution logic, completeness, structure
- "quality": Code quality & design — naming, modularity, separation of concerns, patterns
- "correctness": Correctness & edge cases — error handling, correct output, edge cases
- "best_practices": Best practices — security, performance, no hardcoded values, proper error handling

Rules:
- Only comment on lines that appear in the diff (added or context lines)
- Line numbers must match the NEW file line numbers shown after the + in the diff
- Be concise but helpful
- Every comment MUST include a category
- If the code looks good with no issues, return an empty array []
- Do NOT wrap in markdown code fences`;

const SUMMARY_PROMPT = `You are an expert code reviewer. Based on the following per-file review results from a GitHub PR, generate a summary review with category-wise scoring.

**PR Files and Comments:**
{fileReviews}

Respond with ONLY a JSON object (no markdown fences):
{
  "categoryScores": {
    "understanding": { "score": <1-10>, "remarks": "<brief remark on problem understanding & approach>" },
    "quality": { "score": <1-10>, "remarks": "<brief remark on code quality & design>" },
    "correctness": { "score": <1-10>, "remarks": "<brief remark on correctness & edge cases>" },
    "best_practices": { "score": <1-10>, "remarks": "<brief remark on best practices>" }
  },
  "overallScore": <weighted average: understanding*30 + quality*25 + correctness*25 + best_practices*20, divided by 100, rounded to nearest integer>,
  "summary": "<2-4 sentence overall assessment>",
  "keyFindings": ["<finding 1>", "<finding 2>", ...]
}

Score guide per category: 1-3 = major issues, 4-6 = needs improvement, 7-8 = good with minor suggestions, 9-10 = excellent
The overallScore MUST be the weighted average calculated as described above.`;

/**
 * Call Groq API (OpenAI-compatible, hosts Llama 3 for free).
 */
async function callLLM(prompt, maxTokens = 4096, retries = 3) {
  if (!GROQ_API_KEY) {
    throw new Error("GROQ_API_KEY environment variable is not set");
  }

  for (let attempt = 1; attempt <= retries; attempt++) {
    const res = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${GROQ_API_KEY}`,
      },
      body: JSON.stringify({
        model: GROQ_MODEL,
        messages: [
          { role: "system", content: "You are an expert code reviewer. Always respond with valid JSON only, no markdown fences or extra text." },
          { role: "user", content: prompt },
        ],
        temperature: 0.3,
        max_tokens: maxTokens,
      }),
    });

    if (res.status === 429 && attempt < retries) {
      const retryAfter = parseFloat(res.headers.get("retry-after")) || 35;
      console.log(`  Rate limited, waiting ${retryAfter}s before retry ${attempt + 1}/${retries}...`);
      await new Promise((r) => setTimeout(r, retryAfter * 1000));
      continue;
    }

    if (!res.ok) {
      const errText = await res.text();
      throw new Error(`Groq API error (${res.status}): ${errText}`);
    }

    const data = await res.json();

    if (data.choices[0].finish_reason === "length") {
      console.warn("LLM response was truncated (hit max_tokens)");
    }

    return data.choices[0].message.content.trim();
  }
}

const MAX_PATCH_LINES = 1500;

/**
 * Review a single file's diff with Groq-hosted Llama 3.
 * @returns {Array<{ line: number, comment: string, severity: string }>}
 */
async function reviewFile(filename, patch) {
  // Truncate very large patches to avoid exceeding token limits
  let truncatedPatch = patch;
  const lines = patch.split("\n");
  if (lines.length > MAX_PATCH_LINES) {
    truncatedPatch = lines.slice(0, MAX_PATCH_LINES).join("\n")
      + `\n\n... [truncated: ${lines.length - MAX_PATCH_LINES} lines omitted]`;
    console.log(`    Truncated ${filename} patch from ${lines.length} to ${MAX_PATCH_LINES} lines`);
  }

  // Use function replacers to avoid $ special replacement patterns in patches
  const prompt = FILE_REVIEW_PROMPT
    .replace("{filename}", () => filename)
    .replace("{patch}", () => truncatedPatch);

  try {
    const text = await callLLM(prompt);
    return parseJSON(text, []);
  } catch (err) {
    console.error(`LLM error reviewing ${filename}:`, err.message);
    return [];
  }
}

/**
 * Generate a summary review from all per-file results.
 */
async function generateSummary(fileReviews) {
  let reviewText = fileReviews
    .map(
      (fr) =>
        `**${fr.filename}** (${fr.comments.length} comments):\n${fr.comments.map((c) => `  - [${c.severity}] Line ${c.line}: ${c.comment}`).join("\n")}`
    )
    .join("\n\n");

  // Truncate if review text is too long to avoid exceeding context limits
  if (reviewText.length > 12000) {
    reviewText = reviewText.substring(0, 12000) + "\n\n... [truncated for brevity]";
    console.log("  Summary input truncated to 12000 chars");
  }

  const prompt = SUMMARY_PROMPT.replace("{fileReviews}", () => reviewText);

  try {
    const text = await callLLM(prompt, 2048);
    console.log("  Raw summary response length:", text.length);
    const parsed = parseJSON(text, null);
    if (!parsed || (!parsed.categoryScores && !parsed.summary)) {
      console.error("  Summary parsed but missing expected fields:", JSON.stringify(parsed).substring(0, 200));
      return {
        categoryScores: null,
        overallScore: "N/A",
        summary: "Review completed but summary generation failed.",
        keyFindings: [],
      };
    }
    return parsed;
  } catch (err) {
    console.error("LLM error generating summary:", err.message);
    return {
      categoryScores: null,
      overallScore: "N/A",
      summary: "Review completed but summary generation failed.",
      keyFindings: [],
    };
  }
}

/**
 * Parse JSON from LLM response, stripping markdown fences if present.
 */
function parseJSON(text, fallback) {
  // Strip markdown code fences
  let cleaned = text.replace(/^```(?:json)?\s*\n?/i, "").replace(/\n?```\s*$/, "");
  // Try to extract JSON array or object if there's extra text around it
  const jsonMatch = cleaned.match(/(\[[\s\S]*\]|\{[\s\S]*\})/);
  if (jsonMatch) cleaned = jsonMatch[1];
  try {
    return JSON.parse(cleaned);
  } catch {
    console.error("Failed to parse LLM JSON:", cleaned.substring(0, 300));
    return fallback;
  }
}

module.exports = { reviewFile, generateSummary };
