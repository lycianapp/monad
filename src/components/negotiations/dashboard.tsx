"use client";

import { useEffect, useRef, useState } from "react";
import {
  Alert,
  Badge,
  Box,
  Button,
  Container,
  Divider,
  Group,
  NumberInput,
  Paper,
  SimpleGrid,
  SegmentedControl,
  Table,
  Text,
  ThemeIcon,
  Title,
} from "@mantine/core";
import { agency, hotels } from "@/data/profiles";
import type { SessionStatus, Terms } from "@/domain/negotiation";
import styles from "./dashboard.module.css";
import { WorkspaceHeader } from "../workspaces/header";
import { useWorkspaceData } from "../workspaces/use-workspace-data";

const currency = (cents: number) =>
  new Intl.NumberFormat("en-GB", {
    style: "currency",
    currency: "EUR",
    maximumFractionDigits: 2,
  }).format(cents / 100);
const labels: Record<SessionStatus, string> = {
  NEGOTIATING: "Negotiating",
  AGREEMENT_REACHED: "Ready for review",
  REJECTED: "Rejected",
  EXPIRED: "No agreement",
  FAILED: "Session failed",
};

function TermsTable({ terms }: { terms: Terms }) {
  const rows = [
    ["Room rate", `${currency(terms.roomRateCents)} / night`],
    ["Daily allotment", `${terms.dailyAllotment} rooms`],
    ["Room type", "Standard"],
    ["Travel period", `${terms.startDate} to ${terms.endDate}`],
    ["Release period", `${terms.releasePeriodDays} days`],
    ["Deposit", `${terms.depositBasisPoints / 100}%`],
  ];
  return (
    <Table captionSide="top">
      <Table.Caption>Latest commercial terms</Table.Caption>
      <Table.Tbody>
        {rows.map(([label, value]) => (
          <Table.Tr key={label}>
            <Table.Th fw={500} c="dimmed" scope="row">
              {label}
            </Table.Th>
            <Table.Td ta="right">{value}</Table.Td>
          </Table.Tr>
        ))}
      </Table.Tbody>
    </Table>
  );
}

