const express    = require('express');
const router     = express.Router();
const auth       = require('../helpers/auth');
const Loan       = require('../models/loan');
const aiService  = require('../services/aiService');

const checkLoggedIn = auth.checkLoggedIn('Please log in.', '/login');

// Run AI analysis on a loan
router.post('/loans/:id/analyze', checkLoggedIn, function(req, res, next) {
  Loan.findById(req.params.id).populate('borrower').exec(function(err, loan) {
    if (err || !loan) return next(err || new Error('Loan not found'));

    aiService.analyzeLoan(loan, loan.borrower).then(function(analysis) {
      loan.aiAnalysis     = analysis;
      loan.aiAnalysisDate = new Date();
      loan.save(function(err) {
        if (err) return next(err);
        req.flash('success', 'AI analysis complete.');
        res.redirect('/loans/' + req.params.id);
      });
    }).catch(function(err) {
      req.flash('error', 'AI analysis failed: ' + err.message);
      res.redirect('/loans/' + req.params.id);
    });
  });
});

// Get AI workout recommendation for a loan
router.post('/loans/:id/recommend', checkLoggedIn, function(req, res, next) {
  Loan.findById(req.params.id).populate('borrower').exec(function(err, loan) {
    if (err || !loan) return next(err || new Error('Loan not found'));

    aiService.recommendWorkoutStrategy(loan, loan.borrower).then(function(recommendation) {
      loan.aiRecommendation = recommendation;
      loan.aiAnalysisDate   = new Date();
      loan.save(function(err) {
        if (err) return next(err);
        req.flash('success', 'AI workout recommendation generated.');
        res.redirect('/loans/' + req.params.id);
      });
    }).catch(function(err) {
      req.flash('error', 'Recommendation failed: ' + err.message);
      res.redirect('/loans/' + req.params.id);
    });
  });
});

// Generate borrower communication
router.post('/loans/:id/generate-comm', checkLoggedIn, function(req, res, next) {
  Loan.findById(req.params.id).populate('borrower').exec(function(err, loan) {
    if (err || !loan) return next(err || new Error('Loan not found'));

    const commType = req.body.commType || 'hardship_outreach';
    aiService.generateCommunication(loan, loan.borrower, commType).then(function(content) {
      const Communication = require('../models/communication');
      Communication.create({
        loan:      loan._id,
        type:      'ai_generated',
        subject:   commType.replace(/_/g, ' ').replace(/\b\w/g, function(c) { return c.toUpperCase(); }),
        content:   content,
        direction: 'outbound'
      }, function(err) {
        if (err) return next(err);
        req.flash('success', 'Communication template generated and saved.');
        res.redirect('/loans/' + req.params.id);
      });
    }).catch(function(err) {
      req.flash('error', 'Generation failed: ' + err.message);
      res.redirect('/loans/' + req.params.id);
    });
  });
});

// AI Chat page (general)
router.get('/ai/chat', checkLoggedIn, function(req, res) {
  Loan.find({}).populate('borrower').sort({ daysDelinquent: -1 }).exec(function(err, loans) {
    res.render('ai/chat', { loans: loans || [], selectedLoanId: req.query.loanId || '' });
  });
});

// AI Chat SSE streaming endpoint
router.post('/ai/chat/stream', checkLoggedIn, function(req, res, next) {
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.setHeader('X-Accel-Buffering', 'no');

  const messages  = req.body.messages  || [];
  const loanId    = req.body.loanId;

  function startStream(loanContext) {
    aiService.chatStream(messages, loanContext).then(function(stream) {
      stream.on('text', function(text) {
        res.write('data: ' + JSON.stringify({ text: text }) + '\n\n');
      });

      stream.on('message', function() {
        res.write('data: ' + JSON.stringify({ done: true }) + '\n\n');
        res.end();
      });

      stream.on('error', function(err) {
        res.write('data: ' + JSON.stringify({ error: err.message }) + '\n\n');
        res.end();
      });
    }).catch(function(err) {
      res.write('data: ' + JSON.stringify({ error: err.message }) + '\n\n');
      res.end();
    });
  }

  if (loanId) {
    Loan.findById(loanId).populate('borrower').exec(function(err, loan) {
      var context = loan ? aiService.formatLoanContext(loan, loan.borrower) : '';
      startStream(context);
    });
  } else {
    startStream('');
  }
});

module.exports = router;
