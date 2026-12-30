import { requireStaff } from "@/lib/server/crm/auth";
import { db } from "@/lib/server/db";
import { siteSettings } from "@/lib/server/crm/content";
import MutationForm from "@/components/crm/MutationForm";
import ImportFormulaEditor from "@/components/crm/ImportFormulaEditor";
import OperationsSettingsForm from "@/components/crm/OperationsSettingsForm";
export default async function Settings() {
  const user = await requireStaff();
  const [settings, row, staff] = await Promise.all([
    siteSettings(),
    db().query("SELECT version FROM crm_settings WHERE id='site'"),
    db().query("SELECT id,username,active FROM crm_users ORDER BY created_at"),
  ]);
  return (
    <>
      <div className="crm-heading">
        <div>
          <h1>Настройки</h1>
          <p>Контакты сайта, доступ сотрудников и параметры расчётов.</p>
        </div>
      </div>
      <div className="crm-columns">
        <section className="crm-panel">
          <h2>Публичные контакты</h2>
          <MutationForm
            key="contacts"
            endpoint="/api/crm/settings"
            extra={{ ...settings, version: row.rows[0]?.version ?? 0 }}
            fields={[
              {
                name: "phone",
                label: "Телефон",
                value: settings.phone,
                required: true,
              },
              {
                name: "telegramUrl",
                label: "Ссылка на Telegram",
                value: settings.telegramUrl,
                required: true,
              },
              {
                name: "location",
                label: "Место осмотра по умолчанию",
                value: settings.location,
                required: true,
              },
            ]}
          />
          <p className="crm-note mt-4">
            Контакты используются на сайте. Место осмотра подставляется в новые
            черновики; сохранённые автомобили не перезаписываются.
          </p>
        </section>
        <section className="crm-panel">
          <h2>Сотрудники с полным доступом</h2>
          <ul className="crm-list">
            {staff.rows.map((s) => (
              <li key={s.id}>
                {s.username}{" "}
                <small>{s.active ? "Полный доступ" : "Доступ отключён"}</small>
              </li>
            ))}
          </ul>
          <details className="mt-4">
            <summary>Добавить сотрудника</summary>
            <MutationForm
              endpoint="/api/crm/users"
              fields={[
                { name: "username", label: "Логин", required: true },
                {
                  name: "password",
                  label: "Пароль от 8 символов",
                  type: "password",
                  required: true,
                },
              ]}
            />
          </details>
          <details className="mt-4">
            <summary>Изменить мой логин или пароль</summary>
            <p className="crm-note">
              После сохранения потребуется войти заново.
            </p>
            <MutationForm
              endpoint={`/api/crm/users/${user.id}`}
              redirectTo="/crm/login"
              fields={[
                {
                  name: "username",
                  label: "Логин",
                  value: user.username,
                  required: true,
                },
                {
                  name: "password",
                  label: "Новый пароль от 8 символов",
                  type: "password",
                  required: true,
                },
              ]}
            />
          </details>
        </section>
      </div>
      <section className="crm-panel">
        <h2>Расчёты стоимости</h2>
        <p className="crm-note">Параметры калькулятора пригона и расчёта на главной.</p>
        <OperationsSettingsForm settings={settings} version={row.rows[0]?.version ?? 0}/>
      </section>
      <section className="crm-panel">
        <h2>Формулы расчёта</h2>
        <ImportFormulaEditor settings={settings} version={row.rows[0]?.version??0}/>
      </section>
    </>
  );
}
