const express        = require('express');
const router         = express.Router();
const auth           = require('../helpers/auth');
const LossMitigation = require('../models/lossMitigation');
const Loan           = require('../models/loan');
const aiService      = require('../services/aiService');

const checkLoggedIn = auth.checkLoggedIn('Please log in.', '/login');

// LIST
router.get('/loss-mitigation', checkLoggedIn, function(req, res, next) {
  const filter = {};
  if (req.query.status) filter.status = req.query.status;

  LossMitigation.find(filter)
    .populate({ path: 'loan', populate: { path: 'borrower' } })
    .sort({ created_at: -1 })
    .exec(function(err, cases) {
      if (err) return next(err);
      res.render('loss-mitigation/index', {
        cases:        cases,
        statusFilter: req.query.status || ''
      });
    });
});

// NEW FORM
router.get('/loss-mitigation/new', checkLoggedIn, function(req, res, next) {
  Loan.find({}).populate('borrower').sort({ daysDelinquent: -1 }).exec(function(err, loans) {
    if (err) return next(err);
    res.render('loss-mitigation/new', {
      loans: loans,
      selectedLoanId: req.query.loanId || '',
      error: req.flash('error')
    });
  });
});

// CREATE
router.post('/loss-mitigation', checkLoggedIn, function(req, res, next) {
  const b = req.body;
  LossMitigation.create({
    loan:            b.loan,
    caseType:        b.caseType,
    priority:        b.priority  || 'medium',
    notes:           b.notes,
    targetCloseDate: b.targetCloseDate ? new Date(b.targetCloseDate) : undefined
  }, function(err, lmCase) {
    if (err) {
      req.flash('error', err.message);
      return res.redirect('/loss-mitigation/new');
    }
    res.redirect('/loss-mitigation/' + lmCase._id);
  });
});

// SHOW
router.get('/loss-mitigation/:id', checkLoggedIn, function(req, res, next) {
  LossMitigation.findById(req.params.id)
    .populate({ path: 'loan', populate: { path: 'borrower' } })
    .exec(function(err, lmCase) {
      if (err || !lmCase) return next(err || new Error('Case not found'));
      res.render('loss-mitigation/show', {
        lmCase:  lmCase,
        error:   req.flash('error'),
        success: req.flash('success')
      });
    });
});

// UPDATE STATUS
router.post('/loss-mitigation/:id/status', checkLoggedIn, function(req, res, next) {
  LossMitigation.findById(req.params.id, function(err, lmCase) {
    if (err || !lmCase) return next(err || new Error('Case not found'));

    lmCase.status   = req.body.status   || lmCase.status;
    lmCase.priority = req.body.priority || lmCase.priority;
    lmCase.notes    = req.body.notes    !== undefined ? req.body.notes : lmCase.notes;

    if (req.body.modifiedPayment) lmCase.modifiedPayment = parseFloat(req.body.modifiedPayment);
    if (req.body.modifiedRate)    lmCase.modifiedRate    = parseFloat(req.body.modifiedRate);
    if (req.body.deferredAmount)  lmCase.deferredAmount  = parseFloat(req.body.deferredAmount);

    if (['completed', 'denied', 'withdrawn'].includes(req.body.status)) {
      lmCase.closeDate = new Date();
    }

    lmCase.save(function(err) {
      if (err) req.flash('error', err.message);
      else req.flash('success', 'Case updated.');
      res.redirect('/loss-mitigation/' + req.params.id);
    });
  });
});

// AI Recommendation for LM case
router.post('/loss-mitigation/:id/ai-recommend', checkLoggedIn, function(req, res, next) {
  LossMitigation.findById(req.params.id)
    .populate({ path: 'loan', populate: { path: 'borrower' } })
    .exec(function(err, lmCase) {
      if (err || !lmCase) return next(err || new Error('Case not found'));

      aiService.recommendWorkoutStrategy(lmCase.loan, lmCase.loan.borrower).then(function(rec) {
        lmCase.aiRecommendation     = rec;
        lmCase.aiRecommendationDate = new Date();
        lmCase.save(function(err) {
          if (err) return next(err);
          req.flash('success', 'AI recommendation generated.');
          res.redirect('/loss-mitigation/' + req.params.id);
        });
      }).catch(function(err) {
        req.flash('error', 'AI recommendation failed: ' + err.message);
        res.redirect('/loss-mitigation/' + req.params.id);
      });
    });
});

module.exports = router;
