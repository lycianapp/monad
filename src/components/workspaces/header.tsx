"use client";

import Link from "next/link";
import { Badge, Container, Group, Text } from "@mantine/core";
import styles from "./workspaces.module.css";

export function WorkspaceHeader({
  role,
}: {
  role: "agency" | "hotel" | "platform";
}) {
  return (
    <header
      className={role === "platform" ? styles.platformHeader : styles.header}
    >
      <Container size="xl" className={styles.headerInner}>
        <Link href={`/${role}`} className={styles.brand}>
          <span className={styles.mark}>HC</span>
          <span>
            Smart HC
            <Text
              size="xs"
              c={role === "platform" ? "gray.3" : "dimmed"}
              fw={400}
            >
              {role === "agency"
                ? "Travel agency workspace"
                : role === "hotel"
                  ? "Hotel partner workspace"
                  : "Platform operations"}
            </Text>
          </span>
        </Link>
        <nav className={styles.roleNav} aria-label="Demo workspace switcher">
          {["agency", "hotel", "platform"].map((item) => (
            <Link
              key={item}
              href={`/${item}`}
              aria-current={item === role ? "page" : undefined}
              className={item === role ? styles.activeLink : styles.roleLink}
            >
              {item === "agency"
                ? "Agency app"
                : item === "hotel"
                  ? "Hotel app"
                  : "Platform"}
            </Link>
          ))}
        </nav>
        <Badge
          variant="light"
          color={role === "platform" ? "tiger" : "gray"}
          c={role === "platform" ? "tiger.2" : undefined}
        >
          Local demo access
        </Badge>
      </Container>
    </header>
  );
}

export function WorkspaceFooter() {
  return (
    <Group justify="space-between" pt="xl" pb="md" gap="sm">
      <Text size="xs" c="dimmed">
        Smart HC · Shared agreements, independent interests.
      </Text>
      <Text size="xs" c="dimmed">
        Local demo workspaces · Authentication and wallet approval pending
      </Text>
    </Group>
  );
}
