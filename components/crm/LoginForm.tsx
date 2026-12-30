"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
export default function LoginForm({ initialError = "" }: { initialError?: string }) {
  const [error, setError] = useState(initialError);
  const [pending, setPending] = useState(false);
  const router = useRouter();
  return (
    <form
      className="crm-form"
      action="/api/crm/login"
      method="post"
      onSubmit={async (e) => {
        e.preventDefault();
        setPending(true);
        setError("");
        const data = new FormData(e.currentTarget);
        try {
          const r = await fetch("/api/crm/login", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(Object.fromEntries(data)),
          });
          const body = await r.json().catch(() => ({
            error: "Сервис временно недоступен. Повторите попытку.",
          }));
          if (!r.ok) throw new Error(body.error);
          router.replace("/crm");
          router.refresh();
        } catch (err) {
          setError(err instanceof Error ? err.message : "Не удалось войти");
          setPending(false);
        }
      }}
    >
      <label>
        Логин
        <input
          name="username"
          autoComplete="username"
          required
          maxLength={80}
        />
      </label>
      <label>
        Пароль
        <input
          name="password"
          type="password"
          autoComplete="current-password"
          required
          maxLength={256}
        />
      </label>
      {error && (
        <p role="alert" className="crm-error">
          {error}
        </p>
      )}
      <button className="crm-primary" disabled={pending}>
        {pending ? "Входим…" : "Войти в CRM"}
      </button>
    </form>
  );
}
