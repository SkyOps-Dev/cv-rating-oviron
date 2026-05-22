export function buildAnalysisPrompt(positionText, cvText) {
  return `You are an expert technical recruiter and resume evaluator.

Evaluate how well this CV matches the target position.

Target position description:
${positionText}

CV text:
${cvText}

Return strictly valid JSON (no markdown) with this shape:
{
  "score": number, // 0-100 overall fit score
  "summary": string, // short explanation
  "strengths": string[],
  "gaps": string[],
  "suggestions": string[]
}

Scoring guide:
- 90-100: exceptional fit
- 70-89: strong fit
- 50-69: partial fit
- 0-49: weak fit

Keep strengths/gaps/suggestions concise and specific.`;
}
