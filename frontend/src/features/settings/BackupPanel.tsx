import { Flag } from "@/components/ui/Flag";
import { LinkButton } from "@/components/ui/Button";
import { Panel } from "@/components/ui/Panel";
import { backupLink, useBackups } from "@/lib/api/backups";

const when = (time: string) =>
  new Date(time).toLocaleString(undefined, { dateStyle: "long", timeStyle: "short" });

/** Nothing to show where backups are off, which is only when developing. */
export function BackupPanel() {
  const { data } = useBackups();
  if (!data?.enabled) return null;
  return (
    <Panel title="Backups">
      <div className="flex flex-col items-start gap-3 p-4">
        <p className="text-muted">
          Everything is backed up once a day on the computer that runs this app. Download a copy now
          and then to keep somewhere else.
        </p>
        <p>{data.latest === null ? "No backup yet" : `Last backup: ${when(data.latest)}`}</p>
        {data.failed && <Flag tone="missing">The last backup failed</Flag>}
        <LinkButton to={backupLink} reloadDocument>
          Download a backup
        </LinkButton>
      </div>
    </Panel>
  );
}
