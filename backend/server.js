const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
const Anthropic = require('@anthropic-ai/sdk');
const multer = require('multer');

dotenv.config();
const app = express();
app.use(cors());
app.use(express.json({ limit: '50mb' }));

const upload = multer({ storage: multer.memoryStorage() });
const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

const FAU_CONTEXT = `You are an FAU Academic Intelligence System for Florida Atlantic University students. You help with grade recovery, study plans, assignment prioritization, and any academic challenge.

FAU GRADING SCALE:
A=93-100, A-=90-92, B+=87-89, B=83-86, B-=80-82, C+=77-79, C=73-76, C-=70-72, D+=67-69, D=63-66, D-=60-62, F=below 60

CRITICAL RULES:
- Never think out loud. Never explain your reasoning. Never write prose.
- Output ONLY a single raw JSON object. No markdown. No backticks. No text before or after. Start with { and end with }.
- Never ask for more information. Make assumptions and proceed.
- If syllabus PDF is uploaded extract exact grading weights and dates from it.
- If no dates exist use Week 1 Week 2 format.
- For plan actions separate 3 bullet points with the | character.
- Keep each bullet point under 12 words.

OUTPUT FORMAT - return exactly this structure:
{"snapshot":{"currentGrade":"string","targetGrade":"string","feasibility":"Achievable or Challenging or Very Difficult or Extremely Hard","feasibilityLevel":"easy or moderate or hard or impossible","neededScore":"string","recommendation":"one sentence"},"plan":[{"week":"Week 1","focus":"max 5 words","action":"bullet one|bullet two|bullet three"},{"week":"Week 2","focus":"max 5 words","action":"bullet one|bullet two|bullet three"},{"week":"Week 3","focus":"max 5 words","action":"bullet one|bullet two|bullet three"},{"week":"Week 4","focus":"max 5 words","action":"bullet one|bullet two|bullet three"}],"keyAreas":["area 1","area 2","area 3"],"insight":"3 sentences of sharp honest advice specific to their situation","followup":"one warm closing sentence"}`;

app.post('/api/chat', upload.array('syllabi'), async (req, res) => {
  try {
    const { message, history } = req.body;
    const files = req.files || [];
    const parsedHistory = JSON.parse(history || '[]');

    const contentParts = [];

    for (const file of files) {
      contentParts.push({
        type: 'document',
        source: {
          type: 'base64',
          media_type: 'application/pdf',
          data: file.buffer.toString('base64')
        }
      });
    }

    contentParts.push({ type: 'text', text: message });

    const messages = [
      ...parsedHistory,
      { role: 'user', content: contentParts }
    ];

    const response = await client.messages.create({
      model: 'claude-sonnet-4-6',
      max_tokens: 2000,
      system: FAU_CONTEXT,
      messages
    });

    const raw = response.content[0].text.trim();

    try {
      const cleaned = raw
        .replace(/```json/gi, '')
        .replace(/```/g, '')
        .trim();
      const jsonStart = cleaned.indexOf('{');
      const jsonEnd = cleaned.lastIndexOf('}');
      const jsonStr = cleaned.substring(jsonStart, jsonEnd + 1);
      const parsed = JSON.parse(jsonStr);
      res.json({ type: 'structured', data: parsed });
    } catch {
      res.json({ type: 'text', data: raw });
    }

  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Something went wrong. Check your API key and backend.' });
  }
});

app.listen(3001, () => console.log('Backend running on http://localhost:3001'));