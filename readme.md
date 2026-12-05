# Smart HC

**Negotiated by agents. Enforced by code. Powered by Monad.**

Smart Hotel Contracts is an AI-powered B2B contracting platform that enables hotels and travel agencies to autonomously negotiate commercial agreements and transform them into executable smart contracts on Monad.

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

Hotel contracts are static documents that require external software and human intervention to enforce their conditions.

## 2. Proposed Solution

Smart Hotel Contracts transforms traditional hotel agreements into programmable commercial relationships.

Each hotel and travel agency has an autonomous AI agent representing its commercial interests.

These agents negotiate contract conditions through structured offers and counteroffers. Once an agreement is reached and approved by both parties, the negotiated conditions are instantiated as a smart contract on Monad.

The resulting contract provides a shared, verifiable and executable representation of the commercial agreement.

## 3. System Architecture

### Application Boundaries

The product has three distinct workspaces. "Agency" means the travel agency business; its AI agent is the software negotiating on its behalf.

| Workspace | Responsibilities | MVP route |
|---|---|---|
| Agency app | Define demand, budgets and private buying limits; run the buyer agent; review offers; approve agreements; operate contracted inventory | `/agency` |
| Hotel app | Manage room types, availability and private selling limits; run the hotel agent; review offers; approve agreements | `/hotel` |
| Platform app | Monitor sessions, audit history, agreement validation, approval status, deployments and transaction failures | `/platform` |

For the MVP, these are role-specific workspaces in one Next.js application with a shared TypeScript backend and SQLite database. Independent deployments can follow when needed. The three workspace routes and persistence are implemented. Authentication, wallet approval and deployment operations are not implemented yet.

The shared platform backend coordinates agents, persists versioned offers and session history, validates agreements, verifies bilateral wallet authorization, maps approved terms to standardized factory parameters, submits deployments and reconciles genuine Monad receipts. It converts approved agreements into smart contract instances. Agents do not become blockchain blocks or generate arbitrary executable contracts.

Keep private constraints accessible only to their owner and authorized agent runtime. Both business workspaces reference the same authorized session, agreement version and deployment record. Platform operators cannot approve an agreement on either party's behalf. Persist negotiation history off-chain and executable contractual state or commitments on-chain.

```mermaid
flowchart TD
    TA[Travel Agency] --> BA[Buyer AI Agent]
    H[Hotel] --> HA[Hotel AI Agent]

    BA <--> NP[Negotiation Protocol]
    HA <--> NP

    NP --> AG[Negotiated Agreement]
    AG --> V[Contract Validation]
    V --> A[Bilateral Approval]

    A --> F[Hotel Contract Factory]

    subgraph Monad Blockchain
        F --> C1[Hotel Contract A]
        F --> C2[Hotel Contract B]
        F --> C3[Hotel Contract C]

        C1 --> PE[Parallel Execution]
        C2 --> PE
        C3 --> PE
    end

    PE --> D[Contract Management Dashboard]
```

## 4. Core Workflow

1. A hotel defines its inventory, pricing strategy and negotiation constraints.
2. A travel agency defines its demand, budget and commercial preferences.
3. Both parties delegate negotiation to their respective AI agents.
4. Agents exchange structured offers and counteroffers.
5. Agents evaluate proposals against their private commercial constraints.
6. Negotiation continues until an agreement is reached or rejected.
7. Both parties review and approve the final agreement.
8. The system creates a smart contract instance on Monad.
9. The parties perform reservations, cancellations and settlements through the contract.
10. All on-chain operations are independently verifiable.

## 5. Functional Requirements

### FR-01 — Hotel Management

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

### FR-02 — Travel Agency Management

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

### FR-03 — Autonomous AI Agents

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

### FR-04 — Negotiation Protocol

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

### FR-05 — Contract Conditions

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
| Cancellation policy | Rules governing cancellations | Optional |
| Minimum commitment | Guaranteed purchasing obligation | Optional |
| Settlement period | Frequency of financial settlement | Optional |

Example agreement:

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

### FR-06 — Bilateral Contract Approval

- Generate a canonical representation of negotiated terms.
- Generate a cryptographic hash of the agreement.
- Present identical final terms to both parties.
- Require authorization from both parties.
- Invalidate previous approvals when terms change.
- Prevent deployment without bilateral approval.
- Associate approvals with the corresponding wallet identities.

### FR-07 — Smart Contract Factory

Deploy a reusable HotelContractFactory on Monad.

The factory must:

- Create hotel agreement contract instances.
- Initialize contracts with validated commercial parameters.
- Associate each agreement with hotel and agency wallet addresses.
- Verify bilateral authorization.
- Prevent duplicate agreement creation.
- Emit contract creation events.
- Provide deployed contract addresses.

Use standardized smart contract templates rather than allowing AI agents to generate arbitrary executable Solidity code.

