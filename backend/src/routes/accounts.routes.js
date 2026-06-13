const router = require('express').Router();
const { body } = require('express-validator');
const ctrl = require('../controllers/accounts.controller');
const validate = require('../middleware/validate');

router.get('/types', ctrl.getAccountTypes);
router.get('/', ctrl.getAccounts);
router.get('/:id', ctrl.getAccount);
router.post('/',
  [
    body('code').notEmpty().withMessage('Code is required'),
    body('name').notEmpty().withMessage('Name is required'),
    body('account_type_id').isInt().withMessage('Account type is required'),
  ],
  validate, ctrl.createAccount
);
router.patch('/:id', ctrl.updateAccount);

module.exports = router;
