"use client";

import { useState } from "react";
import SearchCombobox, { type SearchComboboxOption } from "@/components/ui/SearchCombobox";

export default function VehicleSearchSelect({id,label,value,options,onChange,placeholder,disabled=false}: {
  id?: string; label:string; value:string; options:SearchComboboxOption[];
  onChange:(value:string)=>void; placeholder?:string; disabled?:boolean;
}) {
  const [search,setSearch] = useState({value:"",query:""});
  const selected = options.find(option => option.value===value)?.label ?? value;
  const query = search.value===value ? search.query : selected;
  const visibleOptions = !query || query===selected ? options : options.filter(option=>option.label.toLocaleLowerCase().includes(query.toLocaleLowerCase()));
  return <SearchCombobox id={id} label={label} value={value} inputValue={query} options={visibleOptions} disabled={disabled}
    placeholder={placeholder} limit={20} emptyText="Нет подходящих вариантов"
    onInputChange={query=>{setSearch({value:"",query});if(value)onChange("");}}
    onChange={value=>{setSearch({value,query:options.find(option=>option.value===value)?.label??value});onChange(value);}}
    onClear={()=>{setSearch({value:"",query:""});onChange("");}} />;
}