### FR-08 — Smart Hotel Contract

Each deployed agreement must maintain independent contractual state.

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

Suggested smart contract interface:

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

### FR-09 — Monad Integration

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

### FR-10 — Parallel Execution Demonstration

Demonstrate parallelism at two independent layers.

Off-chain:

- One travel agency agent negotiates with multiple hotel agents concurrently.
- Each negotiation maintains independent session state.
- Negotiation results are processed independently.

On-chain:

- Multiple independent hotel agreements exist on Monad.
- Reservation, cancellation and settlement transactions are submitted concurrently.
- Contract storage is designed to minimize unnecessary shared-state dependencies.
- Separate funded wallets are used where appropriate.
- Transaction submission and confirmation timelines are displayed.

Concurrent submission does not independently prove internal parallel execution. Performance claims must be supported by actual measurements or execution instrumentation.

### FR-11 — Dashboard

Provide a unified dashboard containing:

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

## 7. Why Monad?

### Parallel Execution

Tourism generates independent contractual workloads across hotels, travel agencies and tour operators.

A travel agency may maintain hundreds of hotel agreements, each generating reservation, cancellation, deposit and settlement transactions.

Monad's optimistic parallel execution architecture allows independent transactions to benefit from concurrent execution while preserving correct transaction ordering.

### Shared Source of Truth

Hotels and travel agencies can reference the same approved contractual state without relying exclusively on either party's private database.

### Programmable Commercial Agreements

Negotiated conditions become executable rules rather than static documents.

### Transparent Settlement

Authorized financial transactions are independently verifiable through blockchain records.

### EVM Compatibility

Existing Solidity development tools, smart contract libraries and Ethereum-compatible infrastructure can be reused.

### Scalability

The architecture is designed for a future where autonomous AI agents continuously negotiate and execute commercial agreements across large tourism networks.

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
│   └── SmartHotelContract.sol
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

### Priority 0 — Essential

- [ ] Create one travel agency profile.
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

### Priority 1 — Monad Demonstration

- [ ] Implement room reservation operations.
- [ ] Enforce daily room allotment limits.
- [ ] Implement reservation cancellation.
- [ ] Implement testnet deposit funding.
- [ ] Submit independent contract operations concurrently.
- [ ] Display transaction confirmation timelines.
- [ ] Display blockchain explorer links.

### Priority 2 — Future Enhancements

- [ ] Automated financial settlement.
- [ ] Cancellation penalties.
- [ ] Minimum purchase commitments.
- [ ] Release period enforcement.
- [ ] Stablecoin settlement.
- [ ] Hotel PMS integration.
- [ ] Travel agency reservation system integration.
- [ ] Privacy-preserving commercial agreements.
- [ ] Dispute resolution.
- [ ] Contract amendments and renewals.
- [ ] Large-scale performance benchmarking.

## 11. Demo Scenario

A travel agency wants to contract hotel rooms in Antalya for the 2027 summer season.

The agency configures:

- Requested allotment: 50 rooms per night.
- Maximum room rate: €90.
- Maximum deposit: 20%.
- Preferred release period: 7 days.

Three hotel agents independently negotiate with the travel agency agent.

Each hotel has different inventory, pricing and commercial constraints.

The agents exchange offers and counteroffers until they reach acceptable agreements or reject the negotiation.

Both parties approve the successful agreements.

The system creates independent smart hotel contracts on Monad.

The dashboard then demonstrates concurrent reservation operations across these contracts, including an attempted reservation exceeding the contracted allotment that must be rejected.

The audience can observe:

- Autonomous agent negotiation.
- Structured commercial agreements.
- Bilateral authorization.
- Genuine smart contract creation.
- Deterministic contract enforcement.
- Concurrent blockchain transaction submission.

## 12. Security and Limitations

This project is a hackathon prototype, not a production hotel contracting platform.

- All blockchain operations use testnet funds.
- Hotel inventory is simulated.
- AI agents cannot override deterministic commercial constraints.
- Negotiation acceptance does not replace bilateral authorization.
- Smart contracts enforce only explicitly encoded conditions.
- Blockchain cannot independently verify physical hotel availability or service delivery.
- Commercial rates stored directly on public blockchains are publicly visible.
- Confidential terms should remain off-chain or use appropriate privacy-preserving mechanisms in production.
- Testnet MON deposits are demonstrations, not actual EUR payments.
- Legal enforceability requires additional contractual and regulatory considerations.
- Production smart contracts require security auditing.

## 13. Vision

Smart Hotel Contracts aims to become an autonomous B2B contracting infrastructure for the global tourism industry.

Instead of humans negotiating thousands of static commercial agreements, autonomous AI agents negotiate structured contracts that can be executed through shared blockchain infrastructure.

**AI automates negotiation. Smart contracts automate enforcement. Monad enables execution at scale.**
