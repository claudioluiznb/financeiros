"use client";
import Link, { useLinkStatus } from "next/link";
import type { ComponentProps } from "react";

function Indicador() {
  const { pending } = useLinkStatus();
  return (
    <span
      aria-hidden
      className={`ml-1.5 inline-block h-2 w-2 shrink-0 rounded-full bg-pes transition-opacity motion-safe:animate-pulse ${pending ? "opacity-100" : "opacity-0"}`}
    />
  );
}

/** Link que mostra na hora um ponto piscando enquanto a próxima tela carrega. */
export function LinkCarregando({ children, ...props }: ComponentProps<typeof Link>) {
  return (
    <Link {...props}>
      {children}
      <Indicador />
    </Link>
  );
}
