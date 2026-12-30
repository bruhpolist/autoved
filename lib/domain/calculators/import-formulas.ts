export const importFormulaFields = {
  purchasePrice: "Закупочная цена автомобиля",
  transactionCosts: "Расходы площадки / сделки",
  logistics: "Доставка выбранного направления",
  customs: "Таможенные платежи",
  recyclingFee: "Утилизационный сбор",
  riskReserve: "Резерв на изменение расходов",
  serviceFee: "Наша целевая прибыль / стоимость услуг",
  otherCosts: "Прочие расходы",
  importMinimumMargin: "Минимальная стоимость услуг из настроек",
  europeDeliveryMin: "Европа: минимум доставки",
  europeDeliveryMax: "Европа: максимум доставки",
  europeDeliveryEstimate: "Европа: плановая доставка",
  russiaDeliveryMin: "Россия: минимум доставки",
  russiaDeliveryMax: "Россия: максимум доставки",
  russiaDeliveryEstimate: "Россия: плановая доставка",
  eurToUsd: "Курс EUR/USD",
  usdToByn: "Курс USD/BYN",
} as const;
export type ImportFormulaField = keyof typeof importFormulaFields;
export type ImportFormulaValues = Record<ImportFormulaField, number>;
export interface ImportFormulas { europe: string; russia: string }
export const defaultImportFormula = "purchasePrice + transactionCosts + logistics + customs + recyclingFee + riskReserve + serviceFee + otherCosts";
export const defaultImportFormulas: ImportFormulas = {europe:defaultImportFormula,russia:defaultImportFormula};
type Node = {kind:"number";value:number}|{kind:"field";name:ImportFormulaField}|{kind:"binary";op:string;left:Node;right:Node}|{kind:"negative";child:Node};
const cache = new Map<string,Node>();
const ownField = (name:string): name is ImportFormulaField => Object.hasOwn(importFormulaFields,name);
const ratioFields = new Set(["eurToUsd","usdToByn"]);

function parseFormula(expression:string):Node {
  if(typeof expression!=="string"||!expression.trim()||expression.length>1000)throw new Error("Укажите формулу длиной до 1000 символов");
  const cached=cache.get(expression);if(cached)return cached;
  const tokens=expression.match(/\d+(?:[.,]\d+)?|[A-Za-z_][A-Za-z_0-9]*|[+*/()\-]|\S/g)??[];
  if(tokens.length>160)throw new Error("Слишком сложная формула");
  let position=0;
  function atom(depth:number):Node {
    if(depth>16)throw new Error("Слишком много вложенных скобок");
    const token=tokens[position++];
    if(token==="-")return {kind:"negative",child:atom(depth+1)};
    if(token==="+")return atom(depth+1);
    if(token==="("){const node=sum(depth+1);if(tokens[position++]!==")")throw new Error("Проверьте закрывающую скобку");return node;}
    if(token&&/^\d+(?:[.,]\d+)?$/.test(token)){const value=Number(token.replace(",","."));if(!Number.isFinite(value)||value>1e9)throw new Error("Слишком большая константа");return {kind:"number",value};}
    if(token&&ownField(token))return {kind:"field",name:token};
    throw new Error(token?`Неизвестное поле или символ: ${token}`:"Формула не закончена");
  }
  function product(depth:number):Node{let node=atom(depth);while(["*","/"].includes(tokens[position])){const op=tokens[position++];node={kind:"binary",op,left:node,right:atom(depth)};}return node;}
  function sum(depth:number):Node{let node=product(depth);while(["+","-"].includes(tokens[position])){const op=tokens[position++];node={kind:"binary",op,left:node,right:product(depth)};}return node;}
  const node=sum(0);if(position!==tokens.length)throw new Error(`Ожидалась математическая операция перед ${tokens[position]}`);
  if(cache.size>=64)cache.clear();cache.set(expression,node);return node;
}
function evaluate(node:Node,values:ImportFormulaValues):number {
  if(node.kind==="number")return node.value;
  if(node.kind==="field")return values[node.name];
  if(node.kind==="negative")return -evaluate(node.child,values);
  const left=evaluate(node.left,values),right=evaluate(node.right,values);
  if(node.op==="/"&&Math.abs(right)<1e-12)throw new Error("В формуле получилось деление на ноль");
  return node.op==="+"?left+right:node.op==="-"?left-right:node.op==="*"?left*right:left/right;
}
// Amounts must remain affine and nondecreasing: this makes reverse purchase budgeting well-defined.
function coefficients(node:Node,values:ImportFormulaValues):Record<string,number> {
  if(node.kind==="number")return {};
  if(node.kind==="field")return ratioFields.has(node.name)?{}:{[node.name]:1};
  if(node.kind==="negative")return Object.fromEntries(Object.entries(coefficients(node.child,values)).map(([key,n])=>[key,-n]));
  const a=coefficients(node.left,values),b=coefficients(node.right,values);
  if(node.op==="+"||node.op==="-"){const result={...a};for(const [key,n]of Object.entries(b))result[key]=(result[key]??0)+(node.op==="+"?n:-n);return result;}
  if(Object.keys(b).length&&(node.op==="/"||Object.keys(a).length))throw new Error("Денежные поля можно складывать и умножать на числа или курсы; делитель должен быть числом или курсом");
  const source=Object.keys(a).length?a:b;
  const factor=node.op==="/"?1/evaluate(node.right,values):evaluate(Object.keys(a).length?node.right:node.left,values);
  return Object.fromEntries(Object.entries(source).map(([key,n])=>[key,n*factor]));
}
export function formulaValues(values:Partial<ImportFormulaValues>):ImportFormulaValues {
  return {...Object.fromEntries(Object.keys(importFormulaFields).map(key=>[key,0])),eurToUsd:1,usdToByn:1,...values} as ImportFormulaValues;
}
export function validateImportFormula(expression:string,values:Partial<ImportFormulaValues>={}) {
  const context=formulaValues({purchasePrice:20000,transactionCosts:1000,logistics:1200,customs:5000,recyclingFee:400,riskReserve:700,serviceFee:1500,...values});
  const node=parseFormula(expression);const weights=coefficients(node,context);
  if(!(weights.purchasePrice>0)||Object.values(weights).some(n=>!Number.isFinite(n)||n<0))throw new Error("Итог должен расти с закупочной ценой. Расходы добавляйте с положительными коэффициентами");
  const minimum=evaluate(node,formulaValues({eurToUsd:context.eurToUsd,usdToByn:context.usdToByn}));
  if(!Number.isFinite(minimum)||minimum<0)throw new Error("Формула даёт отрицательную стоимость при малой закупочной цене");
  const total=evaluate(node,context);if(!Number.isFinite(total)||total<0||total>1e12)throw new Error("Формула даёт недопустимый итог");
}
export function evaluateImportFormula(expression:string,values:ImportFormulaValues) {
  const total=evaluate(parseFormula(expression),values);
  if(!Number.isFinite(total)||total<0||total>1e12)throw new Error("Проверьте формулу: итог должен быть положительным и конечным");
  return total;
}
export function configuredImportTotal(values:Partial<ImportFormulaValues>,source:"europe"|"russia"|"any",formulas?:ImportFormulas,configured?:Partial<ImportFormulaValues>) {
  const context=formulaValues({...configured,...values});
  if(source==="any")return Math.max(evaluateImportFormula(formulas?.europe??defaultImportFormula,context),evaluateImportFormula(formulas?.russia??defaultImportFormula,context));
  return evaluateImportFormula(formulas?.[source]??defaultImportFormula,context);
}
