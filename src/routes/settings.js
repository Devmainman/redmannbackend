import { Router } from 'express';
import { requireAuth, requirePermission } from '../middleware/auth.js';
import { getSettings, saveSettings } from '../services/settings.js';
import { CUSTOM_SERVICES, PACKAGE_CATEGORIES, PORTFOLIO_CATEGORIES } from '../config/constants.js';
import { paystackEnabled } from '../services/paystack.js';

const router = Router();

router.get('/', async (_req, res) => {
  const settings = await getSettings();
  res.json({
    ...settings,
    meta: {
      portfolioCategories: PORTFOLIO_CATEGORIES,
      packageCategories: PACKAGE_CATEGORIES,
      customServices: CUSTOM_SERVICES,
      paymentsEnabled: paystackEnabled(),
    },
  });
});

router.put('/', requireAuth, requirePermission('settings'), async (req, res) => {
  const { meta, ...data } = req.body || {};
  res.json(await saveSettings(data));
});

export default router;
