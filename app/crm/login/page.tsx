import Link from "next/link";
import { redirect } from "next/navigation";
import { currentStaff } from "@/lib/server/crm/auth";
import LoginForm from "@/components/crm/LoginForm";
import CrmBrand from "@/components/crm/CrmBrand";
export default async function LoginPage({ searchParams }: PageProps<"/crm/login">) {
  if (await currentStaff()) redirect("/crm");
  const { error } = await searchParams;
  const initialError = error === "credentials"
    ? "Неверный логин или пароль"
    : error === "rate-limit"
      ? "Слишком много попыток. Повторите позже."
      : error === "unavailable"
        ? "Не удалось войти. Проверьте подключение к базе."
        : error === "invalid"
          ? "Не удалось отправить форму. Повторите попытку."
          : "";
  return (
    <main className="crm-login">
      <div className="crm-login-box">
        <Link href="/" className="crm-wordmark">
          <CrmBrand />
        </Link>
        <h1>Вход в CRM</h1>
        <p>Автомобили, заявки и работа с клиентами.</p>
        <LoginForm key={initialError} initialError={initialError} />
      </div>
    </main>
  );
}
