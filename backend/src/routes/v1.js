import express from 'express';
import { ApiError, badRequest, notConfigured } from '../errors.js';
import { IDENTIFY_SCHEMA, IDENTIFY_SYSTEM, QUIZ_SCHEMA, quizPrompt, tutorPrompt } from '../prompts.js';
import { oneOf, optionalString, optionalStringList, requiredString } from '../validate.js';

export const LANGUAGES = ['tw', 'ee', 'gaa', 'fat', 'dag', 'gur'];
const MAX_IMAGE_DATA_URL = 2_000_000; // ~1.5 MB of image bytes after base64

const asyncRoute = (fn) => (req, res, next) => Promise.resolve(fn(req, res)).catch(next);

export function createV1Router({ providers, aiGuard }) {
  const { openai, khaya, youtube } = providers;
  const router = express.Router();

  const requireAi = () => {
    if (!openai.configured) throw notConfigured('ai');
  };

  async function refuseIfFlagged(text) {
    if (await openai.isFlagged(text)) {
      throw new ApiError(400, 'content_blocked', 'BioMate can only help with biology learning questions.');
    }
  }

  router.post(
    '/tutor',
    aiGuard,
    asyncRoute(async (req, res) => {
      requireAi();
      const input = {
        question: requiredString(req.body, 'question', 2000),
        topicTitle: optionalString(req.body, 'topicTitle', 200),
        strand: optionalString(req.body, 'strand', 120),
        simulation: optionalString(req.body, 'simulation', 80),
        simulationState: optionalString(req.body, 'simulationState', 1500),
        mastery: oneOf(req.body, 'mastery', ['Low', 'Developing', 'Secure'], undefined),
        mode: oneOf(req.body, 'mode', ['tutor', 'explain_trial'], 'tutor'),
      };
      await refuseIfFlagged(input.question);
      const { system, user } = tutorPrompt(input);
      const answer = await openai.chat({ system, user, maxTokens: 500 });
      res.json({ answer });
    }),
  );

  router.post(
    '/quiz',
    aiGuard,
    asyncRoute(async (req, res) => {
      requireAi();
      const topicTitle = requiredString(req.body, 'topicTitle', 200);
      const subtopics = optionalStringList(req.body, 'subtopics', 10, 120);
      const count = Number.isInteger(req.body?.count) ? req.body.count : 5;
      if (count < 3 || count > 10) throw badRequest('"count" must be between 3 and 10.');
      const { system, user } = quizPrompt({ topicTitle, subtopics, count });
      const quiz = await openai.chatJson({ system, user, maxTokens: 1500, schemaName: 'quiz', schema: QUIZ_SCHEMA });
      // Defensive: keep only questions that are actually gradable.
      const questions = (quiz.questions ?? []).filter(
        (q) =>
          Array.isArray(q.options) &&
          q.options.length >= 2 &&
          Number.isInteger(q.answerIndex) &&
          q.answerIndex >= 0 &&
          q.answerIndex < q.options.length,
      );
      if (questions.length === 0) throw new ApiError(502, 'upstream_unavailable', 'Could not create a quiz. Please try again.');
      res.json({ questions });
    }),
  );

  router.post(
    '/identify',
    aiGuard,
    asyncRoute(async (req, res) => {
      requireAi();
      const imageDataUrl = req.body?.imageDataUrl;
      if (typeof imageDataUrl !== 'string' || !/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(imageDataUrl)) {
        throw badRequest('"imageDataUrl" must be a base64 JPEG, PNG or WebP data URL.');
      }
      if (imageDataUrl.length > MAX_IMAGE_DATA_URL) throw badRequest('Image is too large. Please use a smaller photo.');
      const result = await openai.visionJson({
        system: IDENTIFY_SYSTEM,
        imageDataUrl,
        maxTokens: 500,
        schemaName: 'specimen',
        schema: IDENTIFY_SCHEMA,
      });
      res.json(result);
    }),
  );

  router.post(
    '/translate',
    aiGuard,
    asyncRoute(async (req, res) => {
      if (!khaya.configured) throw notConfigured('translation');
      const text = requiredString(req.body, 'text', 2000);
      const language = oneOf(req.body, 'language', LANGUAGES, undefined);
      if (!language) throw badRequest('"language" is required.');
      res.json({ text: await khaya.translate(text, language) });
    }),
  );

  router.get(
    '/videos',
    asyncRoute(async (req, res) => {
      if (!youtube.configured) throw notConfigured('videos');
      const q = requiredString(req.query, 'q', 100);
      res.set('Cache-Control', 'public, max-age=86400');
      res.json({ items: await youtube.search(`${q} biology`) });
    }),
  );

  router.use((_req, _res, next) => next(new ApiError(404, 'not_found', 'Unknown API route.')));
  return router;
}
