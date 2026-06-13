const router = require('express').Router();
const ctrl = require('../controllers/reports.controller');

router.get('/trial-balance', ctrl.getTrialBalance);
router.get('/profit-loss', ctrl.getProfitLoss);
router.get('/balance-sheet', ctrl.getBalanceSheet);
router.get('/ledger/:accountId', ctrl.getLedger);
router.get('/day-book', ctrl.getDayBook);

module.exports = router;
