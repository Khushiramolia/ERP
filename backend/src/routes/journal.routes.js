const router = require('express').Router();
const { body } = require('express-validator');
const ctrl = require('../controllers/journal.controller');
const validate = require('../middleware/validate');

router.get('/', ctrl.getEntries);
router.get('/:id', ctrl.getEntry);
router.post('/',
  [
    body('entry_date').isDate().withMessage('Valid entry date required'),
    body('lines').isArray({ min: 2 }).withMessage('At least 2 lines required'),
  ],
  validate, ctrl.createEntry
);
router.post('/:id/post', ctrl.postEntry);
router.post('/:id/reverse', ctrl.reverseEntry);

module.exports = router;
