"use client";

import { useEffect, useState } from "react";
import {
  Alert,
  Badge,
  Box,
  Button,
  Container,
  Divider,
  Group,
  Loader,
  NumberInput,
  Paper,
  Select,
  SimpleGrid,
  Stack,
  Table,
  Text,
  Title,
} from "@mantine/core";
import { hotels, agency } from "@/data/profiles";
import { agentDefinitions, exposedToolNames } from "@/agents/definitions";
import type { HotelConstraints } from "@/negotiation/validator";
import { WorkspaceFooter, WorkspaceHeader } from "./header";
import { useWorkspaceData } from "./use-workspace-data";
import styles from "./workspaces.module.css";

const euro = (cents: number) =>
  new Intl.NumberFormat("en-GB", { style: "currency", currency: "EUR" }).format(
    cents / 100,
  );

function HotelSettings({
  hotelId,
  onSaved,
}: {
  hotelId: string;
  onSaved: (value: HotelConstraints) => void;
}) {
  const [draft, setDraft] = useState<HotelConstraints | null>(null);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    const abort = new AbortController();
    fetch(`/api/hotels/${hotelId}/constraints`, { signal: abort.signal })
      .then(async (response) => {
        if (!response.ok)
          throw new Error("Could not load your commercial limits.");
        const value = await response.json();
        if (!abort.signal.aborted) {
          setDraft(value);
          onSaved(value);
        }
      })
      .catch(() => {
        if (!abort.signal.aborted)
          setError("Could not load your commercial limits. Reload to retry.");
      });
    return () => abort.abort();
  }, [hotelId, onSaved]);

  const fields: {
    key: keyof HotelConstraints;
    label: string;
    min: number;
    max: number;
    factor: number;
    prefix?: string;
    suffix?: string;
  }[] = [
    {
      key: "minRateCents",
      label: "Minimum room rate",
      min: 50,
      max: 150,
      factor: 100,
      prefix: "€ ",
    },
    {
      key: "openingRateCents",
      label: "Opening offer rate",
      min: 50,
      max: 200,
      factor: 100,
      prefix: "€ ",
    },
    {
      key: "maxAllotment",
      label: "Maximum daily allotment",
      min: 1,
      max: 1_000,
      factor: 1,
      suffix: " rooms",
    },
    {
      key: "minReleaseDays",
      label: "Minimum release period",
      min: 0,
      max: 90,
      factor: 1,
      suffix: " days",
    },
    {
      key: "minDepositBasisPoints",
      label: "Minimum deposit",
      min: 0,
      max: 100,
      factor: 100,
      suffix: "%",
    },
  ];

  async function save() {
    setSaving(true);
    setError(null);
    setMessage(null);
    try {
      const response = await fetch(`/api/hotels/${hotelId}/constraints`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(draft),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error);
      onSaved(draft!);
      setMessage(
        "Saved. Your hotel agent will use these limits in the next negotiation run.",
      );
    } catch (cause) {
      setError(
        cause instanceof Error ? cause.message : "Could not save limits.",
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <Paper withBorder p="xl" radius="lg">
      <Group justify="space-between">
        <Title order={2} size="h3">
          Your selling mandate
        </Title>
        <Badge color="gray">Private</Badge>
      </Group>
      <Text size="sm" c="dimmed" mt={8} mb="xl">
        Set the boundaries your hotel agent must respect. These limits are not
        included in agency offers.
      </Text>
      {!draft && !error && <Loader size="sm" />}
      {draft && (
        <Stack gap="md">
          {fields.map((field) => (
            <NumberInput
              key={field.key}
              label={field.label}
              value={draft[field.key] / field.factor}
              min={field.min}
              max={field.max}
              decimalScale={field.factor === 100 ? 2 : 0}
              prefix={field.prefix}
              suffix={field.suffix}
              onChange={(value) => {
                setMessage(null);
                setDraft({
                  ...draft,
                  [field.key]: Math.round(Number(value) * field.factor),
                });
              }}
            />
          ))}
          <Button onClick={save} loading={saving} mt="sm">
            Save hotel mandate
          </Button>
        </Stack>
      )}
      {error && (
        <Alert color="red" mt="md" role="alert">
          {error}
        </Alert>
      )}
      {message && (
        <Alert color="teal" mt="md" role="status">
          {message}
        </Alert>
      )}
    </Paper>
  );
}

export function HotelWorkspace() {
  const [hotelId, setHotelId] = useState(hotels[0].id);
  const [savedLimits, setSavedLimits] = useState<HotelConstraints | null>(null);
  const hotel = hotels.find((item) => item.id === hotelId)!;
  const workspace = useWorkspaceData(hotelId);
  const run = workspace.data?.runs[0];
  const events = run?.events ?? [];
  const latest = events.at(-1);
  const offer = events.findLast((event) => event.offer)?.offer;
  const agreed = latest?.status === "AGREEMENT_REACHED";

  return (
    <>
      <WorkspaceHeader role="hotel" />
      <section className={styles.hotelHero}>
        <Container size="xl" py={36}>
          <Group justify="space-between" align="flex-start" gap="xl">
            <Box>
              <Text className={styles.eyebrow}>HOTEL APP · PARTNER DESK</Text>
              <Title order={1} className={styles.title} mt="sm">
                Your rooms.
                <br />
                Your commercial rules.
              </Title>
              <Text c="dimmed" mt="md">
                Protect your rates. Put your hotel agent to work.
              </Text>
            </Box>
            <Box w={280}>
              <Select
                label="Demo hotel selector"
                data={hotels.map((item) => ({
                  value: item.id,
                  label: item.name,
                }))}
                value={hotelId}
                onChange={(value) => {
                  if (value) {
                    setHotelId(value);
                    setSavedLimits(null);
                  }
                }}
                allowDeselect={false}
              />
              <Text size="xs" c="dimmed" mt="sm">
                {hotel.location} · {hotel.category}
              </Text>
            </Box>
          </Group>
        </Container>
      </section>
      <Container size="xl" component="main" py={28}>
        {workspace.error && (
          <Alert color="red" mb="lg">
            {workspace.error}
          </Alert>
        )}
        <SimpleGrid cols={{ base: 2, sm: 4 }} mb={28}>
          {[
            ["Hotel partner", hotel.name, "Standard room category"],
            [
              "Daily selling capacity",
              savedLimits ? String(savedLimits.maxAllotment) : "...",
              "Rooms offered to agencies",
            ],
            [
              "Current negotiation",
              latest
                ? latest.status.replaceAll("_", " ").toLowerCase()
                : "Not started",
              agency.name,
            ],
            ["Approved contracts", "0", "Wallet approval pending"],
          ].map(([label, value, description]) => (
            <Paper withBorder p="lg" radius="lg" key={label}>
              <Text size="xs" c="dimmed">
                {label}
              </Text>
              <Text
                fw={700}
                size={label === "Daily selling capacity" ? "xl" : "md"}
                mt="sm"
              >
                {value}
              </Text>
              <Text size="xs" c="dimmed" mt={6}>
                {description}
              </Text>
            </Paper>
          ))}
        </SimpleGrid>

        <div className={styles.hotelGrid}>
          <HotelSettings
            key={hotelId}
            hotelId={hotelId}
            onSaved={setSavedLimits}
          />
          <Stack gap="lg">
            <div className={styles.inventoryStrip}>
              <Group justify="space-between">
                <Box>
                  <Text size="xs" c="gray.3" tt="uppercase" fw={600}>
                    Contracting season
                  </Text>
                  <Title order={2} size="h3" mt={6}>
                    Summer 2027 · Antalya
                  </Title>
                  <Text size="sm" c="gray.3" mt={6}>
                    1 June to 30 September · Standard rooms
                  </Text>
                </Box>
                <Badge color="tiger" variant="filled" c="dark">
                  Demo inventory
                </Badge>
              </Group>
            </div>
            <Paper withBorder p="xl" radius="lg">
              <Group justify="space-between" mb="lg">
                <Box>
                  <Title order={2} size="h3">
                    Agency negotiation inbox
                  </Title>
                  <Text size="sm" c="dimmed" mt={4}>
                    {agency.name} · Demand for 50 rooms per night
                  </Text>
                </Box>
                <Badge color={agreed ? "teal" : "gray"}>
                  {agreed
                    ? "Ready for review"
                    : run?.status === "RUNNING"
                      ? "Agent negotiating"
                      : "Shared record"}
                </Badge>
              </Group>
              {offer ? (
                <>
                  <SimpleGrid cols={{ base: 2, sm: 3 }} mb="lg">
                    <Box>
                      <Text size="xs" c="dimmed">
                        Current proposed rate
                      </Text>
                      <Text className={styles.statValue}>
                        {euro(offer.terms.roomRateCents)}
                      </Text>
                      <Text size="xs" c="dimmed">
                        Per room, per night
                      </Text>
                    </Box>
                    <Box>
                      <Text size="xs" c="dimmed">
                        Daily allotment
                      </Text>
                      <Text className={styles.statValue}>
                        {offer.terms.dailyAllotment}
                      </Text>
                      <Text size="xs" c="dimmed">
                        Standard rooms
                      </Text>
                    </Box>
                    <Box>
                      <Text size="xs" c="dimmed">
                        Current offer
                      </Text>
                      <Text className={styles.statValue}>v{offer.version}</Text>
                      <Text size="xs" c="dimmed">
                        From{" "}
                        {offer.party === "hotel"
                          ? "your hotel agent"
                          : "agency buyer agent"}
                      </Text>
                    </Box>
                  </SimpleGrid>
                  <Table>
                    <Table.Tbody>
                      <Table.Tr>
                        <Table.Th scope="row">Deposit</Table.Th>
                        <Table.Td ta="right">
                          {offer.terms.depositBasisPoints / 100}%
                        </Table.Td>
                      </Table.Tr>
                      <Table.Tr>
                        <Table.Th scope="row">Release period</Table.Th>
                        <Table.Td ta="right">
                          {offer.terms.releasePeriodDays} days
                        </Table.Td>
                      </Table.Tr>
                      <Table.Tr>
                        <Table.Th scope="row">Contract dates</Table.Th>
                        <Table.Td ta="right">1 Jun to 30 Sep 2027</Table.Td>
                      </Table.Tr>
                    </Table.Tbody>
                  </Table>
                </>
              ) : (
                <Box py={40} ta="center">
                  <Text fw={600}>Your next agency agreement starts here</Text>
                  <Text size="sm" c="dimmed" mt={8}>
                    Start a run in the agency app. Your hotel agent&apos;s
                    proposals will appear here automatically.
                  </Text>
                  <Button
                    component="a"
                    href="/agency"
                    variant="light"
                    c="tiger.8"
                    mt="lg"
                  >
                    Open agency demo
                  </Button>
                </Box>
              )}
              {latest && (
                <Alert color={agreed ? "teal" : "gray"} mt="lg">
                  {latest.message}
                </Alert>
              )}
              {agreed && (
                <Text size="xs" c="dimmed" mt="md">
                  This is a negotiated draft. Hotel and agency wallet approval
                  are not implemented yet.
                </Text>
              )}
            </Paper>

            <Paper withBorder p="xl" radius="lg">
              <Title order={2} size="h3">
                Your hotel agent
              </Title>
              <Text size="sm" c="dimmed" mt="sm">
                {agentDefinitions.hotel.objective}
              </Text>
              <Group mt="md" gap="sm">
                <Badge color="gray" variant="light">
                  LangChain
                </Badge>
                <Badge
                  color={workspace.data?.runtime.configured ? "teal" : "gray"}
                  variant="light"
                >
                  {workspace.data?.runtime.configured
                    ? "OpenRouter configured"
                    : "Awaiting OpenRouter key"}
                </Badge>
              </Group>
              <Divider my="lg" />
              <Text size="xs" fw={600} mb="sm">
                Allowed capabilities
              </Text>
              <Group gap="xs">
                {exposedToolNames.map((name) => (
                  <span key={name} className={styles.code}>
                    {name}
                  </span>
                ))}
              </Group>
              <Text size="xs" c="dimmed" mt="md">
                Your agent negotiates within a snapshot of your mandate. Changes
                apply to new runs. It cannot authorize wallet signatures or
                deploy contracts.
              </Text>
            </Paper>

            <Paper withBorder p="xl" radius="lg">
              <Title order={2} size="h3" mb="lg">
                Session activity
              </Title>
              {events.length ? (
                <ol className={styles.timeline}>
                  {events.slice(-8).map((event, index) => (
                    <li key={`${event.sessionId}-${index}`}>
                      <Text size="sm" fw={500}>
                        {event.message}
                      </Text>
                      <Text size="xs" c="dimmed" mt={4}>
                        {new Date(event.at).toLocaleTimeString("en-GB")}
                      </Text>
                    </li>
                  ))}
                </ol>
              ) : (
                <Text size="sm" c="dimmed">
                  No session activity yet.
                </Text>
              )}
            </Paper>
          </Stack>
        </div>
        <WorkspaceFooter />
      </Container>
    </>
  );
}