export function NegotiationDashboard() {
  const workspace = useWorkspaceData();
  const events = workspace.data?.runs[0]?.events ?? [];
  const [mode, setMode] = useState("llm");
  const [selected, setSelected] = useState(hotels[0].id);
  const [maxRate, setMaxRate] = useState<string | number>(90);
  const [starting, setStarting] = useState(false);
  const running = starting || workspace.data?.runs[0]?.status === "RUNNING";
  const [error, setError] = useState<string | null>(null);
  const activeRequest = useRef<AbortController | null>(null);
  useEffect(() => () => activeRequest.current?.abort(), []);

  const latest = (id: string) =>
    events.filter((event) => event.hotelId === id).at(-1);
  const agreements = hotels.filter(
    (hotel) => latest(hotel.id)?.status === "AGREEMENT_REACHED",
  ).length;
  const selectedEvents = events.filter((event) => event.hotelId === selected);
  const selectedLatest = selectedEvents.at(-1);
  const selectedOffer = selectedEvents.findLast((event) => event.offer)?.offer;
  const selectedHotel = hotels.find((hotel) => hotel.id === selected)!;
  const validRate =
    typeof maxRate === "number" &&
    Number.isFinite(maxRate) &&
    maxRate >= 50 &&
    maxRate <= 150 &&
    Number.isInteger(Math.round(maxRate * 100)) &&
    Math.abs(maxRate * 100 - Math.round(maxRate * 100)) < 0.0001;

  async function startNegotiations() {
    if (activeRequest.current || !validRate) return;
    const abort = new AbortController();
    activeRequest.current = abort;
    setStarting(true);
    setError(null);
    try {
      const response = await fetch("/api/negotiations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          maxRateCents: Math.round(Number(maxRate) * 100),
          mode,
        }),
        signal: abort.signal,
      });
      if (!response.ok) {
        const result = await response.json();
        throw new Error(result.error || "Could not start negotiations.");
      }
      await response.text();
      await workspace.refresh(abort.signal);
    } catch (cause) {
      if (!abort.signal.aborted)
        setError(
          cause instanceof Error
            ? cause.message
            : "An unexpected error occurred.",
        );
    } finally {
      activeRequest.current = null;
      if (!abort.signal.aborted) setStarting(false);
    }
  }

  return (
    <>
      <WorkspaceHeader role="agency" />

      <Container component="main" size="xl" py={40} id="workspace">
        <Group justify="space-between" align="flex-start" mb={32} gap="xl">
          <Box maw={660}>
            <Text className={styles.eyebrow}>
              AGENCY APP · SUMMER 2027 · ANTALYA
            </Text>
            <Title order={1} className={styles.heroTitle}>
              Your next season.
              <br />
              Better hotel agreements.
            </Title>
            <Text c="dimmed" mt="md" size="lg" maw={580}>
              One agency. Three hotels. Independent negotiations, with
              commercial limits checked at every step.
            </Text>
          </Box>
          <Paper withBorder radius="lg" p="lg" className={styles.agencyCard}>
            <Text size="xs" c="dimmed" tt="uppercase" fw={600}>
              Your workspace
            </Text>
            <Text fw={700} mt={6}>
              {agency.name}
            </Text>
            <Text size="sm" c="dimmed" mt={4}>
              Travel agency · Buyer
            </Text>
            <Divider my="md" />
            <Group gap="xs">
              <span className={styles.statusDot} />
              <Text size="sm">
                {workspace.data?.runtime.configured
                  ? "Buyer agent ready"
                  : "Buyer agent awaiting API key"}
              </Text>
            </Group>
          </Paper>
        </Group>

        <SimpleGrid cols={{ base: 2, sm: 4 }} spacing="md" mb={28}>
          {[
            ["Hotel partners", "03", "Independent sessions"],
            ["Room demand", "50", "Per hotel, per night"],
            [
              "Ready for review",
              String(agreements).padStart(2, "0"),
              "Human approval required",
            ],
            ["On-chain contracts", "00", "Monad integration pending"],
          ].map(([label, value, detail]) => (
            <Paper withBorder p="lg" radius="lg" key={label}>
              <Text size="sm" c="dimmed">
                {label}
              </Text>
              <Text className={styles.metric}>{value}</Text>
              <Text size="xs" c="dimmed">
                {detail}
              </Text>
            </Paper>
          ))}
        </SimpleGrid>

        <Paper
          withBorder
          p="xl"
          radius="lg"
          mb={32}
          className={styles.runPanel}
        >
          <Group justify="space-between" align="flex-end" gap="lg">
            <Box maw={460}>
              <Group gap="sm">
                <Title order={2} size="h3">
                  Set your commercial brief
                </Title>
                <Badge color="gray" variant="light">
                  Buyer mandate
                </Badge>
              </Group>
              <Text size="sm" c="dimmed" mt={8}>
                Standard rooms · 1 Jun to 30 Sep 2027 · Up to 20% deposit · Up
                to 14 days release.
              </Text>
            </Box>
            <Group align="flex-end" gap="md">
              <Box>
                <Text size="sm" fw={500} mb={5}>
                  Agent runtime
                </Text>
                <SegmentedControl
                  value={mode}
                  onChange={setMode}
                  disabled={running}
                  data={[
                    { label: "Live LLM", value: "llm" },
                    { label: "Simulation", value: "simulation" },
                  ]}
                />
              </Box>
              <NumberInput
                label="Maximum room rate / night"
                prefix="€ "
                value={maxRate}
                onChange={setMaxRate}
                min={50}
                max={150}
                decimalScale={2}
                disabled={running}
                w={220}
                error={!validRate ? "Enter a rate from €50 to €150" : undefined}
              />
              <Button
                size="md"
                h={42}
                loading={running}
                disabled={!validRate || !workspace.data}
                onClick={startNegotiations}
              >
                {events.length ? "Run again" : "Start negotiations"}
              </Button>
            </Group>
          </Group>
          <Text size="xs" c="dimmed" mt="md">
            {mode === "llm"
              ? `LangChain agents via OpenRouter · ${workspace.data?.runtime.model ?? "Loading configuration"}. ${workspace.data?.runtime.configured ? "Live tool calling enabled." : "Add OPENROUTER_API_KEY to .env.local to enable live negotiation."}`
              : "Explicit simulation mode. No model calls are made."}{" "}
            History is saved across the agency, hotel and platform workspaces.
            No wallet approval or deployment yet.
          </Text>
        </Paper>

        {(error || workspace.error) && (
          <Alert
            title="Negotiation interrupted"
            color="red"
            mb="xl"
            role="alert"
          >
            {error || workspace.error}
          </Alert>
        )}

        <section id="sessions" className={styles.section}>
          <Group justify="space-between" mb="lg">
            <Box>
              <Title order={2} size="h3">
                Your hotel negotiations
              </Title>
              <Text size="sm" c="dimmed" mt={4}>
                Compare proposals, then inspect the full conversation.
              </Text>
            </Box>
            <Text size="sm" c="dimmed" role="status" aria-live="polite">
              {running
                ? "Sessions running concurrently"
                : events.length
                  ? "Run complete"
                  : "Ready when you are"}
            </Text>
          </Group>
          <SimpleGrid cols={{ base: 1, sm: 3 }} spacing="lg">
            {hotels.map((hotel, index) => {
              const last = latest(hotel.id);
              const offer = events.findLast(
                (event) => event.hotelId === hotel.id && event.offer,
              )?.offer;
              const status = last ? labels[last.status] : "Not started";
              const color =
                last?.status === "AGREEMENT_REACHED"
                  ? "teal"
                  : last?.status === "NEGOTIATING"
                    ? "tiger"
                    : "gray";
              return (
                <Paper
                  withBorder
                  radius="lg"
                  p="lg"
                  key={hotel.id}
                  className={
                    selected === hotel.id
                      ? styles.selectedCard
                      : styles.hotelCard
                  }
                >
                  <Group justify="space-between" mb="xl">
                    <ThemeIcon
                      size={42}
                      radius="md"
                      variant="light"
                      color="tiger"
                      c="tiger.8"
                      fw={700}
                    >
                      0{index + 1}
                    </ThemeIcon>
                    <Badge
                      color={color}
                      variant="light"
                      c={color === "tiger" ? "tiger.8" : undefined}
                    >
                      {status}
                    </Badge>
                  </Group>
                  <Text size="xs" c="dimmed">
                    {hotel.location} · {hotel.category}
                  </Text>
                  <Title order={3} size="h4" mt={6}>
                    {hotel.name}
                  </Title>
                  <Group justify="space-between" mt="xl" align="flex-end">
                    <Box>
                      <Text size="xs" c="dimmed">
                        Latest proposed rate
                      </Text>
                      <Text fw={700} size="xl" mt={4}>
                        {offer
                          ? currency(offer.terms.roomRateCents)
                          : "Awaiting proposal"}
                        <Text component="span" c="dimmed" size="xs">
                          {offer ? " / night" : ""}
                        </Text>
                      </Text>
                    </Box>
                    <Text size="sm" c="dimmed">
                      {offer ? `v${offer.version}` : ""}
                    </Text>
                  </Group>
                  <Divider my="lg" />
                  <Button
                    fullWidth
                    variant={selected === hotel.id ? "light" : "default"}
                    c={selected === hotel.id ? "tiger.8" : undefined}
                    aria-pressed={selected === hotel.id}
                    onClick={() => setSelected(hotel.id)}
                  >
                    View session
                  </Button>
                </Paper>
              );
            })}
          </SimpleGrid>
        </section>

        <div className={styles.detailGrid}>
          <Paper withBorder p="xl" radius="lg" className={styles.historyPanel}>
            <Group justify="space-between" mb="xl">
              <Box>
                <Title order={2} size="h3">
                  Negotiation history
                </Title>
                <Text size="sm" c="dimmed" mt={4}>
                  {selectedHotel.name}
                </Text>
              </Box>
              <Badge variant="light" color="gray">
                {selectedEvents.length} events
              </Badge>
            </Group>
            {!selectedEvents.length ? (
              <div className={styles.emptyState}>
                <ThemeIcon color="gray" variant="light" size={52} radius="xl">
                  ↔
                </ThemeIcon>
                <Text fw={600} mt="md">
                  Every agreement starts with a conversation
                </Text>
                <Text size="sm" c="dimmed" mt={8}>
                  Start negotiations to see offers and counteroffers here.
                </Text>
              </div>
            ) : (
              <ol className={styles.history}>
                {selectedEvents.map((event, index) => (
                  <li
                    key={`${event.sessionId}-${index}`}
                    className={styles.historyItem}
                  >
                    <Group justify="space-between" gap="xs">
                      <Text size="sm" fw={600}>
                        {event.offer
                          ? `${event.offer.party === "hotel" ? "Hotel" : "Agency"} agent · Offer v${event.offer.version}`
                          : "Session update"}
                      </Text>
                      <Text size="xs" c="dimmed">
                        {new Date(event.at).toLocaleTimeString("en-GB", {
                          hour: "2-digit",
                          minute: "2-digit",
                          second: "2-digit",
                        })}
                      </Text>
                    </Group>
                    <Text size="sm" c="dimmed" mt={5}>
                      {event.message}
                    </Text>
                    {event.offer && (
                      <Text size="sm" mt={8} fw={500}>
                        {currency(event.offer.terms.roomRateCents)} / night ·{" "}
                        {event.offer.terms.dailyAllotment} rooms ·{" "}
                        {event.offer.terms.depositBasisPoints / 100}% deposit ·{" "}
                        {event.offer.terms.releasePeriodDays}d release
                      </Text>
                    )}
                  </li>
                ))}
              </ol>
            )}
          </Paper>

          <Paper withBorder p="xl" radius="lg">
            <Text className={styles.eyebrow}>AGREEMENT PREVIEW</Text>
            <Title order={2} size="h3" mt={8}>
              Clear terms. Shared understanding.
            </Title>
            <Text size="sm" c="dimmed" mt="sm" mb="lg">
              {selectedLatest?.status === "AGREEMENT_REACHED"
                ? "Validated against both parties' limits. Ready for human review."
                : "Terms update as the agents exchange proposals."}
            </Text>
            {selectedOffer ? (
              <TermsTable terms={selectedOffer.terms} />
            ) : (
              <div className={styles.termsPlaceholder}>
                <Text size="sm" c="dimmed">
                  Commercial terms will appear after the first offer.
                </Text>
              </div>
            )}
            {selectedLatest?.agreementHash && (
              <Box mt="lg">
                <Text size="xs" fw={600}>
                  Agreement commitment · SHA-256
                </Text>
                <Text size="xs" className={styles.hash} mt={6}>
                  {selectedLatest.agreementHash}
                </Text>
              </Box>
            )}
            <Alert color="gray" mt="xl" title="Review comes before deployment">
              <Text size="xs">
                Bilateral wallet approval and Monad deployment are planned for
                the next milestone. No contract has been created.
              </Text>
            </Alert>
          </Paper>
        </div>

        <Paper withBorder p="lg" radius="lg" mt={28} id="next">
          <Group justify="space-between" gap="lg">
            <Box>
              <Text fw={600}>From negotiation to an executable agreement</Text>
              <Text size="sm" c="dimmed" mt={4}>
                Next: party authentication, bilateral wallet signatures and the
                Monad contract factory.
              </Text>
            </Box>
            <Badge color="gray" variant="light">
              Foundation milestone
            </Badge>
          </Group>
        </Paper>
        <footer className={styles.footer}>
          <Text size="xs" c="dimmed">
            Smart HC · Negotiated by agents. Enforced by code.
          </Text>
          <Text size="xs" c="dimmed">
            Demo inventory · Shared session history · Testnet pending
          </Text>
        </footer>
      </Container>
    </>
  );
}
