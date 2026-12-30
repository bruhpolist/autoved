"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useRef, useState } from "react";
import CrmBrand from "./CrmBrand";
import CrmIcon from "./CrmIcon";
const items = [
  ["/crm", "Обзор"],
  ["/crm/listings", "Объявления"],
  ["/crm/calculator", "Калькулятор"],
  ["/crm/vin", "Проверка VIN"],
  ["/crm/leads", "Заявки"],
  ["/crm/clients", "Клиенты"],
  ["/crm/content", "Истории и контент"],
  ["/crm/analytics", "Аналитика"],
  ["/crm/settings", "Настройки"],
];
export default function CrmShell({
  username,
  counts,
  children,
}: {
  username: string;
  counts: {vehicles:number; leads:number};
  children: React.ReactNode;
}) {
  const path = usePathname();
  const router = useRouter();
  const dialog = useRef<HTMLDialogElement>(null);
  const [menu, setMenu] = useState(false);
  const [error, setError] = useState("");
  const navigation = () => (
    <nav aria-label="CRM">
      {items.map(([href, label]) => (
        <Link
          key={href}
          href={href}
          onClick={() => dialog.current?.close()}
          aria-current={
            (href === "/crm" ? path === href : path.startsWith(href))
              ? "page"
              : undefined
          }
        >
          <CrmIcon name={href === "/crm" ? "overview" : href.split("/").at(-1)!} />
          <span>{label}</span>
          {href === "/crm/listings" && <span className="crm-nav-count">{counts.vehicles}</span>}
          {href === "/crm/leads" && counts.leads > 0 && <span className="crm-nav-count">{counts.leads}</span>}
        </Link>
      ))}
    </nav>
  );
  const account = () => (
    <div className="crm-account">
      <div className="crm-account-identity"><span className="crm-avatar" aria-hidden="true">{username.slice(0,1).toUpperCase()}</span><div><strong>{username}</strong><small>Полный доступ</small></div></div>
      <button
        onClick={async () => {
          try {
            const r = await fetch("/api/crm/logout", { method: "POST" });
            if (!r.ok) throw new Error();
            dialog.current?.close();
            router.replace("/crm/login");
            router.refresh();
          } catch {
            setError("Не удалось выйти");
          }
        }}
      >
        Выйти
      </button>
      {error && <p role="alert">{error}</p>}
    </div>
  );
  const brand = () => (
    <Link
      className="crm-wordmark"
      href="/crm"
      onClick={() => dialog.current?.close()}
    >
      <CrmBrand />
    </Link>
  );
  return (
    <div className="crm-shell">
      <aside className="crm-sidebar">
        {brand()}
        <Link href="/crm/listings/new" className="crm-create"><CrmIcon name="plus" />Создать объявление</Link>
        {navigation()}
        {account()}
      </aside>
      <dialog
        id="crm-mobile-navigation"
        ref={dialog}
        className="crm-mobile-nav"
        aria-label="Меню CRM"
        onClose={() => setMenu(false)}
      >
        <button autoFocus onClick={() => dialog.current?.close()}>
          Закрыть меню
        </button>
        {brand()}
        {navigation()}
        {account()}
      </dialog>
      <div className="crm-workspace">
        <header className="crm-topbar">
          <button
            className="crm-mobile-menu"
            aria-controls="crm-mobile-navigation"
            aria-expanded={menu}
            onClick={() => {
              dialog.current?.showModal();
              setMenu(true);
            }}
          >
            Меню
          </button>
          <Link className="crm-mobile-brand" href="/crm" aria-label="AutoVed CRM"><CrmBrand /></Link>
          <span>Рабочее пространство / <strong>{items.find(([href]) => href === "/crm" ? path === href : path.startsWith(href))?.[1]}</strong></span>
          <Link href="/" target="_blank" aria-label="Открыть сайт">
            <span className="crm-site-label">Открыть сайт</span> <CrmIcon name="external" />
          </Link>
        </header>
        <main className="crm-sheet">{children}</main>
      </div>
    </div>
  );
}
