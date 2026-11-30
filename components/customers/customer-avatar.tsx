import { Avatar, AvatarFallback } from "@/components/ui/avatar";

export function CustomerAvatar({ name }: { name: string }) {
  const initials = name
    .split(" ")
    .map((part) => part[0])
    .slice(0, 2)
    .join("");

  return (
    <Avatar className="size-10" aria-hidden>
      <AvatarFallback className="bg-accent text-accent-foreground font-medium">
        {initials}
      </AvatarFallback>
    </Avatar>
  );
}
