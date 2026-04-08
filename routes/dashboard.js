const express = require('express');
const router  = express.Router();
const auth    = require('../helpers/auth');
const Loan    = require('../models/loan');
const LossMitigation = require('../models/lossMitigation');
const Communication  = require('../models/communication');

const checkLoggedIn = auth.checkLoggedIn('Please log in to access the platform.', '/login');

router.get('/dashboard', checkLoggedIn, function(req, res, next) {
  Loan.find({}).populate('borrower').exec(function(err, loans) {
    if (err) return next(err);

    const totalLoans   = loans.length;
    const totalUPB     = loans.reduce(function(sum, l) { return sum + (l.currentBalance || 0); }, 0);
    const avgDelinquent= totalLoans > 0
      ? Math.round(loans.reduce(function(sum, l) { return sum + (l.daysDelinquent || 0); }, 0) / totalLoans)
      : 0;

    const statusCounts = {};
    loans.forEach(function(l) {
      statusCounts[l.status] = (statusCounts[l.status] || 0) + 1;
    });

    const criticalLoans = loans
      .filter(function(l) { return l.daysDelinquent >= 90 || l.status === 'foreclosure' || l.status === 'default'; })
      .sort(function(a, b) { return b.daysDelinquent - a.daysDelinquent; })
      .slice(0, 5);

    LossMitigation.find({ status: 'open' }).limit(5).populate('loan').exec(function(err, openCases) {
      if (err) return next(err);

      Communication.find({}).sort({ created_at: -1 }).limit(5).populate('loan').exec(function(err, recentComms) {
        if (err) return next(err);

        res.render('dashboard', {
          totalLoans:    totalLoans,
          totalUPB:      totalUPB,
          avgDelinquent: avgDelinquent,
          statusCounts:  statusCounts,
          criticalLoans: criticalLoans,
          openCases:     openCases,
          recentComms:   recentComms,
          loans:         loans
        });
      });
    });
  });
});

module.exports = router;
