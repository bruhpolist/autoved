"use client";
import { useUnsavedChanges } from "@/hooks/useUnsavedChanges";
import { useId, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import CustomSelect from "@/components/CustomSelect";
import NumberInput from "@/components/ui/NumberInput";
import styles from "./MutationForm.module.css";
export interface FormField {
  name: string;
  label: string;
  value?: string | number;
  type?: "text" | "textarea" | "number" | "password" | "select" | "image";
  options?: Array<{ value: string; label: string }>;
  required?: boolean;
  renderedElsewhere?: boolean;
}
export default function MutationForm({
  endpoint,
  fields,
  children,
  extra = {},
  buttons = [{ value: "save", label: "Сохранить" }],
  redirectTo,
  changeVersion = 0,
  groups,
  footerNote,
}: {
  children?: React.ReactNode;
  changeVersion?: number;
  groups?: {title:string;description:string;fields:string[]}[];
  footerNote?: string;
  endpoint: string;
  fields: FormField[];
  extra?: Record<string, unknown>;
  buttons?: { value: string; label: string }[];
  redirectTo?: string;
}) {
  const formId = useId();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [image, setImage] = useState<string | undefined>();
  const [dirty, setDirty] = useState(false);
  const [savedChangeVersion, setSavedChangeVersion] = useState(changeVersion);
  const [refreshing, startTransition] = useTransition();
  const action = useRef("save");
  const router = useRouter();
  useUnsavedChanges(dirty || changeVersion !== savedChangeVersion);
  const renderField = (field:FormField) => (
        <div className={`crm-field ${styles.field}`} key={field.name}>
          <label htmlFor={`${formId}-${field.name}`}>{field.label}</label>
          {field.type === "textarea" ? (
            <textarea
              name={field.name}
              id={`${formId}-${field.name}`}
              defaultValue={field.value}
              maxLength={10000}
              required={field.required}
            />
          ) : field.type === "select" ? (
            <FormSelect field={field} id={`${formId}-${field.name}`} onChange={() => setDirty(true)} />
          ) : field.type === "image" ? (
            <>
              <input
                type="text"
                name={field.name}
                id={`${formId}-${field.name}`}
                value={image ?? field.value ?? ""}
                readOnly
              />
              <input
                aria-label="Загрузить обложку"
                type="file"
                accept="image/jpeg,image/png,image/webp"
                disabled={pending || refreshing}
                onChange={async (e) => {
                  const file = e.target.files?.[0];
                  if (!file) return;
                  setPending(true);
                  setError("");
                  try {
                    const r = await fetch("/api/crm/media", {
                      method: "POST",
                      headers: { "Content-Type": file.type },
                      body: file,
                    });
                    const body = await r.json().catch(() => ({
                      error: "Сервис временно недоступен. Повторите попытку.",
                    }));
                    if (!r.ok) throw new Error(body.error);
                    setImage(body.url);
                    setDirty(true);
                  } catch (err) {
                    setError(
                      err instanceof Error ? err.message : "Ошибка загрузки",
                    );
                  } finally {
                    setPending(false);
                  }
                }}
              />
            </>
          ) : field.type === "number" ? (
            <NumberInput name={field.name} id={`${formId}-${field.name}`} defaultValue={field.value}
              required={field.required} grouping={field.name !== "year"}/>
          ) : (
            <input
              name={field.name}
              id={`${formId}-${field.name}`}
              type={field.type ?? "text"}
              defaultValue={field.value}
              required={field.required}
              autoComplete={
                field.type === "password" ? "new-password" : undefined
              }
              maxLength={field.type === "password" ? 256 : 10000}
            />
          )}
        </div>
  );
  return (
    <form
      className={`crm-form ${groups ? styles.grouped : ""}`}
      onChange={() => setDirty(true)}
      onSubmit={async (e) => {
        e.preventDefault();
        if (action.current === "hide" && !confirm("Скрыть материал с сайта?"))
          return;
        setPending(true);
        setError("");
        setMessage("");
        const data = new FormData(e.currentTarget);
        const payload: Record<string, unknown> = {
          ...extra,
          action: action.current,
        };
        for (const field of fields) {
          if (field.type === "image")
            payload[field.name] = image ?? field.value ?? "";
          else
            payload[field.name] =
              field.type === "number"
                ? Number(data.get(field.name))
                : data.get(field.name);
        }
        try {
          const r = await fetch(endpoint, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(
              extra.kind
                ? {
                    kind: extra.kind,
                    version: extra.version,
                    action: action.current,
                    data: Object.fromEntries(
                      fields.map((field) => [field.name, payload[field.name]]),
                    ),
                  }
                : payload,
            ),
          });
          const body = await r.json().catch(() => ({
            error: "Сервис временно недоступен. Повторите попытку.",
          }));
          if (!r.ok) throw new Error(body.error);
          setDirty(false);
          setSavedChangeVersion(changeVersion);
          setMessage("Изменения сохранены");
          startTransition(() => {
            if (redirectTo) {
              const target = redirectTo.replace("[id]", body.id);
              if (window.location.pathname !== target) router.push(target);
            }
            router.refresh();
          });
        } catch (err) {
          setError(err instanceof Error ? err.message : "Не удалось сохранить");
        } finally {
          setPending(false);
        }
      }}
    >
      {children}
      {groups ? <div>{groups.map((group,index)=><div key={group.title} className={styles.group} role="group" aria-labelledby={`${formId}-group-${index}`}>
        <div className={styles.groupIntro}><h3 id={`${formId}-group-${index}`}>{group.title}</h3><p>{group.description}</p></div>
        <div className={`${styles.groupFields} ${group.fields.length===1?styles.single:""} ${group.fields.length===2?styles.pair:""}`}>
          {fields.filter(field=>group.fields.includes(field.name)&&!field.renderedElsewhere).map(renderField)}
        </div>
      </div>)}</div> : <div className="crm-form-fields">{fields.filter(field=>!field.renderedElsewhere).map(renderField)}</div>}
      {error && (
        <p role="alert" className="crm-error">
          {error}
        </p>
      )}
      {message && (
        <p role="status" className="crm-success">
          {message}
        </p>
      )}
      <div className={footerNote ? styles.footer : undefined}>
      {footerNote && <p>{footerNote}</p>}
      <div className="crm-actions">
        {buttons.map((b, i) => (
          <button
            className={i === 0 ? "crm-primary" : undefined}
            key={b.value}
            disabled={pending || refreshing}
            onClick={() => {
              action.current = b.value;
            }}
          >
            {pending || refreshing ? "Сохраняем…" : b.label}
          </button>
        ))}
      </div>
      </div>
    </form>
  );
}

function FormSelect({field,id,onChange}: {field: FormField; id: string; onChange: () => void}) {
  const [value,setValue] = useState(String(field.value ?? field.options?.[0]?.value ?? ""));
  return <CustomSelect variant="crm" id={id} name={field.name} value={value} onChange={value => {setValue(value);onChange();}} options={field.options ?? []} />;
}
