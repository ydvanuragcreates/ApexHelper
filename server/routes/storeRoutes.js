import express from 'express';
import {
  getStores,
  getStoreById,
  createStore,
  updateStore,
  toggleStoreStatus,
  deleteStore,
  quickCreateStore
} from '../controllers/storeController.js';

const router = express.Router();

// Base endpoint: /api/stores
router.route('/')
  .get(getStores)
  .post(createStore);

router.route('/quick')
  .post(quickCreateStore);

router.route('/:id')
  .get(getStoreById)
  .put(updateStore)
  .delete(deleteStore);

router.route('/:id/status')
  .patch(toggleStoreStatus);

export default router;
