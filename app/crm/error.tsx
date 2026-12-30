"use client";
export default function ErrorPage({ reset }: { reset: () => void }) {
  return (
    <main className="crm-login">
      <section className="crm-login-box">
        <h1>CRM временно недоступна</h1>
        <p>
          Не удалось получить данные. Проверьте подключение к базе и повторите
          попытку.
        </p>
        <button onClick={reset}>Повторить</button>
      </section>
    </main>
  );
}
