# Smart HC

**Negotiated by agents. Enforced by code. Powered by Monad.**

Smart Hotel Contracts is an AI-powered B2B contracting platform that enables hotels and travel agencies to autonomously negotiate commercial agreements and transform them into executable smart contracts on Monad.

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
| Styling | Tailwind CSS, shadcn/ui |
| AI Agents | LLM SDK with structured tool calling |
| Negotiation | Custom structured negotiation protocol |
| Smart Contracts | Solidity |
| Contract Development | Foundry or Hardhat |
| Blockchain Integration | Viem |
| Blockchain Network | Monad Testnet |
| Off-chain Storage | SQLite or PostgreSQL |
| Concurrency | Promise.allSettled |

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
