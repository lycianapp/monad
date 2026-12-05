"use client";

import {
  Accordion,
  Alert,
  Badge,
  Box,
  Container,
  Group,
  Paper,
  SimpleGrid,
  Stack,
  Table,
  Text,
  Title,
} from "@mantine/core";
import { agentDefinitions, exposedToolNames } from "@/agents/definitions";
import { hotels } from "@/data/profiles";
import { WorkspaceFooter, WorkspaceHeader } from "./header";
import { useWorkspaceData } from "./use-workspace-data";
import styles from "./workspaces.module.css";

export function PlatformWorkspace() {
  const workspace = useWorkspaceData();
  const runs = workspace.data?.runs ?? [];
  const current = runs[0];
  const events = current?.events ?? [];
  const sessions = hotels.map((hotel) => ({
    hotel,
    latest: events.filter((event) => event.hotelId === hotel.id).at(-1),
  }));
  const agreed = sessions.filter(
    (session) => session.latest?.status === "AGREEMENT_REACHED",
  ).length;

  return (
    <>
      <WorkspaceHeader role="platform" />
      <Container size="xl" component="main" py={32}>
        <div className={styles.platformHero}>
          <Group justify="space-between" gap="xl" align="flex-start">
            <Box maw={620}>
              <Text
                size="xs"
                fw={700}
                c="tiger.2"
                tt="uppercase"
                style={{ letterSpacing: 1.5 }}
              >
                PLATFORM APP · OPERATIONS CONSOLE
              </Text>
              <Title order={1} className={styles.title} mt="md">
                From a conversation
                <br />
                to a shared agreement.
              </Title>
              <Text c="gray.3" mt="md">
                Coordinate independent agents, preserve every offer, and prepare
                validated agreements for bilateral approval.
              </Text>
            </Box>
            <Stack gap="sm" align="flex-end">
              <Badge color="tiger" variant="filled" c="dark">
                Local platform
              </Badge>
              <Text size="xs" c="gray.3">
                SQLite history · Monad deployment pending
              </Text>
            </Stack>
          </Group>
        </div>
        {workspace.error && (
          <Alert color="red" mt="lg">
            {workspace.error}
          </Alert>
        )}
        <SimpleGrid cols={{ base: 2, sm: 4 }} my={24}>
          {[
            ["Saved runs", String(runs.length), "Latest 10 runs"],
            [
              "Current sessions",
              String(sessions.filter((s) => s.latest).length),
              current?.mode === "llm"
                ? "Live LLM agents"
                : current
                  ? "Explicit simulation"
                  : "Awaiting first run",
            ],
            ["Agreed drafts", String(agreed), "Deterministically validated"],
            ["Deployed contracts", "0", "No deployments submitted"],
          ].map(([label, value, detail]) => (
            <Paper withBorder p="lg" radius="lg" key={label}>
              <Text size="sm" c="dimmed">
                {label}
              </Text>
              <Text className={styles.statValue}>{value}</Text>
              <Text size="xs" c="dimmed">
                {detail}
              </Text>
            </Paper>
          ))}
        </SimpleGrid>

        <Box mb={28}>
          <Title order={2} size="h3" mb="lg">
            Agreement pipeline
          </Title>
          <div className={styles.pipeline}>
            {[
              [
                "01",
                "Negotiate",
                current?.status === "RUNNING"
                  ? "In progress"
                  : "Agent tool calls",
              ],
              ["02", "Validate", `${agreed} drafts ready`],
              ["03", "Bilateral approval", "Implementation pending"],
              ["04", "Monad deployment", "Implementation pending"],
            ].map(([number, title, description]) => (
              <div className={styles.pipelineStage} key={number}>
                <Text size="xs" fw={700} c="tiger.8">
                  {number}
                </Text>
                <Text fw={600} mt="sm">
                  {title}
                </Text>
                <Text size="xs" c="dimmed" mt={6}>
                  {description}
                </Text>
              </div>
            ))}
          </div>
        </Box>

        <Paper withBorder p="xl" radius="lg" mb="lg">
          <Group justify="space-between" mb="lg">
            <Box>
              <Title order={2} size="h3">
                Negotiation control plane
              </Title>
              <Text size="sm" c="dimmed" mt={4}>
                Shared session state. Private commercial limits are omitted.
              </Text>
            </Box>
            <Badge
              variant="light"
              color={current?.status === "RUNNING" ? "tiger" : "gray"}
              c={current?.status === "RUNNING" ? "tiger.8" : undefined}
            >
              {current?.status === "RUNNING" ? "Run active" : "Idle"}
            </Badge>
          </Group>
          <Table.ScrollContainer minWidth={680}>
            <Table>
              <Table.Thead>
                <Table.Tr>
                  <Table.Th>Hotel partner</Table.Th>
                  <Table.Th>Session</Table.Th>
                  <Table.Th>Status</Table.Th>
                  <Table.Th>Tool calls</Table.Th>
                  <Table.Th>Agreement commitment</Table.Th>
                </Table.Tr>
              </Table.Thead>
              <Table.Tbody>
                {sessions.map(({ hotel, latest }) => (
                  <Table.Tr key={hotel.id}>
                    <Table.Td fw={600}>{hotel.name}</Table.Td>
                    <Table.Td>
                      <Text size="xs" ff="monospace">
                        {latest?.sessionId.slice(0, 8) ?? "Awaiting run"}
                      </Text>
                    </Table.Td>
                    <Table.Td>
                      <Badge
                        variant="light"
                        color={
                          latest?.status === "AGREEMENT_REACHED"
                            ? "teal"
                            : "gray"
                        }
                      >
                        {latest?.status.replaceAll("_", " ") ?? "Not started"}
                      </Badge>
                    </Table.Td>
                    <Table.Td>
                      {
                        events.filter(
                          (event) => event.hotelId === hotel.id && event.tool,
                        ).length
                      }
                    </Table.Td>
                    <Table.Td>
                      <Text size="xs" ff="monospace">
                        {latest?.agreementHash
                          ? `${latest.agreementHash.slice(0, 14)}...`
                          : "Pending"}
                      </Text>
                    </Table.Td>
                  </Table.Tr>
                ))}
              </Table.Tbody>
            </Table>
          </Table.ScrollContainer>
        </Paper>

        <SimpleGrid cols={{ base: 1, md: 2 }} spacing="lg" mb="lg">
          <Paper withBorder p="xl" radius="lg">
            <Title order={2} size="h3">
              Agent runtime
            </Title>
            <Group mt="md">
              <Badge color="gray">LangChain createAgent</Badge>
              <Badge
                variant="light"
                color={workspace.data?.runtime.configured ? "teal" : "gray"}
              >
                {workspace.data?.runtime.configured
                  ? "OpenRouter configured"
                  : "API key required"}
              </Badge>
            </Group>
            <Text size="sm" c="dimmed" mt="lg">
              Model: {workspace.data?.runtime.model ?? "Loading"}
            </Text>
            <Text size="xs" c="dimmed" mt="sm">
              Separate messages for each party and session. Up to 4 model calls
              per turn, 6 rounds per session, 768 output tokens per call and a
              120-second session deadline.
            </Text>
            <Accordion mt="lg" variant="separated">
              {Object.entries(agentDefinitions).map(([role, definition]) => (
                <Accordion.Item value={role} key={role}>
                  <Accordion.Control>
                    {definition.name} definition
                  </Accordion.Control>
                  <Accordion.Panel>
                    <Text size="sm">{definition.objective}</Text>
                    <Text
                      size="xs"
                      c="dimmed"
                      mt="md"
                      style={{ whiteSpace: "pre-wrap" }}
                    >
                      {definition.systemPrompt}
                    </Text>
                  </Accordion.Panel>
                </Accordion.Item>
              ))}
            </Accordion>
          </Paper>
          <Paper withBorder p="xl" radius="lg">
            <Title order={2} size="h3">
              Exposed agent tools
            </Title>
            <Text size="sm" c="dimmed" mt="sm" mb="lg">
              Every tool is bound to one party and session by the server. Model
              output cannot change its identity.
            </Text>
            <Stack>
              {exposedToolNames.map((name) => (
                <Box key={name}>
                  <span className={styles.code}>{name}</span>
                  <Text size="xs" c="dimmed" mt={6}>
                    {name === "get_own_constraints"
                      ? "Private limits for the acting party only."
                      : name === "get_session_history"
                        ? "Shared offers and immutable contract scope."
                        : name === "propose_offer"
                          ? "Validated terms, current turn and offer version."
                          : name === "accept_offer"
                            ? "Latest counterparty offer, checked against both limits."
                            : "Close an active negotiation on the acting party's turn."}
                  </Text>
                </Box>
              ))}
            </Stack>
            <Alert
              color="gray"
              mt="xl"
              title="Approval remains with both businesses"
            >
              <Text size="xs">
                Agents have no wallet signing, payment, deployment, arbitrary
                code or raw database tools.
              </Text>
            </Alert>
          </Paper>
        </SimpleGrid>

        <Paper withBorder p="xl" radius="lg">
          <Title order={2} size="h3" mb="lg">
            Persisted run history
          </Title>
          {runs.length ? (
            <Table.ScrollContainer minWidth={600}>
              <Table>
                <Table.Thead>
                  <Table.Tr>
                    <Table.Th>Run</Table.Th>
                    <Table.Th>Started</Table.Th>
                    <Table.Th>Runtime</Table.Th>
                    <Table.Th>Events</Table.Th>
                    <Table.Th>Status</Table.Th>
                  </Table.Tr>
                </Table.Thead>
                <Table.Tbody>
                  {runs.map((run) => (
                    <Table.Tr key={run.id}>
                      <Table.Td ff="monospace">{run.id.slice(0, 8)}</Table.Td>
                      <Table.Td>
                        {new Date(run.createdAt).toLocaleString("en-GB")}
                      </Table.Td>
                      <Table.Td>
                        {run.mode === "llm" ? "OpenRouter LLM" : "Simulation"}
                      </Table.Td>
                      <Table.Td>{run.events.length}</Table.Td>
                      <Table.Td>{run.status}</Table.Td>
                    </Table.Tr>
                  ))}
                </Table.Tbody>
              </Table>
            </Table.ScrollContainer>
          ) : (
            <Text size="sm" c="dimmed">
              Run negotiations from the agency app. Records are saved in SQLite
              and survive page reloads.
            </Text>
          )}
        </Paper>
        <WorkspaceFooter />
      </Container>
    </>
  );
}
