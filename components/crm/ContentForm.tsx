"use client";
import { useState } from "react";
import VehicleTaxonomyFields from "./VehicleTaxonomyFields";
import MutationForm, { type FormField } from "./MutationForm";
export default function ContentForm({ id, kind, data, version, visible, }: {
    id?: string;
    kind: string;
    data: Record<string, string | number>;
    version: number;
    visible: boolean;
}) {
    const [changeVersion, setChangeVersion] = useState(0);
    const [identity, setIdentity] = useState({ make: String(data.make ?? ""), model: String(data.model ?? ""), year: Number(data.year ?? 0) });
    const fields: FormField[] = kind === "delivery"
        ? [
            { name: "make", label: "Марка", renderedElsewhere: true },
            { name: "model", label: "Модель", renderedElsewhere: true },
            { name: "year", label: "Год", type: "number", renderedElsewhere: true },
            { name: "price", label: "Цена, USD", type: "number" },
            { name: "country", label: "Страна" },
            { name: "source", label: "Источник автомобиля" },
            {
                name: "deliveryDays",
                label: "Срок доставки, дней",
                type: "number",
            },
            { name: "story", label: "История доставки", type: "textarea" },
        ]
        : [
            { name: "title", label: "Заголовок" },
            { name: "category", label: "Категория" },
            { name: "readTime", label: "Время чтения, например 5 мин" },
            { name: "excerpt", label: "Краткий текст", type: "textarea" },
        ];
    fields.push({ name: "image", label: "Обложка", type: "image" });
    for (const field of fields)
        field.value = data[field.name] ?? "";
    return (<MutationForm changeVersion={changeVersion} endpoint={`/api/crm/content${id ? `/${id}` : ""}`} fields={fields} extra={{ kind, version }} buttons={[
            { value: "save", label: "Сохранить черновик" },
            { value: "publish", label: "Опубликовать на главной" },
            ...(visible ? [{ value: "hide", label: "Скрыть с сайта" }] : []),
        ]} redirectTo="/crm/content/[id]">
      {kind === "delivery" && <VehicleTaxonomyFields names value={identity} onChange={value => {setIdentity(value);setChangeVersion(version => version + 1);}}/>}
    </MutationForm>);
}
