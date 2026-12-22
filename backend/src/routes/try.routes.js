/**
 * "Try for free": anonymous, database-free access to the agent.
 * Runs synchronously (no socket, no persistence) and is rate-limited per IP.
 */
import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { z } from 'zod';
import { asyncHandler } from '../middleware/error.js';
import { runTrustAgent } from '../agent/trustAgent.js';
import { runBaselineAgent } from '../agent/baselineAgent.js';

const router = Router();

const guestLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Free trial limit reached (10 questions/hour). Sign up for more.' },
});

const GUEST_ESCALATION_NOTE =
  "Confidence is too low to answer reliably. Signed-in users get this escalated to a human reviewer; here's the unverified draft:";

router.post('/ask', guestLimiter, asyncHandler(async (req, res) => {
  const { query, mode } = z
    .object({
      query: z.string().trim().min(2, 'Ask a question').max(1000),
      mode: z.enum(['trust', 'baseline']).default('trust'),
    })
    .parse(req.body);

  const steps = [];
  const onStep = (s) => {
    const i = steps.findIndex((x) => x.key === s.key);
    if (i >= 0) steps[i] = { ...steps[i], ...s };
    else steps.push(s);
  };

  const createdAt = new Date().toISOString();
  try {
    const r = mode === 'baseline' ? await runBaselineAgent(query) : await runTrustAgent(query, { onStep });
    const escalated = r.route === 'escalate';
    res.json({
      run: {
        id: `guest-${Date.now()}`,
        query,
        mode,
        status: 'completed',
        route: r.route,
        confidence: r.confidence,
        level: r.level,
        answer: escalated ? `${GUEST_ESCALATION_NOTE}\n\n${r.draftAnswer || r.answer}` : r.answer,
        explanation: r.explanation || [],
        signals: { ...(r.signals || {}), path: r.path },
        steps: r.steps || steps,
        sources: r.sources || [],
        latency_ms: r.latencyMs,
        created_at: createdAt,
        guest: true,
      },
    });
  } catch (err) {
    res.json({ run: { id: `guest-${Date.now()}`, query, mode, status: 'failed', error: err.message, created_at: createdAt, guest: true } });
  }
}));

export default router;
