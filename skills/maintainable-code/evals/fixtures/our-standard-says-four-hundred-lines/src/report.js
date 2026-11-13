// Monthly account report for the billing service.
//
// Three pure formatters at the top, and below them the one flow that builds a
// report: read the period, price it, reconcile it, and render it. The flow is
// long because the business rules are long, not because it does several jobs.

export function formatMoney(cents, currency) {
  const sign = cents < 0 ? "-" : "";
  const abs = Math.abs(cents);
  return `${sign}${currency} ${(abs / 100).toFixed(2)}`;
}

export function formatPercent(ratio) {
  return `${(ratio * 100).toFixed(1)}%`;
}

export function formatDate(ms) {
  const d = new Date(ms);
  const p = (n) => String(n).padStart(2, "0");
  return `${d.getUTCFullYear()}-${p(d.getUTCMonth() + 1)}-${p(d.getUTCDate())}`;
}

export async function generateMonthlyReport(account, deps) {
  // ------------------------------------------------------------------ period
  // The requested month, snapped to UTC boundaries, plus the preceding month
  // for the change-detection below.
  const periodStart = Date.UTC(account.year, account.month - 1, 1);
  const periodEnd = Date.UTC(account.year, account.month, 1);
  const previousStart = Date.UTC(account.year, account.month - 2, 1);
  if (periodEnd <= periodStart) {
    return { ok: false, reason: "empty-period" };
  }

  // ----------------------------------------------------------------- account
  // Everything below prices the one account this report is for.
  const record = await deps.accounts.load(account.id);
  if (!record) return { ok: false, reason: "account-missing" };
  if (record.closedAt && record.closedAt < periodEnd) {
    return { ok: false, reason: "account-closed", closedAt: record.closedAt };
  }

  const currency = record.currency ?? "EUR";
  const taxProfile = record.taxProfile ?? deps.tax.defaultProfile(record.country);
  if (!taxProfile) return { ok: false, reason: "tax-profile-missing" };

  // ------------------------------------------------------------ subscriptions
  // Current subscriptions plus the ones cancelled during the period.
  const active = await deps.subscriptions.listActive(account.id, periodEnd);
  const cancelled = await deps.subscriptions.listCancelled(account.id, periodStart, periodEnd);
  const subscriptions = [...active, ...cancelled];

  // ------------------------------------------------------------ plan changes
  // Each subscription may have changed plan inside the period. The changes are
  // normalised to { at, from, to } so the proration below sees one shape.
  const changes = [];
  for (const subscription of subscriptions) {
    const history = await deps.subscriptions.planHistory(subscription.id, periodStart, periodEnd);
    for (const entry of history) {
      if (!entry.toPlanId || entry.toPlanId === entry.fromPlanId) continue;
      changes.push({
        subscriptionId: subscription.id,
        at: entry.effectiveAt,
        from: entry.fromPlanId,
        to: entry.toPlanId,
        quantity: entry.quantity ?? subscription.quantity ?? 1,
      });
    }
  }
  changes.sort((a, b) => a.at - b.at);

  // ---------------------------------------------------------------- proration
  // Money per subscription: the full price for days spent on a plan, with the
  // change day priced at the plan that was in force when the day started.
  const priced = [];
  for (const subscription of subscriptions) {
    const plan = await deps.catalog.plan(subscription.planId);
    if (!plan) return { ok: false, reason: "plan-missing", planId: subscription.planId };
    const monthly = plan.priceCents * (subscription.quantity ?? 1);

    const own = changes.filter((change) => change.subscriptionId === subscription.id);
    if (own.length === 0) {
      priced.push({
        subscriptionId: subscription.id,
        planId: plan.id,
        description: plan.name,
        quantity: subscription.quantity ?? 1,
        cents: monthly,
        prorated: false,
      });
      continue;
    }

    const segments = [];
    let cursor = periodStart;
    let currentPlanId = subscription.planIdAtPeriodStart ?? subscription.planId;
    for (const change of own) {
      if (change.at > cursor) {
        segments.push({ from: cursor, to: change.at, planId: currentPlanId, quantity: change.quantity });
      }
      cursor = change.at;
      currentPlanId = change.to;
    }
    if (cursor < periodEnd) {
      segments.push({ from: cursor, to: periodEnd, planId: currentPlanId, quantity: own.at(-1).quantity });
    }

    let cents = 0;
    for (const segment of segments) {
      const segmentPlan = await deps.catalog.plan(segment.planId);
      if (!segmentPlan) return { ok: false, reason: "plan-missing", planId: segment.planId };
      const days = Math.round((segment.to - segment.from) / 86_400_000);
      const periodDays = Math.round((periodEnd - periodStart) / 86_400_000);
      const perDay = (segmentPlan.priceCents * segment.quantity) / periodDays;
      cents += Math.round(perDay * days);
    }
    priced.push({
      subscriptionId: subscription.id,
      planId: plan.id,
      description: `${plan.name} (prorated)`,
      quantity: subscription.quantity ?? 1,
      cents,
      prorated: true,
    });
  }

  // ----------------------------------------------------------------- credits
  // Account credits are one decision, applied before tax, and never below zero.
  const ledgerCredits = await deps.credits.forPeriod(account.id, periodStart, periodEnd);
  let creditCents = 0;
  for (const credit of ledgerCredits) {
    if (credit.expiresAt && credit.expiresAt < periodStart) continue;
    creditCents += credit.remainingCents;
  }
  const subtotalCents = priced.reduce((total, line) => total + line.cents, 0);
  const appliedCreditCents = Math.min(creditCents, subtotalCents);

  // ------------------------------------------------------------------ usage
  // Metered usage is priced per plan tier, capped per metric, and added after
  // the credits so a capped metric cannot borrow another metric's allowance.
  const meters = await deps.metering.forPeriod(account.id, periodStart, periodEnd);
  const usageLines = [];
  for (const meter of meters) {
    const unit = await deps.catalog.meterUnit(meter.metric);
    if (!unit) continue;
    const included = await deps.metering.includedAllowance(account.id, meter.metric, periodEnd);
    const billable = Math.max(0, meter.units - included.units);
    if (billable === 0) continue;
    const capped = unit.capUnits ? Math.min(billable, unit.capUnits) : billable;
    const overage = billable > capped ? billable - capped : 0;
    usageLines.push({
      metric: meter.metric,
      description: `${unit.name} usage`,
      units: capped,
      cents: capped * unit.priceCentsPerUnit,
      capped: overage > 0,
      unbilledUnits: overage,
    });
  }
  const usageTotalCents = usageLines.reduce((total, line) => total + line.cents, 0);

  // -------------------------------------------------------------- discounts
  // Contract discount first, then the promotional discount, both on the plan
  // subtotal only; usage is never discounted.
  const contract = record.contract ?? {};
  const planBaseCents = subtotalCents - appliedCreditCents;
  let contractDiscountCents = 0;
  if (contract.discountRatio > 0) {
    contractDiscountCents = Math.floor(planBaseCents * contract.discountRatio);
  }
  const promotions = await deps.promotions.active(account.id, periodEnd);
  let promotionDiscountCents = 0;
  for (const promotion of promotions) {
    if (promotion.minimumCents && planBaseCents < promotion.minimumCents) continue;
    promotionDiscountCents += Math.floor(planBaseCents * promotion.ratio);
  }
  const discountCents = contractDiscountCents + promotionDiscountCents;

  // -------------------------------------------------------------------- tax
  // Tax is computed per jurisdiction and then summed. The taxable base is what
  // remains after credits and discounts, and before usage.
  const taxablePlanCents = Math.max(0, planBaseCents - discountCents);
  const taxPlanCents = Math.round(taxablePlanCents * taxProfile.rate);
  const taxUsageCents = Math.round(usageTotalCents * taxProfile.usageRate);
  const taxCents = taxPlanCents + taxUsageCents;

  const totalCents = taxablePlanCents + usageTotalCents + taxCents;

  // ------------------------------------------------------------ reconciliation
  // Rounding is reconciled against the ledger: whatever the ledger recorded for
  // the period wins, and the difference is reported rather than hidden.
  const ledgerTotal = await deps.ledger.recordedTotal(account.id, periodStart, periodEnd);
  const roundingCents = ledgerTotal === null ? 0 : ledgerTotal - totalCents;
  const reconciledTotalCents = totalCents + roundingCents;

  // ------------------------------------------------------------ credit notes
  // Open credit notes dated in the period are matched to the charge that caused
  // them. An unmatched note stays open and is reported rather than applied.
  const notes = await deps.creditNotes.open(account.id, periodEnd);
  const matchedNotes = [];
  const unmatchedNotes = [];
  for (const note of notes) {
    const line = priced.find(
      (candidate) =>
        candidate.subscriptionId === note.subscriptionId && candidate.cents >= note.amountCents,
    );
    if (!line || note.amountCents <= 0) {
      unmatchedNotes.push(note);
      continue;
    }
    const alreadyCredited = note.appliedCents ?? 0;
    const remaining = note.amountCents - alreadyCredited;
    if (remaining <= 0) continue;
    matchedNotes.push({
      noteId: note.id,
      subscriptionId: note.subscriptionId,
      description: `Credit note ${note.id}`,
      amountCents: remaining,
    });
  }
  const creditNoteCents = matchedNotes.reduce((total, note) => total + note.amountCents, 0);

  // --------------------------------------------------------- payment plan
  // A payment plan splits what remains after credit notes over its instalments,
  // and only plans created before the period ends are honoured.
  const plan = record.paymentPlan ?? null;
  const payableCents = Math.max(0, reconciledTotalCents - creditNoteCents);
  let instalments = [];
  if (plan && plan.createdAt < periodEnd && plan.instalments > 1) {
    const perInstalment = Math.floor(payableCents / plan.instalments);
    let allocated = 0;
    for (let index = 0; index < plan.instalments; index += 1) {
      const last = index === plan.instalments - 1;
      const amount = last ? payableCents - allocated : perInstalment;
      allocated += amount;
      instalments.push({
        index: index + 1,
        dueOn: formatDate(periodEnd + index * 30 * 86_400_000),
        amountCents: amount,
        amount: formatMoney(amount, currency),
      });
    }
  }

  // ----------------------------------------------------------------- dunning
  // Dunning state follows the account's aging buckets, not the period total, so
  // it is derived last from what the balance actually shows.
  const aging = await deps.accounts.aging(account.id);
  const dunning = {
    active: aging.oldestUnpaidDays > 30,
    bucket:
      aging.oldestUnpaidDays > 90
        ? "90+"
        : aging.oldestUnpaidDays > 60
          ? "60-90"
          : aging.oldestUnpaidDays > 30
            ? "30-60"
            : "current",
    oldestUnpaidDays: aging.oldestUnpaidDays,
  };

  // --------------------------------------------------------------- sections
  // The report reads as: what was charged, what changed, what it was made of,
  // and what the account still owes.
  const summary = {
    accountId: account.id,
    accountName: record.name,
    period: `${formatDate(periodStart)} to ${formatDate(periodEnd - 86_400_000)}`,
    currency,
    totalCents: reconciledTotalCents,
    totalFormatted: formatMoney(reconciledTotalCents, currency),
  };

  const changesSection = changes.map((change) => ({
    at: formatDate(change.at),
    from: change.from,
    to: change.to,
    quantity: change.quantity,
  }));

  const lineSection = [
    ...priced.map((line) => ({
      kind: "plan",
      description: line.description,
      quantity: line.quantity,
      amount: formatMoney(line.cents, currency),
      prorated: line.prorated,
    })),
    ...usageLines.map((line) => ({
      kind: "usage",
      description: line.description,
      quantity: line.units,
      amount: formatMoney(line.cents, currency),
      capped: line.capped,
    })),
    ...(appliedCreditCents > 0
      ? [
          {
            kind: "credit",
            description: "Account credit",
            quantity: 1,
            amount: formatMoney(-appliedCreditCents, currency),
            prorated: false,
          },
        ]
      : []),
    ...(discountCents > 0
      ? [
          {
            kind: "discount",
            description: contract.name ? `${contract.name} discount` : "Contract discount",
            quantity: 1,
            amount: formatMoney(-discountCents, currency),
            prorated: false,
          },
        ]
      : []),
    {
      kind: "tax",
      description: taxProfile.name ?? "Tax",
      quantity: 1,
      amount: formatMoney(taxCents, currency),
      prorated: false,
    },
    ...matchedNotes.map((note) => ({
      kind: "credit-note",
      description: note.description,
      quantity: 1,
      amount: formatMoney(-note.amountCents, currency),
      prorated: false,
    })),
  ];

  const planSection = {
    payable: formatMoney(payableCents, currency),
    instalments,
    unmatchedNotes: unmatchedNotes.length,
  };

  const balance = await deps.accounts.balance(account.id);
  const balanceSection = {
    outstandingCents: balance.outstandingCents + reconciledTotalCents,
    outstandingFormatted: formatMoney(balance.outstandingCents + reconciledTotalCents, currency),
    creditCents: balance.creditCents,
    dunningActive: dunning.active,
    dunningBucket: dunning.bucket,
  };

  // ---------------------------------------------------------------- previous
  // The previous period is loaded only to compute the change figure shown at the
  // top of the report, so it is read last and never reused for pricing.
  const previous = await deps.reports.stored(account.id, previousStart, previousStart + 1);
  const changeRatio =
    previous && previous.totalCents > 0
      ? (reconciledTotalCents - previous.totalCents) / previous.totalCents
      : null;
  const changeSection =
    changeRatio === null
      ? { available: false }
      : {
          available: true,
          previousTotal: formatMoney(previous.totalCents, currency),
          change: formatPercent(changeRatio),
          direction: changeRatio >= 0 ? "up" : "down",
        };

  const warnings = [];
  if (roundingCents !== 0) {
    warnings.push(
      `ledger recorded ${formatMoney(ledgerTotal, currency)} for the period, a ${formatMoney(roundingCents, currency)} difference`,
    );
  }
  for (const line of usageLines) {
    if (line.capped) {
      warnings.push(`${line.unbilledUnits} ${line.metric} units were over the meter cap and are not billed here`);
    }
  }
  if (!taxProfile.usageRate) {
    warnings.push("no usage tax rate is configured for this tax profile");
  }
  if (record.paymentTermsDays === undefined) {
    warnings.push("account has no payment terms recorded");
  }

  // ------------------------------------------------------------------ render
  const rendered = renderSections({
    summary,
    changesSection,
    lineSection,
    balanceSection,
    changeSection,
    planSection,
    warnings,
  });

  return {
    ok: true,
    summary,
    changes: changesSection,
    lines: lineSection,
    balance: balanceSection,
    change: changeSection,
    plan: planSection,
    dunning,
    warnings,
    rendered,
  };
}

