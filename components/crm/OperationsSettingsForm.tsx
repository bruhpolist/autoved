"use client";
import type {SiteSettings} from "@/lib/domain/crm/settings";
import MutationForm from "./MutationForm";
export default function OperationsSettingsForm({settings,version}:{settings:SiteSettings;version:number}) {
  return (
        <MutationForm groups={[
          {title:"Услуги AutoVed",description:"Минимальная стоимость услуг в расчёте пригона.",fields:["importMinimumMargin"]},
          {title:"Доставка из Европы",description:"Диапазон и плановая стоимость доставки.",fields:["europeDeliveryMin","europeDeliveryMax","europeDeliveryEstimate"]},
          {title:"Доставка из России",description:"Диапазон и плановая стоимость доставки.",fields:["russiaDeliveryMin","russiaDeliveryMax","russiaDeliveryEstimate"]},
          {title:"Курсы валют",description:"Курсы для пересчёта обязательных платежей.",fields:["eurToUsd","usdToByn"]},
        ]} footerNote="Изменения применятся к новым расчётам на сайте. Сохранённые заявки сохранят прежние суммы."
          endpoint="/api/crm/settings"
          extra={{ ...settings, version }}
          fields={[
            {
              name: "importMinimumMargin",
              label: "Минимальная стоимость услуг, USD",
              type: "number",
              value: settings.importMinimumMargin,
            },
            {
              name: "europeDeliveryMin",
              label: "Минимум, USD",
              type: "number",
              value: settings.europeDeliveryMin,
            },
            {
              name: "europeDeliveryMax",
              label: "Максимум, USD",
              type: "number",
              value: settings.europeDeliveryMax,
            },
            {
              name: "europeDeliveryEstimate",
              label: "Для расчёта, USD",
              type: "number",
              value: settings.europeDeliveryEstimate,
            },
            {
              name: "russiaDeliveryMin",
              label: "Минимум, USD",
              type: "number",
              value: settings.russiaDeliveryMin,
            },
            {
              name: "russiaDeliveryMax",
              label: "Максимум, USD",
              type: "number",
              value: settings.russiaDeliveryMax,
            },
            {
              name: "russiaDeliveryEstimate",
              label: "Для расчёта, USD",
              type: "number",
              value: settings.russiaDeliveryEstimate,
            },
            {
              name: "eurToUsd",
              label: "Курс EUR/USD",
              type: "number",
              value: settings.eurToUsd,
            },
            {
              name: "usdToByn",
              label: "Курс USD/BYN",
              type: "number",
              value: settings.usdToByn,
            },
          ]}
        />
  );
}
