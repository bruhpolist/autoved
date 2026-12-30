"use client";
import { useState } from "react";
import CustomSelect, { type SelectOption } from "@/components/CustomSelect";
export default function FormSelect({name,label,defaultValue,options}: {
  name: string; label: string; defaultValue: string; options: SelectOption[];
}) {
  const [value,setValue] = useState(defaultValue);
  return <CustomSelect variant="crm" name={name} label={label} value={value} onChange={setValue} options={options} />;
}
