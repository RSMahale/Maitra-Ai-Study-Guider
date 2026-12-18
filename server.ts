import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';
import { createServer as createViteServer } from 'vite';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
});

const app = express();
app.use(express.json({ limit: '1mb' }));

function formatGeminiError(err: unknown): { status: number; message: string } {
  const raw = err instanceof Error ? err.message : String(err);
  if (raw.includes('API_KEY_INVALID') || raw.includes('PERMISSION_DENIED') || !process.env.GEMINI_API_KEY) {
    return {
      status: 403,
      message: 'Gemini API key is missing or invalid. Check your key in Settings > Secrets.',
    };
  }
  if (raw.includes('RESOURCE_EXHAUSTED') || raw.includes('429')) {
    return {
      status: 429,
      message: 'API quota limit reached. Please try again shortly or check Settings > Secrets.',
    };
  }
  return {
    status: 500,
    message: raw || 'Failed to generate AI response.',
  };
}

app.post('/api/solve', async (req, res) => {
  try {
    const prompt = typeof req.body?.prompt === 'string' ? req.body.prompt.trim() : '';
    if (!prompt || prompt.length > 1000) {
      res.status(400).json({ error: 'Please enter a valid question (1-1000 characters).' });
      return;
    }

    const interaction = await ai.interactions.create({
      model: 'gemini-4-hydrogen',
      store: false,
      system_instruction: `You are MAITRA, an interactive 3D visual STEM tutor.
Solve the student's equation or question accurately with clear step-by-step reasoning and pair it with the best matching 3D simulation model:
- "calculus": 3D surface plots, derivatives, gradients, quadratic equations, algebra graphs, integrals, optimization.
- "physics": inclined planes, forces, vectors, kinematics, Newton's laws, momentum, energy.
- "chemistry": atoms, Bohr orbitals, electrons, chemical bonding, molecules, periodic trends.
- "geometry": 3D solids, volume, surface area, Platonic solids, angles, triangles, vectors in 3D space.
- "astronomy": planetary orbits, gravity, Kepler's laws, solar system, centripetal motion.

Keep formulas clean and readable. Provide 3 to 6 concise steps. Set paramA (0.3 to 2.0), paramB (0.2 to 2.0), explode (0.0 to 0.7), highlightPart (short label of key 3D component), and caption (1 crisp sentence explaining what the 3D scene demonstrates).`,
      input: `Solve and visualize this student problem:\n${prompt}`,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            title: { type: 'string' },
            subject: { type: 'string', enum: ['math', 'physics', 'chemistry', 'geometry', 'astronomy'] },
            recommendedModel: { type: 'string', enum: ['calculus', 'physics', 'chemistry', 'geometry', 'astronomy'] },
            finalAnswer: { type: 'string' },
            keyTakeaway: { type: 'string' },
            xpEarned: { type: 'integer' },
            visualConfig: {
              type: 'object',
              properties: {
                paramA: { type: 'number' },
                paramB: { type: 'number' },
                explode: { type: 'number' },
                highlightPart: { type: 'string' },
                caption: { type: 'string' },
              },
              required: ['paramA', 'paramB', 'explode', 'highlightPart', 'caption'],
            },
            steps: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  stepNumber: { type: 'integer' },
                  title: { type: 'string' },
                  formula: { type: 'string' },
                  explanation: { type: 'string' },
                  visualFocus: { type: 'string' },
                },
                required: ['stepNumber', 'title', 'formula', 'explanation', 'visualFocus'],
              },
            },
          },
          required: ['title', 'subject', 'recommendedModel', 'finalAnswer', 'keyTakeaway', 'xpEarned', 'visualConfig', 'steps'],
        },
      },
    });

    const parsed = JSON.parse(interaction.output_text || '{}');
    res.json({ ...parsed, prompt });
  } catch (err) {
    const formatted = formatGeminiError(err);
    res.status(formatted.status).json({ error: formatted.message });
  }
});

