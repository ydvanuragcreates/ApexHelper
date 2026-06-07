import express from 'express';
import {
  getVisits,
  createVisit,
  updateVisit
} from '../controllers/visitController.js';

const router = express.Router();

// Base endpoint: /api/visits
router.route('/')
  .get(getVisits)
  .post(createVisit);

router.route('/:id')
  .put(updateVisit);

export default router;
