import { useQuery } from "@tanstack/react-query";
import { api } from "./client";
import type { BackupStatus } from "./types/BackupStatus";

export const useBackups = () =>
  useQuery({ queryKey: ["backups"], queryFn: () => api<BackupStatus>("/backups") });

/** Makes a new backup and sends it. */
export const backupLink = "/api/backups/download";
