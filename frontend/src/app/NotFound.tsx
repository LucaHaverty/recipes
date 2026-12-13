import { LinkButton } from "@/components/ui/Button";
import { Message } from "@/components/ui/Message";

export function NotFound() {
  return (
    <Message title="There is nothing here" action={<LinkButton to="/">All recipes</LinkButton>}>
      The link may be old, or the page has moved.
    </Message>
  );
}