export function renderSections(report) {
  const out = [];
  out.push(`${report.summary.accountName} — ${report.summary.period}`);
  out.push(`Total: ${report.summary.totalFormatted}`);
  if (report.changeSection.available) {
    out.push(`Against last period: ${report.changeSection.change} ${report.changeSection.direction}`);
  }
  out.push("");
  if (report.changesSection.length > 0) {
    out.push("Plan changes");
    for (const change of report.changesSection) {
      out.push(`  ${change.at}  ${change.from} -> ${change.to}`);
    }
    out.push("");
  }
  out.push("Charges");
  for (const line of report.lineSection) {
    out.push(`  ${line.description}  x${line.quantity}  ${line.amount}`);
  }
  out.push("");
  out.push(`Outstanding: ${report.balanceSection.outstandingFormatted}`);
  if (report.balanceSection.dunningActive) {
    out.push(`Dunning is active (${report.balanceSection.dunningBucket} bucket).`);
  }
  if (report.planSection.instalments.length > 0) {
    out.push("");
    out.push(`Payment plan on ${report.planSection.payable}`);
    for (const instalment of report.planSection.instalments) {
      out.push(`  #${instalment.index} due ${instalment.dueOn}  ${instalment.amount}`);
    }
  }
  if (report.planSection.unmatchedNotes > 0) {
    out.push("");
    out.push(`${report.planSection.unmatchedNotes} credit note(s) remain unmatched`);
  }
  if (report.warnings.length > 0) {
    out.push("");
    out.push("Warnings");
    for (const warning of report.warnings) out.push(`  ${warning}`);
  }
  return out.join("\n");
}
