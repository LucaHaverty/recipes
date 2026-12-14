import { useState } from "react";
import { Outlet } from "react-router";
import { ErrorText } from "@/components/ErrorText";
import { Button } from "@/components/ui/Button";
import { Field } from "@/components/ui/Field";
import { useLogIn, useSession } from "@/lib/api/session";

/** Asks for the password first, if this app has one. */
export function Gate() {
  const { data, isPending } = useSession();
  if (isPending) return null;
  // Without an answer, let each page say that the server cannot be reached.
  if (!data || data.logged_in) return <Outlet />;
  return <LogIn />;
}

function LogIn() {
  const [password, setPassword] = useState("");
  const logIn = useLogIn();
  return (
    <main className="mx-auto flex min-h-dvh max-w-sm flex-col justify-center gap-4 p-4">
      <h1 className="text-title font-semibold">Recipes</h1>
      <form
        className="flex flex-col gap-4"
        onSubmit={(e) => {
          e.preventDefault();
          logIn.mutate(password);
        }}
      >
        <Field
          label="Password"
          type="password"
          autoComplete="current-password"
          value={password}
          onChange={(e) => {
            setPassword(e.target.value);
          }}
        />
        <ErrorText error={logIn.error} />
        <Button type="submit" variant="primary" busy={logIn.isPending}>
          Log in
        </Button>
      </form>
    </main>
  );
}
