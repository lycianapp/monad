# LycianChain — Agentic Tourism Commerce Powered by Monad

Build a functional, visually polished, demo-ready full-stack application called **LycianChain**, an AI-powered agentic tourism commerce platform built on Monad.

This is a one-day hackathon project for Monad Blitz Antalya. Prioritize a working end-to-end prototype, clean architecture and a compelling demonstration of Monad's parallel transaction execution capabilities.

## 1. Product Vision

LycianChain enables travelers to discover, plan, reserve and pay for an entire holiday through a single natural-language conversation.

The platform supports three tourism service categories:

- **Hotel:** Accommodation and hotel reservations.
- **Transfer:** Airport transfers and private transportation.
- **Excursion:** Boat tours, sightseeing, diving, cultural tours and other tourism activities.

Instead of manually visiting multiple booking platforms, travelers delegate their requirements to an autonomous AI orchestrator that coordinates specialized agents and executes approved payments on Monad.

**Tagline: One prompt. Three agents. One journey.**

## 2. System Architecture

Implement an orchestrator-worker architecture with two levels of parallelism: off-chain AI agent concurrency and on-chain Monad transaction execution.

```text
                    Traveler
                        |
                Conversational UI
                        |
              LycianChain Orchestrator
                        |
             Parallel Agent Execution
           /            |             \
      Hotel          Transfer       Excursion
      Agent           Agent           Agent
        |               |               |
     Hotel          Transfer        Excursion
    Inventory       Inventory       Inventory
        |               |               |
        +---------------+---------------+
                        |
              Travel Package Builder
                        |
               User Authorization
                        |
           Concurrent Payment Execution
           /            |             \
       Wallet A      Wallet B       Wallet C
           |            |             |
          TX 1         TX 2          TX 3
           \            |             /
              Monad Blockchain
             Parallel EVM Execution
           /            |             \
       Hotel         Transfer       Excursion
      Provider       Provider       Provider
           \            |             /
             Settlement Dashboard
```

## 3. User Journey

The traveler enters a natural-language request such as:

"I want to spend three days in Antalya with my partner. My budget is $600. Find a hotel, airport transfer and an exciting excursion."

The application should:

1. Extract the destination, dates, number of travelers, preferences and budget.
2. Invoke HotelAgent, TransferAgent and ExcursionAgent concurrently.
3. Search independent tourism provider inventories.
4. Compare available services and prices.
5. Construct a coordinated travel package within the user's budget.
6. Present the proposed itinerary with an itemized price breakdown.
7. Request explicit user approval.
8. Execute three independent payment transactions concurrently on Monad.
9. Track actual blockchain transaction confirmations.
10. Present the final itinerary and payment receipts.

## 4. AI Agent Architecture

### LycianOrchestrator

The central AI orchestrator is responsible for:

- Understanding natural-language travel requirements.
- Planning and task decomposition.
- Delegating tasks to specialized agents.
- Coordinating parallel service discovery.
- Budget allocation and validation.
- Aggregating agent responses.
- Constructing travel packages.
- Managing user authorization.
- Coordinating payments.
- Handling partial failures.

### HotelAgent

Responsible for discovering and selecting accommodation based on location, dates, guest count, budget and traveler preferences.

### TransferAgent

Responsible for discovering airport transfers and private transportation based on pickup location, destination, date, passenger count and budget.

### ExcursionAgent

Responsible for discovering tourism experiences based on availability, interests, location, schedule and budget.

Each specialized agent should have its own tools, structured inputs and outputs, provider inventory and dedicated blockchain wallet.

Use real LLM tool calling. Avoid unnecessary multi-agent framework complexity.

Example tools:

```typescript
searchHotels(requirements)
searchTransfers(requirements)
searchExcursions(requirements)

createTravelPackage(results, budget)
validateTravelPackage(packageId)
executeApprovedPayments(packageId)
getTransactionStatus(transactionHash)
```

## 5. Monad Blockchain Integration

Monad must be a fundamental part of the application.

Use Monad testnet as the shared financial settlement infrastructure connecting autonomous AI agents and independent tourism providers.

Use Viem for blockchain integration.

Each specialized agent should have a separate prefunded testnet wallet. Each tourism provider should have its own recipient wallet address.

After user authorization, execute three independent native MON payment transactions concurrently.

Use `Promise.allSettled()` for concurrent execution and independent failure handling.

```typescript
const results = await Promise.allSettled([
  executeHotelPayment(approvedPackage.hotel),
  executeTransferPayment(approvedPackage.transfer),
  executeExcursionPayment(approvedPackage.excursion),
]);
```

Use independent sender and recipient wallets to minimize shared-state dependencies and create a workload suitable for Monad's optimistic parallel execution architecture.

Do not implement custom Solidity contracts for the initial MVP. Native MON transfers are sufficient.

Verify current Monad testnet network configuration using official documentation.

Keep wallet private keys exclusively on the server.

Record genuine blockchain data:

- Transaction hash.
- Sender wallet.
- Recipient wallet.
- Payment amount.
- Submission timestamp.
- Confirmation timestamp.
- Confirmation latency.
- Transaction status.
- Gas consumption.
- Blockchain explorer URL.

