"use client";

// A link that navigates through the melt curtain (TransitionProvider).
// Modifier-clicks (new tab, etc.) and external links behave normally.
import Link from "next/link";
import { useNavigate } from "@/components/core/TransitionProvider";

export default function TransitionLink({ href, onClick, children, ...rest }) {
  const navigate = useNavigate();
  const external = /^(https?:|mailto:|tel:)/.test(href);
  if (external) {
    return (
      <a href={href} onClick={onClick} {...rest}>
        {children}
      </a>
    );
  }
  return (
    <Link
      href={href}
      scroll={false}
      onClick={(e) => {
        onClick?.(e);
        if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
        e.preventDefault();
        navigate(href);
      }}
      {...rest}
    >
      {children}
    </Link>
  );
}
