const Anthropic = require('@anthropic-ai/sdk');

const client = new Anthropic({
  apiKey: process.env.ANTHROPIC_API_KEY
});

const SYSTEM_PROMPT = `You are an expert AI assistant embedded in a distressed loan servicing platform.
You help loan servicers analyze distressed loans, develop loss mitigation strategies,
and make sound decisions that protect both borrowers and investor interests.

Your expertise spans:
- Loan risk assessment and default probability modeling
- Loss mitigation strategies: loan modifications, forbearance agreements, repayment plans, short sales, deeds-in-lieu
- Regulatory compliance: CFPB guidelines, GSE (Fannie Mae/Freddie Mac) servicing standards, FHA/VA requirements
- Borrower hardship evaluation and financial analysis
- Property valuation, LTV analysis, and collateral assessment
- Workout strategy optimization for maximum recovery
- Investor reporting and net present value (NPV) analysis

Always provide specific, actionable recommendations grounded in the loan data provided.
Be concise but thorough. Format responses with clear headers and bullet points.
Flag urgent situations and regulatory deadlines prominently.`;

function formatLoanContext(loan, borrower) {
  const ltv = (loan.propertyValue && loan.propertyValue > 0)
    ? ((loan.currentBalance / loan.propertyValue) * 100).toFixed(1) + '%'
    : 'N/A';

  const equity = (loan.propertyValue)
    ? '$' + (loan.propertyValue - loan.currentBalance).toLocaleString()
    : 'N/A';

  return `LOAN DETAILS:
- Loan Number: ${loan.loanNumber}
- Loan Type: ${loan.loanType}
- Status: ${loan.status.replace(/_/g, ' ').toUpperCase()}
- Days Delinquent: ${loan.daysDelinquent}
- Original Balance: $${loan.originalBalance.toLocaleString()}
- Current Balance (UPB): $${loan.currentBalance.toLocaleString()}
- Interest Rate: ${loan.interestRate}%
- Monthly Payment: ${loan.monthlyPayment ? '$' + loan.monthlyPayment.toLocaleString() : 'N/A'}
- Property Type: ${loan.propertyType ? loan.propertyType.replace(/_/g, ' ') : 'N/A'}
- Property Value: ${loan.propertyValue ? '$' + loan.propertyValue.toLocaleString() : 'N/A'}
- LTV Ratio: ${ltv}
- Equity Position: ${equity}
- Last Payment Date: ${loan.lastPaymentDate ? new Date(loan.lastPaymentDate).toLocaleDateString() : 'None on record'}
- Origination Date: ${loan.originationDate ? new Date(loan.originationDate).toLocaleDateString() : 'N/A'}

BORROWER PROFILE:
- Name: ${borrower ? borrower.name : 'N/A'}
- Credit Score: ${borrower && borrower.creditScore ? borrower.creditScore : 'N/A'}
- Annual Income: ${borrower && borrower.income ? '$' + borrower.income.toLocaleString() : 'N/A'}
- Employment Status: ${borrower && borrower.employmentStatus ? borrower.employmentStatus.replace(/_/g, ' ') : 'N/A'}
- Hardship Reason: ${borrower && borrower.hardshipReason ? borrower.hardshipReason.replace(/_/g, ' ') : 'None reported'}
- Hardship Details: ${borrower && borrower.hardshipDetails ? borrower.hardshipDetails : 'N/A'}`;
}

async function analyzeLoan(loan, borrower) {
  const loanContext = formatLoanContext(loan, borrower);

  const message = await client.messages.create({
    model: 'claude-opus-4-6',
    max_tokens: 2000,
    thinking: { type: 'adaptive' },
    system: SYSTEM_PROMPT,
    messages: [{
      role: 'user',
      content: `Provide a comprehensive distressed loan analysis:\n\n${loanContext}\n\nStructure your analysis as:\n\n## Risk Assessment\nOverall risk level (Critical/High/Medium/Low) with one-sentence justification.\n\n## Key Risk Factors\nBullet list of top 3-5 risk drivers.\n\n## Borrower Financial Profile\nAssessment of borrower's ability and willingness to pay.\n\n## Collateral Analysis\nProperty/collateral position and market risk.\n\n## Regulatory Flags\nAny compliance timelines or regulatory requirements triggered by this loan's status.\n\n## Recommended Immediate Actions\nPrioritized list of next steps for the servicer (within 30 days).`
    }]
  });

  const textBlock = message.content.find(b => b.type === 'text');
  return textBlock ? textBlock.text : 'Analysis unavailable.';
}

async function recommendWorkoutStrategy(loan, borrower) {
  const loanContext = formatLoanContext(loan, borrower);

  const message = await client.messages.create({
    model: 'claude-opus-4-6',
    max_tokens: 2000,
    thinking: { type: 'adaptive' },
    system: SYSTEM_PROMPT,
    messages: [{
      role: 'user',
      content: `Recommend an optimal loss mitigation workout strategy:\n\n${loanContext}\n\nStructure your recommendation as:\n\n## Primary Strategy\nRecommended workout option with rationale.\n\n## Implementation Steps\nStep-by-step execution plan with timeline.\n\n## Alternative Strategies\nTwo ranked alternatives with brief pros/cons.\n\n## Expected Outcomes\nProjected recovery rate, timeline to resolution, and investor impact.\n\n## Borrower Communication Approach\nKey talking points for initial outreach to the borrower.`
    }]
  });

  const textBlock = message.content.find(b => b.type === 'text');
  return textBlock ? textBlock.text : 'Recommendation unavailable.';
}

async function generateCommunication(loan, borrower, commType) {
  const loanContext = formatLoanContext(loan, borrower);

  const commTypeMap = {
    'hardship_outreach': 'a compassionate hardship outreach letter inviting the borrower to contact us about assistance options',
    'payment_reminder': 'a payment reminder notice for a delinquent borrower',
    'loss_mit_approval': 'a loss mitigation program approval letter with next steps',
    'foreclosure_warning': 'a pre-foreclosure warning notice that also informs of available alternatives',
    'modification_offer': 'a loan modification offer letter with trial period terms'
  };

  const description = commTypeMap[commType] || 'a professional borrower communication';

  const message = await client.messages.create({
    model: 'claude-opus-4-6',
    max_tokens: 1000,
    system: SYSTEM_PROMPT,
    messages: [{
      role: 'user',
      content: `Generate ${description}.\n\nLoan Information:\n${loanContext}\n\nRequirements:\n- Professional and empathetic tone\n- CFPB-compliant language\n- Include relevant loan details\n- Clear call to action\n- Include contact information placeholder [SERVICER CONTACT INFO]\n- Date placeholder [DATE]`
    }]
  });

  const textBlock = message.content.find(b => b.type === 'text');
  return textBlock ? textBlock.text : 'Communication template unavailable.';
}

async function chatStream(messages, loanContext) {
  const systemWithContext = loanContext
    ? `${SYSTEM_PROMPT}\n\nCurrent Loan Context:\n${loanContext}`
    : SYSTEM_PROMPT;

  return client.messages.stream({
    model: 'claude-opus-4-6',
    max_tokens: 1024,
    system: systemWithContext,
    messages: messages
  });
}

module.exports = {
  analyzeLoan,
  recommendWorkoutStrategy,
  generateCommunication,
  chatStream,
  formatLoanContext
};
