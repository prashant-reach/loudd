# Tax — India Reference Primer

> Reference for the Scriptwriter and Linter. Updated when major changes hit (Budget, mid-year stimulus, regime rule shifts).
> **Last updated**: 2026-05-26. Numbers below reflect FY 2025-26 / AY 2026-27 unless otherwise noted.
> **NOTE**: Always cross-check current rates with [incometaxindia.gov.in](https://www.incometaxindia.gov.in) before publishing tax-specific posts.

---

## Regime choice (the most common confusion)

Two parallel tax regimes since FY 2023-24:

### New regime (default since FY 2023-24, made stickier in 2024-25 Budget)

| Slab (FY 2025-26) | Rate |
|---|---|
| Up to ₹3 lakh | Nil |
| ₹3 – 7 lakh | 5% |
| ₹7 – 10 lakh | 10% |
| ₹10 – 12 lakh | 15% |
| ₹12 – 15 lakh | 20% |
| Above ₹15 lakh | 30% |

- Standard deduction: ₹75,000 (raised in 2024-25 Budget from ₹50k)
- Section 87A rebate: full rebate up to ₹7 lakh taxable income → effective zero tax if income ≤ ₹7 lakh + standard deduction
- 80CCD(2) (employer NPS contribution) still allowed
- Family pension deduction: 1/3rd or ₹25,000, whichever lower

### Old regime (deduction-heavy)

| Slab (FY 2025-26) | Rate |
|---|---|
| Up to ₹2.5 lakh | Nil |
| ₹2.5 – 5 lakh | 5% |
| ₹5 – 10 lakh | 20% |
| Above ₹10 lakh | 30% |

- Standard deduction: ₹50,000
- 80C cap: ₹1.5 lakh (PPF, ELSS, EPF, life insurance premium, principal home loan, NSC, ULIP)
- 80D health insurance: ₹25k self/family + ₹50k senior parents
- 80CCD(1B) additional NPS: ₹50,000
- HRA exemption: actual / 50% (metro) or 40% (non-metro) / rent − 10% of basic — whichever lowest
- Home loan interest: ₹2 lakh self-occupied
- LTA: 2 trips in 4-year block

### Surcharge (both regimes, applies above ₹50 lakh)

| Taxable income | Surcharge |
|---|---|
| ₹50 lakh – ₹1 cr | 10% |
| ₹1 cr – ₹2 cr | 15% |
| ₹2 cr – ₹5 cr | 25% (new regime caps at 25%) |
| Above ₹5 cr (old regime) | 37% |
| Above ₹5 cr (new regime) | 25% (cap from FY 2023-24) |

### Cess (both regimes)

Health and Education Cess: 4% on (tax + surcharge).

### Quick mental model

- **Income up to ₹15 LPA**: usually new regime wins unless 80C + HRA + home loan are all maxed
- **Income ₹15-30 LPA + meaningful HRA + home loan + 80C/80D maxed**: old regime can still win
- **Income above ₹50 LPA**: new regime almost always wins because of the 25% surcharge cap

---

## ESOPs / RSUs — taxation

Two tax events:

1. **At exercise (ESOPs) / vest (RSUs)**: perquisite tax on (FMV − exercise price) × number of shares, taxed at slab rate as salary income. Employer deducts TDS.
2. **At sale**: capital gains on (sale price − FMV at exercise/vest).

| Holding period after exercise/vest | Tax |
|---|---|
| Unlisted shares: < 24 months | STCG at slab rate |
| Unlisted shares: ≥ 24 months | LTCG at 20% with indexation (pre-23 July 2024) OR 12.5% without indexation (from 23 July 2024) |
| Listed shares (Indian): < 12 months | STCG at 20% (raised from 15% in 2024-25 Budget) |
| Listed shares (Indian): ≥ 12 months | LTCG at 12.5% above ₹1.25 lakh exemption (raised from ₹1 lakh) |
| Foreign listed (US RSUs) | Treated as unlisted for India tax — LTCG at 12.5% after 24 months |

### Special note on startup ESOPs

- Indian unlisted private cos: perq tax payable at exercise even if shares not yet liquid. This is the "cliff vest tax trap" that catches many first-time ESOP holders.
- DPIIT-recognized startups: optional deferral of perq tax up to earlier of (a) 48 months from exercise, (b) sale, (c) leaving the company.

---

## Capital gains (post 23 July 2024 simplification)

| Asset | STCG period | STCG rate | LTCG period | LTCG rate |
|---|---|---|---|---|
| Listed equity (Indian) + equity MFs | < 12 mo | 20% | ≥ 12 mo | 12.5% (above ₹1.25 lakh) |
| Unlisted equity, debt MFs (post-1-Apr-2023 investments), foreign equity | < 24 mo | Slab | ≥ 24 mo | 12.5% (no indexation) |
| Real estate (post-23-Jul-2024) | < 24 mo | Slab | ≥ 24 mo | 12.5% no indexation OR 20% with indexation (taxpayer's choice, grandfathered for property bought before 23 Jul 2024) |
| Gold (physical, ETFs, SGBs sold pre-maturity) | < 24 mo | Slab | ≥ 24 mo | 12.5% no indexation |
| Sovereign Gold Bonds (held to maturity 8 years) | — | — | — | Tax-free on redemption |
| Debt MFs (post-1-Apr-2023 investments) | Always slab rate | — | — | — |

### Indexation removal — important context

- 2024-25 Budget removed indexation benefit for most LTCG.
- Real estate gets the choice (12.5% no indexation OR 20% with indexation, whichever lower) ONLY for property purchased before 23 July 2024. Acquired after: 12.5% flat, no indexation.

---

## HRA — exemption math (old regime only)

```
HRA exemption = MIN(
  actual HRA received,
  50% of basic (metro: Delhi/Mum/Kol/Chennai) OR 40% of basic (other cities),
  actual rent paid − 10% of basic
)
```

Required: rent receipts; PAN of landlord if annual rent > ₹1 lakh.

---

## Self-occupied home loan (old regime only)

- Interest deduction: up to ₹2 lakh under Section 24(b)
- Principal deduction: up to ₹1.5 lakh under 80C (shared with EPF/PPF/ELSS — one common cap)
- Pre-construction interest: deductible in 5 equal installments from year of possession

---

## ELSS lock-in (relevant for "Should I worry about this" posts)

- 3-year lock-in from each SIP installment (NOT from start of SIP)
- Means: a 3-year SIP has each monthly installment locked separately. Only the first installments fully redeemable after exactly 3 years; later installments stay locked.
- 80C deduction (old regime only) up to ₹1.5 lakh
- Returns: 12.5% LTCG on gains above ₹1.25 lakh per year (since 23 July 2024)

---

## Common questions / common confusions to surface in content

- *"Should I switch to new regime?"* — usually yes if 80C is the only deduction; usually no if HRA + home loan + 80C all in play
- *"Why is my offer letter CTC so different from what hits my account?"* — variables vary by employer; perquisite components like ESOPs/insurance/meal vouchers/transport allowance show in CTC but never land as cash
- *"Why did my ESOP perq tax wipe out half my salary one month?"* — vesting events at unlisted cos trigger immediate slab-rate tax on FMV uplift, deducted at source
- *"Why does my SIP returns vs PPF math look weird?"* — XIRR vs absolute % confusion, plus tax treatment differences post-2024 indexation removal

---

## What to never claim in scripts

- Specific tax savings without "based on the regime you're in" caveat
- 80C + 80CCD(1B) combined caps beyond what's allowed
- "Old regime is always better" (often wrong post-2024-25 Budget)
- "New regime has no deductions" (it has standard deduction, 80CCD(2), and family pension deduction)