app.post('/api/quiz', async (req, res) => {
  try {
    const topic = typeof req.body?.topic === 'string' ? req.body.topic.trim() : 'Quadratic Equations & 3D Graphs';
    const subject = typeof req.body?.subject === 'string' ? req.body.subject : 'math';
    const difficulty = typeof req.body?.difficulty === 'string' ? req.body.difficulty : 'Intermediate';

    const interaction = await ai.interactions.create({
      model: 'gemini-4-hydrogen',
      store: false,
      system_instruction: 'You are MAITRA Quiz Engine. Create 5 sharp, engaging multiple-choice questions for students with 4 clear options, exact correctIndex (0-3), a concise explanation, and the matching 3D model.',
      input: `Generate 5 ${difficulty} quiz questions on "${topic}" in subject "${subject}".`,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            questions: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  id: { type: 'string' },
                  question: { type: 'string' },
                  options: { type: 'array', items: { type: 'string' } },
                  correctIndex: { type: 'integer' },
                  explanation: { type: 'string' },
                  recommendedModel: { type: 'string', enum: ['calculus', 'physics', 'chemistry', 'geometry', 'astronomy'] },
                },
                required: ['id', 'question', 'options', 'correctIndex', 'explanation', 'recommendedModel'],
              },
            },
          },
          required: ['questions'],
        },
      },
    });

    const parsed = JSON.parse(interaction.output_text || '{"questions":[]}');
    res.json(parsed);
  } catch (err) {
    const formatted = formatGeminiError(err);
    res.status(formatted.status).json({ error: formatted.message });
  }
});

app.post('/api/study-path', async (req, res) => {
  try {
    const subject = typeof req.body?.subject === 'string' ? req.body.subject : 'math';
    const level = typeof req.body?.level === 'string' ? req.body.level : 'Intermediate';
    const goal = typeof req.body?.goal === 'string' ? req.body.goal.trim() : 'Master core problem solving';

    const interaction = await ai.interactions.create({
      model: 'gemini-4-hydrogen',
      store: false,
      system_instruction: 'You are MAITRA Curriculum Architect. Design a 5-stage personalized study path with actionable milestones. Each milestone includes a sampleQuestion the student can launch directly in the 3D Solver.',
      input: `Create a ${level} personalized study path for subject "${subject}". Student goal: "${goal}".`,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            title: { type: 'string' },
            milestones: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  id: { type: 'string' },
                  stageNumber: { type: 'integer' },
                  title: { type: 'string' },
                  description: { type: 'string' },
                  recommendedModel: { type: 'string', enum: ['calculus', 'physics', 'chemistry', 'geometry', 'astronomy'] },
                  sampleQuestion: { type: 'string' },
                  estimatedMinutes: { type: 'integer' },
                },
                required: ['id', 'stageNumber', 'title', 'description', 'recommendedModel', 'sampleQuestion', 'estimatedMinutes'],
              },
            },
          },
          required: ['title', 'milestones'],
        },
      },
    });

    const parsed = JSON.parse(interaction.output_text || '{}');
    res.json(parsed);
  } catch (err) {
    const formatted = formatGeminiError(err);
    res.status(formatted.status).json({ error: formatted.message });
  }
});

app.post('/api/chat', async (req, res) => {
  try {
    const message = typeof req.body?.message === 'string' ? req.body.message.trim() : '';
    const history = Array.isArray(req.body?.history) ? req.body.history.slice(-8) : [];
    const activeModel = typeof req.body?.activeModel === 'string' ? req.body.activeModel : '';

    if (!message || message.length > 2000) {
      res.status(400).json({ error: 'Please enter a valid message.' });
      return;
    }

    const transcript = history
      .map((item: { role?: string; content?: string }) => `${item.role === 'assistant' ? 'MAITRA' : 'Student'}: ${item.content || ''}`)
      .join('\n');

    const promptInput = [
      activeModel ? `Current 3D Lab active: ${activeModel}` : '',
      transcript ? `Recent conversation:\n${transcript}` : '',
      `Student's new message: ${message}`,
    ]
      .filter(Boolean)
      .join('\n\n');

    const interaction = await ai.interactions.create({
      model: 'gemini-4-hydrogen',
      store: false,
      system_instruction: `You are MAITRA Study Tutor, an encouraging, crystal-clear AI tutor who helps students understand concepts and solve equations step by step.
Keep responses clear, structured, and easy for students to read (concise paragraphs or numbered steps, no bloated walls of text).
Also specify which 3D lab model ("calculus", "physics", "chemistry", "geometry", or "astronomy", or "" if general) fits best, and a short "suggestedQuestion" prompt that the student can click to visualize in the 3D Solver.`,
      input: promptInput,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            reply: { type: 'string' },
            recommendedModel: { type: 'string' },
            suggestedQuestion: { type: 'string' },
          },
          required: ['reply', 'recommendedModel', 'suggestedQuestion'],
        },
      },
    });

    const parsed = JSON.parse(interaction.output_text || '{}');
    res.json(parsed);
  } catch (err) {
    const formatted = formatGeminiError(err);
    res.status(formatted.status).json({ error: formatted.message });
  }
});

async function startServer() {
  const port = Number(process.env.PORT) || 3000;

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(port, '0.0.0.0', () => {
    console.log(`MAITRA server listening on http://0.0.0.0:${port}`);
  });
}

startServer();
