const express  = require('express');
const router   = express.Router();
const Borrower = require('../models/borrower');
const Loan     = require('../models/loan');
const Payment  = require('../models/payment');
const Communication = require('../models/communication');
const LossMitigation = require('../models/lossMitigation');

router.get('/seed', function(req, res, next) {
  // Clear existing data
  Promise.all([
    Borrower.remove({}).exec(),
    Loan.remove({}).exec(),
    Payment.remove({}).exec(),
    Communication.remove({}).exec(),
    LossMitigation.remove({}).exec()
  ]).then(function() {
    var borrowers = [
      { name: 'Maria Santos', email: 'msantos@email.com', phone: '305-555-0101', address: '2847 Coral Way', city: 'Miami', state: 'FL', zip: '33133', creditScore: 612, income: 48000, employmentStatus: 'employed', hardshipReason: 'reduced_income', hardshipDetails: 'Hours cut from 40 to 20 per week due to business slowdown.' },
      { name: 'Robert Chen', email: 'rchen@email.com', phone: '213-555-0202', address: '1105 Wilshire Blvd', city: 'Los Angeles', state: 'CA', zip: '90017', creditScore: 570, income: 0, employmentStatus: 'unemployed', hardshipReason: 'job_loss', hardshipDetails: 'Laid off from tech company 5 months ago. Currently seeking employment.' },
      { name: 'Angela & David Patel', email: 'dpatel@email.com', phone: '678-555-0303', address: '445 Peachtree Rd', city: 'Atlanta', state: 'GA', zip: '30308', creditScore: 685, income: 92000, employmentStatus: 'employed', hardshipReason: 'medical', hardshipDetails: 'Spouse diagnosed with cancer. High medical bills. David still employed full-time.' },
      { name: 'James Whitfield', email: 'jwhitfield@email.com', phone: '214-555-0404', address: '8820 Preston Rd', city: 'Dallas', state: 'TX', zip: '75225', creditScore: 490, income: 38000, employmentStatus: 'self_employed', hardshipReason: 'other', hardshipDetails: 'Small business revenue dropped significantly. Struggling with cash flow.' },
      { name: 'Linda Kowalski', email: 'lkowalski@email.com', phone: '312-555-0505', address: '3200 N Lake Shore Dr', city: 'Chicago', state: 'IL', zip: '60657', creditScore: 710, income: 75000, employmentStatus: 'employed', hardshipReason: 'divorce', hardshipDetails: 'Divorce finalized 8 months ago. Single income now covering joint mortgage.' }
    ];

    Borrower.create(borrowers, function(err, createdBorrowers) {
      if (err) return next(err);

      var today = new Date();
      function daysAgo(n) { var d = new Date(today); d.setDate(d.getDate() - n); return d; }

      var loans = [
        {
          loanNumber: 'LN-2024-001', borrower: createdBorrowers[0]._id,
          loanType: 'FHA', originalBalance: 285000, currentBalance: 271400,
          interestRate: 6.75, monthlyPayment: 1847, daysDelinquent: 120,
          status: 'default', propertyAddress: '2847 Coral Way', propertyCity: 'Miami',
          propertyState: 'FL', propertyZip: '33133', propertyType: 'single_family',
          propertyValue: 310000, originationDate: daysAgo(1460), lastPaymentDate: daysAgo(125),
          servicingNotes: 'Borrower contacted 30 days ago. Agreed to call back but has not responded.'
        },
        {
          loanNumber: 'LN-2024-002', borrower: createdBorrowers[1]._id,
          loanType: 'conventional', originalBalance: 620000, currentBalance: 598000,
          interestRate: 7.125, monthlyPayment: 4163, daysDelinquent: 180,
          status: 'foreclosure', propertyAddress: '1105 Wilshire Blvd Apt 4B', propertyCity: 'Los Angeles',
          propertyState: 'CA', propertyZip: '90017', propertyType: 'condo',
          propertyValue: 580000, originationDate: daysAgo(730), lastPaymentDate: daysAgo(185),
          servicingNotes: 'Underwater property. Borrower unresponsive. Foreclosure referral submitted.'
        },
        {
          loanNumber: 'LN-2024-003', borrower: createdBorrowers[2]._id,
          loanType: 'conventional', originalBalance: 415000, currentBalance: 389000,
          interestRate: 5.5, monthlyPayment: 2360, daysDelinquent: 60,
          status: 'delinquent_60', propertyAddress: '445 Peachtree Rd', propertyCity: 'Atlanta',
          propertyState: 'GA', propertyZip: '30308', propertyType: 'single_family',
          propertyValue: 465000, originationDate: daysAgo(2190), lastPaymentDate: daysAgo(65),
          servicingNotes: 'Good payment history prior to hardship. Cooperative borrower. Medical hardship documented.'
        },
        {
          loanNumber: 'LN-2024-004', borrower: createdBorrowers[3]._id,
          loanType: 'conventional', originalBalance: 195000, currentBalance: 187000,
          interestRate: 7.875, monthlyPayment: 1412, daysDelinquent: 90,
          status: 'delinquent_90', propertyAddress: '8820 Preston Rd', propertyCity: 'Dallas',
          propertyState: 'TX', propertyZip: '75225', propertyType: 'single_family',
          propertyValue: 225000, originationDate: daysAgo(1825), lastPaymentDate: daysAgo(95),
          servicingNotes: 'Self-employed borrower. Income verification needed. Two missed payments with partial third.'
        },
        {
          loanNumber: 'LN-2024-005', borrower: createdBorrowers[4]._id,
          loanType: 'conventional', originalBalance: 340000, currentBalance: 312000,
          interestRate: 4.875, monthlyPayment: 1795, daysDelinquent: 30,
          status: 'delinquent_30', propertyAddress: '3200 N Lake Shore Dr', propertyCity: 'Chicago',
          propertyState: 'IL', propertyZip: '60657', propertyType: 'condo',
          propertyValue: 375000, originationDate: daysAgo(2920), lastPaymentDate: daysAgo(35),
          servicingNotes: 'First delinquency after 8 years on-time. Divorce hardship. Good candidate for repayment plan.'
        }
      ];

      Loan.create(loans, function(err, createdLoans) {
        if (err) return next(err);

        var communications = [
          { loan: createdLoans[0]._id, type: 'call', subject: 'Initial Outreach', content: 'Called borrower at 305-555-0101. Left voicemail. No response.', contactAttempt: true, direction: 'outbound' },
          { loan: createdLoans[0]._id, type: 'letter', subject: 'Breach Letter Sent', content: 'Formal breach letter mailed via certified mail. RRR #9400111899228100461111.', contactAttempt: false, direction: 'outbound' },
          { loan: createdLoans[1]._id, type: 'note', subject: 'Foreclosure Referral', content: 'Loan referred to foreclosure counsel. Case number FC-2024-881. Servicer: All communication through counsel.', contactAttempt: false, direction: 'internal' },
          { loan: createdLoans[2]._id, type: 'call', subject: 'Hardship Discussion', content: 'Spoke with David Patel. Wife undergoing chemotherapy. Medical bills ~$45,000. Requesting forbearance. Very cooperative.', contactAttempt: true, responseReceived: true, direction: 'inbound' },
          { loan: createdLoans[4]._id, type: 'email', subject: 'First Delinquency Notice', content: 'Email sent to lkowalski@email.com regarding missed payment. Borrower replied within 24 hours requesting repayment options.', contactAttempt: true, responseReceived: true, direction: 'outbound' }
        ];

        Communication.create(communications, function(err) {
          if (err) return next(err);

          var lmCases = [
            {
              loan: createdLoans[2]._id, caseType: 'forbearance',
              status: 'under_review', priority: 'high',
              notes: 'Borrower provided medical hardship documentation. Income sufficient to resume payments after 3-month forbearance period.',
              targetCloseDate: new Date(today.getFullYear(), today.getMonth() + 1, 15)
            },
            {
              loan: createdLoans[4]._id, caseType: 'repayment_plan',
              status: 'open', priority: 'medium',
              notes: 'Borrower requesting 6-month repayment plan to catch up on 1 missed payment plus maintain current payments.',
              targetCloseDate: new Date(today.getFullYear(), today.getMonth() + 0, 30)
            },
            {
              loan: createdLoans[0]._id, caseType: 'loan_modification',
              status: 'open', priority: 'critical',
              notes: 'Borrower 120 DPD. Need to establish contact before foreclosure referral. Potential HAMP-style modification if income supports.',
              targetCloseDate: new Date(today.getFullYear(), today.getMonth() + 0, 20)
            }
          ];

          LossMitigation.create(lmCases, function(err) {
            if (err) return next(err);
            res.redirect('/dashboard?seeded=1');
          });
        });
      });
    });
  }).catch(next);
});

module.exports = router;
