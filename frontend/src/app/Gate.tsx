import { useState } from "react";
import { Outlet } from "react-router";
import { ErrorText } from "@/components/ErrorText";
import { Button } from "@/components/ui/Button";
import { Checkbox } from "@/components/ui/Checkbox";
import { Field } from "@/components/ui/Field";
import { useLogIn, useSession } from "@/lib/api/session";

/** Asks who it is first, if this app has accounts. */
export function Gate() {
  const { data, isPending } = useSession();
  if (isPending) return null;
  // Without an answer, let each page say that the server cannot be reached.
  if (!data || data.logged_in) return <Outlet />;
  return <LogIn />;
}

function LogIn() {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [remember, setRemember] = useState(false);
  const logIn = useLogIn();
  return (
    <main className="mx-auto flex min-h-dvh max-w-sm flex-col justify-center gap-4 p-4">
      <h1 className="text-title font-semibold">Recipes</h1>
      <form
        className="flex flex-col gap-4"
        onSubmit={(e) => {
          e.preventDefault();
          logIn.mutate({ username, password, remember });
        }}
      >
        <Field
          label="Username"
          autoComplete="username"
          autoCapitalize="none"
          value={username}
          onChange={(e) => {
            setUsername(e.target.value);
          }}
        />
        <Field
          label="Password"
          type="password"
          autoComplete="current-password"
          value={password}
          onChange={(e) => {
            setPassword(e.target.value);
          }}
        />
        <Checkbox checked={remember} onChange={setRemember}>
          Keep me logged in on this device
        </Checkbox>
        <ErrorText error={logIn.error} />
        <Button type="submit" variant="primary" busy={logIn.isPending}>
          Log in
        </Button>
      </form>
    </main>
  );
}
