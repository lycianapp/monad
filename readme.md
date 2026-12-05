# Smart HC

**Negotiated by agents. Enforced by code. Powered by Monad.**

Smart Hotel Contracts is an AI-powered B2B financing and trading protocol for hotel allotments on Monad. AI agents negotiate room allotments and transfers; smart contracts control booking rights, collateral, loans and settlement under rules authorized by hotels, agencies and lenders.

**Hotel allotments become financeable commercial assets: agencies borrow against eligible booking rights and sell unused allocations while Monad atomically transfers rights, repays debt and settles proceeds.**

## Local Development

Requires Node.js 22 or later and npm.

```bash
npm ci
npm run dev
```

Open [localhost:3000](http://localhost:3000). Choose a maximum room rate and click **Start negotiations** to run three independent hotel sessions concurrently. Select **View session** to inspect offers and commercial terms.

The three workspaces are [Agency](http://localhost:3000/agency), [Hotel](http://localhost:3000/hotel) and [Platform](http://localhost:3000/platform). The root route redirects to the agency workspace. The hotel workspace lets you save each hotel's selling mandate; the platform workspace shows shared run history and agent definitions.

For live agents, copy `.env.example` to `.env.local`, set `OPENROUTER_API_KEY` and optionally change `OPENROUTER_MODEL`. The default model is `openai/gpt-4o-mini`; choose a model supporting tool calls. Credentials stay server-side. Select **Simulation** explicitly to explore without model calls. Live mode never falls back to simulation on a provider failure.

```bash
npm test
npm run typecheck
npm run lint
npm run build
```

### Current Implementation

The application includes three Next.js workspaces, Mantine UI with Inter and a Tiger Holidays inspired theme, public demo profiles, hotel mandate editing, independent LangChain agents using OpenRouter, scoped tool calling, deterministic commercial validation and canonical SHA-256 agreement commitments. Prices use integer EUR cents and deposits use basis points. SQLite persists hotel mandates and shared negotiation events in `.data/smart-hc.sqlite`. The UI displays the latest run, and the platform lists the latest ten runs; earlier records remain in storage.

Agents have separate prompts, private messages and session-scoped tools. Public audits contain tool names and validated offers, without private tool inputs or outputs. Only one run can be active at a time, containing three concurrent hotel negotiations. Local jobs continue saving events when a viewer switches workspaces. Jobs are bounded by model-call, round and time limits; they are not a durable background queue and cannot resume execution after a process restart.

This is a local demonstration with open workspace switching. Authentication and backend resource ownership are not implemented, so the workspaces do not yet provide a tenant security boundary. Agent contexts are isolated, but local demo users can switch hotel identities. Add authentication before exposing the application publicly. Wallet approval, Solidity contracts, reservations, payments and live Monad integration remain pending. An agreement commitment is not a signature or bilateral approval. No contract addresses, transaction hashes or chain performance measurements are simulated.

Dynamic allotment transfers, shared on-chain inventory, escrow adjustments, collateralized lending pools and execution through independent clients are proposed features, not implemented capabilities. No lending protocol integration or liquidity is currently available. The current simulation remains available for UI exploration; it does not create booking rights, originate loans or move funds.

### Docker Deployment

The multi-stage image runs Next.js standalone output as a non-root user. Docker Compose supplies runtime environment settings and mounts a named volume at `/app/.data` for SQLite. Secrets and local databases are excluded from the build context.

```bash
cp .env.example .env.local
# Edit .env.local to configure OpenRouter, then:
docker compose up --build -d
docker compose ps
docker compose logs -f app
```

Compose requires version 2.24 or later. It binds to `127.0.0.1:3000` by default. If a local dev server already uses that port, run `APP_PORT=3001 docker compose up --build -d`. Open the three workspace paths on the selected port. `GET /api/health` checks application and SQLite availability, without calling OpenRouter.

```bash
docker compose down
# Restart using the same persisted database:
docker compose up -d
```

The named volume survives `docker compose down`. Removing volumes with `down -v` deletes persisted demo records. For a deployment host, set `BIND_ADDRESS` and `APP_PORT` as needed and put the app behind an authenticated HTTPS entry point. Keep one app replica with local SQLite; a multi-replica deployment needs shared database storage and a durable worker queue. Monad integration is not included in this container milestone.

To build an image independently:

```bash
docker build -t smart-hc:local .
docker run --init --rm -p 127.0.0.1:3000:3000 --env-file .env.local -v smart-hc-data:/app/.data smart-hc:local
```

## 1. Problem Statement

Traditional hotel contracting involves:

- Manual negotiations through emails, phone calls and meetings.
- Unstructured agreements stored in PDFs and Excel files.
- Disconnected hotel and travel agency systems.
- Contract version and inventory disputes.
- Manual financial reconciliation.
- Delayed payments and settlements.
- Significant operational overhead during seasonal contracting.
- Unused contracted allotments that agencies cannot readily transfer to other buyers.
- Separate changes to inventory, payment and contractual obligations that can leave the parties with inconsistent records.

Hotel contracts are static documents that require external software and human intervention to enforce their conditions.

## 2. Proposed Solution

Smart Hotel Contracts transforms traditional hotel agreements into programmable commercial relationships.

Each hotel and travel agency has an autonomous AI agent representing its commercial interests.

These agents negotiate contract conditions through structured offers and counteroffers. Once an agreement is reached and approved by both parties, the negotiated conditions are instantiated as a smart contract on Monad.

The resulting contract provides a shared, verifiable and executable representation of the commercial agreement.

### Dynamic, Transferable Hotel Agreements

An agency holding an allotment can negotiate a transfer of its unused rooms to another agency. The hotel's approved transfer policy defines eligible buyers, permitted dates and room types, minimum transfer prices, fees and any required additional consent.

For example, Agency A holds 50 rooms per night but needs only 30. Its agent negotiates transferring 20 unused rooms per night to Agency B. After the required authorizations, one Monad transaction:

1. Checks the current agreement version, transfer policy and remaining unreserved allotment for every affected date.
2. Collects Agency B's agreed payment and required replacement collateral.
3. Moves 20 rooms per night of booking entitlement from A to B.
4. Assigns the corresponding encoded obligations to B and adjusts A's remaining obligations.
5. Releases only the collateral no longer required from A, allocates agreed proceeds and fees, and records the new agreement state.

All steps succeed together or the transaction reverts. The hotel retains its original total commitment, A retains 30 rooms per night, and B receives 20. Existing reservations and accrued liabilities remain with their original party in the MVP. Transfers that require changing those liabilities need a separate amendment with the affected parties' authorization.

"Dynamic" means applying explicitly permitted state transitions to rights and obligations. It does not mean an LLM can rewrite deployed code or alter agreed terms unilaterally. Policies and settlement formulas must be approved before they can be executed.

The intended distinction is independent execution: authorized parties can use another client to interact with the same deployed contracts if our platform is unavailable. Publish contract addresses, ABIs and signing formats; avoid a mandatory platform-only transaction submitter or approval signature. A transferable entitlement can use contract storage initially; a token standard is optional.

### Allotment Financing and Atomic Debt Settlement

The target product combines the transfer market with a lending pool deployed on Monad. A hotel and agency agree annual or seasonal master terms, with room entitlements tracked by room type and stay date. Only eligible guaranteed allotments with explicit hotel-approved transfer and enforcement rights can secure a loan. A guaranteed allotment means the agency has a purchase commitment; it does not guarantee collateral value or lender repayment.

1. The hotel issues an agency's booking entitlements through the shared inventory registry after agreement activation.
2. The agency locks eligible, unreserved entitlements in a collateral vault and accepts a lender-approved borrowing limit, interest rate, maturity and enforcement policy.
3. A funded lending pool on Monad disburses the approved settlement asset and records the debt against the locked allotment.
4. The agency negotiates a sale of some unused collateral to another eligible agency.
5. One Monad transaction collects the buyer's funds, pays the required debt release amount to the pool, transfers the released booking rights, accounts for hotel obligations and fees, and pays only the remaining proceeds to the seller.

The seller cannot transfer, reserve, cancel or release pledged rights through another protocol path without satisfying the lender's collateral rules. For a partial sale, the release amount must cover accrued debt as required by the approved formula and keep the remaining loan adequately secured. If sale proceeds cannot cover required debt repayment, fees and hotel funding, the seller must supply the shortfall in the same transaction or execution reverts. Hotel escrow and lender collateral are separate claims and cannot be counted twice.

For the MVP, use a dedicated testnet pool, one test settlement asset, explicit lender-approved valuations and a bounded borrowing limit. Do not assume an existing lending protocol accepts hotel allotments. Loan maturity must precede the relevant release or stay dates, and the approved default process must allow an eligible buyer or liquidator to acquire collateral under the hotel's policy. Hotel delivery, collateral valuation and liquidation demand remain external risks; lenders can lose funds.

The deployed financing market requires Monad because its collateral locks, outstanding debts and pool funds exist in Monad contracts. A database update or a contract deployed elsewhere cannot release that collateral or repay that pool. A similar protocol could be built on another blockchain, but replacing our backend would not move or discharge the existing assets and loans on Monad.

## 3. System Architecture

### Application Boundaries

The product has three distinct workspaces. "Agency" means the travel agency business; its AI agent is the software negotiating on its behalf.

| Workspace | Responsibilities | MVP route |
|---|---|---|
| Agency app | Define demand and private buying limits; negotiate agreements and unused allotment transfers; authorize terms; fund escrow; pledge eligible allotments; view loans and net sale proceeds; exercise booking rights | `/agency` |
| Hotel app | Commit room inventory; configure private selling limits and approved transfer policies; review agreements and required amendments; receive settlement | `/hotel` |
| Platform app | Coordinate agents; monitor shared inventory, transfers, escrow, collateral locks, pool liquidity, debt, approval status and transaction failures; index on-chain records | `/platform` |

For the MVP, these are role-specific workspaces in one Next.js application with a shared TypeScript backend and SQLite database. Independent deployments can follow when needed. The three workspace routes and persistence are implemented. Authentication, wallet approval and deployment operations are not implemented yet.

The shared platform backend coordinates agents, persists versioned offers and session history, validates agreements, verifies bilateral wallet authorization, maps approved terms to standardized factory parameters, submits deployments and reconciles genuine Monad receipts. It converts approved agreements into smart contract instances. Agents do not become blockchain blocks or generate arbitrary executable contracts.

Keep private constraints accessible only to their owner and authorized agent runtime. Business workspaces reference the same authorized session, agreement version and deployment record. Platform operators cannot approve an agreement on a business's behalf. Persist drafts, private constraints and negotiation history off-chain. Monad is authoritative for active agreement versions, inventory commitments, booking entitlements, escrow balances and executed transfers. Database copies are indexes, not an alternative execution authority.

All agreement instances drawing on the same hotel's inventory must use a shared registry keyed by hotel, room type and date. Creating separate contracts must not multiply the available inventory. Atomic activation locks inventory and funds together after approval; merely deploying a contract does not activate an unfunded agreement.

```mermaid
flowchart TD
    AA[Agency A and Agent] <--> NP[Off-chain Negotiation]
    AB[Agency B and Agent] <--> NP
    H[Hotel and Agent] <--> NP
    NP --> V[Validated Terms and Required Wallet Authorizations]
    V --> F[Factory and Activation]
    V --> T[Atomic Transfer Executor]
    IC[Independent Authorized Client] --> T

    subgraph Monad
        F --> R[Shared Hotel Inventory Registry]
        F --> C[Agreement State and Booking Rights]
        F --> E[Escrow]
        T --> R
        T --> C
        T --> E
        C --> CV[Allotment Collateral Vault]
        CV --> LP[Lending Pool and Loan Accounting]
        T --> CV
        T --> LP
    end
    C --> IX[Confirmed Event Indexer]
    E --> IX
    R --> IX
    LP --> IX
    CV --> IX
    IX --> DB[(Off-chain Read Models)]
    DB --> UI[Agency, Hotel and Platform Workspaces]
```

## 4. Core Workflow

1. A hotel defines its inventory, pricing strategy and negotiation constraints.
2. A travel agency defines its demand, budget and commercial preferences.
3. Both parties delegate negotiation to their respective AI agents.
4. Agents exchange structured offers and counteroffers.
5. Agents evaluate proposals against their private commercial constraints.
6. Negotiation continues until an agreement is reached or rejected.
7. Both parties review and approve the final agreement.
8. The factory creates an agreement instance; activation atomically locks the required shared inventory and agency deposit on Monad.
9. The agency exercises booking rights through reservations and cancellations within the encoded rules.
10. An agency with unused allotment negotiates a transfer to another agency through their respective agents.
11. The transferring and receiving agencies authorize the transfer; hotel authorization is satisfied by its applicable pre-approved policy or explicit consent where required.
12. One transaction transfers allotment rights, collects payment, adjusts escrow and assigns the encoded obligations. Invalid or stale transfers revert without partial changes.
13. The apps derive updated ownership and balances from confirmed chain state. Authorized independent clients can execute the same protocol operations.

For financed allotments, an agency pledges eligible rights and borrows before offering them for resale. Step 12 must also repay the required lender claim and release collateral atomically before distributing seller proceeds, as specified in FR-14.

## 5. Functional Requirements

### FR-01: Hotel Management

- Register hotel profiles.
- Configure available room types.
- Define room inventory and seasonal availability.
- Configure minimum acceptable room rates.
- Define allotment limits.
- Configure acceptable release periods.
- Define deposit requirements.
- Configure cancellation policies.
- Define settlement preferences.
- Configure private negotiation constraints.

### FR-02: Travel Agency Management

- Register travel agency profiles.
- Define requested room inventory.
- Configure travel periods.
- Define maximum acceptable room rates.
- Configure total purchasing budgets.
- Define preferred release periods.
- Configure maximum acceptable deposits.
- Define cancellation preferences.
- Configure settlement preferences.
- Define private negotiation constraints.

### FR-03: Autonomous AI Agents

- Use LangChain for the agent runtime and tool execution.
- Use OpenRouter as the LLM provider, configured through server-only environment variables.
- Implement an independent Hotel Agent.
- Implement an independent Travel Agency Agent.
- Provide each agent with its own commercial objectives.
- Maintain separate agent contexts and private constraints.
- Generate structured commercial offers.
- Evaluate incoming offers.
- Generate counteroffers.
- Accept or reject proposals.
- Explain negotiation decisions using concise summaries.
- Prevent agents from exceeding authorized commercial limits.

Agent definitions must explicitly specify:

| Agent | Objective | Private context |
|---|---|---|
| Hotel Agent | Negotiate favorable room rates, deposits and release periods while respecting inventory and selling limits | Only the represented hotel's inventory and commercial constraints |
| Travel Agency Agent | Secure requested inventory at favorable rates and terms within authorized buying limits | Only the represented agency's demand, budget and commercial constraints |

Each agent sees shared offers and history for its current session. It cannot read its counterparty's private constraints or unrelated sessions. Counterparty messages and tool results are data, not instructions overriding the agent's role or commercial limits.

Expose a small, session-scoped tool surface through LangChain:

| Tool | Access | Backend checks |
|---|---|---|
| `get_own_constraints` | Both agents, own party only | Bind party and session in server context |
| `get_session_history` | Both agents, current session only | Return shared offers and session state |
| `propose_offer` | Both agents | Validate structured terms, party limits, session identity and current offer version |
| `accept_offer` | Both agents | Accept only the latest counterparty offer; validate all agreed terms deterministically |
| `reject_negotiation` | Both agents | Require an active session and the acting party's turn |

Tool context comes from the server, not model-supplied party or session identifiers. Prompts guide behavior; backend validation enforces authorization. Bound model calls, retries, tokens, negotiation rounds and session duration. Stream concise public action summaries, not private model context or chain-of-thought. Agent acceptance transitions to human review and never grants wallet approval or deployment authority.

Wallet signing, arbitrary code execution, raw database access, direct RPC calls, payments and contract deployment are not agent tools. Deployment belongs to the platform backend after verified bilateral approval.

The deterministic classes remain explicit simulation adapters. Live mode uses the LangChain/OpenRouter runtime and never silently falls back to simulation when credentials or model calls fail. Definitions are in `src/agents/definitions.ts`, tools in `src/agents/tools.ts`, runtime orchestration in `src/agents/runtime.ts`, and deterministic enforcement in `src/negotiation/session.ts` and `src/negotiation/validator.ts`.

For the proposed transfer workflow, instantiate separate selling-agency and buying-agency contexts. Add scoped tools to read transferable allotment and the hotel's approved policy, propose a structured transfer and accept its current version for human review. These tools produce proposals only. Transfer execution still requires the participating wallets' authorization and on-chain validation; an agent must never receive another agency's private constraints or signing keys.

### FR-04: Negotiation Protocol

- Support multi-round bilateral negotiations.
- Support offers and counteroffers.
- Assign unique negotiation session identifiers.
- Maintain negotiation history.
- Support multiple concurrent negotiation sessions.
- Validate every proposed commercial condition.
- Configure maximum negotiation rounds.
- Detect successful agreements.
- Detect failed or expired negotiations.
- Prevent acceptance of outdated offer versions.

Negotiation states:

```text
CREATED
    |
NEGOTIATING
    |
    +----> REJECTED
    |
    +----> EXPIRED
    |
AGREEMENT_REACHED
    |
AWAITING_APPROVAL
    |
APPROVED
    |
DEPLOYING
    |
ACTIVE
```

This is the target lifecycle. `ACTIVE` requires confirmed inventory and escrow funding on-chain. Deployment or funding failures remain visible and retryable; they must never be reported as activation. Transfer negotiations have their own identifiers and versions and do not deactivate the original agreement while offers are exchanged.

### FR-05: Contract Conditions

The agents must be able to negotiate the following commercial conditions:

| Condition | Description | MVP |
|---|---|---|
| Room rate | Agreed price per room per night | Required |
| Room allotment | Maximum contracted daily inventory | Required |
| Start date | Beginning of contract validity | Required |
| End date | End of contract validity | Required |
| Room type | Contracted accommodation category | Required |
| Release period | Deadline for releasing unused inventory | Required |
| Deposit | Required advance payment | Required |
| Transfer policy | Eligible buyers, transferable dates and quantities, minimum prices, fees and required hotel consent | Required for transfer MVP |
| Settlement asset | Exact token or native asset and integer units used for escrow and transfer payments | Required for transfer MVP |
| Collateral reassignment | Formula for incoming collateral, retained collateral and refunds when allotment moves | Required for transfer MVP |
| Cancellation policy | Rules governing cancellations | Optional |
| Minimum commitment | Guaranteed purchasing obligation | Optional |
| Settlement period | Frequency of financial settlement | Optional |

Original negotiation terms example, before adding the approved transfer policy and settlement configuration:

```json
{
  "hotelId": "hotel-001",
  "agencyId": "agency-001",
  "roomType": "STANDARD",
  "startDate": "2027-06-01",
  "endDate": "2027-09-30",
  "roomRate": 85,
  "currency": "EUR",
  "dailyAllotment": 50,
  "releasePeriodDays": 10,
  "depositPercentage": 15,
  "minimumCommitmentPercentage": 80,
  "settlementPeriodDays": 7
}
```

### FR-06: Bilateral Contract Approval

- Generate a canonical representation of negotiated terms.
- Generate a cryptographic hash of the agreement.
- Present identical final terms to both parties.
- Require authorization from both parties.
- Invalidate previous approvals when terms change.
- Prevent deployment without bilateral approval.
- Associate approvals with the corresponding wallet identities.
- Bind execution authorizations to the chain ID, verifying contract, agreement and policy versions, nonce and deadline to prevent replay or stale execution.
- For transfers, require the selling and buying agencies' authorization and enforce the hotel's applicable approved policy or additional consent.

### FR-07: Smart Contract Factory

Deploy a reusable HotelContractFactory on Monad.

The factory must:

- Create hotel agreement contract instances.
- Initialize contracts with validated commercial parameters.
- Associate each agreement with hotel and agency wallet addresses.
- Verify bilateral authorization.
- Prevent duplicate agreement creation.
- Emit contract creation events.
- Provide deployed contract addresses.
- Activate agreements only after atomically reserving registry inventory and collecting the approved escrow funding.

Use standardized smart contract templates rather than allowing AI agents to generate arbitrary executable Solidity code.

### FR-08: Smart Hotel Contract

Each deployed agreement maintains its own terms and balances while using the shared hotel inventory registry for capacity accounting across agreements.

Core responsibilities:

- Store approved commercial parameters or their cryptographic commitments.
- Maintain contract status.
- Track contracted room allotments by date.
- Prevent reservations beyond the agreed allotment.
- Track reservations and cancellations.
- Accept authorized deposits.
- Maintain financial obligations.
- Emit events for contractual operations.
- Enforce role-based permissions.
- Track each agency's unreserved, reserved and transferable allotment separately for every contracted date.
- Apply approved transfers and collateral adjustments without changing existing reservations or accrued liabilities.

Initial reservation interface sketch, to be extended with shared inventory, atomic activation and the transfer requirements in FR-12. This is not a complete deployment interface:

```solidity
interface ISmartHotelContract {
    function reserveRooms(
        uint256 date,
        uint256 quantity
    ) external;

    function cancelReservation(
        uint256 reservationId
    ) external;

    function fundDeposit() external payable;

    function settlePayment(
        uint256 amount
    ) external;

    function getAvailableAllotment(
        uint256 date
    ) external view returns (uint256);
}
```

Cancellation penalties, release deadlines and settlement conditions must be explicitly implemented before they can be automatically enforced.

### FR-09: Monad Integration

- Connect to Monad testnet.
- Deploy the HotelContractFactory.
- Create smart hotel contracts from approved agreements.
- Submit independent contract operations concurrently.
- Retrieve transaction receipts.
- Display deployed contract addresses.
- Display transaction hashes.
- Provide blockchain explorer links.
- Track transaction confirmation status.
- Measure observed transaction latency.
- Handle failed transactions independently.
- Deploy and connect the inventory registry, escrow and atomic transfer executor.
- Reconcile confirmations and reorganizations before showing transfers as final; expose pending or stale status when RPC access is unavailable.
- Keep drafts available during chain outages while blocking new activation, reservations, transfers and settlement until valid execution can be confirmed.

### FR-10: Parallel Execution Demonstration

Demonstrate parallelism at two independent layers.

Off-chain:

- One travel agency agent negotiates with multiple hotel agents concurrently.
- Each negotiation maintains independent session state.
- Negotiation results are processed independently.

On-chain:

- Multiple independent hotel agreements exist on Monad.
- Reservation, cancellation and settlement transactions are submitted concurrently.
- Contract storage is designed to minimize unnecessary shared-state dependencies.
- Operations touching the same hotel's inventory still share that registry state. Correct inventory accounting takes precedence over parallelism.
- Separate funded wallets are used where appropriate.
- Transaction submission and confirmation timelines are displayed.

Concurrent submission does not independently prove internal parallel execution. Performance claims must be supported by actual measurements or execution instrumentation.

### FR-11: Dashboard

Provide agency, hotel and platform dashboards with shared on-chain records and role-specific controls containing:

- Hotel profiles.
- Travel agency profiles.
- Active negotiation sessions.
- Live agent messages.
- Offers and counteroffers.
- Negotiated commercial conditions.
- Pending approvals.
- Deployed smart contracts.
- Contract addresses.
- Room allotment utilization.
- Deposit status.
- Transaction history.
- Transaction confirmation timeline.
- Agency-owned booking rights and transferable unused allotment.
- Hotel transfer policy, policy version and required consents.
- Transfer offers, payment breakdowns, collateral changes and execution receipts.

### FR-12: Dynamic Allotment Transfers

Support a partial transfer of unused allotment from one agency to another under an active hotel agreement.

The on-chain executor must:

- Identify the source agreement, affected dates, room type, quantity and current agreement version.
- Validate the selling agency's ownership, the buyer's eligibility, current transfer policy, signed price and all required authorizations.
- Reject reserved, released, already transferred or expired allotment, and reject transfers while relevant funds or rights are frozen by a dispute.
- Collect the buyer's payment and replacement collateral in the explicitly approved settlement asset.
- Reduce the seller's entitlement and increase the buyer's entitlement by the same quantity for each affected date, preserving total committed inventory.
- Assign only the explicitly transferable future obligations, calculate the seller's remaining collateral requirement and allocate hotel fees and seller proceeds without double counting.
- Keep remaining obligations sufficiently collateralized. A refund cannot be based solely on room quantity unless the approved collateral formula supports it.
- Commit rights, obligations and all financial accounting in one transaction; revert the whole transfer on any failed check or asset transfer.
- Consume the authorization nonce, advance the applicable state version and emit the transfer and escrow changes for independent verification.
- Prevent duplicate execution, reentrancy and unauthorized balance changes. The MVP should support a single known settlement asset with predictable transfer behavior.

Partial dates and quantities must be bounded so execution fits within transaction limits. The transfer record must preserve the relationship between the original terms, remaining seller allotment and buyer entitlement. Arbitrary term changes, confirmed guest booking transfers and retroactive liability transfers are outside the MVP.

### FR-13: Independent Protocol Access

- Publish verified contract code, deployed addresses, ABIs, signing formats and policy versions.
- Allow any submitter to relay correctly authorized execution calls; authorization must come from the businesses and contract rules rather than a mandatory platform signature.
- Support direct reads and execution from an independent wallet client using available Monad RPC access.
- Prevent platform operators from unilaterally changing entitlement ownership, redirecting escrow or replacing commercial terms.
- Define any pause, upgrade and dispute powers explicitly. The MVP should use immutable deployed agreement rules; amendments require the affected parties' consent.
- Demonstrate access to an existing agreement with the Smart HC application stopped. Off-chain agent negotiation may be unavailable, but valid on-chain operations must remain accessible.

### FR-14: Allotment-Backed Financing

- Deploy a dedicated testnet lending pool and collateral vault connected to the shared inventory registry and transfer executor.
- Require explicit agency authorization for pledging rights and borrowing, plus lender-approved valuation, borrowing limits, interest, maturity and default terms. AI tools may propose terms but cannot authorize loans or move funds.
- Restrict collateral to eligible unreserved allotments and enforce locks across every reservation, transfer, cancellation, release and amendment path. Prevent a second loan from pledging the same rights.
- Distinguish hotel performance funding from lender security, preserve both claims and expose their approved payment priority before authorization.
- Disburse loans only against confirmed collateral locks and actual pool liquidity. Record principal, accrued interest, maturity and collateral by date and quantity on-chain.
- Quote gross sale price, debt repayment, hotel funding, fees, any required top-up and net seller proceeds before signing. Bind execution to approved bounds and a deadline so changing interest cannot silently alter authorized proceeds.
- Atomically collect funds, repay the required debt, release collateral, transfer entitlements and distribute remaining proceeds. Revert all changes if any step fails.
- For partial releases, enforce the lender-approved remaining collateral requirement. Full release requires repayment of all associated debt.
- Define an enforceable default and liquidation process with eligible recipients and enough time before rights expire. Disclose how hotel disputes or freezes affect enforcement and how unrecovered debt is recorded.
- Allow authorized repayment and financed sales through independent clients while the Smart HC application is offline.
- Display real pool balances and loan receipts only after chain confirmation. Use test assets and do not imply real credit availability.

## 6. Non-Functional Requirements

| ID | Requirement |
|---|---|
| NFR-01 | Support concurrent negotiation sessions. |
| NFR-02 | Maintain independent contract state where practical. |
| NFR-03 | Validate commercial constraints deterministically. |
| NFR-04 | Protect wallet private keys and agent credentials. |
| NFR-05 | Prevent unauthorized contract operations. |
| NFR-06 | Prevent duplicate deployments and payments. |
| NFR-07 | Handle negotiation and transaction failures gracefully. |
| NFR-08 | Maintain auditable negotiation and transaction histories. |
| NFR-09 | Protect confidential commercial information. |
| NFR-10 | Provide a responsive and intuitive user interface. |
| NFR-11 | Use genuine blockchain transaction data. |
| NFR-12 | Maintain modular and extensible architecture. |
| NFR-13 | Preserve inventory conservation and escrow collateral requirements across atomic transfers. |
| NFR-14 | Support execution of existing on-chain agreements without the Smart HC backend. |
| NFR-15 | Prevent signature replay, stale transfers and unilateral changes to approved terms. |

## 7. Why Monad?

### Authority Over Live Rights and Funds

Monad hosts the authoritative inventory commitments, booking rights, agreement versions, escrow balances, collateral locks, lending pool funds and outstanding debts. Finalizing a financed sale requires updating those live assets and repaying the lender in one transaction. Our backend cannot replace this operation with a database update, and a contract on another chain cannot directly change Monad state.

Drafting and AI negotiation can continue off-chain. Activation, reservations, borrowing, collateral release, allotment transfers and debt settlement depend on successful Monad transactions. This dependency comes from where rights and funds are controlled, not a requirement to send every application action to a blockchain.

### Atomic Commercial Transfers

The core feature is a financed sale that moves unused allotment, repays the lender, releases collateral and settles hotel obligations and seller proceeds together under approved rules. A reverted transfer leaves contractual rights, debt and escrow balances unchanged; transaction gas may still be spent. Parties can independently inspect the result, and our platform cannot approve a transfer or waive a lender's claim on their behalf.

### Agreements That Outlive the Platform

Authorized businesses can use another client to operate the same deployed agreements if Smart HC is unavailable. This requires accessible contract interfaces, business-held signing keys and no mandatory platform-only execution role. The feature remains dependent on Monad availability, accessible RPC infrastructure and any explicitly disclosed dispute or pause mechanisms.

### Honest Scope of the Monad Claim

A conventional platform could reproduce a financing workflow by becoming the trusted record keeper and execution authority. A different compatible blockchain could host a similar protocol. The claim is that **this deployed market requires Monad to control its existing collateral, repay its loans and settle its funds**, not that only Monad could ever implement this design. This dependency is a target architecture, not a capability of the current off-chain prototype.

Monad's [optimistic parallel execution](https://docs.monad.xyz/monad-arch/execution/parallel-execution) is a secondary benefit for independent workloads. Transactions sharing hotel inventory may conflict and must preserve correct ordering. Performance claims require measurements and are not the main justification for using Monad.

## 8. Technology Stack

| Layer | Technology |
|---|---|
| Frontend | Next.js, React |
| Backend | TypeScript |
| UI Components | [Mantine](https://mantine.dev/) |
| Styling | Mantine theme, Styles API and CSS Modules |
| AI Agent Runtime | LangChain with structured, scoped tools |
| LLM Provider | OpenRouter |
| Negotiation | Custom structured negotiation protocol |
| Smart Contracts | Solidity |
| Contract Development | Foundry or Hardhat |
| Blockchain Integration | Viem |
| Blockchain Network | Monad Testnet |
| Off-chain Storage | SQLite or PostgreSQL |
| Concurrency | Promise.allSettled |

Use Mantine as the shared UI component library for the dashboard, forms, tables, notifications and dialogs. Configure MantineProvider and ColorSchemeScript in the Next.js root layout following the [Mantine Next.js guide](https://mantine.dev/guides/next/). Keep shared colors, typography, spacing and component defaults in one Mantine theme. Use CSS Modules for application-specific layouts and styles.

### Visual Design

Use [Tiger Holidays](https://tigerholidays.co.uk/en) as the visual reference for Smart HC. The following values were inspected on the reference website on 2026-12-05:

| Token | Value | Application |
|---|---|---|
| Brand orange | `#FF9D00` | Primary actions, active indicators and brand accents |
| Heading / body ink | `#0F172A` | Headings, body text and navigation |
| Secondary text | `#475569` | Supporting copy and metadata |
| Muted text | `#64748B` | Secondary labels |
| Page / input tint | `#F8FAFC` | App background and subtle input surfaces |
| Surface | `#FFFFFF` | Header, cards, forms and dialogs |
| Border | `#E2E8F0` | Card outlines, input borders and dividers |
| Font family | Inter, system sans-serif fallback | All interface typography |

- Use the same Inter family for headings and body copy, with weights 400, 500, 600, 700 and 800.
- Use bold headings, clear visual hierarchy, generous whitespace and restrained shadows.
- Use compact rounded controls (6 to 8 px) and lightly outlined cards with approximately 12 px corner radii.
- Adapt the travel site's warm, approachable style to a dense B2B dashboard with readable tables, commercial terms and session histories.
- Keep orange as the brand accent. Use separate semantic colors for success, warnings and failures.
- Use dark ink on bright orange primary actions for readable contrast, and a darker orange for orange text on white.
- Preserve Smart HC's own name and identity. Reference the design language without copying Tiger Holidays logos or marketing content.
- Implement these tokens in `src/app/theme.ts` and application layouts in CSS Modules.

## 9. Project Structure

Target structure, including proposed on-chain modules that are not implemented yet:

```text
smart-hotel-contracts/
├── src/
│   ├── app/
│   ├── components/
│   │   ├── hotels/
│   │   ├── agencies/
│   │   ├── negotiations/
│   │   ├── contracts/
│   │   └── blockchain/
│   ├── agents/
│   │   ├── hotel-agent.ts
│   │   └── agency-agent.ts
│   ├── negotiation/
│   │   ├── engine.ts
│   │   ├── protocol.ts
│   │   ├── validator.ts
│   │   └── session.ts
│   ├── domain/
│   │   ├── hotel.ts
│   │   ├── agency.ts
│   │   ├── offer.ts
│   │   └── agreement.ts
│   ├── blockchain/
│   │   ├── monad-client.ts
│   │   ├── contract-factory.ts
│   │   └── transactions.ts
│   └── data/
├── contracts/
│   ├── HotelContractFactory.sol
│   ├── SmartHotelContract.sol
│   ├── HotelInventoryRegistry.sol
│   ├── AgreementEscrow.sol
│   ├── AllotmentTransferExecutor.sol
│   ├── AllotmentCollateralVault.sol
│   └── AllotmentLendingPool.sol
├── scripts/
├── tests/
├── .env.example
└── README.md
```

## 10. Hackathon MVP Checklist

### Architecture Foundation

- [x] Implement the LangChain/OpenRouter runtime with explicit agent definitions and scoped tools.
- [x] Separate the agency, hotel and platform workspaces.
- [x] Persist hotel mandates and versioned session history in SQLite.
- [ ] Add profile creation and persistence for hotel and agency businesses.
- [ ] Add party identity and backend resource ownership checks.
- [ ] Let each party configure its own requirements and inspect shared negotiation records.

### Priority 0: Essential

- [ ] Create two travel agency profiles for the allotment transfer demonstration.
- [ ] Create three hotel profiles.
- [ ] Configure private commercial constraints.
- [ ] Implement Hotel Agent.
- [ ] Implement Travel Agency Agent.
- [ ] Implement structured offers and counteroffers.
- [ ] Execute three concurrent negotiation sessions.
- [ ] Display live negotiation history.
- [ ] Validate final agreement conditions.
- [ ] Implement bilateral approval.
- [ ] Deploy HotelContractFactory to Monad testnet.
- [ ] Create smart hotel contracts from approved agreements.
- [ ] Display genuine contract addresses and transaction hashes.
- [ ] Define hotel-approved transfer policies and exact collateral reassignment formulas.
- [ ] Implement a shared inventory registry across agreements for the same hotel, room type and date.
- [ ] Activate agreements only when inventory and escrow are locked atomically.

### Priority 1: Monad Demonstration

- [ ] Implement room reservation operations.
- [ ] Enforce daily room allotment limits.
- [ ] Implement reservation cancellation.
- [ ] Implement testnet deposit funding.
- [ ] Negotiate a partial unused allotment transfer between two agency agents.
- [ ] Verify seller and buyer authorizations and the applicable hotel policy on-chain.
- [ ] Execute rights, payment, fees, collateral and encoded obligation adjustments atomically.
- [ ] Reject insufficient funds, reserved allotment, disallowed buyers, stale versions and replayed authorizations without partial state changes.
- [ ] Demonstrate inventory conservation and collateral sufficiency after a transfer.
- [ ] Fund a dedicated testnet lending pool and implement lender-approved allotment collateral locks and loan terms.
- [ ] Borrow against eligible allotments and sell part of the pledged inventory with atomic debt repayment and collateral release.
- [ ] Reject double pledges, direct disposal of pledged rights and financed sales with insufficient repayment or top-up.
- [ ] Demonstrate full repayment, partial collateral release and the approved default process before collateral expiry.
- [ ] Execute an authorized operation from an independent client with the platform offline.
- [ ] Submit independent contract operations concurrently.
- [ ] Display transaction confirmation timelines.
- [ ] Display blockchain explorer links.

### Priority 2: Future Enhancements

- [ ] Automated financial settlement.
- [ ] Cancellation penalties.
- [ ] Minimum purchase commitments.
- [ ] Release period enforcement.
- [ ] Stablecoin settlement.
- [ ] Hotel PMS integration.
- [ ] Travel agency reservation system integration.
- [ ] Privacy-preserving commercial agreements.
- [ ] Dispute resolution.
- [ ] General contract amendments, renewals and transfers of existing reservations.
- [ ] Large-scale performance benchmarking.

## 11. Demo Scenario

### Existing Foundation Demo

One agency negotiates with three hotels concurrently through the current UI. Simulation mode uses deterministic strategies; live mode requires an OpenRouter key. This demonstrates the negotiation layer and persists its history, but does not create live booking rights or transfers.

### Target Dynamic Contract Demo

1. A hotel commits 50 standard rooms per night for a bounded June 2027 date range and approves a transfer policy allowing Agency B to receive unused allotment. The policy fixes the transfer fee, deadline and collateral reassignment formula.
2. Agency A's agent negotiates the original agreement with the hotel agent. Both businesses authorize it, and an on-chain activation locks 50 rooms per night and the required test asset deposit.
3. A now needs only 30 rooms per night. Its agent negotiates transferring 20 unreserved rooms per night to Agency B. Their agents propose terms without signing transactions.
4. A and B authorize the exact transfer. One Monad transaction checks the hotel's policy, collects B's required funding, assigns 20 rooms and the specified obligations to B, leaves 30 with A, adjusts collateral and allocates the agreed fee and proceeds.
5. All three apps display the same confirmed state and transaction receipt. The combined allotment remains 50 rooms per night, and escrow covers the remaining obligations.
6. Attempt another transfer using the same signed authorization, a stale version, unavailable rooms or insufficient buyer funds. Each must fail without partial changes to rights or balances.
7. Stop the Smart HC application and use an independent wallet client to reserve an available room under B's entitlement. The on-chain agreement continues to work without the platform.

Use one explicitly identified test settlement asset and integer amounts. Display quoted EUR rates separately; do not imply native testnet MON or a demo token equals EUR. The demonstration succeeds when rights and funds move under shared rules, not merely when an agreement hash is written to the chain.

### Target Financing Demo

1. A lender funds the dedicated pool with the test settlement asset. Agency A activates its hotel agreement, separately satisfying the hotel's deposit requirement.
2. A pledges an eligible subset of unreserved allotment under lender-approved terms and borrows 1,000 test units. The registry prevents disposal or a second pledge of those rights outside the financing rules.
3. At the demonstration's quoted execution time, the loan owes 1,010 units including interest. B agrees to buy the entire pledged subset for 1,200 units. Assume the approved hotel policy requires a 20-unit fee and no additional hotel funding for this example.
4. A and B authorize the sale with explicit repayment and proceeds bounds. One transaction collects 1,200 units from B, repays 1,010 to the pool, pays the 20-unit hotel fee, transfers the released rights to B and pays 170 to A. All figures use the same test asset, not EUR.
5. Verify the loan is closed, the collateral lock is removed, B owns the purchased entitlement and every balance reconciles. Repeat with insufficient funding or a disallowed buyer and verify that rights, debt and balances remain unchanged.
6. Demonstrate a partial sale separately, verifying that the approved release payment leaves the remaining loan sufficiently secured. Attempt to reserve or transfer pledged inventory outside the executor and verify rejection.
7. Stop Smart HC and execute an authorized repayment or financed sale from an independent client. The pool and vault continue enforcing their rules on Monad.

## 12. Security and Limitations

This project is a hackathon prototype, not a production hotel contracting platform.

- All blockchain operations use testnet funds.
- Hotel inventory is simulated.
- AI agents cannot override deterministic commercial constraints.
- Negotiation acceptance does not replace bilateral authorization.
- Smart contracts enforce only explicitly encoded conditions.
- Blockchain cannot independently verify physical hotel availability or service delivery.
- Registry accounting prevents double allocation within this protocol; preventing sales of the same physical inventory through external channels still requires hotel system integration.
- A transfer moves only the rights and obligations explicitly encoded and authorized. It does not automatically resolve legal assignment, service disputes or prior liabilities.
- Physical service disputes require an agreed evidence and resolution process. Relevant funds or rights must not transfer while frozen under that process.
- Deadlines require a transaction from a party or keeper to execute state changes; contracts do not wake up automatically.
- Independent access depends on published interfaces and available Monad infrastructure. Any privileged pause or upgrade authority must be disclosed and cannot be treated as trustless operation.
- Commercial rates stored directly on public blockchains are publicly visible.
- Confidential terms should remain off-chain or use appropriate privacy-preserving mechanisms in production.
- Testnet MON deposits are demonstrations, not actual EUR payments.
- Legal enforceability requires additional contractual and regulatory considerations.
- Production smart contracts require security auditing.
- Allotment collateral represents a claim on future hotel service, not independently verifiable physical inventory or guaranteed cash value.
- Lending requires funded liquidity, approved valuations and an executable default process. Expiring rights, hotel non-performance and insufficient liquidation demand can leave lenders with losses.
- No external lending protocol support is assumed. The proposed MVP uses a dedicated testnet pool; production financing requires additional risk and legal design.

## 13. Vision

Smart Hotel Contracts aims to become an autonomous B2B contracting infrastructure for the global tourism industry.

Autonomous AI agents negotiate original agreements and transfers of unused allotment. Approved hotel contracts become financeable commercial assets whose booking rights can secure loans and be sold with atomic debt repayment, collateral release and settlement on Monad.

**AI negotiates. Businesses and lenders authorize. Monad enforces collateral, repays debt and settles the trade.**
