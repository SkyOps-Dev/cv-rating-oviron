import { buildAnalysisPrompt } from "./src/prompt.js";
import * as pdfjsLib from "https://cdn.jsdelivr.net/npm/pdfjs-dist@4.5.136/build/pdf.min.mjs";

pdfjsLib.GlobalWorkerOptions.workerSrc =
  "https://cdn.jsdelivr.net/npm/pdfjs-dist@4.5.136/build/pdf.worker.min.mjs";

const form = document.querySelector("#analyzer-form");
const resultCard = document.querySelector("#result-card");
const resultStatus = document.querySelector("#result-status");
const resultBody = document.querySelector("#result-body");
const submitButton = document.querySelector("#analyze-button");

function setStatus(text, isError = false) {
  resultStatus.textContent = text;
  resultStatus.className = isError ? "status error" : "status";
}

async function readPdfText(file) {
  const bytes = await file.arrayBuffer();
  const pdf = await pdfjsLib.getDocument({ data: bytes }).promise;

  const pages = [];
  for (let pageNumber = 1; pageNumber <= pdf.numPages; pageNumber += 1) {
    const page = await pdf.getPage(pageNumber);
    const content = await page.getTextContent();
    const text = content.items.map((item) => item.str).join(" ");
    pages.push(text);
  }

  return pages.join("\n").replace(/\s+/g, " ").trim();
}

function getResponseText(responseJson) {
  if (typeof responseJson.output_text === "string" && responseJson.output_text.trim()) {
    return responseJson.output_text.trim();
  }

  const parts = [];
  for (const output of responseJson.output || []) {
    for (const content of output.content || []) {
      if (content.type === "output_text" && content.text) {
        parts.push(content.text);
      }
    }
  }
  return parts.join("\n").trim();
}

function renderResult(result) {
  const scoreClass = result.score >= 70 ? "good" : result.score >= 50 ? "mid" : "bad";

  resultBody.innerHTML = `
    <div class="score-wrap">
      <p class="label">Fit Score</p>
      <p class="score ${scoreClass}">${result.score}/100</p>
      <p class="summary">${result.summary}</p>
    </div>
    <div class="columns">
      <section>
        <h3>Strengths</h3>
        <ul>${result.strengths.map((v) => `<li>${v}</li>`).join("")}</ul>
      </section>
      <section>
        <h3>Gaps</h3>
        <ul>${result.gaps.map((v) => `<li>${v}</li>`).join("")}</ul>
      </section>
      <section>
        <h3>Suggestions</h3>
        <ul>${result.suggestions.map((v) => `<li>${v}</li>`).join("")}</ul>
      </section>
    </div>
  `;
}

form.addEventListener("submit", async (event) => {
  event.preventDefault();

  const apiKey = document.querySelector("#api-key").value.trim();
  const model = document.querySelector("#model").value.trim() || "gpt-4.1-mini";
  const position = document.querySelector("#position").value.trim();
  const cvFile = document.querySelector("#cv-file").files?.[0];

  resultCard.hidden = false;
  resultBody.innerHTML = "";

  if (!apiKey) {
    setStatus("Please provide an API key.", true);
    return;
  }

  if (!position) {
    setStatus("Please provide the target position description.", true);
    return;
  }

  if (!cvFile) {
    setStatus("Please upload a CV in PDF format.", true);
    return;
  }

  if (cvFile.type !== "application/pdf") {
    setStatus("Uploaded file must be a PDF.", true);
    return;
  }

  submitButton.disabled = true;
  submitButton.textContent = "Analyzing...";

  try {
    setStatus("Extracting text from PDF...");
    const cvText = await readPdfText(cvFile);

    if (!cvText) {
      throw new Error("Could not extract readable text from this PDF.");
    }

    const prompt = buildAnalysisPrompt(position, cvText.slice(0, 15000));

    setStatus("Calling AI model...");
    const response = await fetch("https://api.openai.com/v1/responses", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`
      },
      body: JSON.stringify({
        model,
        input: [
          {
            role: "user",
            content: [{ type: "input_text", text: prompt }]
          }
        ]
      })
    });

    if (!response.ok) {
      const errText = await response.text();
      throw new Error(`AI request failed (${response.status}): ${errText}`);
    }

    const responseJson = await response.json();
    const modelText = getResponseText(responseJson);

    if (!modelText) {
      throw new Error("AI response was empty.");
    }

    let parsed;
    try {
      parsed = JSON.parse(modelText);
    } catch {
      const match = modelText.match(/\{[\s\S]*\}/);
      if (!match) throw new Error("AI response is not valid JSON.");
      parsed = JSON.parse(match[0]);
    }

    if (typeof parsed.score !== "number") {
      throw new Error("AI response missing required numeric score.");
    }

    parsed.strengths = Array.isArray(parsed.strengths) ? parsed.strengths : [];
    parsed.gaps = Array.isArray(parsed.gaps) ? parsed.gaps : [];
    parsed.suggestions = Array.isArray(parsed.suggestions) ? parsed.suggestions : [];
    parsed.summary = typeof parsed.summary === "string" ? parsed.summary : "No summary provided.";

    setStatus("Analysis complete.");
    renderResult(parsed);
  } catch (error) {
    setStatus(error.message || "Unexpected error during analysis.", true);
  } finally {
    submitButton.disabled = false;
    submitButton.textContent = "Analyze CV";
  }
});