Never fabricate blockchain transactions or confirmations.

## 6. Demonstrate Parallel Execution

The application must clearly demonstrate two distinct levels of parallelism.

### Off-chain parallelism

Hotel, transfer and excursion agents independently search provider inventories at the same time.

### On-chain parallelism

Independent payment transactions are submitted concurrently to Monad, allowing its execution engine to benefit from workloads with minimal state conflicts.

Build a visual transaction timeline showing when each transaction was submitted and confirmed.

Clearly distinguish concurrent transaction submission from actual internal blockchain execution. Do not claim that overlapping confirmation times prove parallel execution or a specific performance improvement.

Optionally implement a benchmark mode that submits multiple independent transactions and measures observed throughput and confirmation latency.

## 7. User Interface

Create a premium, modern, responsive travel application with a Mediterranean-inspired visual identity and Monad purple accents.

The brand should combine ancient Lycian civilization, Mediterranean tourism and futuristic blockchain infrastructure.

The main interface should include:

### Travel Chat

- Natural-language travel request input.
- Conversational AI responses.
- Suggested travel prompts.
- Streaming agent activity.

### Agent Activity Dashboard

Display three specialized agents side by side:

- Hotel Agent.
- Transfer Agent.
- Excursion Agent.

Show real-time agent states:

- Idle.
- Searching.
- Evaluating.
- Service selected.
- Awaiting approval.
- Payment submitted.
- Payment confirmed.
- Failed.

### Travel Package

Display attractive service cards containing provider information, images, descriptions, dates and prices.

Include the total package price, remaining budget and itinerary summary.

### Payment Authorization

Provide a clear approval interface showing the exact payment amounts, recipient wallets and total spending before execution.

### Monad Settlement Dashboard

Display:

- Three independent transaction streams.
- Live transaction hashes.
- Confirmation statuses.
- Transaction latency.
- Gas consumption.
- Explorer links.
- Provider payment results.
- Total confirmed payments.

Make concurrent agent activity and concurrent payment submission visually obvious.

## 8. Tourism Provider Marketplace

Create realistic simulated tourism inventory for Antalya, Türkiye.

Include at least five service options per category.

Hotel examples:

- Boutique hotels in Kaleiçi.
- Beach hotels in Konyaaltı.
- Resorts in Lara.

Transfer examples:

- Antalya Airport to hotel.
- Private VIP transfer.
- Shared shuttle service.

Excursion examples:

- Mediterranean boat tour.
- Ancient city sightseeing.
- Lycian Way hiking.
- Scuba diving.
- Düden waterfall excursion.

Each service should contain:

```typescript
interface TourismService {
  id: string;
  category: "hotel" | "transfer" | "excursion";
  providerName: string;
  description: string;
  location: string;
  imageUrl: string;
  priceUsd: number;
  paymentAmountMon: string;
  providerWalletAddress: string;
  availability: boolean;
  rating: number;
}
```

Support filtering by dates, destination, budget and traveler preferences.

USD prices are illustrative. Testnet MON payment amounts must be explicitly configured and must not be represented as real fiat conversions.

## 9. Technology Stack

Use:

- Next.js with App Router.
- TypeScript.
- Tailwind CSS.
- shadcn/ui.
- An LLM SDK with structured tool calling.
- Viem.
- Monad Testnet.
- JSON or SQLite for simulated provider inventory and application state.

Organize the application into clear modules:

```text
src/
  app/
  components/
    chat/
    agents/
    itinerary/
    settlement/
  agents/
    orchestrator.ts
    hotel-agent.ts
    transfer-agent.ts
    excursion-agent.ts
  tools/
    hotel-tools.ts
    transfer-tools.ts
    excursion-tools.ts
  blockchain/
    monad-client.ts
    wallets.ts
    payments.ts
    transactions.ts
  domain/
    travel-package.ts
    tourism-service.ts
    budget.ts
  data/
    hotels.json
    transfers.json
    excursions.json
  services/
  types/
```

Prefer simple, modular and maintainable code. Avoid overengineering.

## 10. Security and Reliability

- Require explicit user approval before executing payments.
- Use deterministic backend validation for budgets, recipients and payment amounts.
- Prevent duplicate payments with idempotency controls.
- Never expose private keys to the frontend or LLM.
- Do not allow the LLM to arbitrarily select payment recipients.
- Handle individual transaction failures independently.
- Retry only after checking existing transaction status.
- Use testnet funds exclusively.
- Clearly distinguish simulated reservations from real testnet payments.
- Do not mark a real-world service as confirmed solely because a blockchain payment succeeds.

## 11. Hackathon Demo Scenario

The complete demonstration should take approximately two minutes.

1. A traveler requests a three-day Antalya holiday.
2. Three specialized agents start searching simultaneously.
3. The agents return hotel, transfer and excursion recommendations.
4. LycianOrchestrator constructs a coordinated travel package.
5. The traveler reviews and approves the package.
6. Three independent wallets submit genuine transactions concurrently to Monad.
7. The settlement dashboard displays live blockchain confirmations.
8. The application presents the completed itinerary and payment receipts.

The audience
