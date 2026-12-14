import { ErrorText } from "@/components/ErrorText";
import { StorePicker } from "@/components/StorePicker";
import { Button } from "@/components/ui/Button";
import { Select } from "@/components/ui/Field";
import { Message } from "@/components/ui/Message";
import { Panel } from "@/components/ui/Panel";
import { useLogOut, useViewer } from "@/lib/api/session";
import { useChangeSettings, useSettings } from "@/lib/api/settings";
import type { Settings } from "@/lib/api/types/Settings";
import { BackupPanel } from "./BackupPanel";
import { StoresPanel } from "./StoresPanel";
import { TagsPanel } from "./TagsPanel";

const numbers = (values: number[], text: (value: number) => string) =>
  values.map((value) => ({ value, label: text(value) }));

/** Every choice is a fixed list, so nothing invalid can be picked. */
const choices: {
  key: keyof Settings;
  label: string;
  options: { value: string | number; label: string }[];
}[] = [
  {
    key: "unit_system",
    label: "Units",
    options: [
      { value: "imperial", label: "Cups and ounces" },
      { value: "metric", label: "Grams and millilitres" },
    ],
  },
  {
    key: "theme",
    label: "Theme",
    options: [
      { value: "dark", label: "Dark" },
      { value: "light", label: "Light" },
      { value: "system", label: "Same as this device" },
    ],
  },
  {
    key: "range_cost",
    label: "Cost of a range such as 1-2 tbsp",
    options: [
      { value: "range", label: "Show lowest and highest" },
      { value: "midpoint", label: "Show the middle" },
    ],
  },
  {
    key: "rounding_tolerance",
    label: "Round to a fraction when within",
    options: numbers([0.01, 0.02, 0.05, 0.1], (n) => `${n * 100}%`),
  },
  {
    key: "cups_from_tbsp",
    label: "Switch from tablespoons to cups at",
    options: numbers([2, 4, 8], (n) => `${n} tbsp`),
  },
  {
    key: "exact_digits",
    label: "Digits in exact amounts",
    options: numbers([3, 4, 5, 6, 8], String),
  },
];

/** Only when the app has accounts. */
function LogOut() {
  const { account } = useViewer();
  const logOut = useLogOut();
  if (!account) return null;
  return (
    <div className="flex min-w-0 items-center">
      <p className="truncate text-muted">{account.username}</p>
      <Button
        variant="ghost"
        busy={logOut.isPending}
        onClick={() => {
          logOut.mutate();
        }}
      >
        Log out
      </Button>
    </div>
  );
}

export function SettingsPage() {
  const { admin } = useViewer();
  return (
    <div className="flex flex-col gap-4 lg:gap-6">
      <div className="flex items-center justify-between gap-2">
        <h1 className="text-title font-semibold">Settings</h1>
        <LogOut />
      </div>
      {admin ? (
        <Everything />
      ) : (
        <p className="text-muted">
          These are the same for everyone, so only an admin can change them.
        </p>
      )}
    </div>
  );
}

function Everything() {
  const { data, error } = useSettings();
  const change = useChangeSettings();
  return (
    <div className="grid items-start gap-4 lg:grid-cols-2 lg:gap-6">
      <div className="flex flex-col gap-4 lg:gap-6">
        <Panel title="Prices">
          <div className="p-4">
            <StorePicker label="Use prices from" />
          </div>
        </Panel>
        <StoresPanel />
        <BackupPanel />
      </div>
      <div className="flex flex-col gap-4 lg:gap-6">
        <Panel title="Display">
          {error && !data && (
            <Message tone="error" title="Could not load settings">
              {error.message}
            </Message>
          )}
          {data && (
            <div className="flex flex-col gap-4 p-4">
              {choices.map(({ key, label, options }) => (
                <Select
                  key={key}
                  label={label}
                  value={String(data[key])}
                  onChange={(e) => {
                    const picked = options.find((o) => String(o.value) === e.target.value);
                    if (picked) change.mutate({ [key]: picked.value });
                  }}
                >
                  {options.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </Select>
              ))}
              <ErrorText error={change.error} />
            </div>
          )}
        </Panel>
        <TagsPanel />
      </div>
    </div>
  );
}
