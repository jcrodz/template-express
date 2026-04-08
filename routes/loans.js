const express  = require('express');
const router   = express.Router();
const auth     = require('../helpers/auth');
const Loan     = require('../models/loan');
const Borrower = require('../models/borrower');
const Payment  = require('../models/payment');
const Communication = require('../models/communication');

const checkLoggedIn = auth.checkLoggedIn('Please log in to access the platform.', '/login');

// LIST
router.get('/loans', checkLoggedIn, function(req, res, next) {
  const filter = {};
  if (req.query.status) filter.status = req.query.status;

  Loan.find(filter).populate('borrower').sort({ daysDelinquent: -1 }).exec(function(err, loans) {
    if (err) return next(err);
    res.render('loans/index', { loans: loans, statusFilter: req.query.status || '' });
  });
});

// NEW FORM
router.get('/loans/new', checkLoggedIn, function(req, res) {
  res.render('loans/new', { error: req.flash('error') });
});

// CREATE
router.post('/loans', checkLoggedIn, function(req, res, next) {
  const b = req.body;

  const borrowerData = {
    name:             b.borrowerName,
    email:            b.borrowerEmail,
    phone:            b.borrowerPhone,
    address:          b.borrowerAddress,
    city:             b.borrowerCity,
    state:            b.borrowerState,
    zip:              b.borrowerZip,
    creditScore:      b.creditScore      ? parseInt(b.creditScore)      : undefined,
    income:           b.income           ? parseFloat(b.income)         : undefined,
    employmentStatus: b.employmentStatus || 'employed',
    hardshipReason:   b.hardshipReason   || 'none',
    hardshipDetails:  b.hardshipDetails
  };

  Borrower.create(borrowerData, function(err, borrower) {
    if (err) {
      req.flash('error', err.message);
      return res.redirect('/loans/new');
    }

    const loanData = {
      loanNumber:      b.loanNumber,
      borrower:        borrower._id,
      loanType:        b.loanType        || 'conventional',
      originalBalance: parseFloat(b.originalBalance),
      currentBalance:  parseFloat(b.currentBalance),
      interestRate:    parseFloat(b.interestRate),
      monthlyPayment:  b.monthlyPayment  ? parseFloat(b.monthlyPayment)  : undefined,
      daysDelinquent:  b.daysDelinquent  ? parseInt(b.daysDelinquent)    : 0,
      status:          b.loanStatus      || 'current',
      propertyAddress: b.propertyAddress,
      propertyCity:    b.propertyCity,
      propertyState:   b.propertyState,
      propertyZip:     b.propertyZip,
      propertyType:    b.propertyType    || 'single_family',
      propertyValue:   b.propertyValue   ? parseFloat(b.propertyValue)   : undefined,
      originationDate: b.originationDate ? new Date(b.originationDate)   : undefined,
      lastPaymentDate: b.lastPaymentDate ? new Date(b.lastPaymentDate)   : undefined,
      servicingNotes:  b.servicingNotes
    };

    Loan.create(loanData, function(err, loan) {
      if (err) {
        req.flash('error', err.message);
        return res.redirect('/loans/new');
      }
      res.redirect('/loans/' + loan._id);
    });
  });
});

// SHOW
router.get('/loans/:id', checkLoggedIn, function(req, res, next) {
  Loan.findById(req.params.id).populate('borrower').exec(function(err, loan) {
    if (err || !loan) return next(err || new Error('Loan not found'));

    Payment.find({ loan: loan._id }).sort({ dueDate: -1 }).limit(12).exec(function(err, payments) {
      if (err) return next(err);

      Communication.find({ loan: loan._id }).sort({ created_at: -1 }).limit(10).exec(function(err, comms) {
        if (err) return next(err);

        const LossMitigation = require('../models/lossMitigation');
        LossMitigation.find({ loan: loan._id }).sort({ created_at: -1 }).exec(function(err, lmCases) {
          if (err) return next(err);

          res.render('loans/show', {
            loan:     loan,
            payments: payments,
            comms:    comms,
            lmCases:  lmCases,
            error:    req.flash('error'),
            success:  req.flash('success')
          });
        });
      });
    });
  });
});

// EDIT FORM
router.get('/loans/:id/edit', checkLoggedIn, function(req, res, next) {
  Loan.findById(req.params.id).populate('borrower').exec(function(err, loan) {
    if (err || !loan) return next(err || new Error('Loan not found'));
    res.render('loans/edit', { loan: loan, error: req.flash('error') });
  });
});

// UPDATE
router.post('/loans/:id', checkLoggedIn, function(req, res, next) {
  const b = req.body;

  Loan.findById(req.params.id).populate('borrower').exec(function(err, loan) {
    if (err || !loan) return next(err || new Error('Loan not found'));

    loan.loanType        = b.loanType        || loan.loanType;
    loan.currentBalance  = b.currentBalance  ? parseFloat(b.currentBalance)  : loan.currentBalance;
    loan.interestRate    = b.interestRate     ? parseFloat(b.interestRate)    : loan.interestRate;
    loan.monthlyPayment  = b.monthlyPayment   ? parseFloat(b.monthlyPayment)  : loan.monthlyPayment;
    loan.daysDelinquent  = b.daysDelinquent   !== undefined ? parseInt(b.daysDelinquent) : loan.daysDelinquent;
    loan.status          = b.loanStatus       || loan.status;
    loan.propertyValue   = b.propertyValue    ? parseFloat(b.propertyValue)   : loan.propertyValue;
    loan.lastPaymentDate = b.lastPaymentDate  ? new Date(b.lastPaymentDate)   : loan.lastPaymentDate;
    loan.servicingNotes  = b.servicingNotes   !== undefined ? b.servicingNotes : loan.servicingNotes;

    loan.save(function(err) {
      if (err) {
        req.flash('error', err.message);
        return res.redirect('/loans/' + req.params.id + '/edit');
      }

      if (loan.borrower) {
        loan.borrower.creditScore      = b.creditScore      ? parseInt(b.creditScore)  : loan.borrower.creditScore;
        loan.borrower.income           = b.income           ? parseFloat(b.income)     : loan.borrower.income;
        loan.borrower.employmentStatus = b.employmentStatus || loan.borrower.employmentStatus;
        loan.borrower.hardshipReason   = b.hardshipReason   || loan.borrower.hardshipReason;
        loan.borrower.hardshipDetails  = b.hardshipDetails  !== undefined ? b.hardshipDetails : loan.borrower.hardshipDetails;

        loan.borrower.save(function(err) {
          if (err) req.flash('error', err.message);
          res.redirect('/loans/' + req.params.id);
        });
      } else {
        res.redirect('/loans/' + req.params.id);
      }
    });
  });
});

// ADD COMMUNICATION NOTE
router.post('/loans/:id/notes', checkLoggedIn, function(req, res, next) {
  Communication.create({
    loan:      req.params.id,
    user:      req.user ? req.user._id : undefined,
    type:      req.body.type || 'note',
    subject:   req.body.subject,
    content:   req.body.content,
    direction: req.body.direction || 'internal',
    contactAttempt: req.body.contactAttempt === 'on'
  }, function(err) {
    if (err) req.flash('error', err.message);
    else req.flash('success', 'Note added.');
    res.redirect('/loans/' + req.params.id);
  });
});

module.exports = router;
